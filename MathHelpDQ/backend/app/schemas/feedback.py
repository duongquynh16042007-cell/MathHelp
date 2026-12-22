"""Feedback submission and admin moderation schemas."""

from __future__ import annotations

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator


class FeedbackCreateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    display_name: str = Field(..., min_length=1, max_length=120)
    consent_public_name: bool = False
    topic: str = Field(..., min_length=2, max_length=120)
    message: str = Field(..., min_length=8, max_length=2000)

    @field_validator("display_name", "topic", "message")
    @classmethod
    def clean_text(cls, v: str) -> str:
        s = v.strip()
        if not s:
            raise ValueError("Trường này không được để trống.")
        return s


class FeedbackOut(BaseModel):
    id: str
    user_id: str | None
    display_name: str
    consent_public_name: bool
    topic: str
    message: str
    status: str
    admin_note: str | None = None
    created_at: datetime
    updated_at: datetime


class FeedbackAdminUpdateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    status: Literal["new", "reviewed", "resolved", "dismissed"] | None = None
    admin_note: str | None = Field(default=None, max_length=1000)


class PaginatedFeedbackOut(BaseModel):
    items: list[FeedbackOut]
    total: int
    limit: int
    offset: int
