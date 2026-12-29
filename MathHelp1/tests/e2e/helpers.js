'use strict';
const { expect } = require('@playwright/test');

const PASSWORD = 'matkhau123';
let counter = 0;
const newEmail = () => `e2e${process.pid}x${Date.now().toString(36)}${counter++}@example.edu.vn`;

/** Đăng ký qua đúng biểu mẫu trên giao diện. */
async function registerViaUi(page, name = 'Lan Anh') {
  const email = newEmail();
  await page.goto('register.html');
  await page.fill('#reg-name', name);
  await page.fill('#reg-email', email);
  await page.fill('#reg-pw', PASSWORD);
  await page.fill('#reg-pw2', PASSWORD);
  await page.click('#register-form button[type=submit]');
  await page.waitForURL('**/app.html#/overview');
  await expect(page.locator('.user-nav-name')).toHaveText(name);
  return { email, name };
}

/** Đăng ký nhanh qua API, dùng khi bài test không nói về biểu mẫu đăng ký. */
async function signIn(page) {
  const session = await (await page.request.get('api/v1/auth/session')).json();
  const res = await page.request.post('api/v1/auth/register', {
    headers: { 'X-CSRF-Token': session.csrfToken },
    data: { fullName: 'Lan Anh', email: newEmail(), password: PASSWORD }
  });
  expect(res.status()).toBe(201);
}

async function loginViaUi(page, email, { remember = true, next = '' } = {}) {
  await page.goto('login.html' + (next ? '?next=' + encodeURIComponent(next) : ''));
  await page.fill('#login-id', email);
  await page.fill('#login-pw', PASSWORD);
  await page.setChecked('#login-remember', remember);
  await page.click('#login-form button[type=submit]');
  await page.waitForURL((url) => !url.pathname.endsWith('login.html'));
}

/** Thu thập lỗi console, lỗi JavaScript và tài nguyên hỏng. */
function watchProblems(page) {
  const problems = [];
  page.on('console', (m) => { if (m.type() === 'error') problems.push('console: ' + m.text()); });
  page.on('pageerror', (e) => problems.push('js: ' + e.message));
  page.on('response', (r) => { if (r.status() >= 400) problems.push(`${r.status()} ${r.url()}`); });
  page.on('requestfailed', (r) => {
    const reason = r.failure().errorText;
    if (reason !== 'net::ERR_ABORTED') problems.push(`${reason} ${r.url()}`);
  });
  return problems;
}

const card = (page, quizId) => page.locator(`[data-qcard="${quizId}"]`);

module.exports = { PASSWORD, newEmail, signIn, registerViaUi, loginViaUi, watchProblems, card };
