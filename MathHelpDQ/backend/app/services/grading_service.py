"""Authoritative server-side grading service for MCQ and numeric questions."""

from __future__ import annotations

import logging
import math
import re
import time
from dataclasses import dataclass
from fractions import Fraction

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, joinedload

from app.database import utcnow
from app.logging_config import log_event
from app.models.content import Question
from app.models.learning import QuizAttempt
from app.models.user import User
from app.schemas.practice import (
    AttemptOut,
    PaginatedAttemptsOut,
    PracticeSummaryOut,
    QuestionStatusOut,
    SubmitAttemptRequest,
    SubmitAttemptResponse,
)

logger = logging.getLogger("mathhelp.grading")

_FRACTION_RE = re.compile(r"^[+-]?\d+\s*/\s*[+-]?\d+$")
_NUMBER_RE = re.compile(r"^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$")
_SYMBOLIC_HINT_RE = re.compile(r"[a-zA-Z√π^()]|\d[+\-*]\d")


@dataclass
class NumericParseResult:
    status: str  # ok | invalid_format | unsupported
    value: float | None = None
    reason: str = ""


def parse_numeric_answer(raw: str | None) -> NumericParseResult:
    """Strictly parse user numeric input (integers, decimals with '.' or ',', exact fractions a/b).

    Explicitly distinguishes:
    - invalid_format (empty, division by zero, malformed text, non-finite)
    - unsupported (symbolic expressions such as 'sqrt(2)', '2+3', 'pi', variables)
    """
    if raw is None:
        return NumericParseResult(status="invalid_format", reason="Chưa nhập giá trị số.")
    cleaned = raw.strip().replace("−", "-").replace(" ", "")
    if not cleaned:
        return NumericParseResult(status="invalid_format", reason="Ô kết quả đang trống.")

    # Normalize Vietnamese decimal comma when no dot is present (e.g. "3,5" -> "3.5")
    if "," in cleaned and "." not in cleaned and "/" not in cleaned and cleaned.count(",") == 1:
        cleaned = cleaned.replace(",", ".")

    if _FRACTION_RE.match(cleaned):
        num_str, den_str = cleaned.split("/", 1)
        den_val = int(den_str)
        if den_val == 0:
            return NumericParseResult(status="invalid_format", reason="Mẫu số phân số không được bằng 0.")
        val = float(Fraction(int(num_str), den_val))
        if not math.isfinite(val) or abs(val) > 1e12:
            return NumericParseResult(status="invalid_format", reason="Giá trị vượt quá giới hạn cho phép.")
        return NumericParseResult(status="ok", value=val)

    if _NUMBER_RE.match(cleaned):
        val = float(cleaned)
        if not math.isfinite(val) or abs(val) > 1e12:
            return NumericParseResult(status="invalid_format", reason="Giá trị không hữu hạn hoặc quá lớn.")
        return NumericParseResult(status="ok", value=val)

    # Distinguish symbolic/compound expressions from plain garbage
    if _SYMBOLIC_HINT_RE.search(cleaned):
        return NumericParseResult(
            status="unsupported",
            reason="Câu này chỉ hỗ trợ số nguyên, số thập phân hoặc phân số dạng a/b (chưa hỗ trợ biểu thức ký hiệu như căn, biến hoặc phép cộng/trừ).",
        )

    return NumericParseResult(
        status="invalid_format",
        reason="Định dạng số không hợp lệ. Vui lòng nhập số nguyên, số thập phân hoặc phân số a/b.",
    )


def grade_answer(
    question: Question,
    selected_option_id: str | None,
    numeric_input: str | None,
) -> tuple[bool, str, float | None, str]:
    """Pure server grading function using internal `question.answer_key`."""
    ans = question.answer_key
    if ans is None:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail={"code": "ANSWER_KEY_MISSING", "message": "Dữ liệu chấm bài chưa được cấu hình."},
        )

    if question.answer_type == "mcq":
        valid_ids = {str(opt["id"]) for opt in (question.options or [])}
        if not selected_option_id or selected_option_id not in valid_ids:
            return False, "invalid_format", None, "Vui lòng chọn một phương án hợp lệ trước khi nộp."
        is_correct = selected_option_id == ans.correct_option_id
        if is_correct:
            return True, "correct", None, "Chính xác!"
        return False, "wrong", None, "Chưa chính xác. Hãy xem hướng dẫn từng bước và thử lại."

    if question.answer_type == "numeric":
        parsed = parse_numeric_answer(numeric_input)
        if parsed.status != "ok" or parsed.value is None:
            return False, parsed.status, None, parsed.reason
        if ans.numeric_answer is None:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail={"code": "ANSWER_KEY_MISSING", "message": "Đáp án số chưa được cấu hình."},
            )
        is_correct = math.isclose(
            parsed.value,
            float(ans.numeric_answer),
            rel_tol=float(ans.rel_tolerance or 1e-6),
            abs_tol=float(ans.abs_tolerance or 1e-3),
        )
        if is_correct:
            return True, "correct", parsed.value, "Chính xác!"
        return False, "wrong", parsed.value, "Chưa chính xác. Hãy kiểm tra lại phép tính của bạn."

    return False, "unsupported", None, "Kiểu câu hỏi này chưa được hỗ trợ chấm tự động."


