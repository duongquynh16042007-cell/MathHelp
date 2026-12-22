"""Idempotent canonical content seeder for MathHelp1 (4 chapters, 13 lessons, 29 questions)."""

from __future__ import annotations

import json
from dataclasses import dataclass
from pathlib import Path
from typing import Any

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.config import BACKEND_DIR
from app.database import utcnow
from app.models.content import Chapter, Lesson, Question, QuestionAnswer

DEFAULT_SEED_PATH = BACKEND_DIR / "content" / "seed_data.json"


@dataclass
class SeedReport:
    chapters_created: int = 0
    chapters_updated: int = 0
    lessons_created: int = 0
    lessons_updated: int = 0
    lessons_skipped_admin_modified: int = 0
    questions_created: int = 0
    questions_updated: int = 0
    questions_skipped_admin_modified: int = 0


def validate_seed_payload(data: dict[str, Any]) -> None:
    """Validate canonical JSON seed for duplicate IDs, missing answer keys, and broken references."""
    chapters = data.get("chapters") or []
    lessons = data.get("lessons") or []
    questions = data.get("questions") or []

    chapter_ids: set[str] = set()
    for ch in chapters:
        cid = str(ch["id"])
        if cid in chapter_ids:
            raise ValueError(f"Duplicate chapter id: {cid}")
        chapter_ids.add(cid)

    lesson_ids: set[int] = set()
    for les in lessons:
        lid = int(les["id"])
        if lid in lesson_ids:
            raise ValueError(f"Duplicate lesson id: {lid}")
        if str(les["chapter_id"]) not in chapter_ids:
            raise ValueError(f"Lesson {lid} references unknown chapter {les['chapter_id']}")
        lesson_ids.add(lid)

    if len(chapter_ids) != 4:
        raise ValueError(f"Expected 4 chapters, found {len(chapter_ids)}")
    if lesson_ids != set(range(1, 14)):
        raise ValueError(f"Expected lesson IDs 1..13, found {sorted(lesson_ids)}")

    question_ids: set[str] = set()
    qc_count = 0
    practice_count = 0
    for q in questions:
        qid = str(q["id"])
        if qid in question_ids:
            raise ValueError(f"Duplicate question id: {qid}")
        question_ids.add(qid)
        lid = int(q["lesson_id"])
        if lid not in lesson_ids:
            raise ValueError(f"Question {qid} references unknown lesson {lid}")
        kind = q["kind"]
        if kind == "quick_check":
            qc_count += 1
        elif kind == "practice":
            practice_count += 1
        else:
            raise ValueError(f"Question {qid} has invalid kind {kind}")

        atype = q["answer_type"]
        ans = q.get("answer_key") or {}
        if atype == "mcq":
            opts = q.get("options") or []
            opt_ids = [str(o["id"]) for o in opts]
            if len(opt_ids) != len(set(opt_ids)) or len(opt_ids) < 2:
                raise ValueError(f"Question {qid} has invalid options")
            if str(ans.get("correct_option_id")) not in opt_ids:
                raise ValueError(f"Question {qid} correct_option_id not in options")
            # Ensure public options strip any `correct` flag
            for o in opts:
                if "correct" in o:
                    raise ValueError(f"Public option in {qid} must not contain 'correct' key")
        elif atype == "numeric":
            if ans.get("numeric_answer") is None:
                raise ValueError(f"Numeric question {qid} missing numeric_answer")
        else:
            raise ValueError(f"Question {qid} has invalid answer_type {atype}")

    if qc_count != 13 or practice_count != 16:
        raise ValueError(
            f"Expected 13 quick_check and 16 practice questions (29 total), got {qc_count} and {practice_count}"
        )


