"""Extract canonical backend/content/seed_data.json verbatim from js/data-lessons.js & js/data-quizzes.js.

Uses Playwright's headless browser JS engine (Edge/Chrome/Chromium) so that MathRender HTML helpers
produce 100% identical markup with zero manual transcription drift.
"""

from __future__ import annotations

import json
from pathlib import Path

from playwright.sync_api import sync_playwright

PROJECT_ROOT = Path(__file__).resolve().parent.parent.parent
OUT_PATH = Path(__file__).resolve().parent / "seed_data.json"

CHAPTERS = [
    {
        "id": "ch1",
        "num_label": "01",
        "label": "Chương 1",
        "title": "Chương 1. Ma trận & Định thức",
        "sort_order": 1,
        "lesson_ids": [1, 2, 3],
    },
    {
        "id": "ch2",
        "num_label": "02",
        "label": "Chương 2",
        "title": "Chương 2. Không gian véc tơ",
        "sort_order": 2,
        "lesson_ids": [4, 5, 6],
    },
    {
        "id": "ch3",
        "num_label": "03",
        "label": "Chương 3",
        "title": "Chương 3. Trị riêng & Phép chiếu",
        "sort_order": 3,
        "lesson_ids": [7, 8, 9],
    },
    {
        "id": "ch4",
        "num_label": "04",
        "label": "Chương 4",
        "title": "Chương 4. Đối xứng, SVD & A⁺",
        "sort_order": 4,
        "lesson_ids": [10, 11, 12, 13],
    },
]


def _chapter_for_lesson(lesson_id: int) -> str:
    for ch in CHAPTERS:
        if lesson_id in ch["lesson_ids"]:
            return ch["id"]
    raise ValueError(f"No chapter for lesson {lesson_id}")


def _launch_browser(p):
    for channel in ("msedge", "chrome", None):
        try:
            if channel:
                return p.chromium.launch(headless=True, channel=channel)
            return p.chromium.launch(headless=True)
        except Exception:
            continue
    raise RuntimeError("No Chromium/Edge/Chrome browser available for Playwright extraction.")


def main() -> None:
    mr_js = (PROJECT_ROOT / "js" / "math-render.js").read_text(encoding="utf-8")
    lessons_js = (PROJECT_ROOT / "js" / "data-lessons.js").read_text(encoding="utf-8")
    quizzes_js = (PROJECT_ROOT / "js" / "data-quizzes.js").read_text(encoding="utf-8")

    with sync_playwright() as p:
        browser = _launch_browser(p)
        page = browser.new_page()
        page.set_content("<!doctype html><html><body></body></html>")
        page.add_script_tag(content=mr_js)
        page.add_script_tag(content=lessons_js)
        page.add_script_tag(content=quizzes_js)
        extracted = page.evaluate(
            """() => ({
                lessons: window.MATHHELP_LESSONS || [],
                quizzes: window.MATHHELP_QUIZZES || []
            })"""
        )
        browser.close()

    raw_lessons = extracted["lessons"]
    raw_quizzes = extracted["quizzes"]

    lessons_out = []
    questions_out = []
    q_sort = 1

    for idx, les in enumerate(raw_lessons, start=1):
        lid = int(les["id"])
        lessons_out.append(
            {
                "id": lid,
                "chapter_id": _chapter_for_lesson(lid),
                "code": les["code"],
                "title": les["title"],
                "short_title": les["shortTitle"],
                "is_core": bool(les.get("isCore", False)),
                "group_label": les.get("group", ""),
                "source_note": les.get("sourceNote", ""),
                "summary": les.get("summary", ""),
                "keywords": les.get("keywords", []),
                "objectives": les.get("objectives", []),
                "sections": les.get("sections", []),
                "examples": les.get("examples", []),
                "cautions": les.get("cautions", []),
                "mistakes": les.get("mistakes", []),
                "related_tools": les.get("relatedTools", []),
                "sort_order": idx,
            }
        )

        qc = les.get("quickCheck")
        if qc:
            correct_opt = next((o["id"] for o in qc["options"] if o.get("correct")), None)
            if not correct_opt:
                raise ValueError(f"Lesson {lid} quickCheck has no correct option")
            questions_out.append(
                {
                    "id": f"qc-{lid}",
                    "lesson_id": lid,
                    "kind": "quick_check",
                    "answer_type": "mcq",
                    "title": f"Tự kiểm tra nhanh cuối {les['code']}: {les['shortTitle']}",
                    "question_html": qc["questionHTML"],
                    "options": [{"id": str(o["id"]), "text": str(o["text"])} for o in qc["options"]],
                    "unit_hint": None,
                    "sort_order": q_sort,
                    "answer_key": {
                        "correct_option_id": str(correct_opt),
                        "numeric_answer": None,
                        "abs_tolerance": 1e-3,
                        "rel_tolerance": 1e-6,
                        "grading_rules": {"mode": "exact_option_id"},
                        "hint": qc.get("hint", ""),
                        "solution_html": qc.get("explanation", ""),
                        "solution_policy": "after_attempt",
                    },
                }
            )
            q_sort += 1

    for q in raw_quizzes:
        qid = str(q["id"])
        lid = int(q["lessonId"])
        qtype = str(q["type"])
        if qtype == "mcq":
            correct_opt = next((o["id"] for o in q["options"] if o.get("correct")), None)
            if not correct_opt:
                raise ValueError(f"Quiz {qid} has no correct option")
            public_opts = [{"id": str(o["id"]), "text": str(o["text"])} for o in q["options"]]
            answer_key = {
                "correct_option_id": str(correct_opt),
                "numeric_answer": None,
                "abs_tolerance": 1e-3,
                "rel_tolerance": 1e-6,
                "grading_rules": {"mode": "exact_option_id"},
                "hint": q.get("hint", ""),
                "solution_html": q.get("solutionHTML", ""),
                "solution_policy": "after_attempt",
            }
        else:
            public_opts = []
            answer_key = {
                "correct_option_id": None,
                "numeric_answer": float(q["answer"]),
                "abs_tolerance": float(q.get("tolerance", 1e-3)),
                "rel_tolerance": 1e-6,
                "grading_rules": {"mode": "numeric_tolerance", "allow_fraction": True},
                "hint": q.get("hint", ""),
                "solution_html": q.get("solutionHTML", ""),
                "solution_policy": "after_attempt",
            }

        questions_out.append(
            {
                "id": qid,
                "lesson_id": lid,
                "kind": "practice",
                "answer_type": qtype,
                "title": q["title"],
                "question_html": q["questionHTML"],
                "options": public_opts,
                "unit_hint": q.get("unitHint"),
                "sort_order": q_sort,
                "answer_key": answer_key,
            }
        )
        q_sort += 1

    payload = {
        "schema_version": "1.0",
        "source": "MathHelp1 (js/data-lessons.js + js/data-quizzes.js)",
        "chapters": [
            {k: v for k, v in ch.items() if k != "lesson_ids"} for ch in CHAPTERS
        ],
        "lessons": lessons_out,
        "questions": questions_out,
    }
    OUT_PATH.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    print(
        f"Extracted {len(CHAPTERS)} chapters, {len(lessons_out)} lessons, "
        f"{len(questions_out)} questions (13 quick_check + 16 practice) -> {OUT_PATH}"
    )


if __name__ == "__main__":
    main()
