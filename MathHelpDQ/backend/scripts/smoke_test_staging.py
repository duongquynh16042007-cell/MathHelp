#!/usr/bin/env python3
"""Staging and production smoke tests. Use --expect-production only after approval.

Works against any live same-origin MathHelp1 deployment (local or Staging HTTPS URL):
  - Single-pass full smoke test + automatic cleanup:
      python backend/scripts/smoke_test_staging.py --base-url https://mathhelp-staging.onrender.com --expect-staging --mode full

  - Two-phase restart/redeploy persistence proof:
      python backend/scripts/smoke_test_staging.py --base-url http://127.0.0.1:8000 --mode pre-restart --state-file ./smoke_state.json
      # ... restart or redeploy service ...
      python backend/scripts/smoke_test_staging.py --base-url http://127.0.0.1:8000 --mode post-restart --state-file ./smoke_state.json

Exit codes:
  0 = all checks passed
  1 = one or more checks failed
"""

from __future__ import annotations

import argparse
import json
import os
import secrets
import sys
import time
from datetime import UTC, datetime
from http.cookies import SimpleCookie
from pathlib import Path
from typing import Any
from urllib.parse import urlsplit

import httpx


class SmokeFailure(RuntimeError):
    """Raised when a smoke verification assertion fails."""


def _assert(cond: bool, msg: str) -> None:
    if not cond:
        raise SmokeFailure(msg)


def _record(results: list[dict[str, Any]], name: str, ok: bool, detail: str, ms: float) -> None:
    results.append({"check": name, "ok": ok, "detail": detail, "latency_ms": round(ms, 2)})
    mark = "PASS" if ok else "FAIL"
    print(f"[{mark}] {name} ({ms:.1f} ms) — {detail}")


def check_cookies(response: httpx.Response, csrf: str) -> None:
    cookies = SimpleCookie()
    for header in response.headers.get_list("set-cookie"):
        cookies.load(header)
    for name in ("mh_session", "mh_csrf"):
        _assert(name in cookies and bool(cookies[name].value), f"Missing {name}")
        cookie = cookies[name]
        _assert(bool(cookie["httponly"]) == (name == "mh_session"), f"Invalid HttpOnly on {name}")
        _assert(cookie["samesite"].lower() == "lax", f"Invalid SameSite on {name}")
        if response.request.url.scheme == "https":
            _assert(bool(cookie["secure"]), f"Missing Secure on {name}")
    _assert(cookies["mh_csrf"].value == csrf, "CSRF cookie differs from response")


def check_admin(client: httpx.Client, expected: int) -> None:
    for resource in ("feedback", "lessons", "questions", "audit-logs"):
        r = client.get(f"/api/v1/admin/{resource}")
        _assert(r.status_code == expected, f"admin/{resource} expected {expected}, got {r.status_code}")


def check_origin(url: str, production: bool) -> None:
    parsed = urlsplit(url)
    _assert(
        bool(parsed.hostname)
        and parsed.username is None
        and not (parsed.path or parsed.query or parsed.fragment),
        "Use an origin without credentials, path, query or fragment",
    )
    if production or parsed.hostname not in {"127.0.0.1", "::1", "localhost"}:
        _assert(parsed.scheme == "https", "HTTPS required except for local development/staging")
    _assert(parsed.scheme in {"http", "https"}, "Unsupported protocol")