def submit_attempt(
    db: Session,
    question_id: str,
    payload: SubmitAttemptRequest,
    user: User | None,
) -> SubmitAttemptResponse:
    t0 = time.perf_counter()
    question = db.execute(
        select(Question)
        .options(joinedload(Question.answer_key))
        .where(Question.id == question_id, Question.is_published.is_(True))
    ).scalar_one_or_none()
    if question is None or question.answer_key is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "QUESTION_NOT_FOUND", "message": f"Không tìm thấy câu hỏi {question_id}."},
        )

    # Idempotency check for authenticated users BEFORE re-inserting
    if user is not None:
        existing = db.execute(
            select(QuizAttempt).where(
                QuizAttempt.user_id == user.id,
                QuizAttempt.idempotency_key == payload.operation_id,
            )
        ).scalar_one_or_none()
        if existing is not None:
            if existing.question_id != question.id:
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail={
                        "code": "IDEMPOTENCY_KEY_CONFLICT",
                        "message": "operation_id này đã được dùng cho một câu hỏi khác.",
                    },
                )
            sol = _resolve_solution(question, existing.is_correct, existing.result_status)
            return SubmitAttemptResponse(
                attempt_id=existing.id,
                question_id=existing.question_id,
                question_version=existing.question_version,
                persisted=True,
                guest_mode=False,
                deduplicated=True,
                is_correct=existing.is_correct,
                result_status=existing.result_status,
                parsed_numeric=existing.submitted_answer.get("parsed_numeric"),
                feedback_message="Chính xác!" if existing.is_correct else "Chưa chính xác.",
                solution_html=sol,
                submitted_at=existing.submitted_at,
            )

    is_correct, result_status, parsed_num, feedback_msg = grade_answer(
        question=question,
        selected_option_id=payload.selected_option_id,
        numeric_input=payload.numeric_input,
    )
    sol_html = _resolve_solution(question, is_correct, result_status)
    now = utcnow()

    # Do not persist invalid_format / unsupported validation errors as attempts; return 422?
    # Keep UX helpful: return 200 with persisted=False for format/unsupported errors OR persist only real attempts.
    if result_status in ("invalid_format", "unsupported"):
        latency_ms = round((time.perf_counter() - t0) * 1000, 2)
        log_event(
            logger,
            logging.INFO,
            "grading_input_rejected",
            question_id=question.id,
            result_status=result_status,
            latency_ms=latency_ms,
        )
        return SubmitAttemptResponse(
            attempt_id=None,
            question_id=question.id,
            question_version=question.version,
            persisted=False,
            guest_mode=user is None,
            deduplicated=False,
            is_correct=False,
            result_status=result_status,
            parsed_numeric=None,
            feedback_message=feedback_msg,
            solution_html=None,
            submitted_at=now,
        )

    if user is None:
        latency_ms = round((time.perf_counter() - t0) * 1000, 2)
        log_event(
            logger,
            logging.INFO,
            "grading_guest_completed",
            question_id=question.id,
            is_correct=is_correct,
            latency_ms=latency_ms,
        )
        return SubmitAttemptResponse(
            attempt_id=None,
            question_id=question.id,
            question_version=question.version,
            persisted=False,
            guest_mode=True,
            deduplicated=False,
            is_correct=is_correct,
            result_status=result_status,
            parsed_numeric=parsed_num,
            feedback_message=feedback_msg,
            solution_html=sol_html,
            submitted_at=now,
        )

    attempt = QuizAttempt(
        user_id=user.id,
        question_id=question.id,
        question_version=question.version,
        question_snapshot={
            "title": question.title,
            "lesson_id": question.lesson_id,
            "kind": question.kind,
            "answer_type": question.answer_type,
        },
        submitted_answer={
            "selected_option_id": payload.selected_option_id,
            "numeric_input": payload.numeric_input,
            "parsed_numeric": parsed_num,
        },
        is_correct=is_correct,
        result_status=result_status,
        hint_used=payload.hint_used,
        source="server_graded",
        idempotency_key=payload.operation_id,
        submitted_at=now,
    )
    db.add(attempt)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        existing = db.execute(
            select(QuizAttempt).where(
                QuizAttempt.user_id == user.id,
                QuizAttempt.idempotency_key == payload.operation_id,
            )
        ).scalar_one_or_none()
        if existing is not None:
            return SubmitAttemptResponse(
                attempt_id=existing.id,
                question_id=existing.question_id,
                question_version=existing.question_version,
                persisted=True,
                guest_mode=False,
                deduplicated=True,
                is_correct=existing.is_correct,
                result_status=existing.result_status,
                parsed_numeric=existing.submitted_answer.get("parsed_numeric"),
                feedback_message="Chính xác!" if existing.is_correct else "Chưa chính xác.",
                solution_html=_resolve_solution(question, existing.is_correct, existing.result_status),
                submitted_at=existing.submitted_at,
            )
        raise

    latency_ms = round((time.perf_counter() - t0) * 1000, 2)
    log_event(
        logger,
        logging.INFO,
        "grading_attempt_saved",
        user_id=user.id,
        question_id=question.id,
        is_correct=is_correct,
        latency_ms=latency_ms,
    )
    return SubmitAttemptResponse(
        attempt_id=attempt.id,
        question_id=question.id,
        question_version=question.version,
        persisted=True,
        guest_mode=False,
        deduplicated=False,
        is_correct=is_correct,
        result_status=result_status,
        parsed_numeric=parsed_num,
        feedback_message=feedback_msg,
        solution_html=sol_html,
        submitted_at=attempt.submitted_at,
    )


