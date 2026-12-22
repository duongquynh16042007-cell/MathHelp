// Bảng nghiệm thu mục 5, chạy trên trình duyệt thật với cơ sở dữ liệu tạm.
import assert from 'node:assert/strict';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import test from 'node:test';
import { PASSWORD, startServer } from '../helpers.mjs';
import { QUESTIONS, ROOT, answerBank, auth, byId, device, dialogButton, launch, markDone, nav, open, progressText, resultTiles, saved, wrongOption } from './browser.mjs';

const FILE = pathToFileURL(path.join(ROOT, 'index.html')).href;
const guestKey = 'mathhelp_standalone_mvp_v1';

test('khách đang học rồi tạo tài khoản: có lựa chọn nhập, không nhập trùng, dữ liệu khách vẫn riêng', async (t) => {
  const srv = await startServer(t);
  const ctx = await device(t, await launch(t));
  const page = await open(ctx, srv.base);
  await markDone(page, 1);
  await answerBank(page, 'c1q1', byId.c1q1.answer);
  await page.waitForSelector('#fb-c1q1 .callout-mint');
  const before = await page.evaluate((k) => localStorage.getItem(k), guestKey);

  await auth(page, 'register', 'hoa');
  await page.waitForSelector('.dialog-body:has-text("Chỉ nhập nếu đó là phần bạn đã học")');
  assert.match(await page.textContent('.progress-box .mono'), /^0 \/ 13/, 'chưa nhập khi chưa chọn');
  await dialogButton(page, 'Nhập vào tài khoản');
  await page.waitForFunction(() => /^1 \/ 13/.test(document.querySelector('.progress-box .mono').textContent));
  await page.click('#btn-account');
  await page.click('[data-act="import"]');
  await page.waitForSelector('.dialog-body:has-text("Không có gì để nhập thêm")');
  await page.keyboard.press('Escape');
  assert.equal(await page.evaluate((k) => localStorage.getItem(k), guestKey), before);
  assert.equal((await resultTiles(page))[2], 'Chưa có dữ liệu', 'câu khách không thành lượt làm bài');

  // Người khác trên cùng máy từ chối nhập thì không bị hỏi lại.
  await page.click('#btn-account'); await page.click('[data-act="logout"]');
  await page.waitForFunction(() => document.getElementById('btn-account')?.textContent === 'Đăng nhập');
  assert.match(await page.textContent('.progress-box .mono'), /^1 \/ 13/, 'tiến độ khách còn nguyên');
  await auth(page, 'register', 'binh');
  await dialogButton(page, 'Không nhập');
  assert.match(await progressText(page), /^0 \/ 13/);
});

test('hai tài khoản trên cùng trình duyệt: không lẫn dữ liệu, nút Quay lại không lộ dữ liệu cũ', async (t) => {
  const srv = await startServer(t);
  const ctx = await device(t, await launch(t));
  const page = await open(ctx, srv.base);
  await auth(page, 'register', 'hoa');
  await markDone(page, 2); await saved(page);
  await answerBank(page, 'c1q1', byId.c1q1.answer);
  await page.waitForSelector('#fb-c1q1 .callout-mint');
  const other = await open(ctx, srv.base);
  assert.match(await progressText(other), /^1 \/ 13/);

  await page.click('#btn-account'); await page.click('[data-act="logout"]');
  for (const p of [page, other]) await p.waitForFunction(() => document.getElementById('btn-account')?.textContent === 'Đăng nhập' && document.querySelector('.progress-box'));
  assert.match(await other.textContent('.progress-box .mono'), /^0 \/ 13/, 'tab còn lại cũng về chế độ khách');
  await page.goto('about:blank');
  await page.goBack();
  await page.waitForSelector('.progress-box');
  assert.ok(!(await page.content()).includes('Tiến độ của hoa'));
  assert.equal(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.includes('pending')).length), 0);

  await auth(page, 'register', 'binh');
  assert.match(await progressText(page), /^0 \/ 13/);
  assert.equal((await resultTiles(page))[1], 'Chưa có dữ liệu');
});

