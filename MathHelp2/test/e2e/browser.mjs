import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';
import { PASSWORD } from '../helpers.mjs';

export const ROOT = path.resolve(import.meta.dirname, '../..');
export const QUESTIONS = JSON.parse(readFileSync(path.join(ROOT, 'content/questions.json'), 'utf8'));
export const byId = Object.fromEntries(QUESTIONS.map((q) => [q.id, q]));
export const wrongOption = (q) => q.opts.find((o) => o.id !== q.answer).id;

/** Trình duyệt thật. Đặt CHROME_PATH nếu muốn dùng Chrome/Edge có sẵn. */
export async function launch(t) {
  const executablePath = process.env.CHROME_PATH || undefined;
  if (executablePath && !existsSync(executablePath)) throw new Error('CHROME_PATH không tồn tại: ' + executablePath);
  const browser = await chromium.launch({ executablePath });
  t.after(() => browser.close());
  return browser;
}
/** Mỗi ngữ cảnh là một thiết bị độc lập. Lỗi JavaScript chưa xử lý làm kiểm thử thất bại. */
export async function device(t, browser, { width = 1280, height = 900, ...options } = {}) {
  const ctx = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce', ...options });
  const errors = [];
  ctx.on('page', (p) => p.on('pageerror', (e) => errors.push(e.message)));
  t.after(() => { if (errors.length) throw new Error('Lỗi JavaScript chưa xử lý: ' + errors.join(' | ')); });
  return ctx;
}
export async function open(ctx, url) {
  const page = await ctx.newPage();
  page.setDefaultTimeout(8000);
  await page.goto(url);
  await page.waitForSelector('.hero-lab');
  return page;
}
export async function auth(page, mode, username, password = PASSWORD) {
  await page.click('#btn-account');
  if (mode === 'register') await page.click('#auth-switch');
  await page.fill('#auth-user', username);
  await page.fill('#auth-pass', password);
  if (mode === 'register') await page.fill('#auth-pass2', password);
  await page.click('.dialog-body form [type=submit]');
  await page.waitForFunction((u) => document.getElementById('btn-account').textContent === u, username);
}
export const nav = (page, view) => page.click(`.nav-tab[data-view="${view}"]`);
export const saved = (page) => page.waitForFunction(() => /Đã lưu/.test(document.getElementById('save-text').textContent));
export const progressText = async (page) => { await nav(page, 'roadmap'); return page.textContent('.progress-box .mono'); };
export const markDone = async (page, chapter) => {
  await nav(page, 'roadmap');
  await page.click(`.open-ch-btn[data-ch="${chapter}"]`);
  await page.click('#btn-mark-done');
};
export const dialogButton = (page, name) => page.click(`.dialog-actions button:has-text("${name}")`);
export async function answerBank(page, id, option) {
  await nav(page, 'practice');
  await page.click('.prac-tab[data-tab="bank"]');
  await page.check(`#q-${id} input[value="${option}"]`);
  await page.click(`#q-${id} .grade-btn`);
}
export async function resultTiles(page) {
  await nav(page, 'practice');
  await page.click('.prac-tab[data-tab="results"]');
  await page.waitForSelector('#results-mount .tele-v');
  return page.locator('#results-mount .tele-v').allTextContents();
}
