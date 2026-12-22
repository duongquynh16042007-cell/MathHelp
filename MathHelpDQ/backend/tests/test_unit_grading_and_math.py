"""Section 14A — Unit tests: validation, grading, settings/focus normalization, math invariants."""

from __future__ import annotations

import math

import numpy as np
import pytest

from app.math_service.engine import verify_projection, verify_svd, verify_symmetric
from app.models.content import Question, QuestionAnswer
from app.schemas.auth import normalize_focus_lesson_ids
from app.schemas.math_tools import ProjectionVerifyRequest, SvdVerifyRequest, SymmetricVerifyRequest
from app.services.admin_service import sanitize_math_html
from app.services.grading_service import grade_answer, parse_numeric_answer


class TestNumericParserAndGrading:
    def test_valid_integers_decimals_and_fractions(self) -> None:
        assert parse_numeric_answer("6").value == pytest.approx(6.0)
        assert parse_numeric_answer("  -3.25 ").value == pytest.approx(-3.25)
        assert parse_numeric_answer("3,5").value == pytest.approx(3.5)
        assert parse_numeric_answer("1/2").value == pytest.approx(0.5)
        assert parse_numeric_answer("-17/4").value == pytest.approx(-4.25)
        assert parse_numeric_answer("85/1").value == pytest.approx(85.0)
        assert parse_numeric_answer("−4").value == pytest.approx(-4.0)

    def test_distinguishes_invalid_format_vs_unsupported(self) -> None:
        assert parse_numeric_answer("").status == "invalid_format"
        assert parse_numeric_answer("   ").status == "invalid_format"
        assert parse_numeric_answer("5/0").status == "invalid_format"
        assert parse_numeric_answer("1,2,3").status == "invalid_format"
        assert parse_numeric_answer("sqrt(2)").status == "unsupported"
        assert parse_numeric_answer("2+3").status == "unsupported"
        assert parse_numeric_answer("pi").status == "unsupported"

    def test_mcq_grades_by_stable_option_id_not_display_position(self) -> None:
        q = Question(
            id="q-test",
            lesson_id=9,
            kind="practice",
            answer_type="mcq",
            title="Test",
            question_html="Prompt",
            # Reordered options: 'a' is last!
            options=[
                {"id": "c", "text": "Wrong C"},
                {"id": "b", "text": "Wrong B"},
                {"id": "a", "text": "Right A"},
            ],
            answer_key=QuestionAnswer(question_id="q-test", correct_option_id="a"),
        )
        ok, st, _, _ = grade_answer(q, "a", None)
        assert ok is True and st == "correct"
        ok2, st2, _, _ = grade_answer(q, "c", None)
        assert ok2 is False and st2 == "wrong"
        ok3, st3, _, _ = grade_answer(q, "z", None)
        assert ok3 is False and st3 == "invalid_format"

    def test_numeric_grading_tolerance(self) -> None:
        q = Question(
            id="q-num",
            lesson_id=9,
            kind="practice",
            answer_type="numeric",
            title="Num",
            question_html="Prompt",
            options=[],
            answer_key=QuestionAnswer(
                question_id="q-num", numeric_answer=6.0, abs_tolerance=1e-3, rel_tolerance=1e-6
            ),
        )
        assert grade_answer(q, None, "6")[0] is True
        assert grade_answer(q, None, "12/2")[0] is True
        assert grade_answer(q, None, "6.0005")[0] is True
        assert grade_answer(q, None, "6.01")[0] is False


class TestNormalizationAndSanitization:
    def test_focus_lesson_ids_normalization(self) -> None:
        assert normalize_focus_lesson_ids([9, 10, 11, 13]) == [9, 10, 11, 13]
        assert normalize_focus_lesson_ids([9, 9, 99, -1, 13]) == [9, 13]
        assert normalize_focus_lesson_ids([]) == [9, 10, 11, 13]

    def test_html_sanitizer_strips_xss_and_keeps_math_tables(self) -> None:
        dirty = '<p>A<sup>+</sup> = VΣ<sup>+</sup></p><script>alert(1)</script><img src=x onerror=alert(2)>'
        cleaned = sanitize_math_html(dirty)
        assert "<script" not in cleaned
        assert "onerror" not in cleaned
        assert "<sup>+</sup>" in cleaned


