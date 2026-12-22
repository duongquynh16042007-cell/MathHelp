"""Practice submission, grading response, and attempt history schemas."""

from __future__ import annotations

from datetime import datetime
from typing import Any

from pydantic import BaseModel, ConfigDict, Field


class SubmitAttemptRequest(BaseModel):
    """Client submits ONLY user's answer + operation ID.

    Extra fields such as `isCorrect` or `expectedAnswer` are strictly forbidden/rejected
    or ignored at the service boundary — grading always uses server `question_answers`.
    """

    model_config = ConfigDict(extra="forbid")

    operation_id: str = Field(..., min_length=6, max_length=128)
    selected_option_id: str | None = Field(default=None, max_length=16)
    numeric_input: str | None = Field(default=None, max_length=64)
    hint_used: bool = False


class SubmitAttemptResponse(BaseModel):
    attempt_id: str | None = None
    question_id: str
    question_version: int
    persisted: bool
    guest_mode: bool = False
    deduplicated: bool = False
    is_correct: bool
    result_status: str  # correct | wrong | invalid_format | unsupported
    parsed_numeric: float | None = None
    feedback_message: str
    solution_html: str | None = None
    submitted_at: datetime


class AttemptOut(BaseModel):
    id: str
    question_id: str
    question_version: int
    question_snapshot: dict[str, Any]
    submitted_answer: dict[str, Any]
    is_correct: bool
    result_status: str
    hint_used: bool
    source: str
    submitted_at: datetime


class PaginatedAttemptsOut(BaseModel):
    items: list[AttemptOut]
    total: int
    limit: int
    offset: int


class QuestionStatusOut(BaseModel):
    question_id: str
    lesson_id: int
    kind: str
    verified_correct: bool
    verified_attempts: int
    has_unverified_local: bool
    last_attempt_at: datetime | None = None


class PracticeSummaryOut(BaseModel):
    practice_total: int
    practice_verified_solved: int
    quick_check_total: int
    quick_check_verified_solved: int
    total_verified_attempts: int
    unverified_local_count: int
    by_question: dict[str, QuestionStatusOut]
