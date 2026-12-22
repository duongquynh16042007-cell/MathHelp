"""Section 14B — API Integration Tests: Content, Server Grading (29 Qs), Idempotency, Local Import, Feedback & Math Tools."""

from __future__ import annotations

from unittest.mock import patch

from fastapi.testclient import TestClient
from sqlalchemy.exc import OperationalError

from tests.conftest import register_and_get_csrf


def test_public_content_counts_and_zero_answer_key_leakage(client: TestClient) -> None:
    chapters = client.get("/api/v1/chapters").json()
    assert len(chapters) == 4

    lessons_resp = client.get("/api/v1/lessons?limit=50").json()
    assert lessons_resp["total"] == 13
    assert [item["id"] for item in lessons_resp["items"]] == list(range(1, 14))

    # Every single lesson 1..13 returns detail + public quick_check WITHOUT `correct`
    for lid in range(1, 14):
        les = client.get(f"/api/v1/lessons/{lid}").json()
        qc = les["quick_check"]
        assert qc is not None and qc["id"] == f"qc-{lid}"
        for opt in qc["options"]:
            assert "correct" not in opt
        assert "solution_html" not in qc
        assert "correct_option_id" not in qc

    # All 29 questions (13 quick_check + 16 practice) leak ZERO answers
    qs = client.get("/api/v1/questions?limit=50").json()
    assert qs["total"] == 29
    practice_qs = [q for q in qs["items"] if q["kind"] == "practice"]
    qc_qs = [q for q in qs["items"] if q["kind"] == "quick_check"]
    assert len(practice_qs) == 16 and len(qc_qs) == 13
    for q in qs["items"]:
        assert "answer" not in q
        assert "numeric_answer" not in q
        assert "correct_option_id" not in q
        assert "solution_html" not in q
        for opt in q["options"]:
            assert "correct" not in opt


def test_server_grading_ignores_fake_client_flags_and_deduplicates_double_submit(
    client: TestClient,
) -> None:
    _, csrf = register_and_get_csrf(client, email="grader@example.edu.vn")

    # Client trying to pass fake `isCorrect: true` is rejected by strict schema (422)
    tampered = client.post(
        "/api/v1/questions/q9-1/attempts",
        json={"operation_id": "op-tamper-1", "selected_option_id": "b", "isCorrect": True},
        headers={"X-CSRF-Token": csrf},
    )
    assert tampered.status_code == 422

    # Wrong answer first, then double-click with same operation_id -> deduplicated (1 row only)
    wrong1 = client.post(
        "/api/v1/questions/q9-1/attempts",
        json={"operation_id": "op-dup-1", "selected_option_id": "b"},
        headers={"X-CSRF-Token": csrf},
    )
    assert wrong1.status_code == 200
    assert wrong1.json()["is_correct"] is False
    assert wrong1.json()["deduplicated"] is False

    wrong_dup = client.post(
        "/api/v1/questions/q9-1/attempts",
        json={"operation_id": "op-dup-1", "selected_option_id": "b"},
        headers={"X-CSRF-Token": csrf},
    )
    assert wrong_dup.status_code == 200
    assert wrong_dup.json()["deduplicated"] is True
    assert wrong_dup.json()["attempt_id"] == wrong1.json()["attempt_id"]

    # Now submit correct numeric fraction for q9-2 (answer = 6, submitted '12/2')
    num_ok = client.post(
        "/api/v1/questions/q9-2/attempts",
        json={"operation_id": "op-num-ok", "numeric_input": "12/2"},
        headers={"X-CSRF-Token": csrf},
    )
    assert num_ok.status_code == 200
    assert num_ok.json()["is_correct"] is True
    assert num_ok.json()["parsed_numeric"] == 6.0

    # Submit symbolic expression -> returns unsupported without persisting bogus attempt
    sym_res = client.post(
        "/api/v1/questions/q9-2/attempts",
        json={"operation_id": "op-num-sym", "numeric_input": "sqrt(36)"},
        headers={"X-CSRF-Token": csrf},
    )
    assert sym_res.status_code == 200
    assert sym_res.json()["result_status"] == "unsupported"
    assert sym_res.json()["persisted"] is False

    # Submit quick-check inside Lesson 9 (qc-9)
    qc_ok = client.post(
        "/api/v1/questions/qc-9/attempts",
        json={"operation_id": "op-qc-9", "selected_option_id": "a"},
        headers={"X-CSRF-Token": csrf},
    )
    assert qc_ok.status_code == 200 and qc_ok.json()["is_correct"] is True

    # Verify history count (only 3 real attempts: wrong1, num_ok, qc_ok) and dashboard counts
    attempts = client.get("/api/v1/me/attempts").json()
    assert attempts["total"] == 3
    dash = client.get("/api/v1/me/dashboard").json()
    assert dash["practice_verified_solved"] == 1
    assert dash["quick_check_verified_solved"] == 1


