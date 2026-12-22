"""Stage 7 Verification Tests — Staging Guards, No-Index, Preflight, Restart Persistence & Local Backup."""

from __future__ import annotations

import json
import logging
import os
import socket
import subprocess
import sys
import tempfile
import time
from pathlib import Path
from unittest.mock import patch

import httpx
import pytest
from fastapi.testclient import TestClient

from app.config import BACKEND_DIR, Settings, normalize_database_url
from app.logging_config import JsonFormatter, request_id_ctx
from app.main import create_app


def _find_free_port() -> int:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        s.bind(("127.0.0.1", 0))
        return int(s.getsockname()[1])


def _wait_ready(base_url: str, timeout: float = 20.0) -> None:
    deadline = time.monotonic() + timeout
    while time.monotonic() < deadline:
        try:
            r = httpx.get(f"{base_url}/api/v1/health/ready", timeout=2.0)
            if r.status_code == 200:
                return
        except Exception:  # noqa: BLE001
            pass
        time.sleep(0.25)
    raise RuntimeError(f"Server at {base_url} did not become ready within {timeout}s")


def test_normalize_database_url_for_render_and_supabase() -> None:
    assert (
        normalize_database_url("postgres://u:p@db.example.com:5432/mathhelp")
        == "postgresql+psycopg://u:p@db.example.com:5432/mathhelp"
    )
    assert (
        normalize_database_url("postgresql://postgres.ref:pw@aws-0-ap-southeast-1.pooler.supabase.com:5432/postgres?sslmode=require")
        == "postgresql+psycopg://postgres.ref:pw@aws-0-ap-southeast-1.pooler.supabase.com:5432/postgres?sslmode=require"
    )
    assert (
        normalize_database_url("postgresql+psycopg://u:p@localhost:5432/mathhelp")
        == "postgresql+psycopg://u:p@localhost:5432/mathhelp"
    )
    assert normalize_database_url("sqlite:///./local_dev.db") == "sqlite:///./local_dev.db"


def test_staging_and_production_config_safety_guards() -> None:
    strong_secret = "s" * 48
    valid_pg = "postgresql://user:pass@db.staging.internal:5432/mathhelp_staging"

    # Valid staging config normalizes PostgreSQL URL and enforces secure cookies
    cfg_stg = Settings(
        app_env="staging",
        database_url=valid_pg,
        secret_key=strong_secret,
        email_transport="smtp",
        public_base_url="https://mathhelp-staging.onrender.com",
    )
    assert cfg_stg.database_url.startswith("postgresql+psycopg://")
    assert cfg_stg.cookie_secure is True
    assert cfg_stg.is_staging is True

    # SQLite forbidden in staging & production
    for env_name in ("staging", "production"):
        with pytest.raises(ValueError, match="SQLite is forbidden"):
            Settings(
                app_env=env_name,
                database_url="sqlite:///./bad.db",
                secret_key=strong_secret,
                email_transport="smtp",
            )
        with pytest.raises(ValueError, match="SECRET_KEY"):
            Settings(
                app_env=env_name,
                database_url=valid_pg,
                secret_key="dev-only-change-me-at-least-32-chars-random",
                email_transport="smtp",
            )
        with pytest.raises(ValueError, match="sandbox_memory"):
            Settings(
                app_env=env_name,
                database_url=valid_pg,
                secret_key=strong_secret,
                email_transport="sandbox_memory",
            )
        with pytest.raises(ValueError, match="ALLOW_DEMO_LOGIN"):
            Settings(
                app_env=env_name,
                database_url=valid_pg,
                secret_key=strong_secret,
                email_transport="smtp",
                allow_demo_login=True,
            )


