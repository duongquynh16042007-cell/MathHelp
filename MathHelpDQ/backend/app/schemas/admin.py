"""Admin content management & audit log schemas."""

from __future__ import annotations

from datetime import datetime
from typing import Any

from pydantic import BaseModel, ConfigDict, Field


class AdminLessonUpdateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    title: str | None = Field(default=None, min_length=2, max_length=240)
    short_title: str | None = Field(default=None, min_length=2, max_length=120)
    summary: str | None = Field(default=None, max_length=2000)
    is_published: bool | None = None
    sections: list[dict[str, Any]] | None = None
    cautions: list[dict[str, Any]] | None = None


class AdminQuestionUpdateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    title: str | None = Field(default=None, min_length=2, max_length=240)
    question_html: str | None = Field(default=None, min_length=4, max_length=4000)
    is_published: bool | None = None
    hint: str | None = Field(default=None, max_length=2000)
    solution_html: str | None = Field(default=None, max_length=4000)


class AuditLogOut(BaseModel):
    id: str
    actor_user_id: str | None
    action: str
    target_type: str
    target_id: str
    details: dict[str, Any]
    created_at: datetime


class PaginatedAuditLogsOut(BaseModel):
    items: list[AuditLogOut]
    total: int
    limit: int
    offset: int
