"""Minimal admin routes for feedback moderation, sanitized content edits, and audit logs."""

from __future__ import annotations

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.auth.dependencies import AuthContext, require_admin, require_admin_csrf
from app.database import get_db
from app.schemas.admin import (
    AdminLessonUpdateRequest,
    AdminQuestionUpdateRequest,
    PaginatedAuditLogsOut,
)
from app.schemas.content import LessonDetailOut, PaginatedLessonsOut, PaginatedQuestionsOut, PublicQuestionOut
from app.schemas.feedback import FeedbackAdminUpdateRequest, FeedbackOut, PaginatedFeedbackOut
from app.services import admin_service, content_service, feedback_service

router = APIRouter(prefix="/admin", tags=["Admin"])


@router.get("/feedback", response_model=PaginatedFeedbackOut)
def admin_get_feedback(
    status: str | None = Query(default=None, pattern="^(new|reviewed|resolved|dismissed)$"),
    limit: int = Query(default=50, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
    _ctx: AuthContext = Depends(require_admin),
    db: Session = Depends(get_db),
) -> PaginatedFeedbackOut:
    return feedback_service.admin_list_feedback(db, status_filter=status, limit=limit, offset=offset)


@router.patch("/feedback/{feedback_id}", response_model=FeedbackOut)
def admin_patch_feedback(
    feedback_id: str,
    payload: FeedbackAdminUpdateRequest,
    ctx: AuthContext = Depends(require_admin_csrf),
    db: Session = Depends(get_db),
) -> FeedbackOut:
    return feedback_service.admin_update_feedback(db, ctx.user, feedback_id, payload)


@router.get("/lessons", response_model=PaginatedLessonsOut)
def admin_get_lessons(
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    _ctx: AuthContext = Depends(require_admin),
    db: Session = Depends(get_db),
) -> PaginatedLessonsOut:
    return content_service.list_lessons(db, limit=limit, offset=offset, include_unpublished=True)


@router.patch("/lessons/{lesson_id}", response_model=LessonDetailOut)
def admin_patch_lesson(
    lesson_id: int,
    payload: AdminLessonUpdateRequest,
    ctx: AuthContext = Depends(require_admin_csrf),
    db: Session = Depends(get_db),
) -> LessonDetailOut:
    admin_service.admin_update_lesson(db, ctx.user, lesson_id, payload)
    return content_service.get_lesson_detail(db, lesson_id, include_unpublished=True)


@router.get("/questions", response_model=PaginatedQuestionsOut)
def admin_get_questions(
    lesson_id: int | None = Query(default=None, ge=1, le=100),
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    _ctx: AuthContext = Depends(require_admin),
    db: Session = Depends(get_db),
) -> PaginatedQuestionsOut:
    return content_service.list_questions(db, lesson_id=lesson_id, limit=limit, offset=offset)


@router.patch("/questions/{question_id}", response_model=PublicQuestionOut)
def admin_patch_question(
    question_id: str,
    payload: AdminQuestionUpdateRequest,
    ctx: AuthContext = Depends(require_admin_csrf),
    db: Session = Depends(get_db),
) -> PublicQuestionOut:
    q = admin_service.admin_update_question(db, ctx.user, question_id, payload)
    return content_service.serialize_public_question(q)


@router.get("/audit-logs", response_model=PaginatedAuditLogsOut)
def admin_get_audit_logs(
    limit: int = Query(default=50, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
    _ctx: AuthContext = Depends(require_admin),
    db: Session = Depends(get_db),
) -> PaginatedAuditLogsOut:
    return admin_service.list_audit_logs(db, limit=limit, offset=offset)