def test_staging_noindex_robots_hsts_and_production_docs_disabled() -> None:
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as tmp:
        db_url = f"sqlite:///{Path(tmp) / 'hdr.db'}"
        # Construct staging & production Settings via model_construct purely to verify HTTP middleware & routes
        stg_settings = Settings.model_construct(
            **Settings(database_url=db_url, email_transport="sandbox_memory").model_dump(),
        )
        stg_settings.app_env = "staging"
        stg_app = create_app(settings_override=stg_settings)
        with TestClient(stg_app) as stg_client:
            r_root = stg_client.get("/")
            assert r_root.status_code == 200
            assert r_root.headers.get("X-Robots-Tag") == "noindex, nofollow"
            assert "max-age=" in r_root.headers.get("Strict-Transport-Security", "")
            r_robots = stg_client.get("/robots.txt")
            assert r_robots.status_code == 200
            assert "Disallow: /" in r_robots.text
            assert stg_client.get("/api/v1/docs").status_code == 200

        prod_settings = Settings.model_construct(
            **Settings(database_url=db_url, email_transport="sandbox_memory").model_dump(),
        )
        prod_settings.app_env = "production"
        prod_app = create_app(settings_override=prod_settings)
        with TestClient(prod_app) as prod_client:
            r_prod = prod_client.get("/")
            assert r_prod.status_code == 200
            assert "X-Robots-Tag" not in r_prod.headers
            assert "max-age=" in r_prod.headers.get("Strict-Transport-Security", "")
            r_robots_p = prod_client.get("/robots.txt")
            assert r_robots_p.status_code == 200
            assert "Allow: /" in r_robots_p.text
            # Swagger/OpenAPI MUST be disabled in production
            assert prod_client.get("/api/v1/docs").status_code == 404
            assert prod_client.get("/api/v1/openapi.json").status_code == 404


def test_live_server_restart_persistence_preflight_and_local_backup() -> None:
    """Prove Alembic + seed + preflight + full restart persistence + local online backup/restore."""
    py_exe = sys.executable
    smoke_script = BACKEND_DIR / "scripts" / "smoke_test_staging.py"
    backup_script = BACKEND_DIR / "scripts" / "backup_restore_local_sqlite.py"

    with tempfile.TemporaryDirectory(prefix="mh_stage7_", ignore_cleanup_errors=True) as tmp:
        tmp_path = Path(tmp)
        db_file = tmp_path / "persistent_stage7.db"
        state_file = tmp_path / "smoke_state.json"
        backup_dir = tmp_path / "backups"

        env = os.environ.copy()
        env.update(
            {
                "APP_ENV": "development",
                "APP_RELEASE": "1.0.0-stage7-test",
                "DATABASE_URL": f"sqlite:///{db_file.as_posix()}",
                "SECRET_KEY": "stage7-test-secret-key-at-least-40-chars-long",
                "EMAIL_TRANSPORT": "sandbox_memory",
                "RATE_LIMIT_ENABLED": "false",
                "PYTHONPATH": str(BACKEND_DIR),
            }
        )

        # 1. Run Alembic migrations + idempotent seed + preflight CLI
        subprocess.run([py_exe, "-m", "alembic", "upgrade", "head"], cwd=str(BACKEND_DIR), env=env, check=True)
        subprocess.run([py_exe, "-m", "app.cli", "seed"], cwd=str(BACKEND_DIR), env=env, check=True)
        pre = subprocess.run(
            [py_exe, "-m", "app.cli", "preflight"],
            cwd=str(BACKEND_DIR),
            env=env,
            capture_output=True,
            text=True,
            check=True,
        )
        pre_json = json.loads(pre.stdout)
        assert pre_json["ok"] is True
        assert pre_json["counts"] == {
            "chapters": 4,
            "lessons": 13,
            "questions": 29,
            "question_answers": 29,
        }

        port = _find_free_port()
        base_url = f"http://127.0.0.1:{port}"

        # 2. Launch Server #1 -> run pre-restart smoke writes -> verify backup before restart
        log1 = (tmp_path / "server1.log").open("wb")
        proc1 = subprocess.Popen(
            [py_exe, "-m", "uvicorn", "app.main:app", "--host", "127.0.0.1", "--port", str(port)],
            cwd=str(BACKEND_DIR),
            env=env,
            stdout=log1,
            stderr=subprocess.STDOUT,
        )
        try:
            _wait_ready(base_url)
            r_pre = subprocess.run(
                [
                    py_exe,
                    str(smoke_script),
                    "--base-url",
                    base_url,
                    "--mode",
                    "pre-restart",
                    "--state-file",
                    str(state_file),
                ],
                cwd=str(BACKEND_DIR),
                env=env,
                capture_output=True,
                text=True,
            )
            assert r_pre.returncode == 0, f"pre-restart failed:\n{r_pre.stdout}\n{r_pre.stderr}"
            assert state_file.is_file()

            # Verify local dev online backup & isolated restore while user + attempts exist
            r_bkp = subprocess.run(
                [
                    py_exe,
                    str(backup_script),
                    "--source-db",
                    str(db_file),
                    "--backup-dir",
                    str(backup_dir),
                ],
                cwd=str(BACKEND_DIR),
                env=env,
                capture_output=True,
                text=True,
                check=True,
            )
            bkp_json = json.loads(r_bkp.stdout)
            assert bkp_json["ok"] is True
            assert bkp_json["integrity_check"] == "ok"
            assert bkp_json["foreign_key_violations"] == 0
            assert bkp_json["restored_counts"]["users"] == 1
            assert bkp_json["restored_counts"]["quiz_attempts"] == 2
        finally:
            proc1.terminate()
            proc1.wait(timeout=10)
            log1.close()

        # 3. Launch fresh Server #2 against the EXACT same DB -> prove data survived restart + cleanup
        log2 = (tmp_path / "server2.log").open("wb")
        proc2 = subprocess.Popen(
            [py_exe, "-m", "uvicorn", "app.main:app", "--host", "127.0.0.1", "--port", str(port)],
            cwd=str(BACKEND_DIR),
            env=env,
            stdout=log2,
            stderr=subprocess.STDOUT,
        )
        try:
            _wait_ready(base_url)
            r_post = subprocess.run(
                [
                    py_exe,
                    str(smoke_script),
                    "--base-url",
                    base_url,
                    "--mode",
                    "post-restart",
                    "--state-file",
                    str(state_file),
                ],
                cwd=str(BACKEND_DIR),
                env=env,
                capture_output=True,
                text=True,
            )
            assert r_post.returncode == 0, f"post-restart failed:\n{r_post.stdout}\n{r_post.stderr}"
            assert not state_file.exists(), "State file should be deleted after clean teardown"
        finally:
            proc2.terminate()
            proc2.wait(timeout=10)
            log2.close()


