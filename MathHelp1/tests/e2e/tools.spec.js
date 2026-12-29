'use strict';
const { test, expect } = require('@playwright/test');
const { signIn } = require('./helpers');

test.beforeEach(({ page }) => signIn(page));

test('Ctrl+K tìm bài, mở kết quả, back/forward theo hash', async ({ page }) => {
  await page.goto('app.html#/overview');
  await expect(page.locator('.lesson-card-item').first()).toBeVisible();
  await page.keyboard.press('Control+k');
  await page.fill('#global-search', 'cholesky');
  await page.locator('.al-search-hit', { hasText: 'Công cụ: Đối xứng' }).click();
  await expect(page).toHaveURL(/#\/tools\/symmetric$/);
  await expect(page.locator('#sym-canvas')).toBeVisible();
  await page.goBack();
  await expect(page.locator('.lesson-card-item').first()).toBeVisible();
  await page.goForward();
  await expect(page.locator('#sym-canvas')).toBeVisible();
  await page.keyboard.press('Control+k');
  await page.keyboard.press('Escape');
  await expect(page.locator('#search-modal')).toBeHidden();
});

test('đổi theme giữ sau tải lại', async ({ page }) => {
  await page.goto('app.html#/overview');
  await page.click('[data-theme-toggle]');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.waitForResponse((r) => r.request().method() === 'PATCH' && r.ok());
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
});

async function fillMatrix(page, attr, rows) {
  for (const [i, row] of rows.entries()) {
    for (const [j, value] of row.entries()) await page.fill(`[${attr}="${i},${j}"]`, String(value));
  }
}

test('SVD của ma trận đơn vị: σ = 1, 1 và A⁺ = I', async ({ page }) => {
  await page.goto('app.html#/tools/svd');
  await page.selectOption('#svd-m', '2');
  await page.selectOption('#svd-n', '2');
  await fillMatrix(page, 'data-svd-cell', [[1, 0], [0, 1]]);
  await page.getByRole('button', { name: /^Phân tích SVD/ }).click();
  const out = page.locator('#svd-output');
  await expect(out).toContainText(/σ1 = 1\s*, σ2 = 1/);
  await expect(out).toContainText('trùng với ma trận nghịch đảo');
  // Thứ tự hiển thị: U, Σ, V, Σ⁺, A⁺.
  const matrices = await out.locator('.math-matrix').evaluateAll(
    (tables) => tables.map((t) => [...t.querySelectorAll('td')].map((td) => td.textContent).join(',')));
  expect(matrices[4]).toBe('1,0,0,1');
});

test('Cholesky của diag(4, 9): L = diag(2, 3), xác định dương', async ({ page }) => {
  await page.goto('app.html#/tools/symmetric');
  await page.selectOption('#sym-n', '2');
  await fillMatrix(page, 'data-sym-cell', [[4, 0], [0, 9]]);
  await page.getByRole('button', { name: /^Kiểm tra XĐD/ }).click();
  const out = page.locator('#sym-output');
  await expect(out).toContainText(/xác định dương/i);
  const cells = await out.locator('.math-matrix').first().locator('td').allInnerTexts();
  expect(cells).toEqual(['2', '0', '0', '3']);
});

test('chiếu b = (3, 4, 5) lên mặt phẳng tọa độ: p = (3, 4, 0), ||e||² = 25', async ({ page }) => {
  await page.goto('app.html#/tools/projection');
  await page.selectOption('#pm-rows', '3');
  await page.selectOption('#pm-cols', '2');
  await fillMatrix(page, 'data-a-cell', [[1, 0], [0, 1], [0, 0]]);
  for (const [i, v] of ['3', '4', '5'].entries()) await page.fill(`[data-b-cell="${i}"]`, v);
  await page.getByRole('button', { name: /^Tính hình chiếu/ }).click();
  const matrices = await page.locator('#pm-output .math-matrix').evaluateAll(
    (tables) => tables.map((t) => [...t.querySelectorAll('td')].map((td) => td.textContent).join(',')));
  expect(matrices).toContain('3,4,0'); // p
  expect(matrices).toContain('0,0,5'); // e
  await expect(page.locator('#pm-output')).toContainText('25');
});
