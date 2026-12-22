"""Public & authenticated feedback submission routes."""

from __future__ import annotations

from fastapi import APIRouter, Depends, Request, status
from sqlalchemy.orm import Session

from app.auth.dependencies import AuthContext, require_auth, require_csrf_if_authenticated
from app.config import Settings, get_settings
from app.database import get_db
from app.middleware.security import enforce_rate_limit
from app.schemas.feedback import FeedbackCreateRequest, FeedbackOut
from app.services import feedback_service

router = APIRouter(tags=["Feedback"])


@router.post("/feedback", response_model=FeedbackOut, status_code=status.HTTP_201_CREATED)
def submit_feedback(
    payload: FeedbackCreateRequest,
    request: Request,
    ctx: AuthContext | None = Depends(require_csrf_if_authenticated),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> FeedbackOut:
    enforce_rate_limit(request, "feedback", settings.rate_limit_feedback_per_minute, settings)
    return feedback_service.create_feedback(db, payload, ctx.user if ctx else None)


@router.get("/me/feedback", response_model=list[FeedbackOut])
def read_my_feedback(
    ctx: AuthContext = Depends(require_auth),
    db: Session = Depends(get_db),
) -> list[FeedbackOut]:
    return feedback_service.list_my_feedback(db, ctx.user)
