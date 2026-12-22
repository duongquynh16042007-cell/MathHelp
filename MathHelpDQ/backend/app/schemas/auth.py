"""Auth, registration, login, verification, and password reset schemas."""

from __future__ import annotations

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator

VALID_AVATARS = {
    "coral-stack",
    "cyan-prism",
    "ink-matrix",
    "emerald-vec",
    "amber-sigma",
    "violet-lambda",
}

VALID_LESSON_IDS = set(range(1, 14))


def normalize_focus_lesson_ids(values: list[int] | None) -> list[int]:
    if not values:
        return [9, 10, 11, 13]
    seen: list[int] = []
    for v in values:
        iv = int(v)
        if iv in VALID_LESSON_IDS and iv not in seen:
            seen.append(iv)
    return seen or [9, 10, 11, 13]


class InitialSettingsInput(BaseModel):
    model_config = ConfigDict(extra="forbid")

    theme: Literal["light", "dark", "system"] | None = None
    accent: Literal["coral", "blue", "cyan", "violet", "emerald"] | None = None


class RegisterRequest(BaseModel):
    """Unified registration schema shared by register.html and create-account.html.

    NOTE: Any client-submitted privilege field is ignored/rejected; server ALWAYS sets role='student'.
    `study_track` only records UI preference (student vs instructor_preview), NEVER authorization.
    """

    model_config = ConfigDict(extra="ignore")

    full_name: str = Field(..., min_length=2, max_length=120)
    email: EmailStr
    password: str = Field(..., min_length=8, max_length=128)
    username: str | None = Field(default=None, min_length=2, max_length=64)
    avatar: str = Field(default="coral-stack", max_length=40)
    goal: str = Field(default="Ôn tập chuyên sâu Bài 9, 10, 11, 13", max_length=240)
    focus_lesson_ids: list[int] | None = Field(default=None, max_length=13)
    study_track: Literal["student", "instructor_preview"] = "student"
    onboarding_completed: bool = False
    initial_settings: InitialSettingsInput | None = None

    @field_validator("full_name", "goal")
    @classmethod
    def strip_text(cls, v: str) -> str:
        return v.strip()

    @field_validator("avatar")
    @classmethod
    def check_avatar(cls, v: str) -> str:
        return v if v in VALID_AVATARS else "coral-stack"

    @field_validator("focus_lesson_ids")
    @classmethod
    def check_focus_lessons(cls, v: list[int] | None) -> list[int] | None:
        if v is None:
            return None
        return normalize_focus_lesson_ids(v)


class LoginRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    identifier: str = Field(..., min_length=2, max_length=254)
    password: str = Field(..., min_length=1, max_length=128)


class ForgotPasswordRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    email: EmailStr


class ResetPasswordRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    token: str = Field(..., min_length=16, max_length=256)
    new_password: str = Field(..., min_length=8, max_length=128)


class VerifyEmailRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    token: str = Field(..., min_length=16, max_length=256)


class ProfileOut(BaseModel):
    full_name: str
    avatar: str
    goal: str
    focus_lesson_ids: list[int]
    study_track: str
    onboarding_completed: bool


class SettingsOut(BaseModel):
    theme: str
    accent: str
    animations: bool
    motion3d: bool
    tilt_hover: bool
    particles: bool
    rotation_speed: float
    font_scale: str
    reading_width: str
    show_slide_notes: bool


class UserOut(BaseModel):
    id: str
    email: str
    username: str
    role: str
    status: str
    email_verified: bool
    email_verified_at: datetime | None
    created_at: datetime
    profile: ProfileOut
    settings: SettingsOut


class AuthSessionResponse(BaseModel):
    user: UserOut
    csrf_token: str
    email_verification_sent: bool | None = None
    message: str | None = None


class MessageResponse(BaseModel):
    ok: bool = True
    message: str
    email_dispatched: bool | None = None
