"""Browser E2E coverage for learning, accounts, keyboard navigation and touch viewports."""

from __future__ import annotations

import os
import socket
import subprocess
import sys
import time
import urllib.request
from collections.abc import Generator
from pathlib import Path

import pytest
from playwright.sync_api import Browser, BrowserContext, Page, sync_playwright

from app.config import BACKEND_DIR

FAILURE_DIR = Path(__file__).resolve().parent / "failure_artifacts"
FAILURE_DIR.mkdir(parents=True, exist_ok=True)


def _free_port() -> int:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        s.bind(("127.0.0.1", 0))
        return int(s.getsockname()[1])


def _launch_browser(p) -> Browser:
    for channel in ("msedge", "chrome", None):
        try:
            if channel:
                return p.chromium.launch(headless=True, channel=channel)
            return p.chromium.launch(headless=True)
        except Exception:
            continue
    raise RuntimeError("No Chromium/Edge/Chrome browser found for Playwright E2E.")


@pytest.fixture(scope="module")
def live_server_url(browser_db_url: str) -> Generator[str]:
    port = _free_port()
    base_url = f"http://127.0.0.1:{port}"
    env = os.environ.copy()
    env.update(
        {
            "APP_ENV": "test",
            "DATABASE_URL": browser_db_url,
            "SECRET_KEY": "e2e-only-test-secret-key-at-least-32-chars",
            "EMAIL_TRANSPORT": "sandbox_memory",
            "RATE_LIMIT_ENABLED": "false",
            "PUBLIC_BASE_URL": base_url,
        }
    )
    # Run migrations + idempotent seed before starting Uvicorn
    mig = subprocess.run(
        [sys.executable, "-m", "alembic", "upgrade", "head"],
        cwd=str(BACKEND_DIR),
        env=env,
        capture_output=True,
        text=True,
    )
    assert mig.returncode == 0, mig.stderr
    seed = subprocess.run(
        [sys.executable, "-m", "app.cli", "seed"],
        cwd=str(BACKEND_DIR),
        env=env,
        capture_output=True,
        text=True,
    )
    assert seed.returncode == 0, seed.stderr

    proc = subprocess.Popen(
        [
            sys.executable,
            "-m",
            "uvicorn",
            "app.main:app",
            "--host",
            "127.0.0.1",
            "--port",
            str(port),
            "--log-level",
            "warning",
        ],
        cwd=str(BACKEND_DIR),
        env=env,
    )
    try:
        deadline = time.time() + 20.0
        while time.time() < deadline:
            try:
                with urllib.request.urlopen(f"{base_url}/api/v1/health/ready", timeout=2) as r:
                    if r.status == 200:
                        break
            except Exception:
                time.sleep(0.25)
        else:
            raise RuntimeError("Live Uvicorn server failed to start for Playwright E2E.")
        yield base_url
    finally:
        proc.terminate()
        try:
            proc.wait(timeout=5)
        except subprocess.TimeoutExpired:
            proc.kill()


@pytest.fixture(scope="module")
def browser() -> Generator[Browser]:
    with sync_playwright() as p:
        b = _launch_browser(p)
        yield b
        b.close()


def _attach_error_collectors(page: Page) -> tuple[list[str], list[str], list[str]]:
    console_errs: list[str] = []
    page_errs: list[str] = []
    net_errs: list[str] = []
    page.on("console", lambda m: console_errs.append(m.text) if m.type == "error" else None)
    page.on("pageerror", lambda e: page_errs.append(str(e)))
    page.on(
        "response",
        lambda r: net_errs.append(f"{r.status} {r.url}")
        if r.status >= 500 or (r.status == 404 and "/api/" in r.url)
        else None,
    )
    return console_errs, page_errs, net_errs


