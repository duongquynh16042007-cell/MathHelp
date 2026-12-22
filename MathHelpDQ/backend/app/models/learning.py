"""Quiz attempts and lesson reading progress models."""

from __future__ import annotations

import uuid
from datetime import datetime
from typing import Any

from sqlalchemy import (
    JSON,
    Boolean,
    CheckConstraint,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    String,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base, utcnow


def _uuid_str() -> str:
    return str(uuid.uuid4())


class QuizAttempt(Base):
    __tablename__ = "quiz_attempts"
    __table_args__ = (
        CheckConstraint(
            "source IN ('server_graded', 'local_import_unverified')",
            name="ck_quiz_attempts_source",
        ),
        CheckConstraint(
            "result_status IN ('correct', 'wrong', 'invalid_format', 'unsupported', 'unverified_local')",
            name="ck_quiz_attempts_result_status",
        ),
        UniqueConstraint("user_id", "idempotency_key", name="uq_quiz_attempts_user_idem"),
        Index("ix_quiz_attempts_user_question", "user_id", "question_id", "submitted_at"),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid_str)
    user_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False
    )
    question_id: Mapped[str] = mapped_column(
        String(32), ForeignKey("questions.id", ondelete="RESTRICT"), nullable=False
    )
    question_version: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    # Snapshot of question title/type at submission time so history does not drift silently
    question_snapshot: Mapped[dict[str, Any]] = mapped_column(JSON, nullable=False, default=dict)
    submitted_answer: Mapped[dict[str, Any]] = mapped_column(JSON, nullable=False, default=dict)
    is_correct: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    result_status: Mapped[str] = mapped_column(String(24), nullable=False, default="wrong")
    hint_used: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    source: Mapped[str] = mapped_column(String(32), nullable=False, default="server_graded")
    idempotency_key: Mapped[str] = mapped_column(String(128), nullable=False)
    submitted_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=utcnow
    )


class LessonProgress(Base):
    """Per-user lesson reading progress (clearly separated from server-verified quiz mastery)."""

    __tablename__ = "lesson_progress"
    __table_args__ = (
        CheckConstraint(
            "reading_status IN ('not_started', 'in_progress', 'completed')",
            name="ck_lesson_progress_status",
        ),
        CheckConstraint("version >= 1", name="ck_lesson_progress_version"),
        CheckConstraint("last_step_index >= 0", name="ck_lesson_progress_step"),
        UniqueConstraint("user_id", "lesson_id", name="uq_lesson_progress_user_lesson"),
        Index("ix_lesson_progress_user_updated", "user_id", "updated_at"),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid_str)
    user_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False
    )
    lesson_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("lessons.id", ondelete="RESTRICT"), nullable=False
    )
    # Self-marked reading progress — never presented as server-verified mastery
    reading_status: Mapped[str] = mapped_column(String(16), nullable=False, default="not_started")
    last_step_index: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    last_opened_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    self_completed_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    version: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow
    )


class LocalImportLog(Base):
    """Tracks completed controlled localStorage imports for strict idempotency."""

    __tablename__ = "local_import_logs"
    __table_args__ = (
        UniqueConstraint("user_id", "operation_id", name="uq_local_import_user_op"),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid_str)
    user_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    operation_id: Mapped[str] = mapped_column(String(128), nullable=False)
    summary: Mapped[dict[str, Any]] = mapped_column(JSON, nullable=False, default=dict)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=utcnow
    )