def run_public_and_security_checks(
    client: httpx.Client,
    expect_staging: bool,
    results: list[dict[str, Any]],
    expect_production: bool = False,
    release: str | None = None,
) -> None:
    # 1. Health live & ready
    t0 = time.perf_counter()
    r_live = client.get("/api/v1/health/live")
    _assert(r_live.status_code == 200, f"/health/live returned {r_live.status_code}")
    live_body = r_live.json()
    _assert(live_body.get("status") == "live", "Unexpected /health/live response")
    env = live_body.get("env")
    expected = "production" if expect_production else "staging" if expect_staging else None
    _assert(
        env == expected if expected else env in ("development", "test"),
        "Unexpected environment. Choose --expect-staging or --expect-production for those targets.",
    )
    if release:
        _assert(live_body.get("release") == release, "Unexpected release")
    _assert(bool(r_live.headers.get("X-Request-ID")), "Missing X-Request-ID header")
    _record(
        results,
        "health.live",
        True,
        f"HTTP 200 env={env} release={live_body.get('release')}",
        (time.perf_counter() - t0) * 1000.0,
    )

    t0 = time.perf_counter()
    r_ready = client.get("/api/v1/health/ready")
    _assert(r_ready.status_code == 200, f"/health/ready returned {r_ready.status_code}")
    ready_body = r_ready.json()
    _assert(ready_body.get("status") == "ready" and ready_body.get("database") == "ok", "Database not ready")
    _assert(ready_body.get("release") == live_body.get("release"), "Mixed releases during deploy")
    _record(
        results,
        "health.ready",
        True,
        f"HTTP 200 database={ready_body.get('database')}",
        (time.perf_counter() - t0) * 1000.0,
    )

    # 2. Public HTML pages & security headers
    t0 = time.perf_counter()
    for page in ("/", "/app.html", "/login.html", "/register.html", "/create-account.html", "/settings.html"):
        r = client.get(page)
        _assert(r.status_code == 200, f"Public page {page} returned {r.status_code}")
        _assert(r.headers.get("X-Content-Type-Options") == "nosniff", f"Missing nosniff on {page}")
        _assert(r.headers.get("X-Frame-Options") == "DENY", f"Missing X-Frame-Options on {page}")
        _assert(
            "script-src 'self'" in r.headers.get("Content-Security-Policy", ""), f"Weak/missing CSP on {page}"
        )
        if expected:
            hsts = r.headers.get("Strict-Transport-Security", "").lower()
            _assert(
                any(p.strip().startswith("max-age=") and int(p.split("=")[1]) > 0 for p in hsts.split(";")),
                f"Missing or disabled HSTS on {page}",
            )
            tag = r.headers.get("X-Robots-Tag", "").lower()
            if expect_production:
                _assert("noindex" not in tag and "none" not in tag, f"Unexpected noindex on {page}")
            else:
                _assert("noindex" in tag and "nofollow" in tag, f"Missing staging robots header on {page}")
    _record(
        results,
        "static.public_pages_and_headers",
        True,
        "6 public HTML pages returned 200 with CSP/nosniff/DENY",
        (time.perf_counter() - t0) * 1000.0,
    )

    # 3. Staging non-indexing checks
    t0 = time.perf_counter()
    r_robots = client.get("/robots.txt")
    _assert(r_robots.status_code == 200, f"/robots.txt returned {r_robots.status_code}")
    directives = [line.strip() for line in r_robots.text.splitlines() if line.strip()]
    if expect_staging:
        _assert(directives == ["User-agent: *", "Disallow: /"], "Staging must block all crawling")
        detail = "noindex, nofollow on 6 pages, robots.txt blocks crawling, HSTS present"
    elif expect_production:
        _assert(
            directives == ["User-agent: *", "Allow: /", "Disallow: /api/"], "Incorrect production robots.txt"
        )
        for endpoint in ("docs", "redoc", "openapi.json"):
            _assert(client.get(f"/api/v1/{endpoint}").status_code == 404, f"Public {endpoint} on production")
        detail = "HSTS, no noindex, robots.txt allows / except /api/, docs/redoc/openapi.json 404"
    else:
        detail = f"/robots.txt status=200 (staging headers not enforced in {live_body.get('env')})"
    _record(results, "deployment.robots_and_docs", True, detail, (time.perf_counter() - t0) * 1000.0)

    # 4. Sensitive paths blocked & API 404 returns JSON
    t0 = time.perf_counter()
    check_admin(client, 401)
    for blocked in (
        "/.env",
        "/.git/config",
        "/backend/app/main.py",
        "/backend/content/seed_data.json",
        "/js/data-lessons.js",
        "/js/data-quizzes.js",
        "/metrics",
        "/api/v1/metrics",
    ):
        r = client.get(blocked)
        _assert(r.status_code == 404, f"Sensitive path {blocked} leaked with status {r.status_code}")
    r_api404 = client.get("/api/v1/does-not-exist-smoke")
    _assert(r_api404.status_code == 404, f"Expected 404 for unknown API route, got {r_api404.status_code}")
    _assert(
        "application/json" in r_api404.headers.get("content-type", ""), "Unknown /api/* did not return JSON"
    )
    _record(
        results,
        "security.allowlist_and_api_404",
        True,
        "8 sensitive paths returned 404; unknown /api/* JSON 404; 4 admin endpoints 401",
        (time.perf_counter() - t0) * 1000.0,
    )

    # 5. Canonical content counts & zero answer key leakage
    t0 = time.perf_counter()
    chapters = client.get("/api/v1/chapters").json()
    lessons = client.get("/api/v1/lessons?limit=50").json()
    questions = client.get("/api/v1/questions?limit=50").json()
    _assert(len(chapters) == 4, f"Expected 4 chapters, got {len(chapters)}")
    _assert(lessons.get("total") == 13, f"Expected 13 lessons, got {lessons.get('total')}")
    _assert(questions.get("total") == 29, f"Expected 29 questions, got {questions.get('total')}")
    _assert(len(questions.get("items", [])) == 29, "Incomplete question list")
    for q in questions.get("items", []):
        for forbidden in ("answer", "numeric_answer", "correct_option_id", "solution_html"):
            _assert(forbidden not in q, f"Answer key leaked ({forbidden}) in question {q.get('id')}")
        for opt in q.get("options", []):
            _assert(
                "correct" not in opt and "is_correct" not in opt,
                f"Option answer leaked in question {q.get('id')}",
            )
    _record(
        results,
        "content.canonical_and_no_answer_leak",
        True,
        "4 chapters, 13 lessons, 29 questions verified with 0 answer keys exposed",
        (time.perf_counter() - t0) * 1000.0,
    )

    # 6. Three math verification tools
    t0 = time.perf_counter()
    p1 = client.post(
        "/api/v1/math/projection",
        json={"mode": "matrix", "matrix_a": [[1, 0], [1, 1], [1, 2]], "vector_b": [6, 0, 0]},
    )
    _assert(
        p1.status_code == 200 and p1.json().get("verified") is True,
        f"Projection tool failed: HTTP {p1.status_code}",
    )
    p2 = client.post("/api/v1/math/svd", json={"matrix_a": [[14, 10, 19], [-2, 20, 8]]})
    _assert(
        p2.status_code == 200 and p2.json().get("verified") is True, f"SVD tool failed: HTTP {p2.status_code}"
    )
    p3 = client.post("/api/v1/math/symmetric", json={"matrix_a": [[1, 2], [2, 6]]})
    _assert(
        p3.status_code == 200 and p3.json().get("verified") is True,
        f"Symmetric tool failed: HTTP {p3.status_code}",
    )
    _record(
        results,
        "math_tools.three_endpoints",
        True,
        "Projection, SVD, Symmetric/Cholesky verified=True",
        (time.perf_counter() - t0) * 1000.0,
    )


