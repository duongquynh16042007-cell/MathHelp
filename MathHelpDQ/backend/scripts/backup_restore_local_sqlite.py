#!/usr/bin/env python3
"""LOCAL DEVELOPMENT ONLY: Online SQLite Backup & Isolated Restore Verification.

NOTE: SQLite is strictly forbidden in Staging/Production. This utility verifies the
local development database (`backend/local_dev.db`) using SQLite's safe online backup
API (`sqlite3.Connection.backup`), restores into an isolated scratch file, runs
`PRAGMA integrity_check`, and validates row-count parity across critical tables.
For Staging/Production PostgreSQL, always use `backup_restore_pg.sh` or `.ps1`.
"""

from __future__ import annotations

import argparse
import json
import sqlite3
import tempfile
from datetime import UTC, datetime
from pathlib import Path

TABLES = (
    "chapters",
    "lessons",
    "questions",
    "question_answers",
    "users",
    "user_profiles",
    "user_settings",
    "lesson_progress",
    "quiz_attempts",
    "feedback",
)


def _table_counts(conn: sqlite3.Connection) -> dict[str, int]:
    cur = conn.cursor()
    counts: dict[str, int] = {}
    for tbl in TABLES:
        counts[tbl] = int(cur.execute(f"SELECT COUNT(*) FROM {tbl}").fetchone()[0])
    return counts


def verify_sqlite_backup_restore(source_db: Path, backup_dir: Path) -> dict[str, object]:
    if not source_db.is_file():
        raise FileNotFoundError(f"Source SQLite DB not found: {source_db}")

    backup_dir.mkdir(parents=True, exist_ok=True)
    stamp = datetime.now(UTC).strftime("%Y%m%dT%H%M%SZ")
    backup_file = backup_dir / f"local_dev_{stamp}.sqlite3"

    # 1. Online consistent snapshot via SQLite backup API
    with sqlite3.connect(str(source_db)) as src_conn:
        src_counts = _table_counts(src_conn)
        with sqlite3.connect(str(backup_file)) as bkp_conn:
            src_conn.backup(bkp_conn)

    # 2. Restore into a completely separate isolated scratch DB file
    with tempfile.TemporaryDirectory(prefix="mh_sqlite_restore_", ignore_cleanup_errors=True) as tmp:
        restored_db = Path(tmp) / "restored_isolated.db"
        with sqlite3.connect(str(backup_file)) as bkp_conn, sqlite3.connect(str(restored_db)) as dst_conn:
            bkp_conn.backup(dst_conn)

        with sqlite3.connect(str(restored_db)) as check_conn:
            integrity = str(check_conn.execute("PRAGMA integrity_check").fetchone()[0])
            fk_issues = check_conn.execute("PRAGMA foreign_key_check").fetchall()
            dst_counts = _table_counts(check_conn)

    ok = (
        integrity == "ok"
        and len(fk_issues) == 0
        and src_counts == dst_counts
        and dst_counts["chapters"] == 4
        and dst_counts["lessons"] == 13
        and dst_counts["questions"] == 29
        and dst_counts["question_answers"] == 29
    )
    return {
        "ok": ok,
        "scope": "local_dev_sqlite_only",
        "timestamp_utc": datetime.now(UTC).isoformat(),
        "source_db": str(source_db),
        "backup_file": str(backup_file),
        "backup_bytes": backup_file.stat().st_size,
        "integrity_check": integrity,
        "foreign_key_violations": len(fk_issues),
        "source_counts": src_counts,
        "restored_counts": dst_counts,
    }


def main() -> int:
    parser = argparse.ArgumentParser(description="Local dev-only SQLite online backup & isolated restore check")
    parser.add_argument("--source-db", default="backend/local_dev.db")
    parser.add_argument("--backup-dir", default="backend/backups_local_dev")
    args = parser.parse_args()

    report = verify_sqlite_backup_restore(Path(args.source_db), Path(args.backup_dir))
    print(json.dumps(report, ensure_ascii=False, indent=2))
    return 0 if report["ok"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
