"""Lesson reading progress and per-user dashboard computation."""

from __future__ import annotations

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import utcnow
from app.models.content import Lesson
from app.models.learning import LessonProgress
from app.models.user import User
from app.schemas.progress import (
    DashboardResponse,
    LessonProgressOut,
    LessonProgressUpdateRequest,
    ProgressListResponse,
)
from app.services.grading_service import get_practice_summary


def _serialize_progress(row: LessonProgress) -> LessonProgressOut:
    return LessonProgressOut(
        lesson_id=row.lesson_id,
        reading_status=row.reading_status,
        last_step_index=row.last_step_index,
        last_opened_at=row.last_opened_at,
        self_completed_at=row.self_completed_at,
        version=row.version,
        updated_at=row.updated_at,
    )


def list_progress(db: Session, user: User) -> ProgressListResponse:
    rows = db.execute(
        select(LessonProgress)
        .where(LessonProgress.user_id == user.id)
        .order_by(LessonProgress.lesson_id)
    ).scalars().all()

    last_lesson_id = 9
    opened = [r for r in rows if r.last_opened_at is not None]
    if opened:
        opened.sort(key=lambda r: r.last_opened_at or r.updated_at, reverse=True)
        last_lesson_id = opened[0].lesson_id

    return ProgressListResponse(
        items=[_serialize_progress(r) for r in rows],
        last_lesson_id=last_lesson_id,
    )


def update_progress(
    db: Session,
    user: User,
    lesson_id: int,
    payload: LessonProgressUpdateRequest,
) -> LessonProgressOut:
    les = db.execute(
        select(Lesson.id).where(Lesson.id == lesson_id, Lesson.is_published.is_(True))
    ).scalar_one_or_none()
    if les is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "LESSON_NOT_FOUND", "message": f"Không tìm thấy bài học ID {lesson_id}."},
        )

    now = utcnow()
    row = db.execute(
        select(LessonProgress).where(
            LessonProgress.user_id == user.id,
            LessonProgress.lesson_id == lesson_id,
        )
    ).scalar_one_or_none()

    if row is None:
        initial_status = payload.reading_status or ("in_progress" if payload.touch_only else "in_progress")
        row = LessonProgress(
            user_id=user.id,
            lesson_id=lesson_id,
            reading_status=initial_status,
            last_step_index=payload.last_step_index or 0,
            last_opened_at=now,
            self_completed_at=now if initial_status == "completed" else None,
            version=1,
            updated_at=now,
        )
        db.add(row)
        db.commit()
        db.refresh(row)
        return _serialize_progress(row)

    if payload.expected_version is not None and payload.expected_version != row.version:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail={
                "code": "PROGRESS_VERSION_CONFLICT",
                "message": "Tiến độ bài học đã được cập nhật từ thiết bị/tab khác. Vui lòng tải lại.",
                "current_version": row.version,
            },
        )

    if payload.touch_only:
        row.last_opened_at = now
        if row.reading_status == "not_started":
            row.reading_status = "in_progress"
        if payload.last_step_index is not None:
            row.last_step_index = payload.last_step_index
    else:
        if payload.reading_status is not None:
            row.reading_status = payload.reading_status
            if payload.reading_status == "completed":
                row.self_completed_at = now
            else:
                row.self_completed_at = None
        if payload.last_step_index is not None:
            row.last_step_index = payload.last_step_index
        row.last_opened_at = now

    row.version += 1
    row.updated_at = now
    db.commit()
    db.refresh(row)
    return _serialize_progress(row)


def get_dashboard(db: Session, user: User) -> DashboardResponse:
    lessons = db.execute(
        select(Lesson).where(Lesson.is_published.is_(True)).order_by(Lesson.sort_order)
    ).scalars().all()
    progress_rows = db.execute(
        select(LessonProgress).where(LessonProgress.user_id == user.id)
    ).scalars().all()

    prog_map = {r.lesson_id: r for r in progress_rows}
    lesson_statuses: dict[str, str] = {}
    reading_completed = 0
    reading_in_progress = 0
    core_ids = [les.id for les in lessons if les.is_core]
    core_completed = 0

    for les in lessons:
        st = prog_map[les.id].reading_status if les.id in prog_map else "not_started"
        lesson_statuses[str(les.id)] = st
        if st == "completed":
            reading_completed += 1
            if les.is_core:
                core_completed += 1
        elif st == "in_progress":
            reading_in_progress += 1

    last_lesson_id = 9
    opened = [r for r in progress_rows if r.last_opened_at is not None]
    if opened:
        opened.sort(key=lambda r: r.last_opened_at or r.updated_at, reverse=True)
        last_lesson_id = opened[0].lesson_id

    practice_sum = get_practice_summary(db, user)
    verified_q_ids = [
        qid for qid, st in practice_sum.by_question.items() if st.verified_correct
    ]
    total_lessons = len(lessons)
    reading_pct = round((reading_completed / total_lessons) * 100) if total_lessons else 0

    return DashboardResponse(
        total_lessons=total_lessons,
        reading_completed=reading_completed,
        reading_in_progress=reading_in_progress,
        reading_pct=reading_pct,
        core_total=len(core_ids),
        core_reading_completed=core_completed,
        practice_total=practice_sum.practice_total,
        practice_verified_solved=practice_sum.practice_verified_solved,
        quick_check_total=practice_sum.quick_check_total,
        quick_check_verified_solved=practice_sum.quick_check_verified_solved,
        unverified_local_quiz_count=practice_sum.unverified_local_count,
        last_lesson_id=last_lesson_id,
        focus_lesson_ids=list(user.profile.focus_lesson_ids) if user.profile else [9, 10, 11, 13],
        lesson_statuses=lesson_statuses,
        verified_question_ids=verified_q_ids,
    )