class TestMathInvariants:
    def test_projection_full_column_rank_ch9_ex1(self) -> None:
        A = [[1, 0], [1, 1], [1, 2]]
        b = [6, 0, 0]
        res, inv = verify_projection("matrix", matrix_a=A, vector_b=b)
        assert res["case_type"] == "full_column_rank"
        assert res["rank"] == 2
        assert np.allclose(res["p"], [5, 2, -1], atol=1e-9)
        assert np.allclose(res["e"], [1, -2, 1], atol=1e-9)
        assert res["err_sq"] == pytest.approx(6.0, abs=1e-9)
        assert res["sympy_exact_p"] == ["5", "2", "-1"]
        assert inv["invariants_passed"] is True
        assert inv["orthogonality_at_e_norm"] < 1e-10

    def test_projection_rank_deficient_ch9_ex2_never_inverts_singular_ata(self) -> None:
        A = [[1, 2, 1], [0, 1, 1], [-1, 0, 1]]
        b = [1, 11, -3]
        res, inv = verify_projection("matrix", matrix_a=A, vector_b=b)
        assert res["case_type"] == "rank_deficient"
        assert res["rank"] == 2
        assert res["x_hat_unique"] is None
        assert np.allclose(res["p"], [5, 3, 1], atol=1e-9)
        assert inv["invariants_passed"] is True
        assert inv["orthogonality_at_e_norm"] < 1e-10

    def test_projection_zero_matrix(self) -> None:
        res, inv = verify_projection("matrix", matrix_a=[[0, 0], [0, 0]], vector_b=[3, 4])
        assert res["case_type"] == "zero"
        assert res["p"] == [0.0, 0.0]
        assert res["err_norm"] == pytest.approx(5.0)
        assert inv["invariants_passed"] is True

    def test_polynomial_parabola_ch9_ex3(self) -> None:
        pts = [{"t": 0, "y": 12}, {"t": 1, "y": 8}, {"t": 2, "y": 16}, {"t": 3, "y": 16}]
        res, inv = verify_projection("polynomial", points=pts, degree=2)
        assert res["ok"] is True
        assert np.allclose(res["coeffs"], [11, -1, 1], atol=1e-9)
        assert res["sse"] == pytest.approx(20.0, abs=1e-9)
        assert inv["invariants_passed"] is True

    @pytest.mark.parametrize(
        "mat,expected_rank,expected_sigmas",
        [
            ([[14, 10, 19], [-2, 20, 8]], 2, [30.0, 15.0]),
            ([[4, 8, 8], [3, 6, 6]], 1, [15.0, 0.0]),
            ([[1, 2], [4, 8]], 1, [math.sqrt(85.0), 0.0]),
            ([[0, 0], [0, 0], [0, 0]], 0, [0.0, 0.0]),
        ],
    )
    def test_svd_and_moore_penrose_invariants(
        self, mat: list[list[float]], expected_rank: int, expected_sigmas: list[float]
    ) -> None:
        res, inv = verify_svd(mat)
        assert res["rank"] == expected_rank
        assert np.allclose(res["sigmas"], expected_sigmas, atol=1e-7)
        assert inv["sigmas_non_negative"] is True
        assert inv["recon_err"] < 1e-9
        assert inv["u_orth_err"] < 1e-9
        assert inv["v_orth_err"] < 1e-9
        assert inv["mp_cond1_err"] < 1e-9
        assert inv["mp_cond2_err"] < 1e-9
        assert inv["mp_cond3_err"] < 1e-9
        assert inv["mp_cond4_err"] < 1e-9
        assert inv["invariants_passed"] is True

    def test_symmetric_cholesky_and_five_norms(self) -> None:
        # Ch.10 SPD [[1,2],[2,6]]
        res, inv = verify_symmetric([[1, 2], [2, 6]])
        assert res["is_symmetric"] is True
        assert res["class_code"] == "PD"
        assert res["cholesky"] is not None
        assert res["cholesky"]["check_err"] < 1e-10
        assert inv["invariants_passed"] is True

        # Non-symmetric PD [[1,2],[4,10]] -> PD via A_s, NO Cholesky
        res2, inv2 = verify_symmetric([[1, 2], [4, 10]])
        assert res2["is_symmetric"] is False
        assert res2["class_code"] == "PD"
        assert res2["cholesky"] is None
        assert inv2["invariants_passed"] is True

        # Exact norms check on [[1, -2], [3, 4]] (q10-4)
        res3, _ = verify_symmetric([[1, -2], [3, 4]])
        assert res3["norms"]["norm1"] == pytest.approx(6.0)
        assert res3["norms"]["norm_inf"] == pytest.approx(7.0)
        assert res3["norms"]["norm_f"] == pytest.approx(math.sqrt(30.0))
        assert res3["norms"]["norm2"] <= res3["norms"]["norm_f"] + 1e-9

    def test_math_schema_rejects_nan_inf_and_oversized(self) -> None:
        with pytest.raises(ValueError):
            SvdVerifyRequest(matrix_a=[[float("nan"), 1], [0, 1]])
        with pytest.raises(ValueError):
            SvdVerifyRequest(matrix_a=[[float("inf"), 1], [0, 1]])
        with pytest.raises(ValueError):
            SymmetricVerifyRequest(matrix_a=[[1, 2, 3], [4, 5, 6]])  # non-square
        with pytest.raises(ValueError):
            ProjectionVerifyRequest(mode="matrix", matrix_a=[[1] * 9], vector_b=[1])  # cols > 8