def seed_database(
    db: Session,
    seed_path: Path = DEFAULT_SEED_PATH,
    force_overwrite_admin: bool = False,
) -> SeedReport:
    """Idempotent seed: safe to run repeatedly; preserves admin-modified rows by default."""
    data = json.loads(seed_path.read_text(encoding="utf-8"))
    validate_seed_payload(data)

    report = SeedReport()
    now = utcnow()

    # 1. Upsert Chapters
    for idx, ch in enumerate(data["chapters"], start=1):
        row = db.execute(select(Chapter).where(Chapter.id == ch["id"])).scalar_one_or_none()
        if row is None:
            db.add(
                Chapter(
                    id=ch["id"],
                    num_label=ch["num_label"],
                    label=ch["label"],
                    title=ch["title"],
                    sort_order=int(ch.get("sort_order", idx)),
                    created_at=now,
                    updated_at=now,
                )
            )
            report.chapters_created += 1
        else:
            changed = (
                row.num_label != ch["num_label"]
                or row.label != ch["label"]
                or row.title != ch["title"]
                or row.sort_order != int(ch.get("sort_order", idx))
            )
            if changed:
                row.num_label = ch["num_label"]
                row.label = ch["label"]
                row.title = ch["title"]
                row.sort_order = int(ch.get("sort_order", idx))
                row.updated_at = now
                report.chapters_updated += 1
    db.flush()

    # 2. Upsert Lessons (preserving exact IDs 1..13 and admin edits)
    for idx, les in enumerate(data["lessons"], start=1):
        lid = int(les["id"])
        row = db.execute(select(Lesson).where(Lesson.id == lid)).scalar_one_or_none()
        if row is None:
            db.add(
                Lesson(
                    id=lid,
                    chapter_id=les["chapter_id"],
                    code=les["code"],
                    title=les["title"],
                    short_title=les["short_title"],
                    is_core=bool(les.get("is_core", False)),
                    group_label=les.get("group_label", ""),
                    source_note=les.get("source_note", ""),
                    summary=les.get("summary", ""),
                    keywords=les.get("keywords", []),
                    objectives=les.get("objectives", []),
                    sections=les.get("sections", []),
                    examples=les.get("examples", []),
                    cautions=les.get("cautions", []),
                    mistakes=les.get("mistakes", []),
                    related_tools=les.get("related_tools", []),
                    sort_order=int(les.get("sort_order", idx)),
                    version=1,
                    is_published=True,
                    admin_modified=False,
                    created_at=now,
                    updated_at=now,
                )
            )
            report.lessons_created += 1
        else:
            if row.admin_modified and not force_overwrite_admin:
                report.lessons_skipped_admin_modified += 1
                continue
            fields = {
                "chapter_id": les["chapter_id"],
                "code": les["code"],
                "title": les["title"],
                "short_title": les["short_title"],
                "is_core": bool(les.get("is_core", False)),
                "group_label": les.get("group_label", ""),
                "source_note": les.get("source_note", ""),
                "summary": les.get("summary", ""),
                "keywords": les.get("keywords", []),
                "objectives": les.get("objectives", []),
                "sections": les.get("sections", []),
                "examples": les.get("examples", []),
                "cautions": les.get("cautions", []),
                "mistakes": les.get("mistakes", []),
                "related_tools": les.get("related_tools", []),
                "sort_order": int(les.get("sort_order", idx)),
            }
            changed = any(getattr(row, k) != v for k, v in fields.items())
            if changed:
                for k, v in fields.items():
                    setattr(row, k, v)
                row.version += 1
                row.updated_at = now
                report.lessons_updated += 1
    db.flush()

    # 3. Upsert Questions + Segregated QuestionAnswers (29 total: 13 quick_check + 16 practice)
    for idx, q in enumerate(data["questions"], start=1):
        qid = str(q["id"])
        ans_data = q["answer_key"]
        public_options = [{"id": str(o["id"]), "text": str(o["text"])} for o in (q.get("options") or [])]

        row = db.execute(select(Question).where(Question.id == qid)).scalar_one_or_none()
        if row is None:
            q_obj = Question(
                id=qid,
                lesson_id=int(q["lesson_id"]),
                kind=q["kind"],
                answer_type=q["answer_type"],
                title=q["title"],
                question_html=q["question_html"],
                options=public_options,
                unit_hint=q.get("unit_hint"),
                sort_order=int(q.get("sort_order", idx)),
                version=1,
                is_published=True,
                admin_modified=False,
                created_at=now,
                updated_at=now,
            )
            a_obj = QuestionAnswer(
                question=q_obj,
                correct_option_id=ans_data.get("correct_option_id"),
                numeric_answer=ans_data.get("numeric_answer"),
                abs_tolerance=float(ans_data.get("abs_tolerance", 1e-3)),
                rel_tolerance=float(ans_data.get("rel_tolerance", 1e-6)),
                grading_rules=ans_data.get("grading_rules", {}),
                hint=ans_data.get("hint", ""),
                solution_html=ans_data.get("solution_html", ""),
                solution_policy=ans_data.get("solution_policy", "after_attempt"),
                updated_at=now,
            )
            db.add(q_obj)
            db.add(a_obj)
            report.questions_created += 1
        else:
            if row.admin_modified and not force_overwrite_admin:
                report.questions_skipped_admin_modified += 1
                continue
            q_fields = {
                "lesson_id": int(q["lesson_id"]),
                "kind": q["kind"],
                "answer_type": q["answer_type"],
                "title": q["title"],
                "question_html": q["question_html"],
                "options": public_options,
                "unit_hint": q.get("unit_hint"),
                "sort_order": int(q.get("sort_order", idx)),
            }
            q_changed = any(getattr(row, k) != v for k, v in q_fields.items())
            a_row = db.execute(
                select(QuestionAnswer).where(QuestionAnswer.question_id == qid)
            ).scalar_one_or_none()
            a_fields = {
                "correct_option_id": ans_data.get("correct_option_id"),
                "numeric_answer": ans_data.get("numeric_answer"),
                "abs_tolerance": float(ans_data.get("abs_tolerance", 1e-3)),
                "rel_tolerance": float(ans_data.get("rel_tolerance", 1e-6)),
                "grading_rules": ans_data.get("grading_rules", {}),
                "hint": ans_data.get("hint", ""),
                "solution_html": ans_data.get("solution_html", ""),
                "solution_policy": ans_data.get("solution_policy", "after_attempt"),
            }
            if a_row is None:
                db.add(QuestionAnswer(question_id=qid, updated_at=now, **a_fields))
                q_changed = True
            else:
                if any(getattr(a_row, k) != v for k, v in a_fields.items()):
                    for k, v in a_fields.items():
                        setattr(a_row, k, v)
                    a_row.updated_at = now
                    q_changed = True

            if q_changed:
                for k, v in q_fields.items():
                    setattr(row, k, v)
                row.version += 1
                row.updated_at = now
                report.questions_updated += 1

    db.commit()
    return report
