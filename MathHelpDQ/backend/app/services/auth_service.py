"""Authentication, session lifecycle, email verification, and password reset service."""

from __future__ import annotations

import logging
import re
from datetime import UTC, datetime, timedelta

from fastapi import HTTPException, status
from sqlalchemy import select, update
from sqlalchemy.orm import Session, joinedload

from app.auth.security import generate_opaque_token, hash_password, hash_token, verify_password
from app.config import Settings
from app.database import utcnow
from app.logging_config import log_event
from app.models.user import AuthToken, User, UserProfile, UserSession, UserSettings
from app.schemas.auth import (
    LoginRequest,
    ProfileOut,
    RegisterRequest,
    SettingsOut,
    UserOut,
    normalize_focus_lesson_ids,
)
from app.services.email_service import send_email

logger = logging.getLogger("mathhelp.auth")

# Pre-computed dummy Argon2id hash to prevent user-existence timing leaks on login
_DUMMY_HASH = hash_password("mathhelp-dummy-constant-time-check-only")


def _ensure_utc(dt: datetime) -> datetime:
    if dt.tzinfo is None:
        return dt.replace(tzinfo=UTC)
    return dt


def serialize_user(user: User) -> UserOut:
    prof = user.profile
    sett = user.settings
    return UserOut(
        id=user.id,
        email=user.email,
        username=user.username,
        role=user.role,
        status=user.status,
        email_verified=user.email_verified_at is not None,
        email_verified_at=user.email_verified_at,
        created_at=user.created_at,
        profile=ProfileOut(
            full_name=prof.full_name if prof else user.username,
            avatar=prof.avatar if prof else "coral-stack",
            goal=prof.goal if prof else "Ôn tập chuyên sâu Bài 9, 10, 11, 13",
            focus_lesson_ids=list(prof.focus_lesson_ids) if prof else [9, 10, 11, 13],
            study_track=prof.study_track if prof else "student",
            onboarding_completed=bool(prof.onboarding_completed) if prof else False,
        ),
        settings=SettingsOut(
            theme=sett.theme if sett else "light",
            accent=sett.accent if sett else "coral",
            animations=bool(sett.animations) if sett else True,
            motion3d=bool(sett.motion3d) if sett else True,
            tilt_hover=bool(sett.tilt_hover) if sett else True,
            particles=bool(sett.particles) if sett else True,
            rotation_speed=float(sett.rotation_speed) if sett else 1.0,
            font_scale=sett.font_scale if sett else "md",
            reading_width=sett.reading_width if sett else "standard",
            show_slide_notes=bool(sett.show_slide_notes) if sett else True,
        ),
    )


def _derive_unique_username(db: Session, email: str, requested: str | None) -> str:
    raw = (requested or email.split("@")[0]).strip().lower()
    cleaned = re.sub(r"[^a-z0-9._-]", "", raw)[:48] or "user"
    candidate = cleaned
    suffix = 1
    while db.execute(select(User.id).where(User.username == candidate)).scalar_one_or_none():
        candidate = f"{cleaned[:42]}{suffix}"
        suffix += 1
    return candidate


def _create_session(
    db: Session,
    user: User,
    settings: Settings,
    user_agent: str | None,
    ip_address: str | None,
) -> tuple[str, UserSession]:
    raw_token = generate_opaque_token(32)
    csrf_token = generate_opaque_token(24)
    now = utcnow()
    sess = UserSession(
        user_id=user.id,
        token_hash=hash_token(raw_token),
        csrf_token=csrf_token,
        user_agent=(user_agent or "")[:255] or None,
        ip_address=(ip_address or "")[:64] or None,
        created_at=now,
        last_seen_at=now,
        expires_at=now + timedelta(hours=settings.session_ttl_hours),
    )
    db.add(sess)
    return raw_token, sess


