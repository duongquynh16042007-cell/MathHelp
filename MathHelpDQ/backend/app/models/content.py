"""Chapters, lessons, public questions, and segregated internal question answers."""

from __future__ import annotations

from datetime import datetime
from typing import Any

from sqlalchemy import (
    JSON,
    Boolean,
    CheckConstraint,
    DateTime,
    Float,
    ForeignKey,
    Index,
    Integer,
    String,
    Text,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base, utcnow


class Chapter(Base):
    __tablename__ = "chapters"
    __table_args__ = (CheckConstraint("sort_order >= 1", name="ck_chapters_sort_order"),)

    id: Mapped[str] = mapped_column(String(16), primary_key=True)  # ch1..ch4
    num_label: Mapped[str] = mapped_column(String(8), nullable=False)  # 01..04
    label: Mapped[str] = mapped_column(String(40), nullable=False)  # Chương 1..4
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    sort_order: Mapped[int] = mapped_column(Integer, nullable=False, unique=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow
    )

    lessons: Mapped[list[Lesson]] = relationship(back_populates="chapter", order_by="Lesson.sort_order")


class Lesson(Base):
    __tablename__ = "lessons"
    __table_args__ = (
        CheckConstraint("id >= 1", name="ck_lessons_id_positive"),
        CheckConstraint("version >= 1", name="ck_lessons_version_positive"),
        Index("ix_lessons_chapter_sort", "chapter_id", "sort_order"),
    )

    # Preserve exact MathHelp1 numeric lesson IDs 1..13
    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=False)
    chapter_id: Mapped[str] = mapped_column(
        String(16), ForeignKey("chapters.id", ondelete="RESTRICT"), nullable=False
    )
    code: Mapped[str] = mapped_column(String(32), nullable=False)  # Bài 1 .. Bài 13
    title: Mapped[str] = mapped_column(String(240), nullable=False)
    short_title: Mapped[str] = mapped_column(String(120), nullable=False)
    is_core: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    group_label: Mapped[str] = mapped_column(String(120), nullable=False, default="")
    source_note: Mapped[str] = mapped_column(String(240), nullable=False, default="")
    summary: Mapped[str] = mapped_column(Text, nullable=False, default="")
    keywords: Mapped[list[str]] = mapped_column(JSON, nullable=False, default=list)
    objectives: Mapped[list[str]] = mapped_column(JSON, nullable=False, default=list)
    sections: Mapped[list[dict[str, Any]]] = mapped_column(JSON, nullable=False, default=list)
    examples: Mapped[list[dict[str, Any]]] = mapped_column(JSON, nullable=False, default=list)
    cautions: Mapped[list[dict[str, Any]]] = mapped_column(JSON, nullable=False, default=list)
    mistakes: Mapped[list[str]] = mapped_column(JSON, nullable=False, default=list)
    related_tools: Mapped[list[dict[str, Any]]] = mapped_column(JSON, nullable=False, default=list)
    sort_order: Mapped[int] = mapped_column(Integer, nullable=False, unique=True)
    version: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    is_published: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    admin_modified: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow
    )

    chapter: Mapped[Chapter] = relationship(back_populates="lessons")
    questions: Mapped[list[Question]] = relationship(back_populates="lesson")


class Question(Base):
    """Public question representation — contains ZERO answer keys."""

    __tablename__ = "questions"
    __table_args__ = (
        CheckConstraint("kind IN ('quick_check', 'practice')", name="ck_questions_kind"),
        CheckConstraint("answer_type IN ('mcq', 'numeric')", name="ck_questions_answer_type"),
        CheckConstraint("version >= 1", name="ck_questions_version_positive"),
        Index("ix_questions_lesson_kind", "lesson_id", "kind", "sort_order"),
    )

    id: Mapped[str] = mapped_column(String(32), primary_key=True)  # qc-1..qc-13, q9-1..q13-4
    lesson_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("lessons.id", ondelete="RESTRICT"), nullable=False
    )
    kind: Mapped[str] = mapped_column(String(20), nullable=False)  # quick_check | practice
    answer_type: Mapped[str] = mapped_column(String(16), nullable=False)  # mcq | numeric
    title: Mapped[str] = mapped_column(String(240), nullable=False)
    question_html: Mapped[str] = mapped_column(Text, nullable=False)
    # Public options ONLY: [{"id": "a", "text": "..."}] — NEVER contains `correct`
    options: Mapped[list[dict[str, str]]] = mapped_column(JSON, nullable=False, default=list)
    unit_hint: Mapped[str | None] = mapped_column(String(120), nullable=True)
    sort_order: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    version: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    is_published: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    admin_modified: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow
    )

    lesson: Mapped[Lesson] = relationship(back_populates="questions")
    answer_key: Mapped[QuestionAnswer] = relationship(
        back_populates="question", uselist=False, cascade="all, delete-orphan"
    )


class QuestionAnswer(Base):
    """Internal server-only answer key, tolerance, hint, and solution."""

    __tablename__ = "question_answers"
    __table_args__ = (
        CheckConstraint(
            "solution_policy IN ('after_attempt', 'after_correct', 'never')",
            name="ck_question_answers_solution_policy",
        ),
    )

    question_id: Mapped[str] = mapped_column(
        String(32), ForeignKey("questions.id", ondelete="CASCADE"), primary_key=True
    )
    correct_option_id: Mapped[str | None] = mapped_column(String(16), nullable=True)
    numeric_answer: Mapped[float | None] = mapped_column(Float, nullable=True)
    abs_tolerance: Mapped[float] = mapped_column(Float, nullable=False, default=1e-3)
    rel_tolerance: Mapped[float] = mapped_column(Float, nullable=False, default=1e-6)
    grading_rules: Mapped[dict[str, Any]] = mapped_column(JSON, nullable=False, default=dict)
    hint: Mapped[str] = mapped_column(Text, nullable=False, default="")
    solution_html: Mapped[str] = mapped_column(Text, nullable=False, default="")
    solution_policy: Mapped[str] = mapped_column(
        String(20), nullable=False, default="after_attempt"
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow
    )

    question: Mapped[Question] = relationship(back_populates="answer_key")