def run_pre_restart_write_flow(
    client: httpx.Client,
    results: list[dict[str, Any]],
    creds: dict[str, str],
) -> None:
    email = creds["email"]
    password = creds["password"]
    suffix = email.split("@")[0].removeprefix("smoke_")

    # Register ephemeral smoke user
    t0 = time.perf_counter()
    r_reg = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": f"Smoke Tester {suffix[:4]}",
            "email": email,
            "password": password,
            "study_track": "student",
            "goal": "Smoke persistence check",
            "focus_lesson_ids": [9, 10, 11, 13],
            "onboarding_completed": True,
            "initial_settings": {"theme": "dark", "accent": "emerald"},
        },
    )
    _assert(r_reg.status_code == 201, f"Register failed: HTTP {r_reg.status_code}")
    reg_body = r_reg.json()
    csrf = reg_body.get("csrf_token", "")
    _assert(bool(csrf), "Register did not return csrf_token")
    _assert(reg_body["user"]["role"] == "student", "Role must be server-enforced student")
    check_cookies(r_reg, csrf)
    check_admin(client, 403)
    _record(
        results,
        "auth.register",
        True,
        "HTTP 201 student, cookie flags verified, 4 admin endpoints 403",
        (time.perf_counter() - t0) * 1000.0,
    )

    # CSRF guard check: write without X-CSRF-Token must fail with 403
    t0 = time.perf_counter()
    r_no_csrf = client.put("/api/v1/me/progress/9", json={"reading_status": "in_progress"})
    _assert(r_no_csrf.status_code == 403, f"Expected 403 without CSRF header, got {r_no_csrf.status_code}")
    _record(
        results,
        "security.csrf_enforced",
        True,
        "PUT without X-CSRF-Token rejected with 403",
        (time.perf_counter() - t0) * 1000.0,
    )

    # Persist lesson 9 progress + settings + 2 verified server-graded attempts (qc-9 and q9-2)
    t0 = time.perf_counter()
    r_prog = client.put(
        "/api/v1/me/progress/9",
        json={"reading_status": "completed"},
        headers={"X-CSRF-Token": csrf},
    )
    _assert(
        r_prog.status_code == 200 and r_prog.json().get("reading_status") == "completed",
        f"Progress update failed: HTTP {r_prog.status_code}",
    )

    r_qc = client.post(
        "/api/v1/questions/qc-9/attempts",
        json={"operation_id": f"smoke-qc9-{suffix}", "selected_option_id": "a"},
        headers={"X-CSRF-Token": csrf},
    )
    _assert(
        r_qc.status_code == 200 and r_qc.json().get("is_correct") is True,
        f"qc-9 grading failed: HTTP {r_qc.status_code}",
    )

    r_q92 = client.post(
        "/api/v1/questions/q9-2/attempts",
        json={"operation_id": f"smoke-q92-{suffix}", "numeric_input": "12/2"},
        headers={"X-CSRF-Token": csrf},
    )
    _assert(
        r_q92.status_code == 200 and r_q92.json().get("is_correct") is True,
        f"q9-2 grading failed: HTTP {r_q92.status_code}",
    )

    dash = client.get("/api/v1/me/dashboard").json()
    _assert(dash.get("reading_completed") == 1, "Unexpected reading_completed")
    _assert(dash.get("quick_check_verified_solved") == 1, "Unexpected quick_check_verified_solved")
    _assert(dash.get("practice_verified_solved") == 1, "Unexpected practice_verified_solved")
    _record(
        results,
        "learning.vertical_slice_write",
        True,
        "Lesson 9 completed, qc-9 & q9-2 verified by server and reflected in dashboard",
        (time.perf_counter() - t0) * 1000.0,
    )

    # Logout to ensure post-restart test proves fresh login against DB
    r_out = client.post("/api/v1/auth/logout", headers={"X-CSRF-Token": csrf})
    _assert(r_out.status_code == 200, f"Logout failed: {r_out.status_code}")


