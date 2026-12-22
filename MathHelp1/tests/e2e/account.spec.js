'use strict';
const { test, expect } = require('@playwright/test');
const { PASSWORD, newEmail, registerViaUi, loginViaUi } = require('./helpers');

test('đăng ký nhanh → hồ sơ → tải lại → đăng xuất → đăng nhập bằng username', async ({ page }) => {
  const { email } = await registerViaUi(page, 'Trần Lan Anh');
  await page.reload();
  await expect(page.locator('.user-nav-name')).toHaveText('Trần Lan Anh');

  await page.goto('settings.html#account');
  await expect(page.locator('#settings-account-body')).toContainText(email);
  const username = email.split('@')[0];
  await expect(page.locator('#settings-account-body')).toContainText('Tên đăng nhập: ' + username);
  await page.fill('#prof-name', 'Lan <b>Anh</b>');
  await page.click('[data-prof-av="amber-sigma"]');
  await page.click('#profile-edit-form button[type=submit]');
  await expect(page.locator('.user-nav-name')).toHaveText('Lan <b>Anh</b>'); // hiển thị như văn bản
  await page.reload();
  await expect(page.locator('#prof-name')).toHaveValue('Lan <b>Anh</b>');
  await expect(page.locator('[data-prof-av="amber-sigma"]')).toHaveClass(/active/);

  await page.click('#btn-settings-logout');
  await expect(page.locator('#account-status-badge')).toHaveText('Chưa đăng nhập');
  await expect(page.locator('body')).not.toContainText(email);
  await page.reload();
  await expect(page.locator('#account-status-badge')).toHaveText('Chưa đăng nhập');

  await loginViaUi(page, username);
  await expect(page.locator('#side-role-name')).toHaveText('Lan <b>Anh</b>');
});

test('đăng ký báo lỗi ngay tại trường: xác nhận sai, email trùng; giữ nội dung đã nhập', async ({ page, browser }) => {
  const { email } = await registerViaUi(page);
  const other = await (await browser.newContext()).newPage();
  await other.goto('register.html');
  await other.fill('#reg-name', 'Người Khác');
  await other.fill('#reg-email', email);
  await other.fill('#reg-pw', PASSWORD);
  await other.fill('#reg-pw2', 'khac');
  await other.click('#register-form button[type=submit]');
  await expect(other.locator('#reg-pw2-error')).toContainText('không khớp');
  await other.fill('#reg-pw2', PASSWORD);
  await other.click('#register-form button[type=submit]');
  await expect(other.locator('#reg-email-error')).toContainText('đã được đăng ký');
  await expect(other.locator('#reg-name')).toHaveValue('Người Khác');
});

