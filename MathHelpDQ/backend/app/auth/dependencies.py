"""FastAPI auth dependencies, session lookup, RBAC guards, and CSRF enforcement."""

from __future__ import annotations

from dataclasses import dataclass
from datetime import UTC, datetime

from fastapi import Depends, HTTPException, Request, Response, status
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.auth.security import constant_time_equals, hash_token
from app.config import Settings, get_settings
from app.database import get_db, utcnow
from app.models.user import User, UserSession


@dataclass
class AuthContext:
    user: User
    session: UserSession


def _ensure_utc(dt: datetime) -> datetime:
    if dt.tzinfo is None:
        return dt.replace(tzinfo=UTC)
    return dt


def set_auth_cookies(
    response: Response,
    raw_session_token: str,
    csrf_token: str,
    settings: Settings,
) -> None:
    max_age = settings.session_ttl_hours * 3600
    response.set_cookie(
        key=settings.session_cookie_name,
        value=raw_session_token,
        httponly=True,
        secure=settings.cookie_secure,
        samesite=settings.session_cookie_samesite,
        max_age=max_age,
        path="/",
        domain=settings.session_cookie_domain,
    )
    # Non-HttpOnly double-submit CSRF cookie readable by same-origin JS to send via X-CSRF-Token
    response.set_cookie(
        key=settings.csrf_cookie_name,
        value=csrf_token,
        httponly=False,
        secure=settings.cookie_secure,
        samesite=settings.session_cookie_samesite,
        max_age=max_age,
        path="/",
        domain=settings.session_cookie_domain,
    )


def clear_auth_cookies(response: Response, settings: Settings) -> None:
    response.delete_cookie(
        key=settings.session_cookie_name,
        path="/",
        domain=settings.session_cookie_domain,
    )
    response.delete_cookie(
        key=settings.csrf_cookie_name,
        path="/",
        domain=settings.session_cookie_domain,
    )


def get_optional_auth_context(
    request: Request,
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> AuthContext | None:
    raw_token = request.cookies.get(settings.session_cookie_name)
    if not raw_token:
        return None
    token_digest = hash_token(raw_token)
    stmt = (
        select(UserSession)
        .options(
            joinedload(UserSession.user).joinedload(User.profile),
            joinedload(UserSession.user).joinedload(User.settings),
        )
        .where(UserSession.token_hash == token_digest)
    )
    sess = db.execute(stmt).scalar_one_or_none()
    if sess is None or sess.revoked_at is not None:
        return None

    now = utcnow()
    if _ensure_utc(sess.expires_at) <= now:
        return None
    if sess.user is None or sess.user.status != "active":
        return None

    # Update last_seen_at softly without failing read requests
    if (now - _ensure_utc(sess.last_seen_at)).total_seconds() > 300:
        sess.last_seen_at = now
        db.commit()

    return AuthContext(user=sess.user, session=sess)


def require_auth(ctx: AuthContext | None = Depends(get_optional_auth_context)) -> AuthContext:
    if ctx is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail={
                "code": "AUTH_REQUIRED",
                "message": "Phiên đăng nhập không tồn tại hoặc đã hết hạn. Vui lòng đăng nhập lại.",
            },
        )
    return ctx


def require_csrf(
    request: Request,
    ctx: AuthContext = Depends(require_auth),
    settings: Settings = Depends(get_settings),
) -> AuthContext:
    """Enforce synchronizer + double-submit CSRF token for cookie-authenticated writes."""
    if request.method in ("GET", "HEAD", "OPTIONS"):
        return ctx
    header_token = request.headers.get("X-CSRF-Token")
    cookie_token = request.cookies.get(settings.csrf_cookie_name)
    if not (
        constant_time_equals(header_token, ctx.session.csrf_token)
        and constant_time_equals(cookie_token, ctx.session.csrf_token)
    ):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={
                "code": "CSRF_INVALID",
                "message": "Thiếu hoặc sai mã bảo vệ CSRF. Vui lòng tải lại trang và thử lại.",
            },
        )
    return ctx


def require_csrf_if_authenticated(
    request: Request,
    ctx: AuthContext | None = Depends(get_optional_auth_context),
    settings: Settings = Depends(get_settings),
) -> AuthContext | None:
    """For routes callable by both Guests and authenticated users (e.g., feedback, practice check)."""
    if ctx is None or request.method in ("GET", "HEAD", "OPTIONS"):
        return ctx
    header_token = request.headers.get("X-CSRF-Token")
    cookie_token = request.cookies.get(settings.csrf_cookie_name)
    if not (
        constant_time_equals(header_token, ctx.session.csrf_token)
        and constant_time_equals(cookie_token, ctx.session.csrf_token)
    ):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={
                "code": "CSRF_INVALID",
                "message": "Thiếu hoặc sai mã bảo vệ CSRF.",
            },
        )
    return ctx


def require_admin(ctx: AuthContext = Depends(require_auth)) -> AuthContext:
    if ctx.user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={
                "code": "FORBIDDEN_ADMIN_ONLY",
                "message": "Bạn không có quyền quản trị để thực hiện thao tác này.",
            },
        )
    return ctx


def require_admin_csrf(ctx: AuthContext = Depends(require_csrf)) -> AuthContext:
    if ctx.user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={
                "code": "FORBIDDEN_ADMIN_ONLY",
                "message": "Bạn không có quyền quản trị để thực hiện thao tác này.",
            },
        )
    return ctx