test('hai thiết bị cùng tài khoản: học tiếp đúng bước, hợp nhất và hỏi khi mâu thuẫn', async (t) => {
  const srv = await startServer(t);
  const browser = await launch(t);
  const pc = await open(await device(t, browser), srv.base);
  await auth(pc, 'register', 'hoa');
  await pc.click('.open-ch-btn[data-ch="3"]');
  await pc.click('.tl-node[data-step="3"]');
  await saved(pc);

  const phone = await open(await device(t, browser, { width: 375, height: 800 }), srv.base);
  await auth(phone, 'login', 'hoa');
  assert.match(await phone.textContent('#hero-start-btn'), /Học tiếp \(Bài 3, bước 4\)/);
  await phone.click('#hero-start-btn');
  assert.match(await phone.textContent('.step-head-meta'), /BƯỚC 4/);

  // Máy tính tạm mất mạng; hai nơi hoàn thành hai chương khác nhau.
  await pc.context().setOffline(true);
  await pc.click('#btn-mark-done');
  await pc.waitForFunction(() => /Chưa lưu/.test(document.getElementById('save-text').textContent));
  await markDone(phone, 5); await saved(phone);
  await pc.context().setOffline(false);
  await pc.click('#save-retry', { timeout: 3000 }).catch(() => {}); // có thể đã tự gửi lại
  await saved(pc);
  assert.match(await progressText(pc), /^2 \/ 13/);

  // Mâu thuẫn thật: điện thoại bỏ rồi đánh dấu lại Bài 5, máy tính ngoại tuyến bỏ đánh dấu.
  await pc.click('.open-ch-btn[data-ch="5"]'); await saved(pc);
  await pc.context().setOffline(true);
  await pc.click('#btn-mark-done');
  await pc.waitForFunction(() => /Chưa lưu/.test(document.getElementById('save-text').textContent));
  await phone.click('#btn-mark-done'); await saved(phone);
  await phone.click('#btn-mark-done'); await saved(phone);
  await pc.context().setOffline(false);
  await pc.waitForSelector('.dialog-body:has-text("Bài 5")', { timeout: 15000 });
  await dialogButton(pc, 'Giữ theo nơi khác');
  assert.match(await pc.textContent('#btn-mark-done'), /Đã hoàn thành/);
  assert.match(await progressText(pc), /^2 \/ 13/);

  // Đặt lại trên điện thoại, máy tính không tự khôi phục.
  await nav(phone, 'roadmap');
  await phone.click('#btn-reset-progress');
  await dialogButton(phone, 'Đặt lại');
  await phone.waitForFunction(() => /^0 \/ 13/.test(document.querySelector('.progress-box .mono').textContent));
  await pc.evaluate(() => window.dispatchEvent(new Event('focus')));
  await pc.waitForFunction(() => /^0 \/ 13/.test(document.querySelector('.progress-box .mono').textContent));
});

test('mất mạng lúc lưu, tải lại trang, hết phiên: cảnh báo và không mất thay đổi', async (t) => {
  const srv = await startServer(t);
  const ctx = await device(t, await launch(t));
  const page = await open(ctx, srv.base);
  await auth(page, 'register', 'hoa');
  await saved(page);
  await page.route('**/api/progress', (r) => r.abort());
  await markDone(page, 4);
  await page.waitForFunction(() => /Chưa lưu/.test(document.getElementById('save-text').textContent));
  assert.equal(await page.isVisible('#save-retry'), true);
  await page.unroute('**/api/progress');
  await page.reload();
  await page.waitForSelector('.hero-lab');
  await saved(page);
  assert.match(await progressText(page), /^1 \/ 13/);

  srv.db.exec('DELETE FROM sessions');
  await markDone(page, 6);
  await page.waitForSelector('#notice-bar:has-text("hết hạn")');
  assert.match(await page.textContent('#save-text'), /Chưa lưu/);
  // Người khác đăng nhập trên máy này không nhận thay đổi của hoa.
  await page.click('#notice-bar button:has-text("Đăng nhập lại")');
  await page.click('#auth-switch');
  await page.fill('#auth-user', 'binh'); await page.fill('#auth-pass', PASSWORD); await page.fill('#auth-pass2', PASSWORD);
  await page.click('.dialog-body form [type=submit]');
  await page.waitForFunction(() => document.getElementById('btn-account')?.textContent === 'binh' && document.querySelector('.progress-box'));
  assert.match(await page.textContent('.progress-box .mono'), /^0 \/ 13/);
  await page.click('#btn-account'); await page.click('[data-act="logout"]');
  await page.waitForFunction(() => document.getElementById('btn-account')?.textContent === 'Đăng nhập');
  await auth(page, 'login', 'hoa');
  await saved(page);
  assert.match(await progressText(page), /^2 \/ 13/);
});

