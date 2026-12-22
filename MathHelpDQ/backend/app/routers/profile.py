"""Authenticated profile, settings, password change, local import, and safe export routes."""

from __future__ import annotations

from typing import Any

from fastapi import APIRouter, Depends, Response
from sqlalchemy.orm import Session

from app.auth.dependencies import (
    AuthContext,
    clear_auth_cookies,
    require_auth,
    require_csrf,
)
from app.config import Settings, get_settings
from app.database import get_db
from app.schemas.auth import MessageResponse, ProfileOut, SettingsOut
from app.schemas.profile import (
    ChangePasswordRequest,
    DeleteAccountRequest,
    LocalImportRequest,
    LocalImportResponse,
    ProfileUpdateRequest,
    SettingsUpdateRequest,
)
from app.services import migration_service, profile_service

router = APIRouter(prefix="/me", tags=["Profile & Settings"])


@router.get("/profile", response_model=ProfileOut)
def read_profile(ctx: AuthContext = Depends(require_auth)) -> ProfileOut:
    return profile_service.get_profile(ctx.user)


@router.patch("/profile", response_model=ProfileOut)
def patch_profile(
    payload: ProfileUpdateRequest,
    ctx: AuthContext = Depends(require_csrf),
    db: Session = Depends(get_db),
) -> ProfileOut:
    return profile_service.update_profile(db, ctx.user, payload)


@router.post("/change-password", response_model=MessageResponse)
def change_password(
    payload: ChangePasswordRequest,
    ctx: AuthContext = Depends(require_csrf),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> MessageResponse:
    profile_service.change_password(db, ctx.user, ctx.session, payload, settings)
    return MessageResponse(
        ok=True,
        message="Đổi mật khẩu thành công. Các phiên đăng nhập trên thiết bị khác đã được thu hồi.",
    )


@router.get("/settings", response_model=SettingsOut)
def read_settings(ctx: AuthContext = Depends(require_auth)) -> SettingsOut:
    return profile_service.get_user_settings(ctx.user)


@router.patch("/settings", response_model=SettingsOut)
def patch_settings(
    payload: SettingsUpdateRequest,
    ctx: AuthContext = Depends(require_csrf),
    db: Session = Depends(get_db),
) -> SettingsOut:
    return profile_service.update_user_settings(db, ctx.user, payload)


@router.post("/local-import", response_model=LocalImportResponse)
def import_local_state(
    payload: LocalImportRequest,
    ctx: AuthContext = Depends(require_csrf),
    db: Session = Depends(get_db),
) -> LocalImportResponse:
    return migration_service.import_local_data(db, ctx.user, payload)


@router.get("/export")
def export_my_data(
    ctx: AuthContext = Depends(require_auth),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    return migration_service.export_user_data(db, ctx.user)


@router.delete("/account", response_model=MessageResponse)
def delete_my_account(
    payload: DeleteAccountRequest,
    response: Response,
    ctx: AuthContext = Depends(require_csrf),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> MessageResponse:
    profile_service.delete_account(db, ctx.user, payload.current_password)
    clear_auth_cookies(response, settings)
    return MessageResponse(ok=True, message="Tài khoản và toàn bộ dữ liệu cá nhân đã được xóa.")
