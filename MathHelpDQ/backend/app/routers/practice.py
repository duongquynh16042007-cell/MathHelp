"""Practice attempt submission (server grading) and per-user history/summary."""

from __future__ import annotations

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.auth.dependencies import (
    AuthContext,
    require_auth,
    require_csrf_if_authenticated,
)
from app.database import get_db
from app.schemas.practice import (
    PaginatedAttemptsOut,
    PracticeSummaryOut,
    SubmitAttemptRequest,
    SubmitAttemptResponse,
)
from app.services import grading_service

router = APIRouter(tags=["Practice & Grading"])


@router.post("/questions/{question_id}/attempts", response_model=SubmitAttemptResponse)
def submit_question_attempt(
    question_id: str,
    payload: SubmitAttemptRequest,
    ctx: AuthContext | None = Depends(require_csrf_if_authenticated),
    db: Session = Depends(get_db),
) -> SubmitAttemptResponse:
    return grading_service.submit_attempt(
        db=db,
        question_id=question_id,
        payload=payload,
        user=ctx.user if ctx else None,
    )


@router.get("/me/attempts", response_model=PaginatedAttemptsOut)
def read_my_attempts(
    question_id: str | None = Query(default=None, max_length=32),
    limit: int = Query(default=50, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
    ctx: AuthContext = Depends(require_auth),
    db: Session = Depends(get_db),
) -> PaginatedAttemptsOut:
    return grading_service.list_user_attempts(
        db=db,
        user=ctx.user,
        question_id=question_id,
        limit=limit,
        offset=offset,
    )


@router.get("/me/practice-summary", response_model=PracticeSummaryOut)
def read_my_practice_summary(
    ctx: AuthContext = Depends(require_auth),
    db: Session = Depends(get_db),
) -> PracticeSummaryOut:
    return grading_service.get_practice_summary(db=db, user=ctx.user)