test('làm sai rồi đúng, mất phản hồi rồi gửi lại, đề 10 câu, xóa lịch sử', async (t) => {
  const srv = await startServer(t);
  const ctx = await device(t, await launch(t));
  const page = await open(ctx, srv.base);
  await auth(page, 'register', 'hoa');
  assert.deepEqual((await resultTiles(page)).slice(1), ['Chưa có dữ liệu', 'Chưa có dữ liệu', 'Chưa có dữ liệu']);
  await answerBank(page, 'c1q1', wrongOption(byId.c1q1));
  await page.waitForSelector('#fb-c1q1 .callout-rose');

  // Máy chủ đã ghi nhưng phản hồi bị mất.
  await page.route('**/api/attempts', async (r) => { await r.fetch(); await r.abort(); }, { times: 1 });
  await page.check(`#q-c1q1 input[value="${byId.c1q1.answer}"]`);
  await page.click('#q-c1q1 .grade-btn');
  await page.waitForSelector('#fb-c1q1:has-text("Chưa chấm được")');
  await page.click('#q-c1q1 .grade-btn');
  await page.waitForSelector('#fb-c1q1 .callout-mint');
  assert.deepEqual((await resultTiles(page)).slice(1, 3), ['1 / 36', '50%']);

  await page.click('.prac-tab[data-tab="exam"]');
  const exam = QUESTIONS.filter((q) => q.kind === 'exam');
  for (const [i, q] of exam.slice(0, 9).entries()) await page.check(`#q-${q.id} input[value="${i < 7 ? q.answer : wrongOption(q)}"]`);
  await page.route('**/api/exams', async (r) => { await r.fetch(); await r.abort(); }, { times: 1 });
  await page.click('#btn-grade-all');
  await dialogButton(page, 'Nộp bài');
  await page.waitForSelector('#exam-score-banner:has-text("Chưa nộp được")');
  await page.click('#btn-grade-all'); await dialogButton(page, 'Nộp bài');
  await page.waitForSelector('#exam-score-banner:has-text("7 / 10 câu đúng, 1 câu bỏ trống")');
  assert.equal(srv.db.prepare('SELECT count(*) n FROM exams').get().n, 1);
  assert.deepEqual((await resultTiles(page)).slice(1), ['8 / 36', '72,7%', '7 / 10']); // 8 đúng trên 11 lượt
  assert.equal(await page.locator('[data-redo]').count(), 2);
  await page.click('[data-exam]');
  await page.waitForSelector('.modal-box:has-text("bỏ trống")');
  await page.keyboard.press('Escape');
  await page.click('[data-go="question"]');
  assert.equal(await page.evaluate(() => document.activeElement.type), 'radio');
  await resultTiles(page);
  await page.click('#btn-clear-history'); await dialogButton(page, 'Xóa lịch sử');
  await page.waitForFunction(() => /Chưa có dữ liệu/.test(document.querySelectorAll('#results-mount .tele-v')[1]?.textContent));
});