def test_db_failure_rolls_back_and_does_not_report_success(client: TestClient) -> None:
    _, csrf = register_and_get_csrf(client, email="rollback@example.edu.vn")
    with patch("sqlalchemy.orm.Session.commit", side_effect=OperationalError("stmt", {}, Exception("disk"))):
        resp = client.post(
            "/api/v1/questions/q9-1/attempts",
            json={"operation_id": "op-fail-db", "selected_option_id": "a"},
            headers={"X-CSRF-Token": csrf},
        )
    assert resp.status_code == 500
    assert client.get("/api/v1/me/attempts").json()["total"] == 0


def test_controlled_local_import_idempotent_and_unverified_not_official_score(
    client: TestClient,
) -> None:
    _, csrf = register_and_get_csrf(client, email="migrate@example.edu.vn")
    payload = {
        "operation_id": "legacy-import-op-1",
        "import_settings": True,
        "import_reading_progress": True,
        "import_unverified_quiz_history": True,
        "settings": {"theme": "dark", "accent": "emerald", "rotationSpeed": 1.4},
        "lesson_status": {"9": "completed", "10": "in_progress"},
        "last_lesson_id": 9,
        "focus_chapters_legacy": [9, 11],
        "quiz_results": {
            "q9-1": {"correct": True, "attempts": 2},
            "q10-2": {"correct": True, "attempts": 1},
        },
    }
    r1 = client.post("/api/v1/me/local-import", json=payload, headers={"X-CSRF-Token": csrf})
    assert r1.status_code == 200
    body1 = r1.json()
    assert body1["already_processed"] is False
    assert body1["settings_imported"] is True
    assert body1["lessons_imported"] == 2
    assert body1["unverified_quiz_records_imported"] == 2

    # Replay same operation_id -> idempotent, zero duplicates
    r2 = client.post("/api/v1/me/local-import", json=payload, headers={"X-CSRF-Token": csrf})
    assert r2.status_code == 200
    assert r2.json()["already_processed"] is True

    # Official server-verified score MUST remain 0!
    dash = client.get("/api/v1/me/dashboard").json()
    assert dash["reading_completed"] == 1
    assert dash["practice_verified_solved"] == 0
    assert dash["unverified_local_quiz_count"] == 2
    assert dash["focus_lesson_ids"] == [9, 11]


def test_feedback_and_three_math_verification_endpoints(client: TestClient) -> None:
    # Guest feedback submission
    fb = client.post(
        "/api/v1/feedback",
        json={
            "display_name": "Minh K65",
            "consent_public_name": True,
            "topic": "Đối chiếu công thức / tài liệu",
            "message": "Kiểm tra lại ký hiệu ở Slide 8 Bài 9 rất hữu ích.",
        },
    )
    assert fb.status_code == 201
    assert fb.json()["status"] == "new"

    # Math Tool 1: Projection
    p_res = client.post(
        "/api/v1/math/projection",
        json={"mode": "matrix", "matrix_a": [[1, 0], [1, 1], [1, 2]], "vector_b": [6, 0, 0]},
    )
    assert p_res.status_code == 200
    assert p_res.json()["verified"] is True
    assert p_res.json()["credits_awarded"] is False

    # Math Tool 2: SVD
    s_res = client.post(
        "/api/v1/math/svd",
        json={"matrix_a": [[14, 10, 19], [-2, 20, 8]]},
    )
    assert s_res.status_code == 200
    assert s_res.json()["verified"] is True

    # Math Tool 3: Symmetric & Cholesky
    sym_res = client.post(
        "/api/v1/math/symmetric",
        json={"matrix_a": [[1, 2], [2, 6]]},
    )
    assert sym_res.status_code == 200
    assert sym_res.json()["verified"] is True
    assert sym_res.json()["result"]["cholesky"] is not None

    # Health endpoints
    assert client.get("/api/v1/health/live").status_code == 200
    assert client.get("/api/v1/health/ready").status_code == 200