@pytest.mark.e2e
def test_e2e_full_journey_15_scenarios(live_server_url: str, browser: Browser) -> None:
    ctx1: BrowserContext = browser.new_context(viewport={"width": 1366, "height": 768})
    page = ctx1.new_page()
    console_errs, page_errs, net_errs = _attach_error_collectors(page)

    try:
        # 1. Landing page -> App navigation & verify 13 roadmap cards + 3D canvas
        page.goto(live_server_url + "/", wait_until="networkidle")
        page.wait_for_selector("#curriculum-grid .chapter-card")
        assert page.locator("#curriculum-grid .chapter-card").count() == 13
        assert page.locator("#studio-3d-canvas").is_visible()

        # 2. Open all 13 lessons without broken routes
        page.goto(live_server_url + "/app.html#/overview", wait_until="networkidle")
        page.wait_for_selector(".lesson-card-item")
        assert page.locator(".lesson-card-item").count() == 13
        for lid in range(1, 14):
            page.goto(f"{live_server_url}/app.html#/lesson/{lid}", wait_until="networkidle")
            page.wait_for_selector(".al-lesson-head h1")
            assert f"Bài {lid}" in page.locator(".al-code-head").inner_text()

        # 3. Quick Register (register.html) -> redirects to app.html#/overview
        page.goto(live_server_url + "/register.html", wait_until="networkidle")
        page.fill("#reg-name", "Nguyễn Quang Minh")
        page.fill("#reg-email", "e2e_quick@example.edu.vn")
        page.fill("#reg-pw", "StrongPass123!")
        page.fill("#reg-pw2", "StrongPass123!")
        page.click('#register-form button[type="submit"]')
        page.wait_for_url("**/app.html#/overview", timeout=10000)
        page.wait_for_selector(".user-nav-name")
        assert "Nguyễn Quang Minh" in page.locator(".user-nav-name").first.inner_text()

        # 6. Complete in-lesson Quick Check inside Lesson 9 (qc-9) + mark reading completed
        page.goto(live_server_url + "/app.html#/lesson/9", wait_until="networkidle")
        page.wait_for_selector('[data-read-mode="full"]')
        page.click('[data-read-mode="full"]')
        page.wait_for_selector('#sec-quickcheck input[name="lesson-qc"][value="a"]')
        page.check('#sec-quickcheck input[name="lesson-qc"][value="a"]')
        page.click("#btn-qc-check")
        page.wait_for_selector("#qc-feedback .callout-ok")
        page.click('[data-set-status="completed"]')
        page.wait_for_selector("#lesson-status-badge.pill-emerald")

        # 7. Practice 16 questions: submit numeric answer '6' for q9-2 & reload -> persisted!
        page.goto(live_server_url + "/app.html#/practice", wait_until="networkidle")
        page.wait_for_selector(".quiz-item-card")
        assert page.locator(".quiz-item-card").count() == 16
        page.fill("#qzin-q9-2", "6")
        page.click('[data-qz-check="q9-2"]')
        page.wait_for_selector("#qzfb-q9-2 .callout-ok")

        # 8. Reload keeps history & server-verified badge
        page.reload(wait_until="networkidle")
        page.wait_for_selector('[data-qz-badge="q9-2"]')
        assert "Đúng" in page.locator('[data-qz-badge="q9-2"]').inner_text() or "đúng" in page.locator('[data-qz-badge="q9-2"]').inner_text()

        # 11. Settings -> switch to Dark + Emerald -> reload -> persists on server!
        page.goto(live_server_url + "/settings.html", wait_until="networkidle")
        page.wait_for_selector('[data-set-theme="dark"]')
        page.click('[data-set-theme="dark"]')
        page.click('[data-set-accent="emerald"]')
        page.wait_for_timeout(400)
        page.reload(wait_until="networkidle")
        page.wait_for_timeout(400)
        assert page.evaluate("document.documentElement.dataset.theme") == "dark"
        assert page.evaluate("document.documentElement.dataset.accent") == "emerald"

        # 9. Second browser context logs into SAME account -> sees server data & dark theme!
        ctx2 = browser.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True)
        page2 = ctx2.new_page()
        page2.goto(live_server_url + "/login.html", wait_until="networkidle")
        page2.fill("#login-id", "e2e_quick@example.edu.vn")
        page2.fill("#login-pw", "StrongPass123!")
        page2.tap('#login-form button[type="submit"]')
        page2.wait_for_url("**/app.html#/overview", timeout=10000)
        page2.wait_for_selector(".stat-big")
        assert page2.evaluate("document.documentElement.dataset.theme") == "dark"
        assert page2.evaluate("document.documentElement.dataset.accent") == "emerald"
        assert page2.evaluate("document.documentElement.scrollWidth - window.innerWidth") <= 2
        overview_text = page2.locator("#app-content").inner_text()
        assert "1 / 13 bài" in overview_text
        assert "1 / 16 câu" in overview_text
        ctx2.close()

        # 14. Legacy localStorage controlled import (idempotent, never elevates score)
        page.goto(live_server_url + "/settings.html#data", wait_until="networkidle")
        page.evaluate(
            """() => {
                localStorage.setItem('mathhelp_demo_state_v1', JSON.stringify({
                    lessonStatus: {'10': 'completed'},
                    quizResults: {'q10-2': {correct: true, attempts: 1}},
                    settings: {theme: 'dark', accent: 'emerald'}
                }));
            }"""
        )
        page.reload(wait_until="networkidle")
        page.wait_for_selector("#btn-run-legacy-import")
        page.check("#imp-opt-quiz")
        page.click("#btn-run-legacy-import")
        page.wait_for_selector("#legacy-import-feedback .callout-ok")
        # Clicking again does not duplicate
        page.click("#btn-run-legacy-import")
        page.wait_for_selector("#legacy-import-feedback .callout-ok")
        assert "chống trùng lặp" in page.locator("#legacy-import-feedback").inner_text().lower() or "đã nhập" in page.locator("#legacy-import-feedback").inner_text().lower()

        # 5 & 10. Logout -> Register via 3-step Wizard (create-account.html) -> ZERO leakage of User 1!
        page.goto(live_server_url + "/settings.html#account", wait_until="networkidle")
        page.wait_for_selector("#btn-settings-logout")
        page.click("#btn-settings-logout")
        page.wait_for_selector("a[href='login.html']")

        # 4. 3-Step Onboarding Wizard registration
        page.goto(live_server_url + "/create-account.html", wait_until="networkidle")
        page.fill("#wiz-name", "Lê Thu Hà")
        page.fill("#wiz-email", "e2e_wizard@example.edu.vn")
        page.fill("#wiz-pw", "WizardPass123!")
        page.click("#btn-wiz-next")
        page.click("#btn-wiz-next")
        page.click("#btn-wiz-finish")
        page.wait_for_url("**/app.html#/overview", timeout=10000)
        page.wait_for_selector(".stat-big")
        dash2_text = page.locator("#app-content").inner_text()
        assert "0 / 13 bài" in dash2_text
        assert "0 / 16 câu" in dash2_text

        # 12. Submit Feedback on Landing page
        page.goto(live_server_url + "/#gop-y", wait_until="networkidle")
        page.fill("#fb-name", "Lê Thu Hà")
        page.fill("#fb-message", "Công cụ SVD và giả nghịch đảo hiển thị rất rõ ràng.")
        page.click('#feedback-form button[type="submit"]')
        page.wait_for_selector("#fb-status .callout-ok")

        # 15. All 3 Math Tools + Server Verification
        for tool_hash, verify_btn_id, verify_box_id in [
            ("#/tools/projection", "#btn-verify-proj-server", "#pm-server-verify"),
            ("#/tools/svd", "#btn-verify-svd-server", "#svd-server-verify"),
            ("#/tools/symmetric", "#btn-verify-sym-server", "#sym-server-verify"),
        ]:
            page.goto(live_server_url + "/app.html" + tool_hash, wait_until="networkidle")
            page.wait_for_selector(verify_btn_id)
            page.click(verify_btn_id)
            page.wait_for_selector(f"{verify_box_id} .callout-ok", timeout=10000)

        # 13. Offline / Network loss does NOT report sync success
        page.goto(live_server_url + "/app.html#/practice", wait_until="networkidle")
        page.wait_for_selector("#qzin-q9-2")
        ctx1.set_offline(True)
        page.fill("#qzin-q9-2", "6")
        page.click('[data-qz-check="q9-2"]')
        page.wait_for_selector("#qzfb-q9-2 .callout-err")
        assert "Không thể nộp bài" in page.locator("#qzfb-q9-2").inner_text()
        ctx1.set_offline(False)

        assert not page_errs, f"Uncaught page errors: {page_errs}"
        assert not net_errs, f"Unexpected 5xx/404 API errors: {net_errs}"
        # Ignore intentional offline error log from scenario 13
        real_console_errs = [e for e in console_errs if "ERR_INTERNET_DISCONNECTED" not in e and "Failed to fetch" not in e]
        assert not real_console_errs, f"Console errors: {real_console_errs}"
    except Exception:
        page.screenshot(path=str(FAILURE_DIR / "e2e_main_failure.png"), full_page=True)
        raise
    finally:
        ctx1.close()