test('quản trị viên sửa và xuất bản câu hỏi, học viên không thấy mục quản trị', async (t) => {
  const srv = await startServer(t);
  const browser = await launch(t);
  const s = await open(await device(t, browser), srv.base);
  await auth(s, 'register', 'hocvien');
  assert.equal(await s.locator('.nav-tab[data-view="admin"]').count(), 0);
  const ctx = await device(t, browser);
  const g = await open(ctx, srv.base);
  await auth(g, 'register', 'giangvien');
  srv.db.exec(`UPDATE users SET role = 'admin' WHERE username = 'giangvien'`);
  await g.reload();
  await nav(g, 'admin');
  await g.click('[data-q="c2q1"]');
  await g.click('[data-from="1"]');
  await g.fill('#adm-q', 'Câu đã sửa <img src=x onerror=alert(1)>');
  await g.click('[data-act="submit"]');
  await g.waitForSelector('#adm-msg:has-text("chưa lưu")');
  await g.click('form [type=submit]');
  await g.waitForSelector('#adm-preview:has-text("Câu đã sửa <img")');
  await g.click('[data-act="submit"]'); await g.click('[data-act="approve"]'); await g.click('[data-act="publish"]');
  await g.click('.modal-backdrop .dialog-actions .btn-solid');
  await g.waitForSelector('#adm-msg:has-text("xuất bản")');
  await g.click('#adm-audit'); await g.waitForSelector('td:has-text("Xuất bản")');
  await s.reload(); await nav(s, 'practice'); await s.click('.prac-tab[data-tab="bank"]');
  assert.match(await s.textContent('#q-c2q1'), /Câu đã sửa <img/);
  assert.equal(await s.locator('#q-c2q1 img').count(), 0);
});

test('gia sư: không có khóa vẫn học được; AI hết giờ thì quay về gợi ý có sẵn, đầu ra hiển thị an toàn', async (t) => {
  const browser = await launch(t);
  const off = await startServer(t);
  const p = await open(await device(t, browser), off.base);
  await p.click('.open-ch-btn[data-ch="3"]');
  assert.equal(await p.locator('#tutor-ai').count(), 0);
  await p.fill('#tutor-work', 'A = [[1,2],[3,4]], det(A) = 2');
  await p.click('[data-lvl="next"]');
  await p.waitForSelector('#tutor-reply-box:has-text("gợi ý có sẵn"):has-text("Chưa đúng")');
  assert.match(await p.textContent('#tutor-mode-pill'), /minh họa/);
  await off.stop();
  await p.click('[data-lvl="light"]');
  await p.waitForSelector('#tutor-reply-box:has-text("Không kết nối được máy chủ")');

  let slow = false;
  const on = await startServer(t, { env: { TUTOR_ENABLED: '1', TUTOR_TIMEOUT_MS: '500' }, provider: async () => (slow ? new Promise(() => {}) : 'Trả lời <img src=x onerror="window.hacked=1"> thử') });
  t.mock.method(console, 'error', () => {});
  const a = await open(await device(t, browser), on.base);
  await auth(a, 'register', 'hoa');
  await a.click('.open-ch-btn[data-ch="3"]');
  assert.equal(await a.isChecked('#tutor-ai'), false, 'mặc định không gửi dữ liệu ra ngoài');
  await a.check('#tutor-ai');
  await a.click('[data-lvl="full"]');
  await a.waitForSelector('#tutor-reply-box:has-text("(AI)")');
  assert.equal(await a.locator('#tutor-reply-box img').count(), 0);
  slow = true;
  await a.click('[data-lvl="full"]');
  await a.waitForSelector('#tutor-reply-box:has-text("quá lâu")');
  assert.match(await a.textContent('#tutor-mode-pill'), /minh họa/);
});

