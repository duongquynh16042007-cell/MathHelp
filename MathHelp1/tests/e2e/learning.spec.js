'use strict';
const fs = require('node:fs');
const { test, expect } = require('@playwright/test');
const { registerViaUi, loginViaUi, card } = require('./helpers');

test('hoàn thành bài 9: khớp ở sidebar, tổng quan, trang chủ, cài đặt sau khi tải lại', async ({ page, browser }) => {
  const { email } = await registerViaUi(page);
  await page.goto('app.html#/lesson/9');
  await expect(page.locator('#lesson-status-badge')).toHaveText('Đang học');
  await page.click('[data-set-status="completed"]');
  await expect(page.locator('#lesson-status-badge')).toHaveText('Đã hoàn thành');
  await page.reload(); // xem lại không làm hạ trạng thái
  await expect(page.locator('#lesson-status-badge')).toHaveText('Đã hoàn thành');
  await expect(page.locator('#side-progress-mini')).toHaveText('1 / 13');
  await page.goto('app.html#/overview');
  await expect(page.locator('.stats-row')).toContainText('8%');
  await expect(page.locator('.stats-row')).toContainText('1 / 4 chương');
  await page.goto('index.html');
  await expect(page.locator('#landing-progress-pill')).toHaveText('Tiến độ: 1 / 13 bài hoàn thành (8%)');
  await page.goto('settings.html');
  await expect(page.locator('#settings-data-summary')).toContainText('1/13 bài hoàn thành (8%)');

  const second = await (await browser.newContext()).newPage();
  await loginViaUi(second, email);
  await expect(second.locator('#side-progress-mini')).toHaveText('1 / 13');
});

test('mở bài chỉ gửi một yêu cầu ghi (không lặp vẽ → ghi → vẽ) và nhớ bài đang học dở', async ({ page }) => {
  await registerViaUi(page);
  let writes = 0;
  page.on('request', (r) => { if (r.method() === 'PUT') writes++; });
  await page.goto('app.html#/lesson/3');
  await expect(page.locator('#lesson-status-badge')).toHaveText('Đang học');
  await page.waitForTimeout(600);
  expect(writes).toBe(1);
  await page.goto('index.html');
  await expect(page.locator('#btn-landing-continue')).toHaveText('Tiếp tục học Bài 3 →');
});