def run_post_restart_verify_and_cleanup(
    client: httpx.Client,
    creds: dict[str, str],
    results: list[dict[str, Any]],
) -> None:
    email = creds["email"]
    password = creds["password"]

    # Login fresh (after restart/redeploy or immediate logout)
    t0 = time.perf_counter()
    r_login = client.post(
        "/api/v1/auth/login",
        json={"identifier": email, "password": password},
    )
    _assert(r_login.status_code == 200, f"Post-restart login failed: HTTP {r_login.status_code}")
    body = r_login.json()
    csrf = body.get("csrf_token", "")
    _assert(bool(csrf), "Login did not return csrf_token")
    check_cookies(r_login, csrf)
    _assert(body["user"]["settings"]["theme"] == "dark", "Persisted theme setting lost!")
    _assert(body["user"]["settings"]["accent"] == "emerald", "Persisted accent setting lost!")
    _record(
        results,
        "persistence.login_and_settings",
        True,
        "HTTP 200 fresh login, cookie flags verified, dark/emerald settings survived",
        (time.perf_counter() - t0) * 1000.0,
    )

    # Verify dashboard & attempts survived
    t0 = time.perf_counter()
    dash = client.get("/api/v1/me/dashboard").json()
    _assert(dash.get("reading_completed") == 1, "Reading progress lost after restart")
    _assert(dash.get("quick_check_verified_solved") == 1, "qc-9 lost after restart")
    _assert(dash.get("practice_verified_solved") == 1, "q9-2 lost after restart")
    attempts = client.get("/api/v1/me/attempts").json()
    _assert(attempts.get("total") == 2, f"Expected 2 persisted attempts, got {attempts.get('total')}")
    _assert(dash["lesson_statuses"].get("9") == "completed", "Lesson 9 status lost")
    rows = attempts["items"]
    _assert(len(rows) == 2 and {row["question_id"] for row in rows} == {"qc-9", "q9-2"}, "Wrong attempt IDs")
    _assert(
        all(row["is_correct"] and row["source"] == "server_graded" for row in rows), "Invalid grading history"
    )
    _record(
        results,
        "persistence.progress_and_attempts",
        True,
        "Lesson 9 progress + 2 server-verified attempts survived intact",
        (time.perf_counter() - t0) * 1000.0,
    )

    delete_test_account(client, creds, csrf, results)


