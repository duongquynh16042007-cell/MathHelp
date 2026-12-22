"""Per-user lesson reading progress and dashboard endpoints."""

from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.auth.dependencies import AuthContext, require_auth, require_csrf
from app.database import get_db
from app.schemas.progress import (
    DashboardResponse,
    LessonProgressOut,
    LessonProgressUpdateRequest,
    ProgressListResponse,
)
from app.services import progress_service

router = APIRouter(prefix="/me", tags=["Progress & Dashboard"])


@router.get("/progress", response_model=ProgressListResponse)
def read_progress(
    ctx: AuthContext = Depends(require_auth),
    db: Session = Depends(get_db),
) -> ProgressListResponse:
    return progress_service.list_progress(db, ctx.user)


@router.put("/progress/{lesson_id}", response_model=LessonProgressOut)
def put_progress(
    lesson_id: int,
    payload: LessonProgressUpdateRequest,
    ctx: AuthContext = Depends(require_csrf),
    db: Session = Depends(get_db),
) -> LessonProgressOut:
    return progress_service.update_progress(db, ctx.user, lesson_id, payload)


@router.get("/dashboard", response_model=DashboardResponse)
def read_dashboard(
    ctx: AuthContext = Depends(require_auth),
    db: Session = Depends(get_db),
) -> DashboardResponse:
    return progress_service.get_dashboard(db, ctx.user)