test('nút cuối bài đánh dấu hoàn thành rồi sang bài tiếp', async ({ page }) => {
  await registerViaUi(page);
  await page.goto('app.html#/lesson/1');
  await page.locator('#al-step-track [data-jump-step]').last().click();
  await page.click('#al-btn-next');
  await expect(page).toHaveURL(/#\/lesson\/2$/);
  await expect(page.locator('#side-progress-mini')).toHaveText('1 / 13');
});

test('luyện tập: sai → đúng → sai = 3 lần, 1 câu đã giải; dấu phẩy; còn nguyên sau tải lại', async ({ page }) => {
  await registerViaUi(page);
  await page.goto('app.html#/practice');
  const q = card(page, 'q9-2');
  for (const [value, text, attempts] of [['7', 'Chưa chính xác', 1], ['6,0', 'Chính xác!', 2], ['5', 'Chưa chính xác', 3]]) {
    await q.locator('input').fill(value);
    await q.locator('[data-qz-check]').click();
    await expect(q.locator('[role=status]')).toContainText(text);
    await expect(q.locator('[role=status]')).toContainText('Số lần làm câu này: ' + attempts);
  }
  await expect(page.locator('#quiz-solved-pill')).toHaveText('Đã làm đúng: 1 / 16 câu');
  await page.reload();
  await expect(page.locator('#quiz-solved-pill')).toHaveText('Đã làm đúng: 1 / 16 câu');
  await expect(q.locator('[data-qz-solved]')).toBeVisible();
});

test('trộn phương án vẫn chấm đúng; gợi ý tải riêng; nhấp đúp chỉ tính một lần', async ({ page }) => {
  await registerViaUi(page);
  await page.goto('app.html#/practice?lesson=9');
  for (let i = 0; i < 3; i++) await page.click('#btn-shuffle-quiz');
  const q = card(page, 'q9-1');
  await q.locator('[data-qz-hint]').click();
  await expect(q.locator('.hint-box')).toContainText('trực giao');
  await q.locator('label', { hasText: 'AᵀA x̂ = Aᵀb' }).click();
  await q.locator('[data-qz-check]').evaluate((b) => { b.click(); b.click(); });
  await expect(q.locator('[role=status]')).toContainText('Chính xác!');
  await expect(q.locator('[role=status]')).toContainText('Số lần làm câu này: 1');
});

test('mất phản hồi rồi bấm lại: không tính thêm lần làm, không báo lưu giả', async ({ page }) => {
  await registerViaUi(page);
  await page.goto('app.html#/practice');
  const q = card(page, 'q10-2');
  await q.locator('input').fill('5');
  // Máy chủ nhận và lưu, nhưng trình duyệt không nhận được phản hồi.
  await page.route('**/attempts', async (route) => { await route.fetch(); await route.abort(); }, { times: 1 });
  await q.locator('[data-qz-check]').click();
  await expect(q.locator('[role=status]')).toContainText('Chưa nộp được bài');
  await expect(q.locator('input')).toHaveValue('5');
  await q.locator('[data-qz-check]').click();
  await expect(q.locator('[role=status]')).toContainText('Số lần làm câu này: 1');
});

test('khách luyện tập: có phản hồi, không tính tiến độ', async ({ page }) => {
  await page.goto('app.html#/practice');
  const q = card(page, 'q11-3');
  await q.locator('input').fill('45');
  await q.locator('[data-qz-check]').click();
  await expect(q.locator('[role=status]')).toContainText('không được lưu');
  await expect(page.locator('#quiz-solved-pill')).toHaveText('Đã làm đúng: 0 / 16 câu');
});

test('API lỗi: không báo đã lưu ở tiến độ, cài đặt, góp ý; thử lại được', async ({ page }) => {
  await registerViaUi(page);
  await page.goto('app.html#/lesson/9');
  await expect(page.locator('#lesson-status-badge')).toHaveText('Đang học');
  const fail = (route) => (route.request().method() === 'GET' ? route.continue()
    : route.fulfill({ status: 500, json: { error: { code: 'INTERNAL_ERROR', message: 'Máy chủ gặp sự cố.', fields: {} } } }));
  await page.route('**/api/v1/**', fail);
  await page.click('[data-set-status="completed"]');
  await expect(page.locator('.mh-toast')).toContainText('Chưa lưu được');
  await expect(page.locator('#lesson-status-badge')).toHaveText('Đang học');
  await page.unroute('**/api/v1/**', fail);
  await page.click('.mh-toast-action');
  await expect(page.locator('#lesson-status-badge')).toHaveText('Đã hoàn thành');

  await page.goto('settings.html');
  await expect(page.locator('#account-status-badge')).toHaveText('Đang đăng nhập');
  await page.route('**/api/v1/**', fail);
  await page.click('[data-set-accent="blue"]');
  await expect(page.locator('.mh-toast').first()).toContainText('Chưa lưu được');
  await expect(page.locator('.mh-toast', { hasText: 'Đã đổi bảng màu' })).toHaveCount(0);

  await page.goto('index.html');
  await page.fill('#fb-name', 'Lan');
  await page.fill('#fb-message', 'Nội dung quan trọng');
  await page.click('#feedback-form button[type=submit]');
  await expect(page.locator('#fb-status')).toContainText('Chưa gửi được');
  await expect(page.locator('#fb-message')).toHaveValue('Nội dung quan trọng');
});

test('máy chủ không phản hồi lúc mở trang: vẫn đọc bài, có thông báo và nút thử lại', async ({ page }) => {
  await page.route('**/api/v1/**', (route) => route.abort());
  await page.goto('app.html#/lesson/9');
  await expect(page.locator('.mh-toast')).toContainText('Không kết nối được máy chủ');
  await expect(page.locator('#al-step-card')).toContainText('Mục tiêu học tập');
  await page.goto('app.html#/practice');
  await expect(page.locator('#app-content')).toContainText('Chưa tải được câu hỏi');
  await page.unroute('**/api/v1/**');
  await page.click('#btn-retry-quizzes');
  await expect(page.locator('[data-qcard]')).toHaveCount(16);
});

test('phiên hết hạn giữa chừng: ẩn dữ liệu cá nhân, đăng nhập lại quay về đúng bài', async ({ page, context }) => {
  const { email, name } = await registerViaUi(page);
  await page.goto('app.html#/lesson/10');
  await expect(page.locator('#lesson-status-badge')).toHaveText('Đang học');
  await context.clearCookies();
  await page.click('[data-set-status="completed"]');
  await expect(page.locator('.mh-toast')).toContainText('Phiên đăng nhập đã hết hạn');
  await expect(page.locator('#side-role-name')).toHaveText('Khách tham quan');
  await expect(page.locator('.user-nav-name')).toHaveCount(0);
  await page.click('.mh-toast-action');
  await page.waitForURL('**/login.html?next=*');
  await page.fill('#login-id', email);
  await page.fill('#login-pw', 'matkhau123');
  await page.click('#login-form button[type=submit]');
  await expect(page).toHaveURL(/app\.html#\/lesson\/10$/);
  await expect(page.locator('#side-role-name')).toHaveText(name);
  await expect(page.locator('#lesson-status-badge')).toHaveText('Đang học');
});

test('cài đặt: kéo thanh trượt gộp yêu cầu, giá trị cuối thắng, đủ mục sau tải lại', async ({ page }) => {
  await registerViaUi(page);
  await page.goto('settings.html');
  await expect(page.locator('#account-status-badge')).toHaveText('Đang đăng nhập');
  let patches = 0;
  page.on('request', (r) => { if (r.method() === 'PATCH') patches++; });
  await page.locator('#opt-rot-speed').evaluate((el) => {
    for (const v of ['0.4', '0.8', '1.4', '2', '2.2']) {
      el.value = v;
      el.dispatchEvent(new Event('input', { bubbles: true }));
    }
  });
  await page.click('[data-set-font="lg"]');
  await page.click('[data-set-width="wide"]');
  for (const id of ['opt-animations', 'opt-motion3d', 'opt-tilt', 'opt-particles', 'opt-slide-notes']) {
    await page.locator(`label:has(#${id}) .switch-track`).click();
  }
  await expect.poll(() => patches).toBeGreaterThan(0);
  await page.waitForTimeout(700);
  expect(patches).toBeLessThanOrEqual(4);
  await page.reload();
  await expect(page.locator('#account-status-badge')).toHaveText('Đang đăng nhập');
  const s = await page.evaluate(() => window.MathHelpStorage.getSettings());
  expect(s).toEqual({
    theme: 'light', accent: 'coral', animations: false, motion3d: false, tiltHover: false, particles: false,
    rotationSpeed: 2.2, fontScale: 'lg', readingWidth: 'wide', showSlideNotes: false
  });
  await page.click('#btn-reset-settings');
  await expect(page.locator('[data-set-font="md"]')).toHaveClass(/active/);
});

test('góp ý chứa HTML hiển thị như văn bản và còn sau tải lại', async ({ page }) => {
  await registerViaUi(page);
  await page.goto('index.html');
  const evil = '<img src=x onerror="window.hacked=1"> công thức sai';
  await page.fill('#fb-name', '<b>Lan</b>');
  await page.fill('#fb-message', evil);
  await page.click('#feedback-form button[type=submit]');
  await expect(page.locator('#fb-status')).toContainText('đã được gửi');
  await page.reload();
  await expect(page.locator('#saved-notes-list')).toContainText(evil);
  await expect(page.locator('#saved-notes-list')).toContainText('<b>Lan</b>');
  await expect(page.locator('#saved-notes-list img')).toHaveCount(0);
  expect(await page.evaluate(() => window.hacked)).toBeUndefined();
});

test('xuất JSON, đặt lại tiến độ, nhập lại có xem trước; JSON hỏng báo lỗi; dữ liệu demo cũ không bị tự gán', async ({ page }) => {
  await page.goto('index.html');
  await page.evaluate(() => localStorage.setItem('mathhelp_demo_state_v1', JSON.stringify({
    lessonStatus: { 1: 'completed', 2: 'completed' }, quizResults: { 'q9-1': { correct: true, attempts: 1 } },
    accounts: [{ email: 'cu@x.vn', passwordHash: 'abc' }]
  })));
  await registerViaUi(page);
  await expect(page.locator('#side-progress-mini')).toHaveText('0 / 13');
  await page.goto('app.html#/lesson/9');
  await page.click('[data-set-status="completed"]');
  await expect(page.locator('#side-progress-mini')).toHaveText('1 / 13');

  await page.goto('settings.html');
  const summary = page.locator('#settings-data-summary');
  await expect(summary).toContainText('1/13');
  const [download] = await Promise.all([page.waitForEvent('download'), page.click('#btn-export-json')]);
  const backup = fs.readFileSync(await download.path());
  page.on('dialog', (d) => d.accept());
  await page.click('#btn-reset-progress-all');
  await expect(summary).toContainText('0/13');

  await page.setInputFiles('#input-import-json', { name: 'hong.json', mimeType: 'application/json', buffer: Buffer.from('{hong') });
  await expect(page.locator('#settings-data-feedback')).toContainText('Không thể đọc');
  await page.setInputFiles('#input-import-json', { name: 'b.json', mimeType: 'application/json', buffer: backup });
  await expect(page.locator('#settings-data-feedback')).toContainText('Xem trước, chưa ghi gì');
  await expect(summary).toContainText('0/13');
  await page.click('#btn-import-apply');
  await expect(summary).toContainText('1/13');

  await page.click('#btn-import-legacy');
  await expect(page.locator('#settings-data-feedback')).toContainText('không thể chấm lại');
  await page.click('#btn-import-apply');
  await expect(summary).toContainText('3/13');
  expect(await page.evaluate(() => localStorage.getItem('mathhelp_demo_state_v1'))).not.toBeNull();
});