def delete_test_account(client, creds, csrf, results):
    email, password = creds["email"], creds["password"]
    t0 = time.perf_counter()
    r_del = client.request(
        "DELETE",
        "/api/v1/me/account",
        json={"current_password": password, "confirm_text": "DELETE"},
        headers={"X-CSRF-Token": csrf},
    )
    _assert(r_del.status_code == 200, f"Account cleanup failed: HTTP {r_del.status_code}")
    # Verify deleted user cannot log back in
    r_check = client.post("/api/v1/auth/login", json={"identifier": email, "password": password})
    _assert(r_check.status_code == 401, f"Deleted smoke user could still login: {r_check.status_code}")
    _record(
        results,
        "cleanup.delete_ephemeral_account",
        True,
        "DELETE 200, subsequent login 401",
        (time.perf_counter() - t0) * 1000.0,
    )


def main() -> int:
    parser = argparse.ArgumentParser(description="MathHelp1 Smoke Test & Restart Persistence Verifier")
    parser.add_argument(
        "--base-url", required=True, help="Target deployment base URL, e.g. http://127.0.0.1:8000"
    )
    parser.add_argument(
        "--mode",
        choices=["full", "pre-restart", "post-restart"],
        default="full",
        help="Run single-pass 'full' test or split 'pre-restart' / 'post-restart' persistence check",
    )
    parser.add_argument(
        "--state-file",
        default="",
        help="Path to temporary JSON file storing ephemeral test credentials between pre/post restart",
    )
    target = parser.add_mutually_exclusive_group()
    target.add_argument(
        "--expect-staging",
        action="store_true",
        help="Assert Staging-specific headers (X-Robots-Tag: noindex, nofollow, HSTS, /robots.txt Disallow: /)",
    )
    target.add_argument(
        "--expect-production", action="store_true", help="Require HTTPS, HSTS, public robots and private docs"
    )
    parser.add_argument("--expect-release", help="Require this APP_RELEASE on live and ready")
    parser.add_argument("--timeout", type=float, default=15.0, help="HTTP request timeout in seconds")
    parser.add_argument("--json-report", default="", help="Optional path to save JSON evidence report")
    args = parser.parse_args()
    if (
        args.state_file
        and args.json_report
        and Path(args.state_file).resolve() == Path(args.json_report).resolve()
    ):
        parser.error("The private state and the public report must be different files.")

    base_url = args.base_url.rstrip("/")
    try:
        check_origin(base_url, args.expect_production)
    except (SmokeFailure, ValueError):
        parser.error("Invalid origin. Use HTTPS without credentials, path, query or fragment.")
    results: list[dict[str, Any]] = []
    requests: list[dict[str, Any]] = []

    def capture(response: httpx.Response) -> None:
        requests.append(
            {
                "method": response.request.method,
                "path": response.request.url.path,
                "status": response.status_code,
                "request_id": response.headers.get("x-request-id"),
            }
        )

    started_at = datetime.now(UTC).isoformat()

    if args.mode in ("pre-restart", "post-restart") and not args.state_file:
        print("ERROR: --state-file is required for --mode pre-restart / post-restart", file=sys.stderr)
        return 2

    ok = True
    error_msg = ""
    try:
        with httpx.Client(
            base_url=base_url,
            timeout=args.timeout,
            follow_redirects=False,
            event_hooks={"response": [capture]},
        ) as client:
            run_public_and_security_checks(
                client, args.expect_staging, results, args.expect_production, args.expect_release
            )
            state_path = Path(args.state_file) if args.state_file else None
            if args.mode == "post-restart":
                _assert(state_path.is_file(), "Missing pre-restart state")
                creds = json.loads(state_path.read_text(encoding="utf-8"))
                _assert(creds["origin"] == base_url, "State belongs to a different origin")
            else:
                domain = os.environ.get("SMOKE_EMAIL_DOMAIN", "example.com")
                creds = {
                    "email": f"smoke_{secrets.token_hex(8)}@{domain}",
                    "password": secrets.token_urlsafe(24),
                    "origin": base_url,
                }
                if state_path:
                    state_path.parent.mkdir(parents=True, exist_ok=True)
                    with os.fdopen(
                        os.open(state_path, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600), "w"
                    ) as state:
                        json.dump(creds, state)
            try:
                if args.mode != "post-restart":
                    run_pre_restart_write_flow(client, results, creds)
                    client.cookies.clear()
                if args.mode == "pre-restart":
                    print("[INFO] State saved. Restart the service, then run post-restart.")
                else:
                    run_post_restart_verify_and_cleanup(client, creds, results)
                    if state_path:
                        state_path.unlink(missing_ok=True)
            except Exception:
                # Best-effort recovery for single-pass runs. Split runs keep private state for retry.
                if args.mode == "full" and any(r["status"] == 201 for r in requests):
                    try:
                        client.cookies.clear()
                        res = client.post(
                            "/api/v1/auth/login",
                            json={"identifier": creds["email"], "password": creds["password"]},
                        )
                        delete_test_account(client, creds, res.json()["csrf_token"], results)
                        if state_path:
                            state_path.unlink(missing_ok=True)
                    except Exception:
                        print("[WARN] Could not confirm account cleanup.", file=sys.stderr)
                raise
    except Exception as exc:  # noqa: BLE001
        ok = False
        error_msg = str(exc) if isinstance(exc, SmokeFailure) else type(exc).__name__
        results.append({"check": "smoke.failure", "ok": False, "detail": error_msg})
        print(f"[FAIL] {error_msg}", file=sys.stderr)

    report = {
        "ok": ok,
        "base_url": base_url,
        "mode": args.mode,
        "expect_staging": args.expect_staging,
        "expect_production": args.expect_production,
        "expect_release": args.expect_release,
        "requests": requests,
        "started_at_utc": started_at,
        "finished_at_utc": datetime.now(UTC).isoformat(),
        "checks_passed": sum(1 for r in results if r["ok"]),
        "checks_total": len(results),
        "error": error_msg or None,
        "results": results,
    }
    if args.json_report:
        out_p = Path(args.json_report)
        out_p.parent.mkdir(parents=True, exist_ok=True)
        out_p.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")

    print(
        f"\nSUMMARY: {'PASS' if ok else 'FAIL'} — "
        f"{report['checks_passed']}/{report['checks_total']} checks passed (mode={args.mode}, target={base_url})"
    )
    return 0 if ok else 1


if __name__ == "__main__":
    raise SystemExit(main())