test('mở HTML trực tiếp: học, tự chấm, giữ dữ liệu khách của bản cũ, không gọi mạng', async (t) => {
  const ctx = await device(t, await launch(t));
  const calls = [];
  ctx.on('request', (r) => { if (!/^(file|data):/.test(r.url())) calls.push(r.url()); });
  const page = await open(ctx, FILE);
  await page.evaluate((k) => localStorage.setItem(k, JSON.stringify({ theme: 'dark', reduceMotion: false, currentChapter: 5, completed: { 1: true }, quizCorrect: { c1q1: true } })), guestKey);
  await page.reload();
  assert.equal(await page.getAttribute('html', 'data-theme'), 'dark');
  assert.match(await page.textContent('.progress-box .mono'), /^1 \/ 13/);
  assert.match(await page.textContent('#hero-start-btn'), /Học tiếp \(Bài 5, bước 1\)/);
  assert.equal(await page.isVisible('#btn-account'), false);
  assert.equal(await page.locator('.open-ch-btn').count(), 13);
  await answerBank(page, 'c2q2', wrongOption(byId.c2q2));
  await page.waitForSelector('#fb-c2q2 .callout-rose');
  assert.equal(await page.locator('.quiz-card').count(), 26);
  await page.click('.prac-tab[data-tab="exam"]');
  assert.equal(await page.locator('.quiz-card').count(), 10);
  assert.deepEqual((await resultTiles(page)).slice(0, 3), ['1 / 13', '0 / 36', '0%']);
  await page.waitForSelector('#results-mount:has-text("1 câu")');

  // Hai tab ngoại tuyến không ghi đè nhau.
  const two = await open(ctx, FILE);
  await markDone(page, 7);
  await two.waitForFunction(() => /^2 \/ 13/.test(document.querySelector('.progress-box .mono').textContent));
  await two.click('#btn-theme-toggle');
  await page.reload();
  assert.match(await page.textContent('.progress-box .mono'), /^2 \/ 13/);
  assert.deepEqual(calls, []);
});

for (const width of [375, 768, 1440]) {
  test(`giao diện ${width} px: đủ năm màn hình, mô phỏng tương tác, không tràn ngang`, async (t) => {
    const srv = await startServer(t);
    const ctx = await device(t, await launch(t), { width, reducedMotion: 'no-preference' });
    for (const url of [srv.base, FILE]) {
      const page = await open(ctx, url);
      if (url === srv.base) await auth(page, 'register', 'nguoi-dung-ten-rat-dai-32-ky-tu');
      const fits = async (name) => {
        const wide = await page.evaluate(() => {
          const w = document.documentElement.clientWidth;
          const scrolls = (e) => { for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) if (/auto|scroll/.test(getComputedStyle(p).overflowX)) return true; return false; };
          return [...document.querySelectorAll('body *')].filter((e) => e.offsetParent && e.getBoundingClientRect().right > w + 1 && !scrolls(e)).map((e) => e.tagName + '#' + e.id + '.' + e.className).slice(0, 5);
        });
        assert.deepEqual(wide, [], `${name} tràn ngang ở ${width}px`);
        if (process.env.SCREENSHOTS) await page.screenshot({ path: `${process.env.SCREENSHOTS}/${url === FILE ? 'file' : 'node'}-${name}-${width}.png` });
      };
      for (const view of ['roadmap', 'lesson', 'sim', 'practice', 'guide']) { await nav(page, view); await page.waitForTimeout(150); await fits(view); }
      await resultTiles(page); await fits('results');
      await nav(page, 'sim');
      await page.click('.sim-tab-btn[data-tab="sim2d"]');
      await page.fill('#s2-a', '3'); await page.fill('#s2-d', '1'); // A = [[3, −1], [1, 1]]
      await page.waitForFunction(() => /= 4/.test(document.getElementById('s2-det-pill').textContent));
      await fits('sim2d');
      await page.click('.sim-tab-btn[data-tab="simmini"]'); await fits('simmini');
      await page.click('.sim-tab-btn[data-tab="sim3d"]');
      const canvas = page.locator('#sim-panel-mount canvas');
      await canvas.scrollIntoViewIfNeeded();
      await page.waitForTimeout(1800);
      const before = await canvas.evaluate((c) => c.toDataURL());
      const box = await canvas.boundingBox();
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await page.mouse.down();
      await page.mouse.move(box.x + box.width / 2 + 60, box.y + box.height / 2 + 20, { steps: 4 }); await page.mouse.up();
      assert.notEqual(await canvas.evaluate((c) => c.toDataURL()), before, 'kéo xoay phải đổi hình');
      await page.close();
    }
  });
}