def test_observability_logging_redaction_request_id_and_db_503(client: TestClient) -> None:
    """Verify Section 18: JSON log redaction, Request ID propagation, DB failure 503, and no public metrics/admin."""
    # 1. Structured JSON log formatter redacts sensitive fields
    tok = request_id_ctx.set("req-stage7-audit")
    try:
        rec = logging.LogRecord(
            name="mathhelp.audit",
            level=logging.INFO,
            pathname=__file__,
            lineno=1,
            msg="audit_probe",
            args=(),
            exc_info=None,
        )
        rec.extra_fields = {
            "password": "SuperSecretPassword123",
            "smtp_password": "re_live_secret_value",
            "database_url": "postgresql://u:pw@host/db",
            "nested": {"reset_token": "tok_abc", "safe_metric": 42},
        }
        rendered = json.loads(JsonFormatter().format(rec))
    finally:
        request_id_ctx.reset(tok)

    assert rendered["request_id"] == "req-stage7-audit"
    assert rendered["password"] == "[REDACTED]"
    assert rendered["smtp_password"] == "[REDACTED]"
    assert rendered["database_url"] == "[REDACTED]"
    assert rendered["nested"]["reset_token"] == "[REDACTED]"
    assert rendered["nested"]["safe_metric"] == 42

    # 2. Custom X-Request-ID is propagated; missing header gets auto-generated
    r_custom = client.get("/api/v1/health/live", headers={"X-Request-ID": "stage7-trace-99"})
    assert r_custom.status_code == 200
    assert r_custom.headers.get("X-Request-ID") == "stage7-trace-99"
    r_auto = client.get("/api/v1/health/live")
    assert r_auto.status_code == 200 and len(r_auto.headers.get("X-Request-ID", "")) >= 16

    # 3. DB readiness failure returns 503 degraded cleanly without leaking stacktrace
    with patch("app.routers.health.check_db_ready", return_value=(False, "OperationalError")):
        r_down = client.get("/api/v1/health/ready")
    assert r_down.status_code == 503
    assert r_down.json()["status"] == "degraded"
    assert r_down.json()["database"] == "OperationalError"

    # 4. Sensitive admin & metrics paths are never publicly exposed
    assert client.get("/api/v1/admin/feedback").status_code == 401
    assert client.get("/api/v1/admin/lessons").status_code == 401
    assert client.get("/metrics").status_code == 404
