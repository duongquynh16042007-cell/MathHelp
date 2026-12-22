"""Feedback creation and admin moderation service."""

from __future__ import annotations

import logging

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import utcnow
from app.logging_config import log_event
from app.models.feedback import AdminAuditLog, Feedback
from app.models.user import User
from app.schemas.feedback import (
    FeedbackAdminUpdateRequest,
    FeedbackCreateRequest,
    FeedbackOut,
    PaginatedFeedbackOut,
)

logger = logging.getLogger("mathhelp.feedback")


def _serialize_feedback(fb: Feedback) -> FeedbackOut:
    return FeedbackOut(
        id=fb.id,
        user_id=fb.user_id,
        display_name=fb.display_name,
        consent_public_name=fb.consent_public_name,
        topic=fb.topic,
        message=fb.message,
        status=fb.status,
        admin_note=fb.admin_note,
        created_at=fb.created_at,
        updated_at=fb.updated_at,
    )


def create_feedback(
    db: Session,
    payload: FeedbackCreateRequest,
    user: User | None,
) -> FeedbackOut:
    now = utcnow()
    fb = Feedback(
        user_id=user.id if user else None,
        display_name=payload.display_name,
        consent_public_name=payload.consent_public_name,
        topic=payload.topic,
        message=payload.message,
        status="new",
        created_at=now,
        updated_at=now,
    )
    db.add(fb)
    db.commit()
    db.refresh(fb)
    log_event(logger, logging.INFO, "feedback_submitted", feedback_id=fb.id, authenticated=user is not None)
    return _serialize_feedback(fb)


def list_my_feedback(db: Session, user: User, limit: int = 20) -> list[FeedbackOut]:
    rows = db.execute(
        select(Feedback)
        .where(Feedback.user_id == user.id)
        .order_by(Feedback.created_at.desc())
        .limit(limit)
    ).scalars().all()
    return [_serialize_feedback(r) for r in rows]


def admin_list_feedback(
    db: Session,
    status_filter: str | None = None,
    limit: int = 50,
    offset: int = 0,
) -> PaginatedFeedbackOut:
    stmt = select(Feedback).order_by(Feedback.created_at.desc())
    if status_filter in ("new", "reviewed", "resolved", "dismissed"):
        stmt = stmt.where(Feedback.status == status_filter)
    rows = db.execute(stmt).scalars().all()
    total = len(rows)
    page = rows[offset : offset + limit]
    return PaginatedFeedbackOut(
        items=[_serialize_feedback(r) for r in page],
        total=total,
        limit=limit,
        offset=offset,
    )


def admin_update_feedback(
    db: Session,
    actor: User,
    feedback_id: str,
    payload: FeedbackAdminUpdateRequest,
) -> FeedbackOut:
    fb = db.execute(select(Feedback).where(Feedback.id == feedback_id)).scalar_one_or_none()
    if fb is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "FEEDBACK_NOT_FOUND", "message": "Không tìm thấy góp ý này."},
        )

    changes: dict[str, str | None] = {}
    if payload.status is not None and payload.status != fb.status:
        changes["old_status"] = fb.status
        changes["new_status"] = payload.status
        fb.status = payload.status
    if payload.admin_note is not None:
        fb.admin_note = payload.admin_note.strip()
        changes["admin_note_updated"] = "true"

    now = utcnow()
    fb.updated_at = now
    db.add(
        AdminAuditLog(
            actor_user_id=actor.id,
            action="feedback.update",
            target_type="feedback",
            target_id=fb.id,
            details=changes,
            created_at=now,
        )
    )
    db.commit()
    db.refresh(fb)
    return _serialize_feedback(fb)
