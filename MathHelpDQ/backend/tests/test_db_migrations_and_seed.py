"""Section 14C — Database Migrations, Idempotent Seed & Constraints Tests.

Tests marked `@pytest.mark.postgres` ONLY run when a real PostgreSQL TEST_POSTGRES_URL is supplied
(they are explicitly SKIPPED rather than falsely claiming SQLite proves PostgreSQL compatibility).
"""

from __future__ import annotations

import os
import subprocess
import sys
import tempfile
from pathlib import Path

import pytest
from sqlalchemy import create_engine, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import sessionmaker

from app.config import BACKEND_DIR
from app.models.content import Chapter, Lesson, Question
from app.models.learning import LessonProgress
from app.models.user import User
from app.seed import DEFAULT_SEED_PATH, seed_database


def _run_alembic(db_url: str, *args: str) -> subprocess.CompletedProcess[str]:
    env = os.environ.copy()
    env["DATABASE_URL"] = db_url
    return subprocess.run(
        [sys.executable, "-m", "alembic", *args],
        cwd=str(BACKEND_DIR),
        env=env,
        capture_output=True,
        text=True,
        check=False,
    )


def test_alembic_upgrade_downgrade_upgrade_and_idempotent_seed_sqlite() -> None:
    """Verify migration graph integrity & idempotent seed on isolated scratch SQLite DB."""
    with tempfile.TemporaryDirectory() as tmpdir:
        url = f"sqlite:///{(Path(tmpdir) / 'mig.db').as_posix()}"
        r1 = _run_alembic(url, "upgrade", "head")
        assert r1.returncode == 0, r1.stderr

        r_down = _run_alembic(url, "downgrade", "base")
        assert r_down.returncode == 0, r_down.stderr

        r2 = _run_alembic(url, "upgrade", "head")
        assert r2.returncode == 0, r2.stderr

        eng = create_engine(url)
        sf = sessionmaker(bind=eng)
        with sf() as db:
            rep1 = seed_database(db, DEFAULT_SEED_PATH)
            assert rep1.chapters_created == 4
            assert rep1.lessons_created == 13
            assert rep1.questions_created == 29

            rep2 = seed_database(db, DEFAULT_SEED_PATH)
            assert rep2.chapters_created == 0 and rep2.chapters_updated == 0
            assert rep2.lessons_created == 0 and rep2.lessons_updated == 0
            assert rep2.questions_created == 0 and rep2.questions_updated == 0

            # Verify admin_modified protection on re-seed
            les9 = db.execute(select(Lesson).where(Lesson.id == 9)).scalar_one()
            les9.summary = "Admin customized summary"
            les9.admin_modified = True
            db.commit()

            rep3 = seed_database(db, DEFAULT_SEED_PATH)
            assert rep3.lessons_skipped_admin_modified == 1
            db.refresh(les9)
            assert les9.summary == "Admin customized summary"

            # Verify CHECK constraint rejects invalid user role
            db.add(
                User(
                    email="badrole@example.com",
                    username="badrole",
                    password_hash="x",
                    role="superhacker",
                    status="active",
                )
            )
            with pytest.raises(IntegrityError):
                db.commit()
            db.rollback()
        eng.dispose()


@pytest.mark.postgres
def test_postgresql_migrations_seed_and_constraints(test_db_url: str) -> None:
    if not os.environ.get("TEST_POSTGRES_URL"):
        pytest.skip(
            "BLOCKED: TEST_POSTGRES_URL not set (local PostgreSQL/Docker not installed on this host). "
            "Runs automatically in GitHub Actions CI against postgres:16-alpine."
        )

    pg_url = test_db_url
    first_up = _run_alembic(pg_url, "upgrade", "head")
    assert first_up.returncode == 0, first_up.stderr
    r_down = _run_alembic(pg_url, "downgrade", "base")
    assert r_down.returncode == 0, r_down.stderr
    r_up = _run_alembic(pg_url, "upgrade", "head")
    assert r_up.returncode == 0, r_up.stderr

    eng = create_engine(pg_url)
    sf = sessionmaker(bind=eng)
    with sf() as db:
        rep1 = seed_database(db, DEFAULT_SEED_PATH)
        assert rep1.chapters_created == 4
        assert rep1.lessons_created == 13
        assert rep1.questions_created == 29

        rep2 = seed_database(db, DEFAULT_SEED_PATH)
        assert rep2.lessons_created == 0 and rep2.questions_created == 0

        # Foreign key check: progress referencing non-existent lesson_id=999 must fail
        u = User(
            email="pg_fk_check@example.edu.vn",
            username="pg_fk_check",
            password_hash="x",
            role="student",
            status="active",
        )
        db.add(u)
        db.flush()
        db.add(LessonProgress(user_id=u.id, lesson_id=999, reading_status="in_progress"))
        with pytest.raises(IntegrityError) as fk:
            db.commit()
        db.rollback()
        assert fk.value.orig.sqlstate == "23503"

        db.add(User(email="one@example.com", username="first", password_hash="x"))
        db.commit()
        db.add(User(email="one@example.com", username="duplicate", password_hash="x"))
        with pytest.raises(IntegrityError) as duplicate:
            db.commit()
        db.rollback()
        assert duplicate.value.orig.sqlstate == "23505"

        db.add(User(email="two@example.com", username="second", password_hash="x", role="invalid"))
        with pytest.raises(IntegrityError) as invalid:
            db.commit()
        db.rollback()
        assert invalid.value.orig.sqlstate == "23514"

        assert db.execute(select(Chapter)).scalars().all()
        assert len(db.execute(select(Question)).scalars().all()) == 29
    eng.dispose()
