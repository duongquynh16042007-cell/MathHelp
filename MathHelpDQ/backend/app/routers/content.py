"""Public content endpoints: chapters, 13 lessons, and 29 public questions (zero answer keys)."""

from __future__ import annotations

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas.content import (
    ChapterOut,
    LessonDetailOut,
    PaginatedLessonsOut,
    PaginatedQuestionsOut,
    PublicQuestionOut,
    QuestionHintOut,
)
from app.services import content_service

router = APIRouter(tags=["Content"])


@router.get("/chapters", response_model=list[ChapterOut])
def get_chapters(db: Session = Depends(get_db)) -> list[ChapterOut]:
    return content_service.list_chapters(db)


@router.get("/lessons", response_model=PaginatedLessonsOut)
def get_lessons(
    chapter_id: str | None = Query(default=None, max_length=16),
    is_core: bool | None = Query(default=None),
    search: str | None = Query(default=None, max_length=120),
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
) -> PaginatedLessonsOut:
    return content_service.list_lessons(
        db=db,
        chapter_id=chapter_id,
        is_core=is_core,
        search=search,
        limit=limit,
        offset=offset,
    )


@router.get("/lessons/{lesson_id}", response_model=LessonDetailOut)
def get_lesson(lesson_id: int, db: Session = Depends(get_db)) -> LessonDetailOut:
    return content_service.get_lesson_detail(db=db, lesson_id=lesson_id)


@router.get("/questions", response_model=PaginatedQuestionsOut)
def get_questions(
    lesson_id: int | None = Query(default=None, ge=1, le=100),
    kind: str | None = Query(default=None, pattern="^(quick_check|practice)$"),
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
) -> PaginatedQuestionsOut:
    return content_service.list_questions(
        db=db,
        lesson_id=lesson_id,
        kind=kind,
        limit=limit,
        offset=offset,
    )


@router.get("/questions/{question_id}", response_model=PublicQuestionOut)
def get_question(question_id: str, db: Session = Depends(get_db)) -> PublicQuestionOut:
    return content_service.get_public_question(db=db, question_id=question_id)


@router.get("/questions/{question_id}/hint", response_model=QuestionHintOut)
def get_question_hint(question_id: str, db: Session = Depends(get_db)) -> QuestionHintOut:
    return content_service.get_question_hint(db=db, question_id=question_id)
