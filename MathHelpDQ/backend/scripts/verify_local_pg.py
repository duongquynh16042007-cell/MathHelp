"""Rehearse both environments on loopback only. Requires PostgreSQL tools, OpenSSL and aiosmtpd."""

from __future__ import annotations

import json
import os
import secrets
import socket
import ssl
import subprocess
import sys
import tempfile
import time
from contextlib import contextmanager
from datetime import UTC, datetime
from email import policy
from email.parser import BytesParser
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

import httpx
import psycopg
from aiosmtpd.controller import Controller

BACKEND = Path(__file__).resolve().parents[1]
HOST = "127.0.0.1"
RELEASE = "1.0.0-rc.1"
PY = sys.executable


def log(*fields):
    print(datetime.now(UTC).isoformat(timespec="seconds"), *fields, flush=True)


def port():
    with socket.socket() as sock:
        sock.bind((HOST, 0))
        return sock.getsockname()[1]


def run(env, *args):
    if args[0] == "pg_ctl":
        # On Windows the server inherits pipe handles even after pg_ctl exits.
        subprocess.run(
            args,
            env=env,
            cwd=BACKEND,
            check=True,
            stdin=subprocess.DEVNULL,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
        return ""
    return subprocess.run(args, env=env, cwd=BACKEND, check=True, capture_output=True, text=True).stdout


@contextmanager
def cluster(env, root, name):
    """Create a new instance. Never connect to a supplied DB or touch installed services."""
    data = root / name
    pwfile = root / f"{name}.pw"
    pwfile.write_text(secrets.token_urlsafe(32), encoding="ascii")
    local = dict(env, PGUSER="mh_drill", PGPASSWORD=pwfile.read_text(), PGHOST=HOST, PGPORT=str(port()))
    run(
        local,
        "initdb",
        "-D",
        data,
        "--locale=C",
        "-E",
        "UTF8",
        "-U",
        "mh_drill",
        "--auth=scram-sha-256",
        f"--pwfile={pwfile}",
    )
    pwfile.unlink()
    ctl = ["pg_ctl", "-D", data, "-w"]
    run(local, *ctl, "-o", f"-h {HOST} -p {local['PGPORT']}", "-l", root / f"{name}.log", "start")
    try:
        yield local, ctl
    finally:
        if (data / "postmaster.pid").exists():
            run(local, *ctl, "stop", "-m", "fast")


class Sink:
    """Only hold test messages in memory. Never forward or print their contents."""

    def __init__(self):
        self.messages = []

    async def handle_DATA(self, server, session, envelope):  # noqa: N802
        self.messages.append(BytesParser(policy=policy.default).parsebytes(envelope.content).get_content())
        return "250 OK"

    def token(self, origin, page, key):
        link = next(line for line in self.messages[-1].splitlines() if line.startswith("https://"))
        url = urlsplit(link)
        assert f"{url.scheme}://{url.netloc}{url.path}" == origin + page
        return parse_qs(url.query)[key][0]


@contextmanager
def serve(env, root, context, phase):
    logfile = root / f"{env['APP_ENV']}-{phase}.log"
    with logfile.open("wb") as stream:
        proc = subprocess.Popen(
            [
                PY,
                "-m",
                "uvicorn",
                "app.main:app",
                "--host",
                HOST,
                "--port",
                env["PORT"],
                "--ssl-keyfile",
                str(root / "tls.key"),
                "--ssl-certfile",
                str(root / "tls.crt"),
            ],
            cwd=BACKEND,
            env=env,
            stdout=stream,
            stderr=subprocess.STDOUT,
        )
        try:
            with httpx.Client(base_url=env["PUBLIC_BASE_URL"], verify=context, trust_env=False) as client:
                for _ in range(120):
                    if proc.poll() is not None:
                        raise RuntimeError(f"Uvicorn stopped with code {proc.returncode}")
                    try:
                        if client.get("/api/v1/health/ready").status_code == 200:
                            break
                    except httpx.ConnectError:
                        pass
                    time.sleep(0.25)
                else:
                    raise RuntimeError("Readiness timed out")
                log(env["APP_ENV"], phase, "Uvicorn", proc.pid, env["PUBLIC_BASE_URL"], "ready=200")
                yield client
        finally:
            proc.terminate()
            proc.wait(timeout=15)
    lines = logfile.read_text(encoding="utf-8")
    for secret in (
        env["SECRET_KEY"],
        env["SMTP_PASSWORD"],
        env["PGPASSWORD"],
        env["DATABASE_URL"],
        "reset_token=",
        "verify_token=",
        "mh_session=",
        "mh_csrf=",
    ):
        if secret in lines:
            raise RuntimeError("Sensitive value in local server log")
    for line in lines.splitlines():
        if line.startswith("{"):
            item = json.loads(line)
            if item.get("msg") in {
                "grading_attempt_saved",
                "db_readiness_failed",
                "http_5xx",
                "email_sent_smtp",
            }:
                assert item["request_id"] != "-"
                log(
                    {
                        key: item[key]
                        for key in ("ts", "request_id", "msg", "latency_ms", "status_code", "question_id")
                        if key in item
                    }
                )


def exercise(root, src, dst, ctl, mode, sink, context):
    app_port = str(port())
    db = f"mh_{mode}_local"
    restore = f"{db}_restore_verify"
    run(src, "createdb", db)
    run(dst, "createdb", restore)
    origin = f"https://{HOST}:{app_port}"
    url = f"postgresql://mh_drill@{HOST}:{src['PGPORT']}/{db}"
    target = f"postgresql://mh_drill:{dst['PGPASSWORD']}@{HOST}:{dst['PGPORT']}/{restore}"
    env = dict(
        src,
        APP_ENV=mode,
        APP_RELEASE=RELEASE,
        DATABASE_URL=url,
        PORT=app_port,
        PUBLIC_BASE_URL=origin,
        SECRET_KEY=secrets.token_urlsafe(48),
        SMTP_PASSWORD=secrets.token_urlsafe(32),
        REQUIRE_VERIFIED_EMAIL_FOR_SENSITIVE="true",
        SMTP_FROM_EMAIL="noreply@example.com",
        SMTP_USERNAME="local-drill",
        SMTP_HOST=HOST,
        EMAIL_TRANSPORT="smtp",
        SMTP_USE_TLS="true",
        SMTP_USE_SSL="false",
        ALLOW_DEMO_LOGIN="false",
        SESSION_COOKIE_SAMESITE="lax",
        RATE_LIMIT_ENABLED="true",
        DEBUG="false",
        DB_ECHO="false",
        MATH_MAX_CONCURRENCY="1",
        OPENBLAS_NUM_THREADS="1",
        OMP_NUM_THREADS="1",
    )
    log(mode, db, "->", restore)
    run(env, PY, "-m", "alembic", "upgrade", "head")
    for _ in range(2):
        log(run(env, PY, "-m", "app.cli", "seed").strip())
    preflight = json.loads(run(env, PY, "-m", "app.cli", "preflight"))
    assert preflight["ok"] and preflight["cookie_secure"]
    log(preflight)
    state = root / "smoke_state.json"
    for phase in ("pre-restart", "post-restart"):
        with serve(env, root, context, phase) as client:
            report = root / f"{mode}-{phase}.json"
            run(
                env,
                PY,
                "scripts/smoke_test_staging.py",
                "--base-url",
                origin,
                f"--expect-{mode}",
                "--expect-release",
                RELEASE,
                "--mode",
                phase,
                "--state-file",
                state,
                "--json-report",
                report,
            )
            data = json.loads(report.read_text(encoding="utf-8"))
            assert data["ok"]
            log(phase, data["checks_passed"], "checks passed")
            log(" ".join(f"{r['method']} {r['path']}={r['status']}" for r in data["requests"]))
            if phase == "pre-restart":
                # Exercise the actual verification and reset URLs without external mail.
                verify = sink.token(origin, "/settings.html", "verify_token")
                assert client.post("/api/v1/auth/verify-email", json={"token": verify}).status_code == 200
                email = json.loads(state.read_text())["email"]
                assert client.post("/api/v1/auth/forgot-password", json={"email": email}).status_code == 200
                reset = sink.token(origin, "/login.html", "reset_token")
                assert reset != verify
                log("SMTP STARTTLS sink: verification URL -> 200, reset URL origin and path OK")
                backup = dict(
                    env, SOURCE_PG_URL=url, RESTORE_TEST_PG_URL=target, BACKUP_DIR=str(root / "backup")
                )
                print(run(backup, PY, "scripts/backup_restore_pg.py"), end="", flush=True)
                # Prove that a populated destination is refused even via another URI.
                for unsafe in (target, url + "?application_name=alias"):
                    try:
                        run(dict(backup, RESTORE_TEST_PG_URL=unsafe), PY, "scripts/backup_restore_pg.py")
                    except subprocess.CalledProcessError as exc:
                        assert "not empty" in exc.stderr
                    else:
                        raise AssertionError("Restore guard failed")
                log("Populated target and source alias refused")
                run(env, *ctl, "stop", "-m", "fast")
                assert client.get("/api/v1/health/ready").status_code == 503
                log("Stopped source PostgreSQL, ready=503")
            else:
                assert not state.exists()
                with psycopg.connect(url, password=env["PGPASSWORD"]) as conn:
                    assert conn.execute(
                        "SELECT (SELECT count(*) FROM users), (SELECT count(*) FROM lesson_progress), "
                        "(SELECT count(*) FROM quiz_attempts)"
                    ).fetchone() == (0, 0, 0)
                log("Cleanup confirmed in source DB: users=0, lesson_progress=0, quiz_attempts=0")
        if phase == "pre-restart":
            run(env, *ctl, "-l", root / "source.log", "-o", f"-h {HOST} -p {src['PGPORT']}", "start")
            log("Restarted source PostgreSQL")


def main():
    if not __debug__:
        raise RuntimeError("Run without -O to enable checks.")
    with tempfile.TemporaryDirectory(prefix="mh_drill_") as tmp:
        root = Path(tmp)
        env = {
            k: v
            for k, v in os.environ.items()
            if not k.startswith("PG")
            and k
            not in {
                "TEST_POSTGRES_URL",
                "DATABASE_URL",
                "SOURCE_PG_URL",
                "RESTORE_TEST_PG_URL",
                "SMOKE_EMAIL_DOMAIN",
                "SESSION_COOKIE_SECURE",
            }
        }
        env.update(PYTHONUTF8="1", NO_PROXY=HOST, SSL_CERT_FILE=str(root / "tls.crt"), SMTP_PORT=str(port()))
        run(
            env,
            "openssl",
            "req",
            "-x509",
            "-newkey",
            "rsa:2048",
            "-sha256",
            "-nodes",
            "-days",
            "1",
            "-subj",
            f"/CN={HOST}",
            "-addext",
            f"subjectAltName=IP:{HOST}",
            "-keyout",
            root / "tls.key",
            "-out",
            root / "tls.crt",
        )
        tls = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
        tls.load_cert_chain(root / "tls.crt", root / "tls.key")
        context = ssl.create_default_context(cafile=str(root / "tls.crt"))
        sink = Sink()
        smtp = Controller(
            sink,
            hostname=HOST,
            port=int(env["SMTP_PORT"]),
            tls_context=tls,
            require_starttls=True,
            auth_required=True,
            auth_callback=lambda *_: True,
        )
        log("LOCAL ONLY", run(env, "postgres", "--version").strip(), "temporary TLS and SMTP sink")
        smtp.start()
        try:
            with cluster(env, root, "source") as (src, ctl), cluster(env, root, "isolated") as (dst, _):
                for mode in ("staging", "production"):
                    exercise(root, src, dst, ctl, mode, sink, context)
        finally:
            smtp.stop()
    log("PASS local rehearsal, both clusters stopped and temporary data removed")


if __name__ == "__main__":
    main()