test('bàn phím, hộp thoại, tìm kiếm và Demo 3 phút', async (t) => {
  const ctx = await device(t, await launch(t));
  const page = await open(ctx, FILE);
  await page.click('.open-ch-btn[data-ch="1"]');
  await page.evaluate(() => document.activeElement.blur());
  await page.keyboard.press('ArrowRight');
  assert.match(await page.textContent('.step-head-meta'), /BƯỚC 2/);
  await page.focus('#tutor-work'); await page.keyboard.press('ArrowRight');
  await page.click('#btn-search-open');
  assert.equal(await page.evaluate(() => document.activeElement.id), 'search-input');
  await page.focus('#btn-search-close'); await page.keyboard.press('ArrowRight');
  assert.match(await page.textContent('.step-head-meta'), /BƯỚC 2/, 'phím tắt không chạy khi nhập hoặc mở hộp thoại');
  for (let i = 0; i < 20; i++) await page.keyboard.press('Tab');
  assert.ok(await page.evaluate(() => document.getElementById('search-modal').contains(document.activeElement)), 'focus không thoát khỏi hộp thoại');
  await page.fill('#search-input', 'định thức');
  assert.ok(await page.locator('#search-results button').count() > 0);
  await page.keyboard.press('Escape');
  assert.equal(await page.evaluate(() => document.activeElement.id), 'btn-search-open', 'focus trở lại nút đã mở');
  await page.click('#btn-demo-3min');
  for (let i = 0; i < 3; i++) await page.click('#demo-next-btn');
  await page.check(`#demo-body input[value="${byId.ex3.answer}"]`);
  await page.click('#demo-check-q');
  await page.waitForSelector('#demo-q-fb .callout-mint');
  await page.keyboard.press('Escape');
  assert.equal((await resultTiles(page))[2], 'Chưa có dữ liệu', 'câu trong Demo không vào lịch sử');
});

test('hồi quy: giữ phím, tìm không dấu, định thức nhỏ, chú thích bán xác định dương', async (t) => {
  const page = await open(await device(t, await launch(t)), FILE);
  await page.click('.open-ch-btn[data-ch="1"]');
  await page.evaluate(() => {
    document.activeElement.blur();
    for (let i = 0; i < 20; i++) document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', repeat: i > 0, bubbles: true }));
  });
  assert.match(await page.textContent('.step-head-meta'), /BƯỚC 2/, 'giữ phím chỉ sang một bước');
  assert.match(await page.textContent('#footer-progress-note'), /^0 /, 'giữ phím không tự đánh dấu hoàn thành');

  await page.click('#btn-search-open');
  assert.equal(await page.locator('#search-results button').count(), 15, 'ô tìm trống liệt kê đủ 13 bài và 2 mô phỏng');
  await page.fill('#search-input', 'dinh thuc');
  assert.match(await page.textContent('#search-results'), /Định thức/);
  await page.keyboard.press('Escape');

  await nav(page, 'sim');
  await page.click('.sim-tab-btn[data-tab="sim2d"]');
  for (const [id, v] of [['a', '0.001'], ['b', '0'], ['c', '0'], ['d', '0.001']]) await page.fill('#s2-' + id, v);
  assert.match(await page.textContent('#s2-det-pill'), /0\.000001/);
  assert.match(await page.textContent('#s2-explain'), /Khả nghịch/);
  assert.equal(await page.locator('.s2-preset-btn.btn-primary').count(), 0, 'sửa tay thì không còn phép mẫu nào được chọn');
  await page.fill('#s2-a', '0.1'); await page.fill('#s2-b', '0.2'); await page.fill('#s2-c', '0.3'); await page.fill('#s2-d', '0.6');
  assert.match(await page.textContent('#s2-explain'), /Sụp diện tích/);

  // Chữ vẽ trên canvas: ghi lại để đọc được chú thích.
  await page.evaluate(() => { window.drawn = []; const f = CanvasRenderingContext2D.prototype.fillText; CanvasRenderingContext2D.prototype.fillText = function (s, x, y) { window.drawn.push({ s, x, y, w: this.measureText(s).width, W: this.canvas.clientWidth }); return f.apply(this, arguments); }; });
  await nav(page, 'roadmap'); await page.click('.open-ch-btn[data-ch="10"]');
  const caption = async (v) => page.evaluate((x) => { window.drawn = []; const e = document.getElementById('lesson-param-slider'); e.value = x; e.dispatchEvent(new Event('input', { bubbles: true })); return window.drawn.map((d) => d.s).join('|'); }, v);
  assert.match(await caption('2'), /Bán xác định dương/);
  assert.match(await caption('2.8'), /Yên ngựa/);
  await page.setViewportSize({ width: 375, height: 800 });
  for (let ch = 1; ch <= 13; ch++) {
    await nav(page, 'roadmap'); await page.click(`.open-ch-btn[data-ch="${ch}"]`);
    const bad = await page.evaluate(() => {
      const e = document.getElementById('lesson-param-slider'); const out = [];
      for (const v of [e.min, e.max]) { window.drawn = []; e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); out.push(...window.drawn.filter((d) => d.x < 0 || d.x + d.w > d.W + 1 || d.y < 45).map((d) => d.s)); }
      return out;
    });
    assert.deepEqual(bad, [], `Bài ${ch}: nhãn bị cắt hoặc nằm dưới nút`);
  }
});

