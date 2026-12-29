'use strict';
const { test, expect } = require('@playwright/test');
const { registerViaUi, watchProblems } = require('./helpers');

const LESSON = /app\.html#\/lesson\/28$/;
const toasts = (page) => page.locator('.mh-toast-login');

async function enterAsGuest(page, query = '') {
  await page.goto('login.html' + query);
  await page.click('#btn-guest-login');
  await page.waitForURL(LESSON);
  await expect(page.locator('.al-lesson-head h1')).toHaveText('Hàm số và giới hạn');
}

test('nút khách mở thẳng Bài 1 Giải tích một biến, đọc được cả hai chế độ, không có lỗi', async ({ page }) => {
  const problems = watchProblems(page);
  await enterAsGuest(page, '?next=' + encodeURIComponent('app.html#/lesson/11'));
  await expect(page.locator('.user-nav-name')).toHaveText('Khách tham quan');
  await expect(page.locator('.guest-banner')).toContainText('Đăng ký miễn phí');
  await expect(page.locator('[data-set-status]')).toHaveCount(0);
  await expect(page.locator('#sec-examples')).toBeVisible();
  await page.click('[data-read-mode="steps"]');
  await expect(page.locator('#al-step-card')).toBeVisible();
  await page.click('[data-theme-toggle]'); // chỉ nhớ trên trình duyệt này
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(page.locator('.al-lesson-head h1')).toHaveText('Hàm số và giới hạn');
  await expect(page.locator('.mh-toast-error')).toHaveCount(0);
  expect(problems.filter((p) => !p.includes('favicon.ico') && !/^console: .*404/.test(p))).toEqual([]);
});

test('khách bấm phần khác: báo ở góc, giữ nguyên trang và chỗ đọc; đăng nhập xong tới đúng bài đã bấm', async ({ page, browser }) => {
  const { email } = await registerViaUi(await (await browser.newContext()).newPage());
  await enterAsGuest(page);
  await page.evaluate(() => window.scrollTo({ top: 600, behavior: 'instant' }));
  const y = await page.evaluate(() => window.scrollY);
  expect(y).toBeGreaterThan(300);

  const other = page.locator('#sidebar-tree-root a[href="#/lesson/29"]');
  await other.click();
  await other.click();
  await other.click();
  await expect(toasts(page)).toHaveCount(1); // bấm nhiều lần không chồng lên nhau
  await expect(toasts(page)).toContainText('Bạn phải đăng nhập để học bài này.');
  await page.click('[data-top-tab="practice"]');
  await expect(toasts(page)).toHaveCount(1);
  await expect(toasts(page)).toContainText('Bạn phải đăng nhập để dùng phần này.');
  await page.click('[data-top-tab="overview"]');
  await page.click('#btn-tools-menu');
  await page.locator('#tools-menu a').first().click();
  await expect(page).toHaveURL(LESSON);
  expect(await page.evaluate(() => window.scrollY)).toBe(y);
  const box = await toasts(page).boundingBox();
  expect(box.x + box.width).toBeGreaterThan(1366 - 60); // nằm ở góc phải

  await page.click('#btn-open-search');
  await page.fill('#global-search', 'SVD');
  await page.locator('#search-results-list a').first().click();
  await expect(toasts(page)).toHaveCount(1);
  await expect(page).toHaveURL(LESSON);

  await other.click();
  await toasts(page).getByRole('button', { name: 'Đăng nhập' }).click();
  await page.waitForURL('**/login.html?next=*');
  await expect(page.locator('#already-signed-in-box')).toContainText('Khách tham quan'); // không bị đẩy ngược lại
  await page.fill('#login-id', email);
  await page.fill('#login-pw', 'matkhau123');
  await page.click('#login-form button[type=submit]');
  await page.waitForURL(/app\.html#\/lesson\/29$/);
  await expect(page.locator('.guest-banner')).toHaveCount(0);
  await page.click('[data-top-tab="practice"]');
  await expect(page).toHaveURL(/#\/practice$/);
  await expect(page.locator('[data-qcard]').first()).toBeVisible();
});

test('khách mở thẳng địa chỉ bị khóa: về Bài 1 kèm thông báo', async ({ page }) => {
  await enterAsGuest(page);
  for (const route of ['/lesson/9', '/practice', '/tools/svd', '/tools/graphs/28', '/overview']) {
    await page.goto('index.html');
    await page.goto('app.html#' + route);
    await expect(page).toHaveURL(LESSON);
    await expect(page.locator('.al-lesson-head h1')).toHaveText('Hàm số và giới hạn');
    await expect(toasts(page)).toHaveCount(1);
  }
  await page.evaluate(() => { window.location.hash = '#/lesson/40'; }); // đổi địa chỉ khi đang đọc
  await expect(page).toHaveURL(LESSON);
  await expect(page.locator('.al-lesson-head h1')).toHaveText('Hàm số và giới hạn');
});

test('trang chính và cài đặt của khách; thoát rồi đăng ký được tài khoản thật', async ({ page }) => {
  await enterAsGuest(page);
  await page.goto('index.html');
  await expect(page.locator('#btn-hero-learn')).toHaveAttribute('href', LESSON);
  await expect(page.locator('#btn-landing-continue')).toHaveAttribute('href', LESSON);
  await expect(page.locator('#curriculum-grid a[href^="app.html"]')).toHaveCount(1);
  await expect(page.locator('#curriculum-grid a[href^="login.html?next="]')).toHaveCount(12);

  await page.goto('settings.html');
  await expect(page.locator('#account-status-badge')).toHaveText('Tài khoản khách');
  for (const id of ['#profile-edit-form', '#password-section', '#btn-export-json', '#btn-reset-progress-all']) {
    await expect(page.locator(id)).toBeHidden();
  }
  await expect(page.locator('#settings-data-summary')).toContainText('Tài khoản khách không lưu dữ liệu');
  await page.click('[data-set-accent="blue"]');
  await page.reload();
  await expect(page.locator('[data-set-accent="blue"]')).toHaveClass(/active/);

  await registerViaUi(page, 'Người Thật');
  await expect(page.locator('[data-set-status], .continue-banner').first()).toBeVisible();
  await page.goto('settings.html');
  await expect(page.locator('#profile-edit-form')).toBeVisible();
  await expect(page.locator('#btn-export-json')).toBeVisible();
});

test('đăng nhập khách bằng email và mật khẩu công khai cũng chỉ vào Bài 1', async ({ page }) => {
  await page.goto('login.html');
  await page.fill('#login-id', 'khach@mathhelp.local');
  await page.fill('#login-pw', 'khach123');
  await page.click('#login-form button[type=submit]');
  await page.waitForURL(LESSON);
  await expect(page.locator('.guest-banner')).toBeVisible();
});
