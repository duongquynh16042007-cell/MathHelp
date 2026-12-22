"""Admin content management with strict HTML sanitization and audit logging."""

from __future__ import annotations

import nh3
from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.database import utcnow
from app.models.content import Lesson, Question
from app.models.feedback import AdminAuditLog
from app.models.user import User
from app.schemas.admin import (
    AdminLessonUpdateRequest,
    AdminQuestionUpdateRequest,
    AuditLogOut,
    PaginatedAuditLogsOut,
)

# Strict allowlist for MathHelp1's HTML/CSS math markup (zero scripts, zero event handlers)
SAFE_MATH_TAGS = {
    "p",
    "br",
    "strong",
    "em",
    "sub",
    "sup",
    "ul",
    "ol",
    "li",
    "span",
    "div",
    "table",
    "thead",
    "tbody",
    "tr",
    "th",
    "td",
}
SAFE_MATH_ATTRS = {
    "span": {"class"},
    "div": {"class"},
    "table": {"class", "aria-label"},
    "td": {"class"},
    "th": {"class"},
}


def sanitize_math_html(raw_html: str) -> str:
    return nh3.clean(
        raw_html,
        tags=SAFE_MATH_TAGS,
        attributes=SAFE_MATH_ATTRS,
        strip_comments=True,
    )


def admin_update_lesson(
    db: Session,
    actor: User,
    lesson_id: int,
    payload: AdminLessonUpdateRequest,
) -> Lesson:
    les = db.execute(select(Lesson).where(Lesson.id == lesson_id)).scalar_one_or_none()
    if les is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "LESSON_NOT_FOUND", "message": f"Không tìm thấy bài học {lesson_id}."},
        )

    changed: list[str] = []
    if payload.title is not None:
        les.title = payload.title.strip()
        changed.append("title")
    if payload.short_title is not None:
        les.short_title = payload.short_title.strip()
        changed.append("short_title")
    if payload.summary is not None:
        les.summary = payload.summary.strip()
        changed.append("summary")
    if payload.is_published is not None:
        les.is_published = payload.is_published
        changed.append("is_published")
    if payload.sections is not None:
        cleaned_sections = []
        for sec in payload.sections:
            cleaned_sections.append(
                {
                    "id": str(sec.get("id", ""))[:64],
                    "title": str(sec.get("title", ""))[:240],
                    "html": sanitize_math_html(str(sec.get("html", ""))),
                }
            )
        les.sections = cleaned_sections
        changed.append("sections")
    if payload.cautions is not None:
        les.cautions = [
            {
                "title": str(c.get("title", ""))[:240],
                "body": str(c.get("body", ""))[:2000],
            }
            for c in payload.cautions
        ]
        changed.append("cautions")

    now = utcnow()
    if changed:
        les.version += 1
        les.admin_modified = True
        les.updated_at = now
        db.add(
            AdminAuditLog(
                actor_user_id=actor.id,
                action="lesson.update",
                target_type="lesson",
                target_id=str(les.id),
                details={"changed_fields": changed, "new_version": les.version},
                created_at=now,
            )
        )
        db.commit()
        db.refresh(les)
    return les


def admin_update_question(
    db: Session,
    actor: User,
    question_id: str,
    payload: AdminQuestionUpdateRequest,
) -> Question:
    q = db.execute(
        select(Question).options(joinedload(Question.answer_key)).where(Question.id == question_id)
    ).scalar_one_or_none()
    if q is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "QUESTION_NOT_FOUND", "message": f"Không tìm thấy câu hỏi {question_id}."},
        )

    changed: list[str] = []
    if payload.title is not None:
        q.title = payload.title.strip()
        changed.append("title")
    if payload.question_html is not None:
        q.question_html = sanitize_math_html(payload.question_html)
        changed.append("question_html")
    if payload.is_published is not None:
        q.is_published = payload.is_published
        changed.append("is_published")
    if q.answer_key is not None:
        if payload.hint is not None:
            q.answer_key.hint = payload.hint.strip()
            changed.append("hint")
        if payload.solution_html is not None:
            q.answer_key.solution_html = sanitize_math_html(payload.solution_html)
            changed.append("solution_html")

    now = utcnow()
    if changed:
        # Bump question version so existing quiz_attempts keep their historical snapshot
        q.version += 1
        q.admin_modified = True
        q.updated_at = now
        if q.answer_key is not None:
            q.answer_key.updated_at = now
        db.add(
            AdminAuditLog(
                actor_user_id=actor.id,
                action="question.update",
                target_type="question",
                target_id=q.id,
                details={"changed_fields": changed, "new_version": q.version},
                created_at=now,
            )
        )
        db.commit()
        db.refresh(q)
    return q


def list_audit_logs(db: Session, limit: int = 50, offset: int = 0) -> PaginatedAuditLogsOut:
    rows = db.execute(
        select(AdminAuditLog).order_by(AdminAuditLog.created_at.desc())
    ).scalars().all()
    total = len(rows)
    page = rows[offset : offset + limit]
    return PaginatedAuditLogsOut(
        items=[
            AuditLogOut(
                id=r.id,
                actor_user_id=r.actor_user_id,
                action=r.action,
                target_type=r.target_type,
                target_id=r.target_id,
                details=dict(r.details or {}),
                created_at=r.created_at,
            )
            for r in page
        ],
        total=total,
        limit=limit,
        offset=offset,
    )