test('trình tạo tài khoản 3 bước: xem trước, lưu avatar, mục tiêu, theme, accent', async ({ page, browser }) => {
  const email = newEmail();
  await page.goto('create-account.html');
  await page.click('#btn-wiz-next');
  await expect(page.locator('#wiz-name-error')).toBeVisible();
  await page.fill('#wiz-name', 'Gia Huy');
  await page.fill('#wiz-email', email);
  await page.fill('#wiz-pw', PASSWORD);
  await expect(page.locator('#card-preview-name')).toHaveText('Gia Huy');
  await page.click('#btn-wiz-next');
  await page.click('[data-pick-avatar="emerald-vec"]');
  await page.fill('#wiz-goal', 'Đạt điểm A');
  await page.uncheck('input[name="wiz-ch"][value="10"]');
  await page.click('#btn-wiz-next');
  await page.click('[data-wiz-theme="dark"]');
  await page.click('[data-wiz-accent="violet"]');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.click('#btn-wiz-finish');
  await page.waitForURL('**/app.html#/overview');

  const second = await (await browser.newContext()).newPage(); // máy khác
  await loginViaUi(second, email);
  await expect(second.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(second.locator('html')).toHaveAttribute('data-accent', 'violet');
  await second.goto('settings.html');
  await expect(second.locator('#prof-goal')).toHaveValue('Đạt điểm A');
  await expect(second.locator('[data-prof-av="emerald-vec"]')).toHaveClass(/active/);
  const me = await second.evaluate(() => window.MathHelpStorage.getCurrentUser());
  expect(me.focusChapters).toEqual([9, 11, 13]);
});

test('wizard: email trùng đưa về đúng bước 1', async ({ page, browser }) => {
  const { email } = await registerViaUi(page);
  const p = await (await browser.newContext()).newPage();
  await p.goto('create-account.html');
  await p.fill('#wiz-name', 'Gia Huy');
  await p.fill('#wiz-email', email);
  await p.fill('#wiz-pw', PASSWORD);
  await p.click('#btn-wiz-next');
  await p.click('#btn-wiz-next');
  await p.click('#btn-wiz-finish');
  await expect(p.locator('#wiz-email-error')).toContainText('đã được đăng ký');
  await expect(p.locator('#wiz-email')).toBeVisible();
});

test('sai mật khẩu: thông báo chung, vẫn ở trang đăng nhập; next chỉ nhận trang nội bộ', async ({ page, context }) => {
  const { email } = await registerViaUi(page);
  await context.clearCookies();
  await page.goto('login.html');
  await page.fill('#login-id', email);
  await page.fill('#login-pw', 'saimatkhau');
  await page.click('#login-form button[type=submit]');
  await expect(page.locator('#login-feedback')).toContainText('không đúng');
  await expect(page.locator('#login-id')).toHaveValue(email);
  await loginViaUi(page, email, { next: 'https://evil.example/' });
  expect(new URL(page.url()).host).toBe('127.0.0.1:8791');
  await loginViaUi(page, email, { next: 'app.html#/lesson/11' });
  await expect(page).toHaveURL(/app\.html#\/lesson\/11$/);
});

test('ô ghi nhớ quyết định thời hạn cookie; cookie là HttpOnly', async ({ page, context }) => {
  const { email } = await registerViaUi(page);
  const cookie = async () => (await context.cookies()).find((c) => c.name === 'mathhelp.sid');
  await context.clearCookies();
  await loginViaUi(page, email, { remember: true });
  expect((await cookie()).expires).toBeGreaterThan(Date.now() / 1000 + 29 * 86400);
  expect((await cookie()).httpOnly).toBe(true);
  await context.clearCookies();
  await loginViaUi(page, email, { remember: false });
  expect((await cookie()).expires).toBe(-1);
});

test('A đăng xuất, B đăng nhập cùng trình duyệt: không thấy dữ liệu của nhau', async ({ page }) => {
  const a = await registerViaUi(page, 'Học Viên A');
  await page.goto('app.html#/lesson/9');
  await page.click('[data-set-status="completed"]');
  await expect(page.locator('#side-progress-mini')).toHaveText('1 / 13');
  await page.goto('settings.html');
  await page.click('[data-set-theme="dark"]');
  await expect(page.locator('.mh-toast')).toContainText('Đã cập nhật chủ đề');
  await page.click('#btn-settings-logout');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');

  await registerViaUi(page, 'Học Viên B');
  await expect(page.locator('#side-progress-mini')).toHaveText('0 / 13');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  const local = await page.evaluate(() => JSON.stringify(localStorage));
  expect(local).not.toContain(a.email);
  expect(local).not.toContain('Học Viên A');
});

test('đổi tài khoản ở tab khác: tab cũ cập nhật theo, không ghi nhầm người', async ({ page, context }) => {
  await registerViaUi(page, 'Học Viên A');
  await page.goto('app.html#/lesson/9');
  await expect(page.locator('#lesson-status-badge')).toHaveText('Đang học');
  const tab2 = await context.newPage();
  await tab2.goto('settings.html');
  await tab2.click('#btn-settings-logout');
  await expect(tab2.locator('#account-status-badge')).toHaveText('Chưa đăng nhập');
  await registerViaUi(tab2, 'Học Viên B');
  await expect(page.locator('#side-role-name')).toHaveText('Học Viên B');
  await expect(page.locator('#lesson-status-badge')).toHaveText('Chưa học');
});

test('khách: vào học từ trang đăng nhập, đổi chế độ xem không cấp quyền lưu', async ({ page }) => {
  await page.goto('login.html');
  await page.click('[data-guest-entry="instructor"]');
  await page.waitForURL('**/app.html#/overview');
  await expect(page.locator('#side-role-name')).toHaveText('Giảng viên (Xem trước)');
  await page.goto('app.html#/lesson/9');
  await expect(page.locator('.al-lesson-center')).toContainText('Chế độ Giảng viên');
  await page.click('[data-set-status="completed"]');
  await expect(page.locator('.mh-toast')).toContainText('chế độ Khách');
  await expect(page.locator('#lesson-status-badge')).toHaveText('Chưa học');
  await page.click('#btn-app-role-modal');
  await page.click('[data-app-role="student"]');
  await page.waitForURL('**/login.html'); // muốn lưu phải đăng nhập
});

test('đổi sang chế độ Khách khi đang đăng nhập nghĩa là đăng xuất, có hỏi trước', async ({ page }) => {
  await registerViaUi(page);
  page.once('dialog', (d) => d.accept());
  await page.click('#btn-app-role-modal');
  await page.click('[data-app-role="guest"]');
  await expect(page.locator('#side-role-name')).toHaveText('Khách tham quan');
});