@pytest.mark.e2e
@pytest.mark.parametrize(
    "width,height",
    [(390, 844), (768, 1024), (1366, 768), (1920, 1080)],
)
def test_e2e_viewports_overflow_reduced_motion_and_keyboard(
    live_server_url: str,
    browser: Browser,
    width: int,
    height: int,
) -> None:
    ctx = browser.new_context(
        viewport={"width": width, "height": height},
        reduced_motion="reduce",
    )
    page = ctx.new_page()
    page_errs: list[str] = []
    page.on("pageerror", lambda e: page_errs.append(str(e)))
    try:
        for path in ("/", "/app.html#/overview", "/app.html#/lesson/9", "/login.html", "/settings.html"):
            page.goto(live_server_url + path, wait_until="networkidle")
            overflow = page.evaluate("document.documentElement.scrollWidth - window.innerWidth")
            assert overflow <= 2, f"Horizontal overflow {overflow}px on {path} at {width}x{height}"
            if path == "/app.html#/lesson/9":
                # Verify keyboard step navigation (ArrowRight) works
                page.wait_for_selector("#al-step-counter")
                before = page.locator("#al-step-counter").inner_text()
                page.keyboard.press("ArrowRight")
                after = page.locator("#al-step-counter").inner_text()
                assert before != after
                assert page.evaluate("document.documentElement.classList.contains('reduce-motion')") is True
        assert not page_errs, f"Page errors at {width}x{height}: {page_errs}"
    except Exception:
        page.screenshot(path=str(FAILURE_DIR / f"viewport_{width}x{height}.png"), full_page=True)
        raise
    finally:
        ctx.close()