def register_user(
    db: Session,
    payload: RegisterRequest,
    settings: Settings,
    user_agent: str | None = None,
    ip_address: str | None = None,
) -> tuple[User, str, UserSession, bool]:
    email_norm = str(payload.email).strip().lower()
    existing = db.execute(select(User.id).where(User.email == email_norm)).scalar_one_or_none()
    if existing is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail={
                "code": "EMAIL_ALREADY_EXISTS",
                "message": "Email này đã được đăng ký. Vui lòng đăng nhập hoặc dùng email khác.",
            },
        )

    username = _derive_unique_username(db, email_norm, payload.username)
    now = utcnow()
    # SECURITY: Server ALWAYS assigns role='student' on public registration.
    user = User(
        email=email_norm,
        username=username,
        password_hash=hash_password(payload.password),
        role="student",
        status="active",
        email_verified_at=None,
        created_at=now,
        updated_at=now,
    )
    profile = UserProfile(
        user=user,
        full_name=payload.full_name,
        avatar=payload.avatar,
        goal=payload.goal or "Ôn tập chuyên sâu Bài 9, 10, 11, 13",
        focus_lesson_ids=normalize_focus_lesson_ids(payload.focus_lesson_ids),
        study_track=payload.study_track,
        onboarding_completed=payload.onboarding_completed,
        created_at=now,
        updated_at=now,
    )
    user_settings = UserSettings(
        user=user,
        theme=payload.initial_settings.theme if payload.initial_settings and payload.initial_settings.theme else "light",
        accent=payload.initial_settings.accent if payload.initial_settings and payload.initial_settings.accent else "coral",
        updated_at=now,
    )
    db.add(user)
    db.add(profile)
    db.add(user_settings)
    db.flush()

    raw_session_token, session_obj = _create_session(db, user, settings, user_agent, ip_address)

    # Create one-time email verification token
    raw_verify_token = generate_opaque_token(32)
    verify_tok = AuthToken(
        user_id=user.id,
        purpose="email_verify",
        token_hash=hash_token(raw_verify_token),
        created_at=now,
        expires_at=now + timedelta(hours=settings.email_verify_ttl_hours),
    )
    db.add(verify_tok)
    db.commit()

    # Dispatch verification email honestly (account registration still succeeds even if SMTP is offline in dev)
    verify_url = f"{settings.public_base_url.rstrip('/')}/settings.html?verify_token={raw_verify_token}#account"
    dispatch = send_email(
        settings=settings,
        to_email=user.email,
        subject="[MathHelp] Xác minh địa chỉ email tài khoản",
        text_body=(
            f"Xin chào {profile.full_name},\n\n"
            f"Vui lòng xác minh địa chỉ email của bạn tại liên kết sau (hết hạn sau {settings.email_verify_ttl_hours} giờ):\n"
            f"{verify_url}\n\n"
            f"Nếu bạn không thực hiện đăng ký này, hãy bỏ qua email."
        ),
        purpose="email_verify",
        meta={"verify_token": raw_verify_token},
    )

    loaded = db.execute(
        select(User)
        .options(joinedload(User.profile), joinedload(User.settings))
        .where(User.id == user.id)
    ).scalar_one()
    log_event(logger, logging.INFO, "user_registered", user_id=loaded.id, email_sent=dispatch.sent)
    return loaded, raw_session_token, session_obj, dispatch.sent


def login_user(
    db: Session,
    payload: LoginRequest,
    settings: Settings,
    user_agent: str | None = None,
    ip_address: str | None = None,
) -> tuple[User, str, UserSession]:
    ident = payload.identifier.strip().lower()
    stmt = (
        select(User)
        .options(joinedload(User.profile), joinedload(User.settings))
        .where((User.email == ident) | (User.username == ident))
    )
    user = db.execute(stmt).scalar_one_or_none()
    if user is None or user.status != "active":
        verify_password(payload.password, _DUMMY_HASH)
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail={
                "code": "INVALID_CREDENTIALS",
                "message": "Email/tên đăng nhập hoặc mật khẩu không chính xác.",
            },
        )

    valid, updated_hash = verify_password(payload.password, user.password_hash)
    if not valid:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail={
                "code": "INVALID_CREDENTIALS",
                "message": "Email/tên đăng nhập hoặc mật khẩu không chính xác.",
            },
        )

    if updated_hash:
        user.password_hash = updated_hash
        user.updated_at = utcnow()

    raw_token, session_obj = _create_session(db, user, settings, user_agent, ip_address)
    db.commit()
    log_event(logger, logging.INFO, "user_logged_in", user_id=user.id)
    return user, raw_token, session_obj


def logout_session(db: Session, session_obj: UserSession) -> None:
    session_obj.revoked_at = utcnow()
    db.commit()
    log_event(logger, logging.INFO, "user_logged_out", user_id=session_obj.user_id)


def verify_email_token(db: Session, raw_token: str) -> User:
    digest = hash_token(raw_token.strip())
    tok = db.execute(
        select(AuthToken).where(
            AuthToken.token_hash == digest,
            AuthToken.purpose == "email_verify",
        )
    ).scalar_one_or_none()

    now = utcnow()
    if tok is None or tok.used_at is not None or _ensure_utc(tok.expires_at) <= now:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={
                "code": "TOKEN_INVALID_OR_EXPIRED",
                "message": "Liên kết xác minh email không hợp lệ, đã sử dụng hoặc đã hết hạn.",
            },
        )

    user = db.execute(
        select(User)
        .options(joinedload(User.profile), joinedload(User.settings))
        .where(User.id == tok.user_id)
    ).scalar_one_or_none()
    if user is None or user.status != "active":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={"code": "TOKEN_INVALID_OR_EXPIRED", "message": "Tài khoản không còn hoạt động."},
        )

    tok.used_at = now
    user.email_verified_at = now
    user.updated_at = now
    db.commit()
    log_event(logger, logging.INFO, "email_verified", user_id=user.id)
    return user


