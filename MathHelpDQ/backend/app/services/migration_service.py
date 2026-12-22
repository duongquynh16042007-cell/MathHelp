"""Controlled localStorage migration (`mathhelp_demo_state_v1`) and safe user export."""

from __future__ import annotations

import logging
from typing import Any

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import utcnow
from app.logging_config import log_event
from app.models.content import Lesson, Question
from app.models.feedback import Feedback
from app.models.learning import LessonProgress, LocalImportLog, QuizAttempt
from app.models.user import User
from app.schemas.auth import normalize_focus_lesson_ids
from app.schemas.profile import LocalImportRequest, LocalImportResponse

logger = logging.getLogger("mathhelp.migration")

ALLOWED_THEMES = {"light", "dark", "system"}
ALLOWED_ACCENTS = {"coral", "blue", "cyan", "violet", "emerald"}
ALLOWED_FONTS = {"sm", "md", "lg"}
ALLOWED_WIDTHS = {"compact", "standard", "wide"}
ALLOWED_STATUSES = {"not_started", "in_progress", "completed"}


def import_local_data(
    db: Session,
    user: User,
    payload: LocalImportRequest,
) -> LocalImportResponse:
    """Import user-confirmed localStorage state with strict validation and idempotency.

    Security invariants:
    - NEVER accepts local passwordHash or elevates user role.
    - NEVER converts local quiz `correct: true` into official server-verified scores;
      imported quiz history is tagged `source='local_import_unverified'`.
    - Strictly idempotent per `(user_id, operation_id)`.
    """
    existing = db.execute(
        select(LocalImportLog).where(
            LocalImportLog.user_id == user.id,
            LocalImportLog.operation_id == payload.operation_id,
        )
    ).scalar_one_or_none()
    if existing is not None:
        s = existing.summary or {}
        return LocalImportResponse(
            ok=True,
            operation_id=payload.operation_id,
            already_processed=True,
            settings_imported=bool(s.get("settings_imported", False)),
            lessons_imported=int(s.get("lessons_imported", 0)),
            unverified_quiz_records_imported=int(s.get("unverified_quiz_records_imported", 0)),
            ignored_fields=list(s.get("ignored_fields", [])),
            message="Gói dữ liệu local này đã được nhập trước đó (chống trùng lặp).",
        )

    now = utcnow()
    ignored: list[str] = []
    settings_imported = False
    lessons_imported = 0
    unverified_imported = 0

    # 1. Validated settings import
    if payload.import_settings and isinstance(payload.settings, dict):
        s = user.settings
        raw = payload.settings
        if raw.get("theme") in ALLOWED_THEMES:
            s.theme = raw["theme"]
            settings_imported = True
        if raw.get("accent") in ALLOWED_ACCENTS:
            s.accent = raw["accent"]
            settings_imported = True
        if isinstance(raw.get("animations"), bool):
            s.animations = raw["animations"]
            settings_imported = True
        if isinstance(raw.get("motion3d"), bool):
            s.motion3d = raw["motion3d"]
            settings_imported = True
        if isinstance(raw.get("tiltHover"), bool):
            s.tilt_hover = raw["tiltHover"]
            settings_imported = True
        elif isinstance(raw.get("tilt_hover"), bool):
            s.tilt_hover = raw["tilt_hover"]
            settings_imported = True
        if isinstance(raw.get("particles"), bool):
            s.particles = raw["particles"]
            settings_imported = True
        rot = raw.get("rotationSpeed", raw.get("rotation_speed"))
        if isinstance(rot, (int, float)) and 0.2 <= float(rot) <= 2.4:
            s.rotation_speed = round(float(rot), 2)
            settings_imported = True
        fs = raw.get("fontScale", raw.get("font_scale"))
        if fs in ALLOWED_FONTS:
            s.font_scale = fs
            settings_imported = True
        rw = raw.get("readingWidth", raw.get("reading_width"))
        if rw in ALLOWED_WIDTHS:
            s.reading_width = rw
            settings_imported = True
        sn = raw.get("showSlideNotes", raw.get("show_slide_notes"))
        if isinstance(sn, bool):
            s.show_slide_notes = sn
            settings_imported = True
        if settings_imported:
            s.updated_at = now

    # Legacy focusChapters -> focus_lesson_ids normalization
    if payload.focus_chapters_legacy:
        user.profile.focus_lesson_ids = normalize_focus_lesson_ids(payload.focus_chapters_legacy)
        user.profile.updated_at = now

    # 2. Reading progress import (self-reported only, does not overwrite completed with not_started)
    if payload.import_reading_progress and isinstance(payload.lesson_status, dict):
        valid_lesson_ids = set(db.execute(select(Lesson.id)).scalars().all())
        existing_prog = {
            r.lesson_id: r
            for r in db.execute(select(LessonProgress).where(LessonProgress.user_id == user.id)).scalars().all()
        }
        status_rank = {"not_started": 0, "in_progress": 1, "completed": 2}
        for raw_lid, st_val in payload.lesson_status.items():
            try:
                lid = int(raw_lid)
            except (TypeError, ValueError):
                ignored.append(f"lesson_status.{raw_lid}")
                continue
            if lid not in valid_lesson_ids or st_val not in ALLOWED_STATUSES:
                ignored.append(f"lesson_status.{raw_lid}")
                continue
            if st_val == "not_started":
                continue
            row = existing_prog.get(lid)
            if row is None:
                row = LessonProgress(
                    user_id=user.id,
                    lesson_id=lid,
                    reading_status=st_val,
                    last_step_index=0,
                    last_opened_at=now if payload.last_lesson_id == lid else None,
                    self_completed_at=now if st_val == "completed" else None,
                    version=1,
                    updated_at=now,
                )
                db.add(row)
                existing_prog[lid] = row
                lessons_imported += 1
            elif status_rank[st_val] > status_rank[row.reading_status]:
                row.reading_status = st_val
                if st_val == "completed":
                    row.self_completed_at = now
                row.version += 1
                row.updated_at = now
                lessons_imported += 1

    # 3. Optional unverified legacy quiz history import (STRICTLY source='local_import_unverified')
    if payload.import_unverified_quiz_history and isinstance(payload.quiz_results, dict):
        valid_questions = {
            q.id: q for q in db.execute(select(Question)).scalars().all()
        }
        for qid, entry in payload.quiz_results.items():
            q = valid_questions.get(qid)
            if q is None or not isinstance(entry, dict):
                ignored.append(f"quiz_results.{qid}")
                continue
            idem_key = f"local-import:{payload.operation_id}:{qid}"
            already = db.execute(
                select(QuizAttempt.id).where(
                    QuizAttempt.user_id == user.id,
                    QuizAttempt.idempotency_key == idem_key,
                )
            ).scalar_one_or_none()
            if already is not None:
                continue
            db.add(
                QuizAttempt(
                    user_id=user.id,
                    question_id=q.id,
                    question_version=q.version,
                    question_snapshot={
                        "title": q.title,
                        "lesson_id": q.lesson_id,
                        "kind": q.kind,
                        "answer_type": q.answer_type,
                    },
                    submitted_answer={
                        "local_claimed_correct": bool(entry.get("correct", False)),
                        "local_attempts": int(entry.get("attempts", 1))
                        if isinstance(entry.get("attempts"), int)
                        else 1,
                    },
                    # NEVER mark unverified local import as official server-verified correct!
                    is_correct=False,
                    result_status="unverified_local",
                    hint_used=False,
                    source="local_import_unverified",
                    idempotency_key=idem_key,
                    submitted_at=now,
                )
            )
            unverified_imported += 1

    summary = {
        "settings_imported": settings_imported,
        "lessons_imported": lessons_imported,
        "unverified_quiz_records_imported": unverified_imported,
        "ignored_fields": ignored,
    }
    db.add(
        LocalImportLog(
            user_id=user.id,
            operation_id=payload.operation_id,
            summary=summary,
            created_at=now,
        )
    )
    db.commit()
    log_event(logger, logging.INFO, "local_data_imported", user_id=user.id, **summary)

    return LocalImportResponse(
        ok=True,
        operation_id=payload.operation_id,
        already_processed=False,
        settings_imported=settings_imported,
        lessons_imported=lessons_imported,
        unverified_quiz_records_imported=unverified_imported,
        ignored_fields=ignored,
        message=(
            "Đã nhập dữ liệu cục bộ có kiểm soát. Điểm bài tập cục bộ (nếu chọn nhập) được gắn nhãn "
            "chưa xác minh và không thay thế kết quả chấm chính thức từ máy chủ."
        ),
    )


