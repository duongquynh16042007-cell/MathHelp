'use strict';
const fs = require('node:fs');
const { test, expect } = require('@playwright/test');
const { signIn, registerViaUi, loginViaUi, card } = require('./helpers');

test('hoàn thành bài 9: khớp ở sidebar, tổng quan, trang chủ, cài đặt sau khi tải lại', async ({ page, browser }) => {
  const { email } = await registerViaUi(page);
  await page.goto('app.html#/lesson/9');
  await expect(page.locator('#lesson-status-badge')).toHaveText('Đang học');
  await page.click('[data-set-status="completed"]');
  await expect(page.locator('#lesson-status-badge')).toHaveText('Đã hoàn thành');
  await page.reload(); // xem lại không làm hạ trạng thái
  await expect(page.locator('#lesson-status-badge')).toHaveText('Đã hoàn thành');
  await expect(page.locator('#side-progress-mini')).toHaveText('1 / 54');
  await page.goto('app.html#/overview');
  await expect(page.locator('.stats-row')).toContainText('2%');
  await expect(page.locator('.stats-row')).toContainText('1 / 4 bài');
  await page.goto('index.html');
  await expect(page.locator('#landing-progress-pill')).toHaveText('Tiến độ: 1 / 54 bài hoàn thành (2%)');
  await page.goto('settings.html');
  await expect(page.locator('#settings-data-summary')).toContainText('1/54 bài hoàn thành (2%)');

  const second = await (await browser.newContext()).newPage();
  await loginViaUi(second, email);
  await expect(second.locator('#side-progress-mini')).toHaveText('1 / 54');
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
  await page.click('[data-read-mode="steps"]');
  await page.locator('#al-step-track [data-jump-step]').last().click();
  await page.click('#al-btn-next');
  await expect(page).toHaveURL(/#\/lesson\/2$/);
  await expect(page.locator('#side-progress-mini')).toHaveText('1 / 54');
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
  await expect(page.locator('#quiz-solved-pill')).toHaveText('Đã làm đúng: 1 / 107 câu');
  await page.reload();
  await expect(page.locator('#quiz-solved-pill')).toHaveText('Đã làm đúng: 1 / 107 câu');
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

test('máy chủ không phản hồi lúc mở trang: chưa cho vào học, có nút thử lại', async ({ page }) => {
  await signIn(page);
  await page.route('**/api/v1/**', (route) => route.abort());
  await page.goto('app.html#/practice');
  await expect(page.locator('#app-content')).toContainText('Không kết nối được máy chủ');
  await expect(page.locator('#app-sidebar')).toBeHidden();
  await page.unroute('**/api/v1/**');
  await page.click('#btn-retry-session');
  await expect(page.locator('[data-qcard]').first()).toBeVisible();
});

test('phiên hết hạn giữa chừng: ẩn dữ liệu cá nhân, đăng nhập lại quay về đúng bài', async ({ page, context }) => {
  const { email, name } = await registerViaUi(page);
  await page.goto('app.html#/lesson/10');
  await expect(page.locator('#lesson-status-badge')).toHaveText('Đang học');
  await context.clearCookies();
  await page.click('[data-set-status="completed"]');
  await page.waitForURL('**/login.html?next=*');
  await page.fill('#login-id', email);
  await page.fill('#login-pw', 'matkhau123');
  await page.click('#login-form button[type=submit]');
  await expect(page).toHaveURL(/app\.html#\/lesson\/10$/);
  await expect(page.locator('.user-nav-name')).toHaveText(name);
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
  await expect(page.locator('#side-progress-mini')).toHaveText('0 / 54');
  await page.goto('app.html#/lesson/9');
  await page.click('[data-set-status="completed"]');
  await expect(page.locator('#side-progress-mini')).toHaveText('1 / 54');

  await page.goto('settings.html');
  const summary = page.locator('#settings-data-summary');
  await expect(summary).toContainText('1/54');
  const [download] = await Promise.all([page.waitForEvent('download'), page.click('#btn-export-json')]);
  const backup = fs.readFileSync(await download.path());
  page.on('dialog', (d) => d.accept());
  await page.click('#btn-reset-progress-all');
  await expect(summary).toContainText('0/54');

  await page.setInputFiles('#input-import-json', { name: 'hong.json', mimeType: 'application/json', buffer: Buffer.from('{hong') });
  await expect(page.locator('#settings-data-feedback')).toContainText('Không thể đọc');
  await page.setInputFiles('#input-import-json', { name: 'b.json', mimeType: 'application/json', buffer: backup });
  await expect(page.locator('#settings-data-feedback')).toContainText('Xem trước, chưa ghi gì');
  await expect(summary).toContainText('0/54');
  await page.click('#btn-import-apply');
  await expect(summary).toContainText('1/54');

  await page.click('#btn-import-legacy');
  await expect(page.locator('#settings-data-feedback')).toContainText('không thể chấm lại');
  await page.click('#btn-import-apply');
  await expect(summary).toContainText('3/54');
  expect(await page.evaluate(() => localStorage.getItem('mathhelp_demo_state_v1'))).not.toBeNull();
});

test('sidebar chỉ hiện chương và bài của môn đang chọn', async ({ page }) => {
  await signIn(page);
  const subject = (id) => page.locator(`[data-subject-id="${id}"]`);
  const lessons = page.locator('.tree-subject-body .tree-item:visible');
  await page.goto('app.html#/overview');
  await expect(page.locator('.tree-subject-btn')).toHaveCount(4);
  await expect(lessons).toHaveCount(0);
  await subject('dstt').click();
  await expect(lessons).toHaveCount(13);
  await subject('xstk').click(); // mở môn khác thì môn cũ đóng lại
  await expect(lessons).toHaveCount(14);
  await expect(subject('dstt')).toHaveAttribute('aria-expanded', 'false');
  await subject('xstk').click();
  await expect(lessons).toHaveCount(0);
  await page.goto('app.html#/lesson/30'); // vào học thì chỉ còn môn chứa bài đó
  await expect(page.locator('.tree-subject-btn')).toHaveCount(0);
  await expect(page.locator('[data-subject-id]')).toHaveCount(1);
  await expect(subject('gt1')).toBeVisible();
  await expect(page.locator('#side-lesson-count')).toHaveText('13 bài');
  await expect(page.locator('.tree-item.active')).toBeVisible();
  await expect(lessons).toHaveCount(13);
  await expect(page.locator('#app-sidebar')).not.toContainText(/Tài khoản|Cài đặt|Tiện ích|Đổi chế độ|Lan Anh/);
  await page.goto('app.html#/practice'); // luyện tập, tiện ích: vẫn là môn đang học
  await expect(page.locator('[data-subject-id]')).toHaveCount(1);
  await expect(subject('gt1')).toBeVisible();
});

test('tiện ích trên thanh trên cùng chỉ có công cụ và đồ thị của môn đang học', async ({ page }) => {
  await signIn(page);
  const menu = page.locator('#tools-menu');
  await page.goto('app.html#/lesson/28');
  await expect(menu).toBeHidden();
  for (const [lesson, name, count] of [[28, 'Giải tích một biến', 13], [41, 'Giải tích nhiều biến', 14], [14, 'Xác suất thống kê', 14]]) {
    await page.goto('app.html#/lesson/' + lesson);
    await page.click('#btn-tools-menu');
    await expect(menu).toContainText('Đồ thị · ' + name);
    await expect(menu.locator('a')).toHaveCount(count);
    await expect(menu).not.toContainText('SVD');
    await page.keyboard.press('Escape');
    await expect(menu).toBeHidden();
  }
  await page.click('#btn-tools-menu');
  await menu.locator('a').nth(1).click();
  await expect(page).toHaveURL(/#\/tools\/graphs\/15$/);
  await expect(menu).toBeHidden();
  await expect(page.locator('#btn-tools-menu')).toHaveClass(/active/);
  await expect(page.locator('#lesson-figure svg')).toBeVisible();
  await expect(page.locator('.tree-subject-current')).toContainText('Xác suất thống kê');

  await page.goto('app.html#/lesson/9');
  await page.click('#btn-tools-menu');
  await expect(menu.locator('a')).toHaveCount(3);
  await menu.locator('a', { hasText: 'SVD' }).click();
  await expect(page).toHaveURL(/#\/tools\/svd$/);
  await expect(page.locator('.tree-subject-current')).toContainText('Đại số tuyến tính');
});

test('mọi đồ thị trong tiện ích đều vẽ được', async ({ page }) => {
  await signIn(page);
  await page.goto('app.html#/overview');
  await expect(page.locator('.tree-subject-btn')).toHaveCount(4);
  for (let id = 14; id <= 54; id++) {
    await page.evaluate((n) => { window.location.hash = '#/tools/graphs/' + n; }, id);
    await expect(page.locator('.graph-head a')).toHaveAttribute('href', '#/lesson/' + id);
    await expect(page.locator('#lesson-figure svg')).toBeVisible();
  }
});

test('đồ thị chỉnh được tham số: thanh kéo, ô nhập, đặt lại, phóng to, nhớ khi chuyển đồ thị', async ({ page }) => {
  await signIn(page);
  await page.goto('app.html#/tools/graphs/30'); // y = x³ − 2x và tiếp tuyến
  const facts = page.locator('.lab-facts');
  const svg = page.locator('#lesson-figure svg');
  const box = (name) => page.locator(`.input[data-lab-param="${name}"]`);
  const slider = (name) => page.locator(`[type="range"][data-lab-param="${name}"]`);
  await expect(facts).toContainText('y = 10x − 16');
  const first = await svg.innerHTML();

  await slider('x0').fill('1');
  await expect(box('x0')).toHaveValue('1');
  await expect(facts).toContainText('y = x − 2');
  expect(await svg.innerHTML()).not.toBe(first);
  await box('c').fill('0');
  await expect(slider('c')).toHaveValue('0');
  await expect(facts).toContainText('y = 3x − 2');
  await box('c').fill(''); // đang xóa để gõ lại: giữ hình cũ
  await expect(facts).toContainText('y = 3x − 2');
  await box('c').fill('999'); // quá giới hạn thì dùng giá trị lớn nhất
  await box('c').blur();
  await expect(box('c')).toHaveValue('6');

  await page.click('.tool-tab-link >> text="Bài 4"');
  await expect(facts).toContainText('Điểm đối xứng');
  await page.click('.tool-tab-link >> text="Bài 3"');
  await expect(box('c')).toHaveValue('6');
  await page.click('[data-lab-reset]');
  await expect(facts).toContainText('y = 10x − 16');
  expect(await svg.innerHTML()).toBe(first);
  await page.click('[data-lab-zoom="1.25"]');
  expect(await svg.innerHTML()).not.toBe(first);

  await page.goto('app.html#/tools/graphs/40');
  await page.selectOption('[data-lab-param="fn"]', 'exp');
  await expect(facts).toContainText('7,38906');

  await page.goto('app.html#/tools/graphs/45'); // mặt cong: xoay rồi chỉnh thì vẫn giữ góc xoay
  const base = () => page.locator('#lesson-figure .axis').first().getAttribute('d');
  const before = await base();
  const area = await svg.boundingBox();
  await page.mouse.move(area.x + 200, area.y + 150);
  await page.mouse.down();
  await page.mouse.move(area.x + 320, area.y + 150);
  await page.mouse.up();
  const turned = await base();
  expect(turned).not.toBe(before);
  await slider('b').fill('1');
  await expect(facts).toContainText('cực tiểu');
  expect(await base()).toBe(turned);
});

test('quay lại trang chính thì về đúng môn và đúng thẻ bài vừa bấm vào học', async ({ page }) => {
  await signIn(page);
  await page.goto('index.html');
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  const card = page.locator('#curriculum-grid a[href="app.html#/lesson/20"]').first();
  const top = () => card.evaluate((el) => Math.round(el.getBoundingClientRect().top));
  for (const back of ['.al-back-link', '.al-brand']) {
    if (back === '.al-back-link') await page.click('[data-filter="xstk"]');
    await card.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
    const before = await top();
    await card.click();
    await expect(page.locator('.al-full-article')).toBeVisible();
    await page.click(back);
    await expect(page.locator('[data-filter="xstk"]')).toHaveClass(/active/);
    await page.waitForLoadState('load');
    await expect.poll(async () => Math.abs(await top() - before)).toBeLessThan(4);
  }
  await page.goto('app.html#/overview'); // đăng xuất thì lần sau trang chính mở từ đầu
  await page.evaluate(() => { window.MathHelpStorage.logoutAccount(); }); // không chờ: trang sẽ chuyển ngay
  await page.waitForURL('**/index.html');
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
});

test('vào bài là đọc toàn bài; quay lại trang chính rồi học tiếp thì về đúng chỗ đang đọc dở', async ({ page }) => {
  await signIn(page);
  await page.goto('app.html#/lesson/28');
  await expect(page.locator('[data-read-mode="full"]')).toHaveClass(/active/);
  const top = () => page.locator('#sec-examples').evaluate((el) => Math.round(el.getBoundingClientRect().top));
  await page.locator('#sec-examples').evaluate((el) => window.scrollTo({ top: el.offsetTop + 60, behavior: 'instant' }));
  await page.waitForTimeout(500);
  const before = await top();
  expect(Math.abs(before)).toBeLessThan(90);

  await page.click('.al-back-link');
  await page.waitForURL('**/index.html');
  await expect(page.locator('#btn-hero-learn')).toHaveText('Tiếp tục học GT1 Bài 1 →');
  await page.click('#btn-hero-learn');
  await expect(page.locator('#sec-examples')).toBeVisible();
  await expect.poll(async () => Math.abs(await top() - before)).toBeLessThan(4);

  await page.click('[data-read-mode="steps"]'); // từ từng bước sang toàn bài: vẫn ở đúng mục
  await page.locator('#al-step-track [data-jump-step]').last().click();
  await page.click('[data-read-mode="full"]');
  await expect(page.locator('#sec-quickcheck')).toBeInViewport();

  await page.goto('app.html#/lesson/29'); // bài khác thì mở từ đầu
  await expect(page.locator('h1')).toBeInViewport();
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
});

test('lộ trình đi lần lượt: Giải tích 1 → Giải tích 2 → Đại số tuyến tính → Xác suất thống kê', async ({ page }) => {
  await signIn(page);
  await page.goto('app.html#/overview');
  const order = await page.locator('.tree-subject-btn').evaluateAll((els) => els.map((el) => el.dataset.subjectId));
  expect(order).toEqual(['gt1', 'gt2', 'dstt', 'xstk']);
  for (const [last, next] of [[40, 41], [54, 1], [13, 14]]) { // bài cuối môn trước nối sang bài đầu môn sau
    await page.goto('app.html#/lesson/' + last);
    await page.click('[data-read-mode="steps"]');
    await page.locator('#al-step-track [data-jump-step]').last().click();
    await page.click('#al-btn-next');
    await expect(page).toHaveURL(new RegExp('#/lesson/' + next + '$'));
  }
});