def resend_verification_email(db: Session, user: User, settings: Settings) -> bool:
    if user.email_verified_at is not None:
        return False
    now = utcnow()
    # Invalidate older unused verify tokens
    db.execute(
        update(AuthToken)
        .where(
            AuthToken.user_id == user.id,
            AuthToken.purpose == "email_verify",
            AuthToken.used_at.is_(None),
        )
        .values(used_at=now)
    )
    raw_token = generate_opaque_token(32)
    db.add(
        AuthToken(
            user_id=user.id,
            purpose="email_verify",
            token_hash=hash_token(raw_token),
            created_at=now,
            expires_at=now + timedelta(hours=settings.email_verify_ttl_hours),
        )
    )
    db.commit()

    verify_url = f"{settings.public_base_url.rstrip('/')}/settings.html?verify_token={raw_token}#account"
    dispatch = send_email(
        settings=settings,
        to_email=user.email,
        subject="[MathHelp] Xác minh địa chỉ email tài khoản",
        text_body=(
            f"Xin chào {user.profile.full_name if user.profile else user.username},\n\n"
            f"Liên kết xác minh email mới (hết hạn sau {settings.email_verify_ttl_hours} giờ):\n"
            f"{verify_url}\n"
        ),
        purpose="email_verify",
        meta={"verify_token": raw_token},
    )
    if not dispatch.sent:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail={
                "code": "EMAIL_DELIVERY_FAILED",
                "message": "Không thể gửi email xác minh lúc này. Vui lòng thử lại sau hoặc kiểm tra cấu hình dịch vụ email.",
            },
        )
    return True


def request_password_reset(db: Session, email: str, settings: Settings) -> None:
    """Create a one-time reset token if account exists and send email.

    - Never reveals whether the email exists in the response.
    - Report delivery failures internally without revealing whether the account exists.
    - Never returns reset tokens in HTTP response.
    """
    email_norm = email.strip().lower()
    user = db.execute(
        select(User).options(joinedload(User.profile)).where(User.email == email_norm, User.status == "active")
    ).scalar_one_or_none()
    if user is None:
        # Do not leak account existence
        return

    now = utcnow()
    db.execute(
        update(AuthToken)
        .where(
            AuthToken.user_id == user.id,
            AuthToken.purpose == "password_reset",
            AuthToken.used_at.is_(None),
        )
        .values(used_at=now)
    )
    raw_token = generate_opaque_token(32)
    db.add(
        AuthToken(
            user_id=user.id,
            purpose="password_reset",
            token_hash=hash_token(raw_token),
            created_at=now,
            expires_at=now + timedelta(minutes=settings.password_reset_ttl_minutes),
        )
    )
    db.commit()

    reset_url = f"{settings.public_base_url.rstrip('/')}/login.html?reset_token={raw_token}"
    dispatch = send_email(
        settings=settings,
        to_email=user.email,
        subject="[MathHelp] Yêu cầu đặt lại mật khẩu",
        text_body=(
            f"Xin chào {user.profile.full_name if user.profile else user.username},\n\n"
            f"Bạn hoặc ai đó đã yêu cầu đặt lại mật khẩu MathHelp.\n"
            f"Liên kết đặt lại (chỉ dùng 1 lần, hết hạn sau {settings.password_reset_ttl_minutes} phút):\n"
            f"{reset_url}\n\n"
            f"Nếu không phải bạn yêu cầu, hãy bỏ qua email này."
        ),
        purpose="password_reset",
        meta={"reset_token": raw_token},
    )
    if not dispatch.sent:
        log_event(logger, logging.ERROR, "password_reset_delivery_failed")
        return
    log_event(logger, logging.INFO, "password_reset_requested", user_id=user.id)


def confirm_password_reset(db: Session, raw_token: str, new_password: str) -> None:
    digest = hash_token(raw_token.strip())
    tok = db.execute(
        select(AuthToken).where(
            AuthToken.token_hash == digest,
            AuthToken.purpose == "password_reset",
        )
    ).scalar_one_or_none()
    now = utcnow()
    if tok is None or tok.used_at is not None or _ensure_utc(tok.expires_at) <= now:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={
                "code": "RESET_TOKEN_INVALID",
                "message": "Mã đặt lại mật khẩu không hợp lệ, đã được sử dụng hoặc đã hết hạn.",
            },
        )

    user = db.execute(select(User).where(User.id == tok.user_id, User.status == "active")).scalar_one_or_none()
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={"code": "RESET_TOKEN_INVALID", "message": "Tài khoản không khả dụng."},
        )

    tok.used_at = now
    user.password_hash = hash_password(new_password)
    user.updated_at = now
    # Revoke ALL active sessions upon password reset
    db.execute(
        update(UserSession)
        .where(UserSession.user_id == user.id, UserSession.revoked_at.is_(None))
        .values(revoked_at=now)
    )
    db.commit()
    log_event(logger, logging.INFO, "password_reset_completed", user_id=user.id)