@pytest.mark.e2e
@pytest.mark.parametrize(("width", "height"), [(320, 568), (390, 844), (768, 1024), (820, 1180)])
def test_touch_viewport_and_rotation(
    live_server_url: str, browser: Browser, width: int, height: int
) -> None:
    """Mobile browsers can expand innerWidth when a grid overflows the device."""
    ctx = browser.new_context(
        viewport={"width": width, "height": height},
        is_mobile=True,
        has_touch=True,
        device_scale_factor=2,
        reduced_motion="reduce",
    )
    page = ctx.new_page()
    errors: list[str] = []
    page.on("pageerror", lambda exc: errors.append(str(exc)))

    def check_width(expected: int) -> None:
        actual = page.evaluate("Math.max(innerWidth, document.documentElement.scrollWidth)")
        assert actual <= expected + 1, f"{page.url}: {actual}px on {expected}px screen"

    try:
        page.goto(live_server_url + "/")
        page.wait_for_selector(".chapter-card")
        page.evaluate("document.documentElement.dataset.fontScale = 'lg'")
        assert page.locator(".nav-bar").evaluate("e => e.offsetHeight <= 72")
        page.tap("#nav-toggle")
        page.wait_for_selector("#nav-links.open")
        check_width(width)
        page.tap('#nav-links a[href="#lo-trinh"]')
        assert page.get_attribute("#nav-toggle", "aria-expanded") == "false"

        for path in ("login", "register", "create-account", "settings"):
            page.goto(f"{live_server_url}/{path}.html")
            check_width(width)
            if path == "login":
                assert page.locator("#login-id").evaluate("e => e.getBoundingClientRect().bottom <= innerHeight")
            if path == "settings":
                page.tap('[data-sec-jump="sec-account"]')
                assert page.locator("#sec-account").evaluate(
                    "e => e.getBoundingClientRect().top >= document.querySelector('header').offsetHeight"
                )

        page.goto(live_server_url + "/app.html#/lesson/9")
        page.wait_for_selector("#lesson-3d-canvas")
        assert page.locator(".al-nav-link").evaluate_all(
            """links => links.length === 4 && links.every(link => {
                const r = link.getBoundingClientRect();
                return r.height >= 40 && link.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
            })"""
        )
        page.tap("#btn-menu-open")
        page.wait_for_selector("#app-sidebar.open")
        page.tap("#btn-sidebar-close")
        assert page.get_attribute("#btn-menu-open", "aria-expanded") == "false"
        page.tap("#btn-open-search")
        page.fill("#global-search", "SVD")
        page.wait_for_selector(".al-search-hit")
        page.tap("#btn-close-search")
        page.tap('[data-l3d-scene="svd3d"]')
        page.tap("#al-btn-next")
        assert "2 /" in page.inner_text("#al-step-counter")
        assert page.locator("#al-step-card").evaluate(
            "e => e.getBoundingClientRect().top >= document.querySelector('header').offsetHeight"
        )
        page.tap('[data-read-mode="full"]')
        page.wait_for_selector(".al-full-article")
        check_width(width)
        page.goto(live_server_url + "/app.html#/lesson/13")
        page.locator(".al-code-head .pill", has_text="Bài 13").wait_for()
        page.wait_for_selector(".al-full-article")
        page.evaluate("document.documentElement.dataset.fontScale = 'lg'")
        check_width(width)
        page.set_viewport_size({"width": height, "height": width})
        check_width(height)
        page.set_viewport_size({"width": width, "height": height})

        for path, selector in (
            ("practice", ".quiz-item-card"),
            ("tools/projection", "#pm-grid-a"),
            ("tools/symmetric", "#sym-grid-a"),
            ("tools/svd", "#svd-grid-a"),
        ):
            page.goto(f"{live_server_url}/app.html#/{path}")
            page.wait_for_selector(selector)
            check_width(width)
            if path == "tools/projection":
                page.tap("#proj-mode-poly")
                page.wait_for_selector("#poly-rows")
                check_width(width)

        assert page.locator("#svd-grid-a").evaluate("e => e.scrollWidth <= e.clientWidth + 1")
        cell = page.locator("[data-svd-cell]").first
        cell.fill("3.25")
        page.set_viewport_size({"width": height, "height": width})
        page.wait_for_function(
            """() => {
                const c = document.querySelector('#svd-canvas');
                return Math.abs(c.width - devicePixelRatio * c.getBoundingClientRect().width) < 1;
            }"""
        )
        assert cell.input_value() == "3.25"
        check_width(height)
        assert not errors
    finally:
        ctx.close()