def _resolve_solution(question: Question, is_correct: bool, result_status: str) -> str | None:
    ans = question.answer_key
    if ans is None or result_status in ("invalid_format", "unsupported"):
        return None
    if ans.solution_policy == "never":
        return None
    if ans.solution_policy == "after_correct" and not is_correct:
        return None
    return ans.solution_html


def list_user_attempts(
    db: Session,
    user: User,
    question_id: str | None = None,
    limit: int = 50,
    offset: int = 0,
) -> PaginatedAttemptsOut:
    stmt = (
        select(QuizAttempt)
        .where(QuizAttempt.user_id == user.id)
        .order_by(QuizAttempt.submitted_at.desc())
    )
    if question_id:
        stmt = stmt.where(QuizAttempt.question_id == question_id)
    rows = db.execute(stmt).scalars().all()
    total = len(rows)
    page = rows[offset : offset + limit]
    return PaginatedAttemptsOut(
        items=[
            AttemptOut(
                id=a.id,
                question_id=a.question_id,
                question_version=a.question_version,
                question_snapshot=dict(a.question_snapshot or {}),
                submitted_answer=dict(a.submitted_answer or {}),
                is_correct=a.is_correct,
                result_status=a.result_status,
                hint_used=a.hint_used,
                source=a.source,
                submitted_at=a.submitted_at,
            )
            for a in page
        ],
        total=total,
        limit=limit,
        offset=offset,
    )


def get_practice_summary(db: Session, user: User) -> PracticeSummaryOut:
    questions = db.execute(
        select(Question).where(Question.is_published.is_(True)).order_by(Question.sort_order)
    ).scalars().all()
    attempts = db.execute(
        select(QuizAttempt).where(QuizAttempt.user_id == user.id)
    ).scalars().all()

    by_q: dict[str, QuestionStatusOut] = {}
    for q in questions:
        by_q[q.id] = QuestionStatusOut(
            question_id=q.id,
            lesson_id=q.lesson_id,
            kind=q.kind,
            verified_correct=False,
            verified_attempts=0,
            has_unverified_local=False,
            last_attempt_at=None,
        )

    total_verified_attempts = 0
    unverified_local_questions: set[str] = set()

    for att in attempts:
        st = by_q.get(att.question_id)
        if st is None:
            continue
        if att.source == "server_graded":
            total_verified_attempts += 1
            st.verified_attempts += 1
            if att.is_correct:
                st.verified_correct = True
            if st.last_attempt_at is None or att.submitted_at > st.last_attempt_at:
                st.last_attempt_at = att.submitted_at
        elif att.source == "local_import_unverified":
            st.has_unverified_local = True
            unverified_local_questions.add(att.question_id)

    practice_qs = [q for q in questions if q.kind == "practice"]
    qc_qs = [q for q in questions if q.kind == "quick_check"]
    practice_solved = sum(1 for q in practice_qs if by_q[q.id].verified_correct)
    qc_solved = sum(1 for q in qc_qs if by_q[q.id].verified_correct)

    return PracticeSummaryOut(
        practice_total=len(practice_qs),
        practice_verified_solved=practice_solved,
        quick_check_total=len(qc_qs),
        quick_check_verified_solved=qc_solved,
        total_verified_attempts=total_verified_attempts,
        unverified_local_count=len(unverified_local_questions),
        by_question=by_q,
    )
