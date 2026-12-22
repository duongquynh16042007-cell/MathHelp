"""Back up the application's public schema and verify it in a fresh, isolated database."""

from __future__ import annotations

import os
import re
import subprocess
import sys
from datetime import UTC, datetime, timedelta
from pathlib import Path

import psycopg
from psycopg.conninfo import conninfo_to_dict, make_conninfo

EXPECTED = {"chapters": 4, "lessons": 13, "questions": 29, "question_answers": 29}
TABLES = (*EXPECTED, "users", "lesson_progress", "quiz_attempts")
EMPTY_TARGET = """
    SELECT NOT EXISTS (
        SELECT FROM pg_catalog.pg_class c JOIN pg_catalog.pg_namespace n ON n.oid = c.relnamespace
        WHERE n.nspname = 'public' AND c.relkind IN ('r', 'p', 'v', 'm', 'S', 'f')
    )
"""


def timestamp() -> str:
    return datetime.now(UTC).isoformat(timespec="seconds")


def database(name: str) -> dict[str, str]:
    url = os.environ.get(name, "").replace("postgresql+psycopg://", "postgresql://", 1)
    if not url.startswith(("postgresql://", "postgres://")):
        raise ValueError(f"Missing or invalid {name}")
    params = conninfo_to_dict(url)
    if not params.get("dbname") or not params.get("host"):
        raise ValueError(f"Specify host and database in {name}")
    return params


def pg_tool(program: str, params: dict[str, str], *args: str) -> None:
    # Keep passwords out of process arguments and unfiltered pg_* diagnostics out of CI artifacts.
    options = params.copy()
    env = os.environ.copy()
    for key in ("SOURCE_PG_URL", "RESTORE_TEST_PG_URL", "DATABASE_URL"):
        env.pop(key, None)
    if "password" in options:
        env["PGPASSWORD"] = options.pop("password")
    result = subprocess.run(
        [program, "--no-password", "--no-owner", "--no-acl", "--dbname", make_conninfo(**options), *args],
        env=env,
        stderr=subprocess.PIPE,
        check=False,
    )
    if result.returncode:
        raise RuntimeError(
            f"{program} exited {result.returncode}. Check client version, privileges and storage."
        )


def counts(conn: psycopg.Connection) -> dict[str, int]:
    # Only fixed table names from TABLES above.
    return {table: conn.execute(f"SELECT count(*) FROM public.{table}").fetchone()[0] for table in TABLES}


def backup_and_verify() -> None:
    source = database("SOURCE_PG_URL")
    target = database("RESTORE_TEST_PG_URL")
    if source == target:
        raise ValueError("Source and restore destination must differ.")
    days = int(os.environ.get("RETENTION_DAYS", "14"))
    if days != 0 and days < 14:
        raise ValueError("Retention must be at least 14 days or 0 to disable pruning.")
    with psycopg.connect(**target) as dest:
        if not dest.execute(EMPTY_TARGET).fetchone()[0]:
            raise ValueError("Refusing restore. The destination public schema is not empty.")
    folder = Path(os.environ.get("BACKUP_DIR", "./backups"))
    folder.mkdir(mode=0o700, parents=True, exist_ok=True)
    dump = folder / datetime.now(UTC).strftime("mathhelp_%Y%m%dT%H%M%S%fZ.dump")
    with psycopg.connect(**source) as src:
        src.execute("SET TRANSACTION ISOLATION LEVEL REPEATABLE READ, READ ONLY")
        snapshot = src.execute("SELECT pg_export_snapshot()").fetchone()[0]
        before = counts(src)
        print(timestamp(), "read-only snapshot", before, flush=True)
        if not EXPECTED.items() <= before.items():
            raise RuntimeError("Source does not have canonical content counts.")
        # pg_dump shares the same snapshot as the count queries, even with concurrent writes.
        partial = dump.with_suffix(".dump.part")
        partial.touch(mode=0o600, exist_ok=False)
        try:
            pg_tool(
                "pg_dump",
                source,
                "--format=custom",
                "--schema=public",
                f"--snapshot={snapshot}",
                "--file",
                str(partial),
            )
            partial.rename(dump)
        finally:
            partial.unlink(missing_ok=True)
    print(timestamp(), "pg_dump", dump.name, dump.stat().st_size, "bytes", flush=True)
    # No DROP, no --clean. A conflict aborts the entire restore transaction.
    pg_tool("pg_restore", target, "--schema=public", "--single-transaction", "--exit-on-error", str(dump))
    with psycopg.connect(**target) as dest:
        after = counts(dest)
    print(timestamp(), "pg_restore", after)
    if before != after:
        raise RuntimeError("Source and destination counts differ.")
    if days:
        cutoff = (datetime.now(UTC) - timedelta(days=days)).timestamp()
        for old in folder.glob("mathhelp_*.dump"):
            if (
                re.fullmatch(r"mathhelp_\d{8}T\d{6}(?:\d{6})?Z\.dump", old.name)
                and old.stat().st_mtime < cutoff
            ):
                old.unlink()
    print(timestamp(), "PASS: 7/7 table counts match.")


if __name__ == "__main__":
    try:
        backup_and_verify()
    except (psycopg.Error, OSError) as exc:
        print(timestamp(), "FAIL", type(exc).__name__, getattr(exc, "sqlstate", None), file=sys.stderr)
        sys.exit(1)
    except (ValueError, RuntimeError) as exc:
        print(timestamp(), "FAIL", exc, file=sys.stderr)
        sys.exit(1)
