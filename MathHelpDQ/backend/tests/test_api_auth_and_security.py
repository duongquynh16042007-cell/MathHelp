"""Section 14B — API Integration Tests: Auth, RBAC, CSRF, Isolation, Security Hardening."""

from __future__ import annotations

from datetime import timedelta

from fastapi.testclient import TestClient
from sqlalchemy import select
from sqlalchemy.orm import Session, sessionmaker

from app.config import Settings
from app.database import utcnow
from app.models.user import User, UserSession
from app.services.email_service import get_sandbox_outbox
from tests.conftest import register_and_get_csrf


def test_register_both_flows_login_logout_and_revoked_session(client: TestClient) -> None:
    # Flow 1: Quick register (even if malicious client tries sending role='admin')
    r1 = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Nguyễn Văn A",
            "email": "UserA@Example.edu.vn",
            "password": "Password123!",
            "role": "admin",
        },
    )
    assert r1.status_code == 201
    u1 = r1.json()["user"]
    assert u1["email"] == "usera@example.edu.vn"
    assert u1["role"] == "student"  # Server NEVER honors client-supplied admin/instructor role

    # Duplicate email rejected cleanly
    dup = client.post(
        "/api/v1/auth/register",
        json={"full_name": "Dup", "email": "usera@example.edu.vn", "password": "Password123!"},
    )
    assert dup.status_code == 409

    # Logout without CSRF -> 403
    no_csrf = client.post("/api/v1/auth/logout")
    assert no_csrf.status_code == 403

    # Logout with CSRF revokes session
    csrf1 = r1.json()["csrf_token"]
    lo = client.post("/api/v1/auth/logout", headers={"X-CSRF-Token": csrf1})
    assert lo.status_code == 200
    assert client.get("/api/v1/auth/me").status_code == 401

    # Flow 2: 3-step onboarding wizard register
    r2 = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Trần Thị B",
            "email": "userb@example.edu.vn",
            "password": "Password456!",
            "avatar": "cyan-prism",
            "goal": "Đạt A Đại số tuyến tính",
            "focus_lesson_ids": [9, 11, 13],
            "study_track": "instructor_preview",
            "onboarding_completed": True,
            "initial_settings": {"theme": "dark", "accent": "cyan"},
        },
    )
    assert r2.status_code == 201
    u2 = r2.json()["user"]
    assert u2["role"] == "student"
    assert u2["profile"]["focus_lesson_ids"] == [9, 11, 13]
    assert u2["profile"]["onboarding_completed"] is True
    assert u2["settings"]["theme"] == "dark"

    # Wrong password returns 401
    bad_login = client.post(
        "/api/v1/auth/login",
        json={"identifier": "usera@example.edu.vn", "password": "WrongPassword!"},
    )
    assert bad_login.status_code == 401


def test_session_expiry_and_change_password_and_reset_password(
    client: TestClient,
    db_session_factory: sessionmaker[Session],
) -> None:
    data, csrf = register_and_get_csrf(client, email="pwflow@example.edu.vn", password="OldPassword1!")

    # Verify email token captured in sandbox outbox
    outbox = get_sandbox_outbox()
    verify_msgs = [m for m in outbox if m.purpose == "email_verify" and m.to_email == "pwflow@example.edu.vn"]
    assert len(verify_msgs) == 1
    v_tok = verify_msgs[0].meta["verify_token"]
    vr = client.post("/api/v1/auth/verify-email", json={"token": v_tok})
    assert vr.status_code == 200
    assert vr.json()["user"]["email_verified"] is True
    # One-time token reuse rejected
    assert client.post("/api/v1/auth/verify-email", json={"token": v_tok}).status_code == 400

    # Change password
    cp = client.post(
        "/api/v1/me/change-password",
        json={"current_password": "OldPassword1!", "new_password": "NewPassword2!"},
        headers={"X-CSRF-Token": csrf},
    )
    assert cp.status_code == 200

    # Force session expiration in DB -> /auth/me must return 401
    with db_session_factory() as db:
        sess = db.execute(select(UserSession).where(UserSession.user_id == data["user"]["id"])).scalar_one()
        sess.expires_at = utcnow() - timedelta(minutes=5)
        db.commit()
    assert client.get("/api/v1/auth/me").status_code == 401

    # Forgot password (non-enumerating, NEVER leaks token in response)
    fp_missing = client.post("/api/v1/auth/forgot-password", json={"email": "nobody@example.edu.vn"})
    fp_real = client.post("/api/v1/auth/forgot-password", json={"email": "pwflow@example.edu.vn"})
    assert fp_missing.status_code == 200 and fp_real.status_code == 200
    assert fp_missing.json()["message"] == fp_real.json()["message"]
    assert "token" not in fp_real.text.lower()

    reset_msgs = [m for m in get_sandbox_outbox() if m.purpose == "password_reset"]
    assert len(reset_msgs) == 1
    reset_tok = reset_msgs[0].meta["reset_token"]

    rp = client.post(
        "/api/v1/auth/reset-password",
        json={"token": reset_tok, "new_password": "FinalPassword3!"},
    )
    assert rp.status_code == 200
    # Token cannot be reused
    assert (
        client.post(
            "/api/v1/auth/reset-password",
            json={"token": reset_tok, "new_password": "AnotherPassword4!"},
        ).status_code
        == 400
    )
    # Old password fails, new password succeeds
    assert (
        client.post(
            "/api/v1/auth/login", json={"identifier": "pwflow@example.edu.vn", "password": "NewPassword2!"}
        ).status_code
        == 401
    )
    assert (
        client.post(
            "/api/v1/auth/login", json={"identifier": "pwflow@example.edu.vn", "password": "FinalPassword3!"}
        ).status_code
        == 200
    )


