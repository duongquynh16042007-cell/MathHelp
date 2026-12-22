"""User profile, settings, password change, and self-service account deletion."""

from __future__ import annotations

import logging

from fastapi import HTTPException, status
from sqlalchemy import select, update
from sqlalchemy.orm import Session, joinedload

from app.auth.security import hash_password, verify_password
from app.config import Settings
from app.database import utcnow
from app.logging_config import log_event
from app.models.user import User, UserSession
from app.schemas.auth import ProfileOut, SettingsOut
from app.schemas.profile import ChangePasswordRequest, ProfileUpdateRequest, SettingsUpdateRequest

logger = logging.getLogger("mathhelp.profile")


def get_profile(user: User) -> ProfileOut:
    prof = user.profile
    return ProfileOut(
        full_name=prof.full_name,
        avatar=prof.avatar,
        goal=prof.goal,
        focus_lesson_ids=list(prof.focus_lesson_ids),
        study_track=prof.study_track,
        onboarding_completed=bool(prof.onboarding_completed),
    )


def update_profile(db: Session, user: User, payload: ProfileUpdateRequest) -> ProfileOut:
    prof = user.profile
    if payload.full_name is not None:
        prof.full_name = payload.full_name
    if payload.avatar is not None:
        prof.avatar = payload.avatar
    if payload.goal is not None:
        prof.goal = payload.goal
    if payload.focus_lesson_ids is not None:
        prof.focus_lesson_ids = payload.focus_lesson_ids
    if payload.study_track is not None:
        prof.study_track = payload.study_track
    if payload.onboarding_completed is not None:
        prof.onboarding_completed = payload.onboarding_completed
    prof.updated_at = utcnow()
    db.commit()
    db.refresh(prof)
    return get_profile(user)


def get_user_settings(user: User) -> SettingsOut:
    s = user.settings
    return SettingsOut(
        theme=s.theme,
        accent=s.accent,
        animations=bool(s.animations),
        motion3d=bool(s.motion3d),
        tilt_hover=bool(s.tilt_hover),
        particles=bool(s.particles),
        rotation_speed=float(s.rotation_speed),
        font_scale=s.font_scale,
        reading_width=s.reading_width,
        show_slide_notes=bool(s.show_slide_notes),
    )


def update_user_settings(db: Session, user: User, payload: SettingsUpdateRequest) -> SettingsOut:
    s = user.settings
    data = payload.model_dump(exclude_none=True)
    for field_name, val in data.items():
        setattr(s, field_name, val)
    s.updated_at = utcnow()
    db.commit()
    db.refresh(s)
    return get_user_settings(user)


def change_password(
    db: Session,
    user: User,
    current_session: UserSession,
    payload: ChangePasswordRequest,
    settings: Settings,
) -> None:
    if settings.require_verified_email_for_sensitive and user.email_verified_at is None:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={
                "code": "EMAIL_VERIFICATION_REQUIRED",
                "message": "Vui lòng xác minh địa chỉ email trước khi đổi mật khẩu.",
            },
        )
    valid, _ = verify_password(payload.current_password, user.password_hash)
    if not valid:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={
                "code": "CURRENT_PASSWORD_INCORRECT",
                "message": "Mật khẩu hiện tại không đúng.",
            },
        )
    if payload.current_password == payload.new_password:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={
                "code": "PASSWORD_UNCHANGED",
                "message": "Mật khẩu mới phải khác mật khẩu hiện tại.",
            },
        )

    now = utcnow()
    user.password_hash = hash_password(payload.new_password)
    user.updated_at = now
    # Revoke all OTHER sessions so stolen sessions cannot persist
    db.execute(
        update(UserSession)
        .where(
            UserSession.user_id == user.id,
            UserSession.id != current_session.id,
            UserSession.revoked_at.is_(None),
        )
        .values(revoked_at=now)
    )
    db.commit()
    log_event(logger, logging.INFO, "password_changed", user_id=user.id)


def delete_account(db: Session, user: User, current_password: str) -> None:
    valid, _ = verify_password(current_password, user.password_hash)
    if not valid:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={
                "code": "CURRENT_PASSWORD_INCORRECT",
                "message": "Mật khẩu xác nhận không đúng.",
            },
        )
    uid = user.id
    # Reload attached instance and cascade delete user-owned data (feedback.user_id -> NULL)
    db_user = db.execute(select(User).options(joinedload(User.profile)).where(User.id == uid)).scalar_one()
    db.delete(db_user)
    db.commit()
    log_event(logger, logging.INFO, "account_deleted", user_id=uid)