def export_user_data(db: Session, user: User) -> dict[str, Any]:
    """Export ONLY the authenticated user's own data — zero passwords, tokens, sessions, or other users."""
    progress_rows = db.execute(
        select(LessonProgress)
        .where(LessonProgress.user_id == user.id)
        .order_by(LessonProgress.lesson_id)
    ).scalars().all()
    attempts = db.execute(
        select(QuizAttempt)
        .where(QuizAttempt.user_id == user.id)
        .order_by(QuizAttempt.submitted_at.desc())
    ).scalars().all()
    feedbacks = db.execute(
        select(Feedback)
        .where(Feedback.user_id == user.id)
        .order_by(Feedback.created_at.desc())
    ).scalars().all()

    return {
        "app": "MathHelp",
        "schema_version": "1.0",
        "exported_at": utcnow().isoformat(),
        "account": {
            "id": user.id,
            "email": user.email,
            "username": user.username,
            "role": user.role,
            "email_verified": user.email_verified_at is not None,
            "created_at": user.created_at.isoformat(),
        },
        "profile": {
            "full_name": user.profile.full_name,
            "avatar": user.profile.avatar,
            "goal": user.profile.goal,
            "focus_lesson_ids": list(user.profile.focus_lesson_ids),
            "study_track": user.profile.study_track,
            "onboarding_completed": bool(user.profile.onboarding_completed),
        },
        "settings": {
            "theme": user.settings.theme,
            "accent": user.settings.accent,
            "animations": bool(user.settings.animations),
            "motion3d": bool(user.settings.motion3d),
            "tilt_hover": bool(user.settings.tilt_hover),
            "particles": bool(user.settings.particles),
            "rotation_speed": float(user.settings.rotation_speed),
            "font_scale": user.settings.font_scale,
            "reading_width": user.settings.reading_width,
            "show_slide_notes": bool(user.settings.show_slide_notes),
        },
        "lesson_progress": [
            {
                "lesson_id": r.lesson_id,
                "reading_status": r.reading_status,
                "last_step_index": r.last_step_index,
                "self_completed_at": r.self_completed_at.isoformat() if r.self_completed_at else None,
                "updated_at": r.updated_at.isoformat(),
            }
            for r in progress_rows
        ],
        "quiz_attempts": [
            {
                "id": a.id,
                "question_id": a.question_id,
                "question_version": a.question_version,
                "is_correct": a.is_correct,
                "result_status": a.result_status,
                "source": a.source,
                "submitted_at": a.submitted_at.isoformat(),
            }
            for a in attempts
        ],
        "feedback": [
            {
                "id": fb.id,
                "topic": fb.topic,
                "message": fb.message,
                "status": fb.status,
                "created_at": fb.created_at.isoformat(),
            }
            for fb in feedbacks
        ],
    }