def test_cannot_self_escalate_via_profile_and_admin_rbac_enforced(
    client: TestClient,
    db_session_factory: sessionmaker[Session],
) -> None:
    data, csrf = register_and_get_csrf(client, email="rbac@example.edu.vn")
    # PATCH /me/profile rejects unknown `role` field with 422
    esc = client.patch(
        "/api/v1/me/profile",
        json={"full_name": "Hacker", "role": "admin"},
        headers={"X-CSRF-Token": csrf},
    )
    assert esc.status_code == 422

    # Student cannot access admin endpoints -> 403
    assert client.get("/api/v1/admin/feedback").status_code == 403
    assert client.get("/api/v1/admin/audit-logs").status_code == 403

    # Promote via DB (equivalent to CLI set-role) -> now admin works & logs audit
    with db_session_factory() as db:
        u = db.execute(select(User).where(User.id == data["user"]["id"])).scalar_one()
        u.role = "admin"
        db.commit()

    assert client.get("/api/v1/admin/feedback").status_code == 200
    patch_les = client.patch(
        "/api/v1/admin/lessons/9",
        json={"summary": "Tóm tắt đã rà soát"},
        headers={"X-CSRF-Token": csrf},
    )
    assert patch_les.status_code == 200
    assert patch_les.json()["version"] == 2
    logs = client.get("/api/v1/admin/audit-logs").json()
    assert logs["total"] >= 1
    assert logs["items"][0]["action"] == "lesson.update"


def test_user_a_and_user_b_strict_data_isolation(client: TestClient) -> None:
    # User A saves progress, solves q9-1, updates settings to dark
    _, csrf_a = register_and_get_csrf(client, email="iso_a@example.edu.vn")
    assert (
        client.put(
            "/api/v1/me/progress/9",
            json={"reading_status": "completed", "last_step_index": 3},
            headers={"X-CSRF-Token": csrf_a},
        ).status_code
        == 200
    )
    assert (
        client.patch(
            "/api/v1/me/settings",
            json={"theme": "dark", "accent": "violet"},
            headers={"X-CSRF-Token": csrf_a},
        ).status_code
        == 200
    )
    att = client.post(
        "/api/v1/questions/q9-1/attempts",
        json={"operation_id": "op-iso-a-1", "selected_option_id": "a"},
        headers={"X-CSRF-Token": csrf_a},
    )
    assert att.status_code == 200 and att.json()["is_correct"] is True
    assert client.get("/api/v1/me/dashboard").json()["practice_verified_solved"] == 1

    # Logout User A, register User B -> User B must see empty dashboard and default light settings
    assert client.post("/api/v1/auth/logout", headers={"X-CSRF-Token": csrf_a}).status_code == 200
    _, csrf_b = register_and_get_csrf(client, email="iso_b@example.edu.vn")

    dash_b = client.get("/api/v1/me/dashboard").json()
    assert dash_b["reading_completed"] == 0
    assert dash_b["practice_verified_solved"] == 0
    assert client.get("/api/v1/me/settings").json()["theme"] == "light"
    export_b = client.get("/api/v1/me/export").json()
    assert export_b["account"]["email"] == "iso_b@example.edu.vn"
    assert "iso_a@example.edu.vn" not in str(export_b)
    assert "password_hash" not in str(export_b)


def test_api_404_returns_json_and_sensitive_files_not_exposed(client: TestClient) -> None:
    # Unknown API route returns JSON 404, NOT HTML
    api_miss = client.get("/api/v1/does-not-exist")
    assert api_miss.status_code == 404
    assert "application/json" in api_miss.headers["content-type"]
    assert api_miss.json()["detail"]["code"] == "API_ROUTE_NOT_FOUND"
    assert "X-Request-ID" in api_miss.headers

    # Security headers present on public HTML
    home = client.get("/")
    assert home.status_code == 200
    assert home.headers["X-Content-Type-Options"] == "nosniff"
    assert home.headers["X-Frame-Options"] == "DENY"
    assert "script-src 'self'" in home.headers["Content-Security-Policy"]

    # Sensitive repository files MUST NOT be downloadable over HTTP
    for forbidden_path in (
        "/.env",
        "/.env.example",
        "/backend/app/config.py",
        "/backend/alembic.ini",
        "/backend/content/seed_data.json",
        "/docker-compose.yml",
        "/.git/HEAD",
    ):
        resp = client.get(forbidden_path)
        assert resp.status_code == 404, f"Sensitive path {forbidden_path} was exposed!"


def test_production_settings_guard_forbids_sqlite_and_weak_secret() -> None:
    import pytest

    with pytest.raises(ValueError, match="SQLite is forbidden"):
        Settings(
            app_env="production",
            database_url="sqlite:///./prod.db",
            secret_key="x" * 40,
            email_transport="smtp",
        )
    with pytest.raises(ValueError, match="SECRET_KEY"):
        Settings(
            app_env="production",
            database_url="postgresql+psycopg://u:p@host:5432/db",
            secret_key="short",
            email_transport="smtp",
        )