test('hồi quy: rời trang quản trị khi đang sửa thì hỏi; đặt lại lần sau vẫn có tác dụng khi lần trước mất phản hồi', async (t) => {
  const srv = await startServer(t);
  const ctx = await device(t, await launch(t));
  const page = await open(ctx, srv.base);
  await auth(page, 'register', 'giangvien');
  srv.db.exec(`UPDATE users SET role = 'admin'`);
  await page.reload(); await nav(page, 'admin');
  await page.click('[data-q="c1q1"]'); await page.click('[data-from="1"]');
  await page.fill('#adm-q', 'Đang sửa dở');
  await nav(page, 'roadmap'); await dialogButton(page, 'Ở lại');
  assert.equal(await page.inputValue('#adm-q'), 'Đang sửa dở');
  await page.goBack(); await dialogButton(page, 'Ở lại');
  assert.equal(await page.inputValue('#adm-q'), 'Đang sửa dở', 'nút Quay lại cũng hỏi trước');
  await nav(page, 'roadmap'); await dialogButton(page, 'Bỏ thay đổi');
  await page.waitForSelector('.hero-lab');

  await markDone(page, 1); await saved(page);
  await nav(page, 'roadmap');
  // Máy chủ đã đặt lại nhưng phản hồi bị mất.
  await page.route('**/api/progress', async (r) => {
    if (/"reset"/.test(r.request().postData() || '')) { await r.fetch(); await r.abort(); } else await r.continue();
  });
  const reset = async () => { await page.click('#btn-reset-progress'); await page.locator('.modal-backdrop:not([hidden]) .dialog-actions button').last().click(); };
  await reset();
  await page.waitForTimeout(300);
  await page.unroute('**/api/progress');
  await page.keyboard.press('Escape');
  await page.evaluate(() => window.dispatchEvent(new Event('focus'))); await page.waitForTimeout(300);
  assert.match(await progressText(page), /^0 /);
  await markDone(page, 2); await saved(page); await nav(page, 'roadmap');
  await reset(); await page.waitForTimeout(400);
  assert.match(await progressText(page), /^0 /, 'lần đặt lại thứ hai phải có tác dụng');
});

const activeTab = (page) => page.getAttribute('.nav-tab.active', 'data-view');
const pickedExam = (page) => page.locator('.quiz-card input:checked').count();
const openExam = async (page) => { await nav(page, 'practice'); await page.click('.prac-tab[data-tab="exam"]'); };
const pickExam = (page, id, option) => page.check(`#q-${id} input[value="${option}"]`);

