"""Initial MathHelp1 full-stack schema.

Revision ID: 20261222_0001
Revises: None
Create Date: 2026-12-22 09:30:00+00:00
"""
from __future__ import annotations

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "20261222_0001"
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "users",
        sa.Column("id", sa.String(length=36), primary_key=True),
        sa.Column("email", sa.String(length=254), nullable=False),
        sa.Column("username", sa.String(length=64), nullable=False),
        sa.Column("password_hash", sa.String(length=255), nullable=False),
        sa.Column("role", sa.String(length=20), nullable=False, server_default="student"),
        sa.Column("status", sa.String(length=20), nullable=False, server_default="active"),
        sa.Column("email_verified_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.CheckConstraint("role IN ('student', 'instructor', 'admin')", name="ck_users_role"),
        sa.CheckConstraint("status IN ('active', 'disabled', 'deleted')", name="ck_users_status"),
        sa.UniqueConstraint("email", name="uq_users_email"),
        sa.UniqueConstraint("username", name="uq_users_username"),
    )
    op.create_index("ix_users_email_lower", "users", ["email"], unique=True)
    op.create_index("ix_users_username_lower", "users", ["username"], unique=True)

    op.create_table(
        "user_profiles",
        sa.Column("user_id", sa.String(length=36), sa.ForeignKey("users.id", ondelete="CASCADE"), primary_key=True),
        sa.Column("full_name", sa.String(length=120), nullable=False),
        sa.Column("avatar", sa.String(length=40), nullable=False, server_default="coral-stack"),
        sa.Column("goal", sa.String(length=240), nullable=False, server_default="Ôn tập chuyên sâu Bài 9, 10, 11, 13"),
        sa.Column("focus_lesson_ids", sa.JSON(), nullable=False),
        sa.Column("study_track", sa.String(length=32), nullable=False, server_default="student"),
        sa.Column("onboarding_completed", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.CheckConstraint(
            "study_track IN ('student', 'instructor_preview')",
            name="ck_user_profiles_study_track",
        ),
    )

    op.create_table(
        "user_settings",
        sa.Column("user_id", sa.String(length=36), sa.ForeignKey("users.id", ondelete="CASCADE"), primary_key=True),
        sa.Column("theme", sa.String(length=16), nullable=False, server_default="light"),
        sa.Column("accent", sa.String(length=16), nullable=False, server_default="coral"),
        sa.Column("animations", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("motion3d", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("tilt_hover", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("particles", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("rotation_speed", sa.Float(), nullable=False, server_default="1.0"),
        sa.Column("font_scale", sa.String(length=8), nullable=False, server_default="md"),
        sa.Column("reading_width", sa.String(length=16), nullable=False, server_default="standard"),
        sa.Column("show_slide_notes", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.CheckConstraint("theme IN ('light', 'dark', 'system')", name="ck_user_settings_theme"),
        sa.CheckConstraint(
            "accent IN ('coral', 'blue', 'cyan', 'violet', 'emerald')",
            name="ck_user_settings_accent",
        ),
        sa.CheckConstraint("font_scale IN ('sm', 'md', 'lg')", name="ck_user_settings_font_scale"),
        sa.CheckConstraint(
            "reading_width IN ('compact', 'standard', 'wide')",
            name="ck_user_settings_reading_width",
        ),
        sa.CheckConstraint(
            "rotation_speed >= 0.2 AND rotation_speed <= 2.4",
            name="ck_user_settings_rotation_speed",
        ),
    )

    op.create_table(
        "user_sessions",
        sa.Column("id", sa.String(length=36), primary_key=True),
        sa.Column("user_id", sa.String(length=36), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("token_hash", sa.String(length=64), nullable=False),
        sa.Column("csrf_token", sa.String(length=64), nullable=False),
        sa.Column("user_agent", sa.String(length=255), nullable=True),
        sa.Column("ip_address", sa.String(length=64), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("last_seen_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("expires_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("revoked_at", sa.DateTime(timezone=True), nullable=True),
        sa.UniqueConstraint("token_hash", name="uq_user_sessions_token_hash"),
    )
    op.create_index("ix_user_sessions_user_id", "user_sessions", ["user_id"])
    op.create_index("ix_user_sessions_user_active", "user_sessions", ["user_id", "revoked_at", "expires_at"])

    op.create_table(
        "auth_tokens",
        sa.Column("id", sa.String(length=36), primary_key=True),
        sa.Column("user_id", sa.String(length=36), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("purpose", sa.String(length=24), nullable=False),
        sa.Column("token_hash", sa.String(length=64), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("expires_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("used_at", sa.DateTime(timezone=True), nullable=True),
        sa.CheckConstraint("purpose IN ('email_verify', 'password_reset')", name="ck_auth_tokens_purpose"),
        sa.UniqueConstraint("token_hash", name="uq_auth_tokens_token_hash"),
    )
    op.create_index("ix_auth_tokens_user_purpose", "auth_tokens", ["user_id", "purpose", "used_at"])

    op.create_table(
        "chapters",
        sa.Column("id", sa.String(length=16), primary_key=True),
        sa.Column("num_label", sa.String(length=8), nullable=False),
        sa.Column("label", sa.String(length=40), nullable=False),
        sa.Column("title", sa.String(length=200), nullable=False),
        sa.Column("sort_order", sa.Integer(), nullable=False, unique=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.CheckConstraint("sort_order >= 1", name="ck_chapters_sort_order"),
    )

    op.create_table(
        "lessons",
        sa.Column("id", sa.Integer(), primary_key=True, autoincrement=False),
        sa.Column("chapter_id", sa.String(length=16), sa.ForeignKey("chapters.id", ondelete="RESTRICT"), nullable=False),
        sa.Column("code", sa.String(length=32), nullable=False),
        sa.Column("title", sa.String(length=240), nullable=False),
        sa.Column("short_title", sa.String(length=120), nullable=False),
        sa.Column("is_core", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column("group_label", sa.String(length=120), nullable=False, server_default=""),
        sa.Column("source_note", sa.String(length=240), nullable=False, server_default=""),
        sa.Column("summary", sa.Text(), nullable=False, server_default=""),
        sa.Column("keywords", sa.JSON(), nullable=False),
        sa.Column("objectives", sa.JSON(), nullable=False),
        sa.Column("sections", sa.JSON(), nullable=False),
        sa.Column("examples", sa.JSON(), nullable=False),
        sa.Column("cautions", sa.JSON(), nullable=False),
        sa.Column("mistakes", sa.JSON(), nullable=False),
        sa.Column("related_tools", sa.JSON(), nullable=False),
        sa.Column("sort_order", sa.Integer(), nullable=False, unique=True),
        sa.Column("version", sa.Integer(), nullable=False, server_default="1"),
        sa.Column("is_published", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("admin_modified", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.CheckConstraint("id >= 1", name="ck_lessons_id_positive"),
        sa.CheckConstraint("version >= 1", name="ck_lessons_version_positive"),
    )
    op.create_index("ix_lessons_chapter_sort", "lessons", ["chapter_id", "sort_order"])

    op.create_table(
        "questions",
        sa.Column("id", sa.String(length=32), primary_key=True),
        sa.Column("lesson_id", sa.Integer(), sa.ForeignKey("lessons.id", ondelete="RESTRICT"), nullable=False),
        sa.Column("kind", sa.String(length=20), nullable=False),
        sa.Column("answer_type", sa.String(length=16), nullable=False),
        sa.Column("title", sa.String(length=240), nullable=False),
        sa.Column("question_html", sa.Text(), nullable=False),
        sa.Column("options", sa.JSON(), nullable=False),
        sa.Column("unit_hint", sa.String(length=120), nullable=True),
        sa.Column("sort_order", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("version", sa.Integer(), nullable=False, server_default="1"),
        sa.Column("is_published", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("admin_modified", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.CheckConstraint("kind IN ('quick_check', 'practice')", name="ck_questions_kind"),
        sa.CheckConstraint("answer_type IN ('mcq', 'numeric')", name="ck_questions_answer_type"),
        sa.CheckConstraint("version >= 1", name="ck_questions_version_positive"),
    )
    op.create_index("ix_questions_lesson_kind", "questions", ["lesson_id", "kind", "sort_order"])

    op.create_table(
        "question_answers",
        sa.Column("question_id", sa.String(length=32), sa.ForeignKey("questions.id", ondelete="CASCADE"), primary_key=True),
        sa.Column("correct_option_id", sa.String(length=16), nullable=True),
        sa.Column("numeric_answer", sa.Float(), nullable=True),
        sa.Column("abs_tolerance", sa.Float(), nullable=False, server_default="0.001"),
        sa.Column("rel_tolerance", sa.Float(), nullable=False, server_default="0.000001"),
        sa.Column("grading_rules", sa.JSON(), nullable=False),
        sa.Column("hint", sa.Text(), nullable=False, server_default=""),
        sa.Column("solution_html", sa.Text(), nullable=False, server_default=""),
        sa.Column("solution_policy", sa.String(length=20), nullable=False, server_default="after_attempt"),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.CheckConstraint(
            "solution_policy IN ('after_attempt', 'after_correct', 'never')",
            name="ck_question_answers_solution_policy",
        ),
    )

    op.create_table(
        "quiz_attempts",
        sa.Column("id", sa.String(length=36), primary_key=True),
        sa.Column("user_id", sa.String(length=36), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("question_id", sa.String(length=32), sa.ForeignKey("questions.id", ondelete="RESTRICT"), nullable=False),
        sa.Column("question_version", sa.Integer(), nullable=False, server_default="1"),
        sa.Column("question_snapshot", sa.JSON(), nullable=False),
        sa.Column("submitted_answer", sa.JSON(), nullable=False),
        sa.Column("is_correct", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column("result_status", sa.String(length=24), nullable=False, server_default="wrong"),
        sa.Column("hint_used", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column("source", sa.String(length=32), nullable=False, server_default="server_graded"),
        sa.Column("idempotency_key", sa.String(length=128), nullable=False),
        sa.Column("submitted_at", sa.DateTime(timezone=True), nullable=False),
        sa.CheckConstraint(
            "source IN ('server_graded', 'local_import_unverified')",
            name="ck_quiz_attempts_source",
        ),
        sa.CheckConstraint(
            "result_status IN ('correct', 'wrong', 'invalid_format', 'unsupported', 'unverified_local')",
            name="ck_quiz_attempts_result_status",
        ),
        sa.UniqueConstraint("user_id", "idempotency_key", name="uq_quiz_attempts_user_idem"),
    )
    op.create_index(
        "ix_quiz_attempts_user_question",
        "quiz_attempts",
        ["user_id", "question_id", "submitted_at"],
    )

    op.create_table(
        "lesson_progress",
        sa.Column("id", sa.String(length=36), primary_key=True),
        sa.Column("user_id", sa.String(length=36), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("lesson_id", sa.Integer(), sa.ForeignKey("lessons.id", ondelete="RESTRICT"), nullable=False),
        sa.Column("reading_status", sa.String(length=16), nullable=False, server_default="not_started"),
        sa.Column("last_step_index", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("last_opened_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("self_completed_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("version", sa.Integer(), nullable=False, server_default="1"),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.CheckConstraint(
            "reading_status IN ('not_started', 'in_progress', 'completed')",
            name="ck_lesson_progress_status",
        ),
        sa.CheckConstraint("version >= 1", name="ck_lesson_progress_version"),
        sa.CheckConstraint("last_step_index >= 0", name="ck_lesson_progress_step"),
        sa.UniqueConstraint("user_id", "lesson_id", name="uq_lesson_progress_user_lesson"),
    )
    op.create_index("ix_lesson_progress_user_updated", "lesson_progress", ["user_id", "updated_at"])

    op.create_table(
        "feedback",
        sa.Column("id", sa.String(length=36), primary_key=True),
        sa.Column("user_id", sa.String(length=36), sa.ForeignKey("users.id", ondelete="SET NULL"), nullable=True),
        sa.Column("display_name", sa.String(length=120), nullable=False),
        sa.Column("consent_public_name", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column("topic", sa.String(length=120), nullable=False),
        sa.Column("message", sa.Text(), nullable=False),
        sa.Column("status", sa.String(length=20), nullable=False, server_default="new"),
        sa.Column("admin_note", sa.Text(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.CheckConstraint(
            "status IN ('new', 'reviewed', 'resolved', 'dismissed')",
            name="ck_feedback_status",
        ),
    )
    op.create_index("ix_feedback_user_id", "feedback", ["user_id"])
    op.create_index("ix_feedback_status_created", "feedback", ["status", "created_at"])

    op.create_table(
        "admin_audit_logs",
        sa.Column("id", sa.String(length=36), primary_key=True),
        sa.Column("actor_user_id", sa.String(length=36), sa.ForeignKey("users.id", ondelete="SET NULL"), nullable=True),
        sa.Column("action", sa.String(length=80), nullable=False),
        sa.Column("target_type", sa.String(length=40), nullable=False),
        sa.Column("target_id", sa.String(length=64), nullable=False),
        sa.Column("details", sa.JSON(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_admin_audit_actor", "admin_audit_logs", ["actor_user_id"])
    op.create_index("ix_admin_audit_created", "admin_audit_logs", ["created_at"])

    op.create_table(
        "local_import_logs",
        sa.Column("id", sa.String(length=36), primary_key=True),
        sa.Column("user_id", sa.String(length=36), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("operation_id", sa.String(length=128), nullable=False),
        sa.Column("summary", sa.JSON(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.UniqueConstraint("user_id", "operation_id", name="uq_local_import_user_op"),
    )
    op.create_index("ix_local_import_logs_user_id", "local_import_logs", ["user_id"])


def downgrade() -> None:
    op.drop_table("local_import_logs")
    op.drop_table("admin_audit_logs")
    op.drop_table("feedback")
    op.drop_table("lesson_progress")
    op.drop_table("quiz_attempts")
    op.drop_table("question_answers")
    op.drop_table("questions")
    op.drop_table("lessons")
    op.drop_table("chapters")
    op.drop_table("auth_tokens")
    op.drop_table("user_sessions")
    op.drop_table("user_settings")
    op.drop_table("user_profiles")
    op.drop_table("users")
