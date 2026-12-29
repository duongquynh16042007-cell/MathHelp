'use strict';
// Chạy trên cả desktop và mobile.
const { test, expect } = require('@playwright/test');
const { watchProblems, signIn } = require('./helpers');

const PAGES = [
  ['index.html', '#curriculum-grid .chapter-card >> nth=12'],
  ['login.html', '#login-form'],
  ['register.html', '#register-form'],
  ['settings.html', '#settings-math-preview .math-matrix >> nth=0'],
  ['app.html#/overview', '.lesson-card-item >> nth=12'],
  ['app.html#/lesson/9', '.al-full-article #sec-objectives'],
  ['app.html#/lesson/16', '#lesson-figure svg'],
  ['app.html#/lesson/38', '#lesson-figure svg'],
  ['app.html#/lesson/45', '#lesson-figure svg'],
  ['app.html#/practice', '[data-qcard] >> nth=15'],
  ['app.html#/practice?lesson=45', '[data-qcard] >> nth=0'],
  ['app.html#/tools/graphs/28', '.lab-facts dd >> nth=0'],
  ['app.html#/tools/projection', '#proj-canvas'],
  ['app.html#/tools/svd', '#svd-canvas'],
  ['app.html#/tools/symmetric', '#sym-canvas']
];

for (const [path, marker] of PAGES) {
  test(`mở ${path}: đủ nội dung, không lỗi console, không thiếu tài nguyên`, async ({ page }) => {
    if (path.startsWith('app.html')) await signIn(page);
    const problems = watchProblems(page);
    await page.goto(path);
    await expect(page.locator(marker)).toBeVisible();
    await page.waitForLoadState('networkidle');
    expect(problems).toEqual([]);
    const text = await page.locator('body').innerText();
    expect(text).not.toMatch(/localStorage|[Dd]emo cục bộ|undefined|NaN/);
  });
}

test('mô hình 3D thực sự vẽ lên canvas và xoay', async ({ page }) => {
  await signIn(page);
  await page.goto('app.html#/lesson/11');
  await page.click('[data-read-mode="steps"]');
  const canvas = page.locator('#lesson-3d-canvas');
  await expect(canvas).toBeVisible();
  const snapshot = () => canvas.evaluate((c) => c.toDataURL());
  const first = await snapshot();
  expect(first.length).toBeGreaterThan(3000);
  await expect.poll(async () => (await snapshot()) !== first).toBe(true);
});