test('nút Quay lại về màn hình trước, đóng hộp thoại trước, không thêm mục khi đổi bước', async (t) => {
  const page = await open(await device(t, await launch(t)), FILE);
  await page.click('.open-ch-btn[data-ch="3"]');
  await page.click('.tl-node[data-step="1"]'); await page.click('.tl-node[data-step="3"]');
  await nav(page, 'practice'); await page.click('.prac-tab[data-tab="bank"]');
  await page.selectOption('#bank-filter', '5');
  await nav(page, 'sim');
  await page.goBack();
  assert.equal(await activeTab(page), 'practice');
  assert.equal(await page.inputValue('#bank-filter'), '5');
  await page.goBack();
  assert.equal(await page.getAttribute('.prac-tab[data-tab="exam"]', 'aria-pressed'), 'true');
  await page.goBack();
  assert.match(await page.textContent('.step-head-meta'), /BƯỚC 4/, 'về đúng bước đang học dở');
  await page.click('#btn-search-open');
  await page.goBack();
  assert.ok(await page.locator('#search-modal').isHidden());
  assert.equal(await activeTab(page), 'lesson', 'Quay lại lần đầu chỉ đóng hộp thoại');
  await page.goBack();
  assert.equal(await activeTab(page), 'roadmap');
  await page.goForward();
  assert.equal(await activeTab(page), 'lesson');
});

test('đề làm dở: còn sau khi tải lại, tách theo tài khoản, đăng xuất thì xóa', async (t) => {
  const srv = await startServer(t);
  const ctx = await device(t, await launch(t));
  const page = await open(ctx, srv.base);
  await openExam(page); await pickExam(page, 'ex1', byId.ex1.answer);
  await auth(page, 'register', 'hoa');
  await openExam(page);
  assert.equal(await pickedExam(page), 0, 'câu của khách không sang tài khoản');
  for (const id of ['ex1', 'ex2', 'ex3']) await pickExam(page, id, byId[id].answer);
  await page.reload();
  await page.waitForSelector('#exam-score-banner:has-text("3 câu")');
  assert.equal(await pickedExam(page), 3);

  // Mất phản hồi khi nộp, tải lại rồi nộp lại: chỉ có một bài.
  await page.route('**/api/exams', async (r) => { await r.fetch(); await r.abort(); });
  const submit = async () => { await page.click('#btn-grade-all'); await dialogButton(page, 'Nộp bài'); };
  await submit(); await page.waitForSelector('#exam-score-banner:has-text("Chưa nộp được")');
  await page.unroute('**/api/exams');
  await page.reload(); await page.waitForSelector('#exam-score-banner:has-text("3 câu")');
  await submit(); await page.waitForSelector('#exam-score-banner:has-text("3 / 10")');
  assert.equal(srv.db.prepare('SELECT count(*) AS n FROM exams').get().n, 1);
  await page.reload(); await page.waitForSelector('.hero-lab');
  await openExam(page); assert.equal(await pickedExam(page), 0, 'nộp xong thì hết bài dở');

  await pickExam(page, 'ex4', byId.ex4.answer);
  await page.click('#btn-account'); await page.click('[data-act="logout"]');
  await page.waitForFunction(() => document.getElementById('btn-account')?.textContent === 'Đăng nhập' && document.querySelector('.hero-lab'));
  assert.deepEqual(await page.evaluate(() => Object.keys(sessionStorage)), ['mathhelp_exam_v1:guest']);
  await page.goBack(); await page.waitForSelector('.hero-lab');
  assert.equal(await activeTab(page), 'roadmap', 'Quay lại sau đăng xuất không mở lại màn hình của tài khoản');
  assert.equal(await page.textContent('#btn-account'), 'Đăng nhập');
  await openExam(page);
  assert.equal(await page.isChecked(`#q-ex1 input[value="${byId.ex1.answer}"]`), true, 'khách nhận lại đúng câu của khách');
  assert.equal(await pickedExam(page), 1);
  await auth(page, 'register', 'binh'); await openExam(page);
  assert.equal(await pickedExam(page), 0);
});

test('đề làm dở và nút Quay lại ở bản index.html mở trực tiếp', async (t) => {
  const page = await open(await device(t, await launch(t)), FILE);
  await openExam(page); await pickExam(page, 'ex5', byId.ex5.answer);
  await page.reload();
  await page.waitForSelector('#exam-score-banner:has-text("1 câu")');
  assert.equal(await pickedExam(page), 1);
  await nav(page, 'guide'); await page.goBack();
  assert.equal(await activeTab(page), 'practice'); assert.equal(await pickedExam(page), 1);
});
