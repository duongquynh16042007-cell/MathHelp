"""Profile, settings, change-password, and local data import/export schemas."""

from __future__ import annotations

from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.schemas.auth import VALID_AVATARS, normalize_focus_lesson_ids


class ProfileUpdateRequest(BaseModel):
    """Profile update — intentionally forbids `role` so users cannot self-escalate."""

    model_config = ConfigDict(extra="forbid")

    full_name: str | None = Field(default=None, min_length=2, max_length=120)
    avatar: str | None = Field(default=None, max_length=40)
    goal: str | None = Field(default=None, min_length=1, max_length=240)
    focus_lesson_ids: list[int] | None = Field(default=None, max_length=13)
    study_track: Literal["student", "instructor_preview"] | None = None
    onboarding_completed: bool | None = None

    @field_validator("full_name", "goal")
    @classmethod
    def strip_opt(cls, v: str | None) -> str | None:
        return v.strip() if v is not None else None

    @field_validator("avatar")
    @classmethod
    def check_avatar(cls, v: str | None) -> str | None:
        if v is None:
            return None
        if v not in VALID_AVATARS:
            raise ValueError("Avatar preset không hợp lệ.")
        return v

    @field_validator("focus_lesson_ids")
    @classmethod
    def check_lessons(cls, v: list[int] | None) -> list[int] | None:
        if v is None:
            return None
        return normalize_focus_lesson_ids(v)


class ChangePasswordRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    current_password: str = Field(..., min_length=1, max_length=128)
    new_password: str = Field(..., min_length=8, max_length=128)


class SettingsUpdateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    theme: Literal["light", "dark", "system"] | None = None
    accent: Literal["coral", "blue", "cyan", "violet", "emerald"] | None = None
    animations: bool | None = None
    motion3d: bool | None = None
    tilt_hover: bool | None = None
    particles: bool | None = None
    rotation_speed: float | None = Field(default=None, ge=0.2, le=2.4)
    font_scale: Literal["sm", "md", "lg"] | None = None
    reading_width: Literal["compact", "standard", "wide"] | None = None
    show_slide_notes: bool | None = None


class LocalImportRequest(BaseModel):
    """Controlled import of legacy localStorage (`mathhelp_demo_state_v1`) data.

    - Never accepts passwords, hashes, tokens, or role elevations.
    - Imported quiz history is stored strictly as `source='local_import_unverified'`
      and NEVER counted as server-verified scores.
    """

    model_config = ConfigDict(extra="forbid")

    operation_id: str = Field(..., min_length=8, max_length=128)
    import_settings: bool = True
    import_reading_progress: bool = True
    import_unverified_quiz_history: bool = False
    settings: dict[str, Any] | None = None
    lesson_status: dict[str, str] | None = None
    last_lesson_id: int | None = Field(default=None, ge=1, le=13)
    focus_chapters_legacy: list[int] | None = Field(default=None, max_length=13)
    quiz_results: dict[str, Any] | None = None


class LocalImportResponse(BaseModel):
    ok: bool = True
    operation_id: str
    already_processed: bool = False
    settings_imported: bool = False
    lessons_imported: int = 0
    unverified_quiz_records_imported: int = 0
    ignored_fields: list[str] = Field(default_factory=list)
    message: str


class DeleteAccountRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    current_password: str = Field(..., min_length=1, max_length=128)
    confirm_text: Literal["DELETE"] = "DELETE"
