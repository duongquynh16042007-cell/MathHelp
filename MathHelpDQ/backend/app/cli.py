"""Operational CLI for seeding content and granting admin privileges (never via public HTTP)."""

from __future__ import annotations

import argparse
import json
import sys

from alembic.config import Config as AlembicConfig
from alembic.script import ScriptDirectory
from sqlalchemy import func, select, text

from app.config import BACKEND_DIR, get_settings
from app.database import check_db_ready, get_engine, get_session_factory, utcnow
from app.models.content import Chapter, Lesson, Question, QuestionAnswer
from app.models.feedback import AdminAuditLog
from app.models.user import User
from app.seed import DEFAULT_SEED_PATH, seed_database


def cmd_seed(args: argparse.Namespace) -> int:
    factory = get_session_factory()
    with factory() as db:
        rep = seed_database(
            db=db,
            seed_path=DEFAULT_SEED_PATH,
            force_overwrite_admin=bool(args.force_overwrite_admin),
        )
    print(
        f"Seed complete: chapters(+{rep.chapters_created}/~{rep.chapters_updated}), "
        f"lessons(+{rep.lessons_created}/~{rep.lessons_updated}/skip={rep.lessons_skipped_admin_modified}), "
        f"questions(+{rep.questions_created}/~{rep.questions_updated}/skip={rep.questions_skipped_admin_modified})"
    )
    return 0


def cmd_set_role(args: argparse.Namespace) -> int:
    email_norm = args.email.strip().lower()
    if args.role not in ("student", "instructor", "admin"):
        print(f"Invalid role: {args.role}", file=sys.stderr)
        return 2
    factory = get_session_factory()
    with factory() as db:
        user = db.execute(select(User).where(User.email == email_norm)).scalar_one_or_none()
        if user is None:
            print(f"User not found: {email_norm}", file=sys.stderr)
            return 1
        if args.role == "admin" and get_settings().is_production and (
            user.status != "active" or user.email_verified_at is None
        ):
            print("Production admin requires an active user with verified email.", file=sys.stderr)
            return 1
        old_role = user.role
        user.role = args.role
        user.updated_at = utcnow()
        db.add(
            AdminAuditLog(
                actor_user_id=None,
                action="cli.set_role",
                target_type="user",
                target_id=user.id,
                details={"email": email_norm, "old_role": old_role, "new_role": args.role},
                created_at=utcnow(),
            )
        )
        db.commit()
    print(f"Updated role for {email_norm}: {old_role} -> {args.role}")
    return 0


def cmd_preflight(_args: argparse.Namespace) -> int:
    """Verify environment safety, DB connectivity, Alembic head revision, and canonical seed."""
    settings = get_settings()
    engine = get_engine()
    db_ok, db_detail = check_db_ready(engine)

    alembic_cfg = AlembicConfig(str(BACKEND_DIR / "alembic.ini"))
    script = ScriptDirectory.from_config(alembic_cfg)
    expected_heads = sorted(script.get_heads())

    current_revisions: list[str] = []
    counts: dict[str, int] = {}
    errors: list[str] = []

    if not db_ok:
        errors.append(f"database_not_ready:{db_detail}")
    else:
        try:
            with engine.connect() as conn:
                rows = conn.execute(text("SELECT version_num FROM alembic_version")).fetchall()
                current_revisions = sorted(str(r[0]) for r in rows)
        except Exception as exc:  # noqa: BLE001
            errors.append(f"alembic_version_unavailable:{type(exc).__name__}")

        if current_revisions != expected_heads:
            errors.append(
                f"alembic_revision_mismatch:current={current_revisions},expected={expected_heads}"
            )

        if not errors:
            try:
                factory = get_session_factory()
                with factory() as db:
                    counts = {
                        "chapters": int(db.scalar(select(func.count(Chapter.id))) or 0),
                        "lessons": int(db.scalar(select(func.count(Lesson.id))) or 0),
                        "questions": int(db.scalar(select(func.count(Question.id))) or 0),
                        "question_answers": int(db.scalar(select(func.count(QuestionAnswer.question_id))) or 0),
                    }
            except Exception as exc:
                errors.append(f"seed_counts_unavailable:{type(exc).__name__}")
            for table, expected in {"chapters": 4, "lessons": 13, "questions": 29, "question_answers": 29}.items():
                if counts.get(table) != expected:
                    errors.append(f"seed_count_mismatch:{table} expected={expected}")

    if settings.app_env in ("staging", "production") and not settings.public_base_url.startswith(
        "https://"
    ):
        errors.append("public_base_url_not_https")

    dialect = engine.dialect.name
    report = {
        "ok": len(errors) == 0,
        "app_env": settings.app_env,
        "app_release": settings.app_release,
        "db_dialect": dialect,
        "db_ready": db_ok,
        "cookie_secure": settings.cookie_secure,
        "email_transport": settings.email_transport,
        "alembic_heads_expected": expected_heads,
        "alembic_revisions_current": current_revisions,
        "counts": counts,
        "errors": errors,
    }
    print(json.dumps(report, ensure_ascii=False, indent=2))
    return 0 if report["ok"] else 1


def main() -> int:
    parser = argparse.ArgumentParser(prog="python -m app.cli")
    sub = parser.add_subparsers(dest="command", required=True)

    p_seed = sub.add_parser("seed", help="Idempotently seed chapters, 13 lessons, and 29 questions")
    p_seed.add_argument("--force-overwrite-admin", action="store_true", default=False)
    p_seed.set_defaults(func=cmd_seed)

    p_role = sub.add_parser("set-role", help="Set user role (student|instructor|admin) safely via CLI")
    p_role.add_argument("--email", required=True)
    p_role.add_argument("--role", required=True, choices=["student", "instructor", "admin"])
    p_role.set_defaults(func=cmd_set_role)

    p_pre = sub.add_parser(
        "preflight",
        help="Verify DB connectivity, Alembic head revision, seed counts, and staging/prod config",
    )
    p_pre.set_defaults(func=cmd_preflight)

    args = parser.parse_args()
    return args.func(args)


if __name__ == "__main__":
    raise SystemExit(main())
