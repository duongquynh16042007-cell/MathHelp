'use strict';
const { test, expect } = require('@playwright/test');
const { PASSWORD, newEmail, registerViaUi, loginViaUi } = require('./helpers');

test('đăng ký nhanh → hồ sơ → tải lại → đăng xuất → đăng nhập bằng username', async ({ page }) => {
  const { email } = await registerViaUi(page, 'Trần Lan Anh');
  await page.reload();
  await expect(page.locator('.user-nav-name')).toHaveText('Trần Lan Anh');

  await page.goto('settings.html#account');
  await expect(page.locator('#settings-account-body')).toContainText(email.slice(0, 2) + '******@example.edu.vn');
  await expect(page.locator('body')).not.toContainText(email);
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
  await expect(page.locator('.user-nav-name')).toHaveText('Lan <b>Anh</b>');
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

test('chỉ còn Đăng nhập và Đăng ký; link tạo tài khoản cũ chuyển sang đăng ký', async ({ page }) => {
  await page.goto('create-account.html');
  await page.waitForURL('**/register.html');
  for (const name of ['login.html', 'register.html']) {
    await page.goto(name);
    await expect(page.locator('.auth-tab-link')).toHaveText(['Đăng nhập', 'Đăng ký']);
  }
  for (const name of ['index.html', 'login.html', 'register.html', 'settings.html', 'app.html#/overview']) {
    await page.goto(name);
    await page.waitForLoadState('networkidle');
    await expect(page.locator('a[href*="create-account"]')).toHaveCount(0);
  }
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
  await expect(page.locator('#side-progress-mini')).toHaveText('1 / 54');
  await page.goto('settings.html');
  await page.click('[data-set-theme="dark"]');
  await expect(page.locator('.mh-toast')).toContainText('Đã cập nhật chủ đề');
  await page.click('#btn-settings-logout');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');

  await registerViaUi(page, 'Học Viên B');
  await expect(page.locator('#side-progress-mini')).toHaveText('0 / 54');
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
  await page.waitForURL('**/login.html?next=*'); // tab cũ rời bài học ngay
  await registerViaUi(tab2, 'Học Viên B');
  await page.goto('app.html#/lesson/9');
  await expect(page.locator('.user-nav-name')).toHaveText('Học Viên B');
  await expect(page.locator('#lesson-status-badge')).toHaveText('Đang học');
});

test('khách chỉ xem được trang chính: mọi trang học đều đưa tới đăng nhập rồi quay lại đúng chỗ', async ({ page }) => {
  await page.goto('index.html');
  await expect(page.locator('#curriculum-grid .chapter-card').first()).toBeVisible();
  await page.locator('#curriculum-grid .chapter-card a').first().click();
  await page.waitForURL('**/login.html?next=*');
  await expect(page.locator('#login-feedback')).toContainText('cần đăng nhập');
  await expect(page.locator('[data-guest-entry]')).toHaveCount(0);
  for (const hash of ['#/overview', '#/practice', '#/tools/svd', '#/lesson/9']) {
    await page.goto('app.html' + hash);
    await page.waitForURL('**/login.html?next=*');
  }
  await page.click('.auth-tab-link:not(.active)'); // chưa có tài khoản: đăng ký xong cũng quay lại bài 9
  await expect(page).toHaveURL(/register\.html\?next=/);
  await page.fill('#reg-name', 'Lan Anh');
  await page.fill('#reg-email', newEmail());
  await page.fill('#reg-pw', PASSWORD);
  await page.fill('#reg-pw2', PASSWORD);
  await page.click('#register-form button[type=submit]');
  await expect(page).toHaveURL(/app\.html#\/lesson\/9$/);
  await expect(page.locator('.al-full-article')).toBeVisible();
});

test('chọn chế độ Khách khi đang đăng nhập nghĩa là đăng xuất, có hỏi trước, rồi về trang chính', async ({ page }) => {
  await registerViaUi(page);
  page.once('dialog', (d) => d.accept());
  await page.goto('index.html');
  await page.click('#btn-open-role-modal');
  await page.click('[data-modal-role="guest"]');
  await expect(page.locator('.nav-auth-btn').first()).toHaveText('Đăng nhập');
});

test('nút Google có ở cả hai trang; chưa cấu hình thì báo rõ', async ({ page }) => {
  for (const name of ['register.html', 'login.html']) {
    await page.goto(name);
    await page.click('[data-google-login]');
    await page.waitForURL('**/login.html?error=google_off');
    await expect(page.locator('#login-feedback')).toContainText('chưa được bật');
  }
});

test('cài đặt mở ngay ở hồ sơ; Giao diện đứng thứ hai, chỉnh sáng/tối nằm trong đó', async ({ page }) => {
  await registerViaUi(page);
  await page.click('.user-nav-pill');
  await page.waitForURL(/settings\.html$/);
  await expect(page.locator('#account-status-badge')).toHaveText('Đang đăng nhập');
  await expect(page.locator('.settings-menu-btn')).toHaveText([/Tài khoản/, /Giao diện/, /Hiệu ứng/, /Đọc bài/, /Dữ liệu/]);
  await expect(page.locator('.settings-menu-btn.active')).toContainText('Tài khoản');
  expect(await page.locator('.settings-panel-stack > section').evaluateAll((els) => els.map((el) => el.id)))
    .toEqual(['sec-account', 'sec-appearance', 'sec-motion', 'sec-reading', 'sec-data']);
  await expect(page.locator('#prof-name')).toBeInViewport();
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  await expect(page.locator('[data-theme-toggle]')).toHaveCount(0);
  await page.click('#sec-appearance [data-set-theme="dark"]');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
});

test('đổi mật khẩu: huỷ và "Không" giữ nguyên, "Có" mới đổi; sai mật khẩu cũ báo tại ô', async ({ page, context }) => {
  const { email } = await registerViaUi(page);
  await page.goto('settings.html');
  const form = page.locator('#password-form');
  const dialog = page.locator('#password-confirm');
  const fill = async (current, next, repeat = next) => {
    await page.click('#btn-password-open');
    await page.fill('#pw-current', current);
    await page.fill('#pw-new', next);
    await page.fill('#pw-new2', repeat);
  };
  await expect(form).toBeHidden();
  await fill(PASSWORD, 'matkhaumoi', 'khac');
  await page.click('#password-form button[type=submit]');
  await expect(page.locator('#pw-new2-error')).toContainText('không khớp');
  await page.click('#btn-password-cancel');
  await expect(form).toBeHidden();

  await fill(PASSWORD, 'matkhaumoi');
  await page.click('#password-form button[type=submit]');
  await expect(dialog).toContainText('Bạn có muốn đổi mật khẩu không?');
  await dialog.getByRole('button', { name: 'Không' }).click();
  await expect(form).toBeHidden();

  await fill('saimatkhau', 'matkhaumoi');
  await page.click('#password-form button[type=submit]');
  await dialog.getByRole('button', { name: 'Có', exact: true }).click();
  await expect(page.locator('#pw-current-error')).toContainText('không đúng');
  await page.fill('#pw-current', PASSWORD); // "Không" ở trên đã giữ mật khẩu cũ
  await page.click('#password-form button[type=submit]');
  await dialog.getByRole('button', { name: 'Có', exact: true }).click();
  await expect(page.locator('.mh-toast', { hasText: 'Đã đổi mật khẩu' })).toBeVisible();
  await expect(form).toBeHidden();
  await expect(page.locator('#pw-new')).toHaveValue('');

  await context.clearCookies();
  await page.goto('login.html');
  await page.fill('#login-id', email);
  await page.fill('#login-pw', PASSWORD);
  await page.click('#login-form button[type=submit]');
  await expect(page.locator('#login-feedback')).toContainText('không đúng');
  await page.fill('#login-pw', 'matkhaumoi');
  await page.click('#login-form button[type=submit]');
  await page.waitForURL('**/app.html#/overview');
});

test('máy chủ bản cũ không báo loại tài khoản: nhắc khởi động lại, không nhận nhầm là tài khoản Google', async ({ page }) => {
  await registerViaUi(page);
  await page.route('**/api/v1/auth/session', async (route) => {
    const response = await route.fetch();
    const body = await response.json();
    delete body.user.hasPassword;
    await route.fulfill({ response, json: body });
  });
  await page.goto('settings.html');
  await expect(page.locator('#password-note')).toContainText('mở lại MO-MATHHELP.bat');
  await expect(page.locator('#password-note')).not.toContainText('Google');
  await expect(page.locator('#btn-password-open')).toBeHidden();
});

test('tải ảnh đại diện từ máy: xem trước, lưu, hiện ở mọi trang; chọn mẫu có sẵn thì thôi dùng ảnh', async ({ page }) => {
  await registerViaUi(page);
  await page.goto('settings.html');
  const photo = page.locator('[data-prof-photo]');
  await expect(photo).toBeHidden();
  await page.setInputFiles('#input-avatar', { name: 'a.png', mimeType: 'image/png', buffer: Buffer.from('khong phai anh') });
  await expect(page.locator('#prof-feedback')).toContainText('Không đọc được ảnh');
  await page.setInputFiles('#input-avatar', 'public/assets/images/hero-3d-crystal.jpg');
  await expect(photo).toHaveClass(/active/);
  await expect(page.locator('.user-nav-pill .mini-avatar')).toHaveText('✦'); // chưa lưu thì chưa đổi
  await page.click('#profile-edit-form button[type=submit]');
  const nav = page.locator('.user-nav-pill .mini-avatar');
  await expect(nav).toHaveAttribute('style', /api\/v1\/me\/avatar\?v=\d+/);
  const size = await page.evaluate(async () => {
    const image = await createImageBitmap(await (await fetch(window.MathHelpStorage.getCurrentUser().avatarUrl)).blob());
    return [image.width, image.height];
  });
  expect(size).toEqual([256, 256]);
  await page.goto('app.html#/overview');
  await expect(nav).toHaveAttribute('style', /me\/avatar/);

  await page.goto('settings.html');
  await page.fill('#prof-name', 'Tên Mới'); // chỉ đổi tên thì ảnh vẫn còn
  await page.click('#profile-edit-form button[type=submit]');
  await expect(page.locator('.user-nav-name')).toHaveText('Tên Mới');
  await expect(nav).toHaveAttribute('style', /me\/avatar/);
  await page.click('[data-prof-av="amber-sigma"]');
  await page.click('#profile-edit-form button[type=submit]');
  await expect(nav).toHaveText('Σ');
  await expect(photo).toBeHidden();
});
