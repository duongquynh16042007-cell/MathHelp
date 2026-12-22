"""Public content schemas (chapters, lessons, questions — zero answer key exposure)."""

from __future__ import annotations

from datetime import datetime
from typing import Any

from pydantic import BaseModel


class ChapterOut(BaseModel):
    id: str
    num_label: str
    label: str
    title: str
    sort_order: int
    lesson_ids: list[int]


class PublicQuestionOption(BaseModel):
    """Strictly excludes any `correct` flag."""

    id: str
    text: str


class PublicQuestionOut(BaseModel):
    id: str
    lesson_id: int
    kind: str  # quick_check | practice
    answer_type: str  # mcq | numeric
    title: str
    question_html: str
    options: list[PublicQuestionOption]
    unit_hint: str | None = None
    version: int
    has_hint: bool = True


class QuestionHintOut(BaseModel):
    question_id: str
    hint: str


class LessonSummaryOut(BaseModel):
    id: int
    chapter_id: str
    code: str
    title: str
    short_title: str
    is_core: bool
    group_label: str
    source_note: str
    summary: str
    keywords: list[str]
    related_tools: list[dict[str, Any]]
    sort_order: int
    version: int


class LessonDetailOut(LessonSummaryOut):
    objectives: list[str]
    sections: list[dict[str, Any]]
    examples: list[dict[str, Any]]
    cautions: list[dict[str, Any]]
    mistakes: list[str]
    quick_check: PublicQuestionOut | None = None
    updated_at: datetime


class PaginatedLessonsOut(BaseModel):
    items: list[LessonSummaryOut]
    total: int
    limit: int
    offset: int


class PaginatedQuestionsOut(BaseModel):
    items: list[PublicQuestionOut]
    total: int
    limit: int
    offset: int
