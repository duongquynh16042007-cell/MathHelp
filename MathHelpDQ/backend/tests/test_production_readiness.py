"""Production safeguards that can be tested without cloud accounts."""

import json
from argparse import Namespace
from unittest.mock import patch

import pytest
from fastapi.testclient import TestClient

from app.cli import cmd_set_role
from app.config import Settings
from app.logging_config import JsonFormatter
from app.services.email_service import EmailDispatchResult, get_sandbox_outbox
from scripts.smoke_test_staging import SmokeFailure, check_origin
from tests.conftest import register_and_get_csrf


def production(**overrides):
    params = {
        "app_env": "production",
        "database_url": "postgresql://student@db.example.com/mathhelp",
        "public_base_url": "https://mathhelp.example.com",
        "secret_key": "only-used-in-this-test-" * 3,
        "email_transport": "smtp",
        "smtp_use_tls": True,
        "smtp_host": "smtp.example.com",
        "smtp_username": "test-sender",
        "smtp_password": "local-test-only",
        "smtp_from_email": "mailer@example.com",
    }
    return Settings(_env_file=None, **(params | overrides))


def test_production_requires_safe_deployment_settings():
    assert production().cookie_secure is True
    for bad in (
        {"database_url": "mysql://db.example.com/db"},
        {"secret_key": "x" * 47},
        {"secret_key": "CHANGE_ME_GENERATE_AT_LEAST_32_CHARS_RANDOM_SECRET"},
        {"session_cookie_secure": False},
        {"session_cookie_samesite": "none"},
        {"session_cookie_domain": ".example.com"},
        {"public_base_url": "http://mathhelp.example.com"},
        {"public_base_url": "https://user:pass@mathhelp.example.com/path"},
        {"smtp_use_ssl": True},
        {"smtp_use_tls": False},
        {"smtp_password": ""},
        {"email_transport": "disabled"},
        {"debug": True},
        {"db_echo": True},
        {"rate_limit_enabled": False},
    ):
        with pytest.raises(ValueError) as exc:
            production(**bad)
        assert "local-test-only" not in str(exc.value)


def test_smoke_rejects_credentials_and_insecure_origins():
    check_origin("http://127.0.0.1:8080", False)
    check_origin("https://mathhelp.example.com", True)
    for url in (
        "https://x:y@example.com",
        "http://example.com",
        "https://example.com/?token=test",
        "http://127.0.0.1:8000",
        "https://example.com/path",
    ):
        with pytest.raises(SmokeFailure):
            check_origin(url, True)


def test_admin_cli_denies_unverified_production_account(client: TestClient):
    email = "cli@example.com"
    register_and_get_csrf(client, email=email)
    with patch("app.cli.get_settings", return_value=production()):
        assert cmd_set_role(Namespace(email=email, role="admin")) == 1
    assert client.get("/api/v1/admin/feedback").status_code == 403
    token = get_sandbox_outbox()[-1].meta["verify_token"]
    assert client.post("/api/v1/auth/verify-email", json={"token": token}).status_code == 200
    with patch("app.cli.get_settings", return_value=production()):
        assert cmd_set_role(Namespace(email=email, role="admin")) == 0
    logs = client.get("/api/v1/admin/audit-logs")
    assert logs.status_code == 200 and logs.json()["items"][0]["action"] == "cli.set_role"


def test_reset_response_does_not_disclose_smtp_failure_or_account(client: TestClient):
    register_and_get_csrf(client, email="student@example.com")
    with patch("app.services.auth_service.send_email", return_value=EmailDispatchResult(sent=False)) as send:
        responses = [
            client.post("/api/v1/auth/forgot-password", json={"email": addr})
            for addr in ("student@example.com", "unknown@example.com")
        ]
    assert send.call_count == 1
    assert [r.status_code for r in responses] == [200, 200]
    assert responses[0].json() == responses[1].json()
    assert "đã gửi" not in responses[0].json()["message"].lower()


def test_legacy_seed_scripts_are_private(client: TestClient):
    for filename in ("data-lessons.js", "data-quizzes.js"):
        assert client.get(f"/js/{filename}").status_code == 404
    assert client.get("/js/app.js").status_code == 200


def test_unhandled_failure_logging_and_request_id(client: TestClient, caplog):
    with patch("app.routers.health.check_db_ready", side_effect=RuntimeError("private-failure-marker")):
        response = client.get("/api/v1/health/ready", headers={"X-Request-ID": "trace-500"})
    assert response.status_code == 500 and response.json()["request_id"] == "trace-500"
    assert "private-failure-marker" not in caplog.text + response.text
    events = [json.loads(JsonFormatter().format(record)) for record in caplog.records]
    assert {e["msg"] for e in events if e.get("request_id") == "trace-500"} >= {
        "unhandled_exception",
        "http_5xx",
    }
