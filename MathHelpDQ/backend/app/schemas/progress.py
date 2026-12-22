"""Lesson progress and dashboard summary schemas."""

from __future__ import annotations

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


class LessonProgressUpdateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    reading_status: Literal["not_started", "in_progress", "completed"] | None = None
    last_step_index: int | None = Field(default=None, ge=0, le=50)
    expected_version: int | None = Field(default=None, ge=1)
    touch_only: bool = False


class LessonProgressOut(BaseModel):
    lesson_id: int
    reading_status: str
    last_step_index: int
    last_opened_at: datetime | None
    self_completed_at: datetime | None
    version: int
    updated_at: datetime


class ProgressListResponse(BaseModel):
    items: list[LessonProgressOut]
    last_lesson_id: int


class DashboardResponse(BaseModel):
    total_lessons: int
    reading_completed: int
    reading_in_progress: int
    reading_pct: int
    core_total: int
    core_reading_completed: int
    practice_total: int
    practice_verified_solved: int
    quick_check_total: int
    quick_check_verified_solved: int
    unverified_local_quiz_count: int
    last_lesson_id: int
    focus_lesson_ids: list[int]
    lesson_statuses: dict[str, str]
    verified_question_ids: list[str]
