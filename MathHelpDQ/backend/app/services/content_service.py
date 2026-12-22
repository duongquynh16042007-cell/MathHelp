"""Public content queries (chapters, lessons, questions — zero answer key exposure)."""

from __future__ import annotations

import unicodedata

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.models.content import Chapter, Lesson, Question
from app.schemas.content import (
    ChapterOut,
    LessonDetailOut,
    LessonSummaryOut,
    PaginatedLessonsOut,
    PaginatedQuestionsOut,
    PublicQuestionOption,
    PublicQuestionOut,
    QuestionHintOut,
)


def _normalize_vn(text: str) -> str:
    s = unicodedata.normalize("NFD", (text or "").lower())
    s = "".join(ch for ch in s if unicodedata.category(ch) != "Mn")
    return s.replace("đ", "d")


def serialize_public_question(q: Question) -> PublicQuestionOut:
    """Strictly strips any internal answer metadata; only exposes id + text per option."""
    public_opts = [
        PublicQuestionOption(id=str(opt["id"]), text=str(opt["text"]))
        for opt in (q.options or [])
    ]
    return PublicQuestionOut(
        id=q.id,
        lesson_id=q.lesson_id,
        kind=q.kind,
        answer_type=q.answer_type,
        title=q.title,
        question_html=q.question_html,
        options=public_opts,
        unit_hint=q.unit_hint,
        version=q.version,
        has_hint=bool(q.answer_key and q.answer_key.hint),
    )


def list_chapters(db: Session) -> list[ChapterOut]:
    chapters = db.execute(
        select(Chapter).options(joinedload(Chapter.lessons)).order_by(Chapter.sort_order)
    ).unique().scalars().all()
    return [
        ChapterOut(
            id=ch.id,
            num_label=ch.num_label,
            label=ch.label,
            title=ch.title,
            sort_order=ch.sort_order,
            lesson_ids=[les.id for les in ch.lessons if les.is_published],
        )
        for ch in chapters
    ]


def list_lessons(
    db: Session,
    chapter_id: str | None = None,
    is_core: bool | None = None,
    search: str | None = None,
    limit: int = 50,
    offset: int = 0,
    include_unpublished: bool = False,
) -> PaginatedLessonsOut:
    stmt = select(Lesson).order_by(Lesson.sort_order)
    if not include_unpublished:
        stmt = stmt.where(Lesson.is_published.is_(True))
    if chapter_id:
        stmt = stmt.where(Lesson.chapter_id == chapter_id)
    if is_core is not None:
        stmt = stmt.where(Lesson.is_core.is_(is_core))

    rows = db.execute(stmt).scalars().all()
    if search and search.strip():
        q_norm = _normalize_vn(search.strip())
        rows = [
            les
            for les in rows
            if q_norm
            in _normalize_vn(
                f"{les.code} {les.title} {les.short_title} {les.summary} {' '.join(les.keywords or [])}"
            )
        ]

    total = len(rows)
    page = rows[offset : offset + limit]
    return PaginatedLessonsOut(
        items=[
            LessonSummaryOut(
                id=les.id,
                chapter_id=les.chapter_id,
                code=les.code,
                title=les.title,
                short_title=les.short_title,
                is_core=les.is_core,
                group_label=les.group_label,
                source_note=les.source_note,
                summary=les.summary,
                keywords=list(les.keywords or []),
                related_tools=list(les.related_tools or []),
                sort_order=les.sort_order,
                version=les.version,
            )
            for les in page
        ],
        total=total,
        limit=limit,
        offset=offset,
    )


def get_lesson_detail(db: Session, lesson_id: int, include_unpublished: bool = False) -> LessonDetailOut:
    stmt = select(Lesson).where(Lesson.id == lesson_id)
    if not include_unpublished:
        stmt = stmt.where(Lesson.is_published.is_(True))
    les = db.execute(stmt).scalar_one_or_none()
    if les is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "LESSON_NOT_FOUND", "message": f"Không tìm thấy bài học ID {lesson_id}."},
        )

    qc = db.execute(
        select(Question)
        .options(joinedload(Question.answer_key))
        .where(
            Question.lesson_id == les.id,
            Question.kind == "quick_check",
            Question.is_published.is_(True),
        )
        .order_by(Question.sort_order)
    ).scalar_one_or_none()

    return LessonDetailOut(
        id=les.id,
        chapter_id=les.chapter_id,
        code=les.code,
        title=les.title,
        short_title=les.short_title,
        is_core=les.is_core,
        group_label=les.group_label,
        source_note=les.source_note,
        summary=les.summary,
        keywords=list(les.keywords or []),
        objectives=list(les.objectives or []),
        sections=list(les.sections or []),
        examples=list(les.examples or []),
        cautions=list(les.cautions or []),
        mistakes=list(les.mistakes or []),
        related_tools=list(les.related_tools or []),
        sort_order=les.sort_order,
        version=les.version,
        quick_check=serialize_public_question(qc) if qc else None,
        updated_at=les.updated_at,
    )


def list_questions(
    db: Session,
    lesson_id: int | None = None,
    kind: str | None = None,
    limit: int = 50,
    offset: int = 0,
) -> PaginatedQuestionsOut:
    stmt = (
        select(Question)
        .options(joinedload(Question.answer_key))
        .where(Question.is_published.is_(True))
        .order_by(Question.sort_order, Question.id)
    )
    if lesson_id is not None:
        stmt = stmt.where(Question.lesson_id == lesson_id)
    if kind in ("quick_check", "practice"):
        stmt = stmt.where(Question.kind == kind)

    rows = db.execute(stmt).unique().scalars().all()
    total = len(rows)
    page = rows[offset : offset + limit]
    return PaginatedQuestionsOut(
        items=[serialize_public_question(q) for q in page],
        total=total,
        limit=limit,
        offset=offset,
    )


def get_public_question(db: Session, question_id: str) -> PublicQuestionOut:
    q = db.execute(
        select(Question)
        .options(joinedload(Question.answer_key))
        .where(Question.id == question_id, Question.is_published.is_(True))
    ).scalar_one_or_none()
    if q is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "QUESTION_NOT_FOUND", "message": f"Không tìm thấy câu hỏi {question_id}."},
        )
    return serialize_public_question(q)


def get_question_hint(db: Session, question_id: str) -> QuestionHintOut:
    q = db.execute(
        select(Question)
        .options(joinedload(Question.answer_key))
        .where(Question.id == question_id, Question.is_published.is_(True))
    ).scalar_one_or_none()
    if q is None or q.answer_key is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "QUESTION_NOT_FOUND", "message": f"Không tìm thấy câu hỏi {question_id}."},
        )
    return QuestionHintOut(question_id=q.id, hint=q.answer_key.hint or "")
