"""Authentication endpoints (register, login, logout, me, verify-email, forgot/reset password)."""

from __future__ import annotations

from fastapi import APIRouter, Depends, Request, Response, status
from sqlalchemy.orm import Session

from app.auth.dependencies import (
    AuthContext,
    clear_auth_cookies,
    require_auth,
    require_csrf,
    set_auth_cookies,
)
from app.config import Settings, get_settings
from app.database import get_db
from app.middleware.security import enforce_rate_limit
from app.schemas.auth import (
    AuthSessionResponse,
    ForgotPasswordRequest,
    LoginRequest,
    MessageResponse,
    RegisterRequest,
    ResetPasswordRequest,
    VerifyEmailRequest,
)
from app.services import auth_service

router = APIRouter(prefix="/auth", tags=["Auth"])


def _client_ip(request: Request) -> str | None:
    fwd = request.headers.get("X-Forwarded-For")
    if fwd:
        return fwd.split(",")[0].strip()
    return request.client.host if request.client else None


@router.post("/register", response_model=AuthSessionResponse, status_code=status.HTTP_201_CREATED)
def register(
    payload: RegisterRequest,
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> AuthSessionResponse:
    enforce_rate_limit(request, "auth_register", settings.rate_limit_auth_per_minute, settings)
    user, raw_token, session_obj, email_sent = auth_service.register_user(
        db=db,
        payload=payload,
        settings=settings,
        user_agent=request.headers.get("User-Agent"),
        ip_address=_client_ip(request),
    )
    set_auth_cookies(response, raw_token, session_obj.csrf_token, settings)
    msg = (
        "Đăng ký thành công. Email xác minh đã được gửi."
        if email_sent
        else "Đăng ký thành công. Hiện chưa thể gửi email xác minh tự động — bạn có thể gửi lại trong mục Cài đặt."
    )
    return AuthSessionResponse(
        user=auth_service.serialize_user(user),
        csrf_token=session_obj.csrf_token,
        email_verification_sent=email_sent,
        message=msg,
    )


@router.post("/login", response_model=AuthSessionResponse)
def login(
    payload: LoginRequest,
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> AuthSessionResponse:
    enforce_rate_limit(request, "auth_login", settings.rate_limit_auth_per_minute, settings)
    user, raw_token, session_obj = auth_service.login_user(
        db=db,
        payload=payload,
        settings=settings,
        user_agent=request.headers.get("User-Agent"),
        ip_address=_client_ip(request),
    )
    set_auth_cookies(response, raw_token, session_obj.csrf_token, settings)
    return AuthSessionResponse(
        user=auth_service.serialize_user(user),
        csrf_token=session_obj.csrf_token,
        message="Đăng nhập thành công.",
    )


@router.post("/logout", response_model=MessageResponse)
def logout(
    response: Response,
    ctx: AuthContext = Depends(require_csrf),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> MessageResponse:
    auth_service.logout_session(db, ctx.session)
    clear_auth_cookies(response, settings)
    return MessageResponse(ok=True, message="Đã đăng xuất và thu hồi phiên làm việc.")


@router.get("/me", response_model=AuthSessionResponse)
def get_me(ctx: AuthContext = Depends(require_auth)) -> AuthSessionResponse:
    return AuthSessionResponse(
        user=auth_service.serialize_user(ctx.user),
        csrf_token=ctx.session.csrf_token,
    )


@router.post("/verify-email", response_model=AuthSessionResponse)
def verify_email(
    payload: VerifyEmailRequest,
    request: Request,
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> AuthSessionResponse:
    enforce_rate_limit(request, "auth_verify", settings.rate_limit_auth_per_minute, settings)
    user = auth_service.verify_email_token(db, payload.token)
    return AuthSessionResponse(
        user=auth_service.serialize_user(user),
        csrf_token="",
        message="Đã xác minh địa chỉ email thành công.",
    )


@router.post("/resend-verification", response_model=MessageResponse)
def resend_verification(
    request: Request,
    ctx: AuthContext = Depends(require_csrf),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> MessageResponse:
    enforce_rate_limit(request, "auth_resend_verify", 6, settings)
    sent = auth_service.resend_verification_email(db, ctx.user, settings)
    return MessageResponse(
        ok=True,
        email_dispatched=sent,
        message="Đã gửi email xác minh mới. Vui lòng kiểm tra hộp thư của bạn." if sent else "Email đã được xác minh.",
    )


@router.post("/forgot-password", response_model=MessageResponse)
def forgot_password(
    payload: ForgotPasswordRequest,
    request: Request,
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> MessageResponse:
    enforce_rate_limit(request, "auth_forgot", 10, settings)
    auth_service.request_password_reset(db, str(payload.email), settings)
    # Non-enumerating response: never reveal whether the account exists
    return MessageResponse(
        ok=True,
        message=(
            "Đã tiếp nhận yêu cầu. Nếu có tài khoản, hãy kiểm tra hộp thư và thư rác. "
            "Nếu sau vài phút vẫn chưa nhận được liên kết, vui lòng thử lại."
        ),
    )


@router.post("/reset-password", response_model=MessageResponse)
def reset_password(
    payload: ResetPasswordRequest,
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> MessageResponse:
    enforce_rate_limit(request, "auth_reset", 10, settings)
    auth_service.confirm_password_reset(db, payload.token, payload.new_password)
    clear_auth_cookies(response, settings)
    return MessageResponse(
        ok=True,
        message="Đã đặt lại mật khẩu thành công và thu hồi các phiên cũ. Vui lòng đăng nhập lại.",
    )
