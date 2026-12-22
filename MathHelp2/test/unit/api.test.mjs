import assert from 'node:assert/strict';
import net from 'node:net';
import http from 'node:http';
import test from 'node:test';
import { seedQuestions } from '../../server/content.mjs';
import { PASSWORD, client, rid, startServer } from '../helpers.mjs';

const Q = Object.fromEntries(seedQuestions().map((q) => [q.id, q]));
const EXAM = Object.values(Q).filter((q) => q.kind === 'exam');
const wrong = (q) => q.opts.find((o) => o.id !== q.answer).id;
const answer = (q, option) => ({ questionId: q.id, version: q.version, option });
async function signup(srv, username) {
  const c = client(srv.base);
  const r = await c.post('/api/register', { username, password: PASSWORD });
  assert.equal(r.status, 201, JSON.stringify(r.data));
  c.user = r.data.user;
  return c;
}
async function secondDevice(srv, username) {
  const c = client(srv.base);
  assert.equal((await c.post('/api/login', { username, password: PASSWORD })).status, 200);
  return c;
}
const op = (o, base, extra = {}) => ({ base, epoch: 1, client: 'client-a-0000000', age: 0, ...o, ...extra });
const done = (chapter, value, base, extra) => op({ type: 'complete', chapter, value }, base, extra);
const B = { client: 'client-b-0000000' };

test('đăng ký, đăng nhập, cookie và lỗi tiếng Việt', async (t) => {
  const srv = await startServer(t);
  const c = client(srv.base);
  for (const [body, re] of [
    [{ username: 'ab', password: PASSWORD }, /ít nhất 3/], [{ username: 'hoa mai', password: PASSWORD }, /chỉ gồm/],
    [{ username: 'hoa', password: 'ngan' }, /ít nhất 8/], [{ username: 'hoahoahoa', password: 'HoaHoaHoa' }, /trùng/],
    [{ username: 'hoa', password: 'aaaaaaaaa' }, /lặp/], [{ username: 5, password: PASSWORD }, /chuỗi/], [[], /định dạng/]
  ]) {
    const r = await c.post('/api/register', body);
    assert.equal(r.status, 400); assert.match(r.data.error.message, re);
  }
  const r = await c.post('/api/register', { username: 'Hoa', password: PASSWORD });
  assert.equal(r.status, 201);
  assert.match(r.headers.get('set-cookie'), /HttpOnly; SameSite=Lax; Max-Age=1209600$/);
  assert.equal((await c.post('/api/register', { username: 'hOA', password: PASSWORD })).status, 409);
  const a = await client(srv.base).post('/api/login', { username: 'hoa', password: 'sai-mat-khau' });
  const b = await client(srv.base).post('/api/login', { username: 'khongco', password: 'sai-mat-khau' });
  assert.deepEqual([a.status, a.data], [b.status, b.data]);
  assert.ok(!JSON.stringify(srv.db.prepare('SELECT * FROM sessions').all()).includes(c.cookie.split('=')[1]), 'chỉ lưu băm của mã phiên');
});

test('đổi mật khẩu, đăng xuất, đăng xuất mọi thiết bị, hết hạn phiên', async (t) => {
  const srv = await startServer(t);
  const a = await signup(srv, 'hoa');
  const b = await secondDevice(srv, 'hoa');
  const old = a.cookie;
  assert.equal((await a.post('/api/password', { currentPassword: 'sai', newPassword: 'mat-khau-moi-1' })).status, 403);
  assert.equal((await a.post('/api/password', { currentPassword: PASSWORD, newPassword: 'mat-khau-moi-1' })).status, 200);
  assert.notEqual(a.cookie, old);
  assert.equal((await a.get('/api/progress')).status, 200);
  assert.equal((await b.get('/api/progress')).status, 401);
  assert.equal((await client(srv.base).post('/api/login', { username: 'hoa', password: PASSWORD })).status, 401);
  const c = client(srv.base);
  await c.post('/api/login', { username: 'hoa', password: 'mat-khau-moi-1' });
  const token = c.cookie;
  await c.post('/api/logout');
  c.cookie = token;
  assert.equal((await c.get('/api/progress')).status, 401, 'phiên bị thu hồi ở máy chủ');
  await a.post('/api/logout-all');
  await a.post('/api/login', { username: 'hoa', password: 'mat-khau-moi-1' });
  srv.clock.offset = 15 * 86400_000;
  assert.equal((await a.get('/api/progress')).data.error.code, 'SESSION_EXPIRED');
});

test('chặn nguồn lạ, Host lạ, sai kiểu nội dung, dữ liệu quá lớn và giới hạn tần suất', async (t) => {
  const srv = await startServer(t, { limits: { loginPerUser: { max: 3, windowMs: 60_000 } } });
  const c = await signup(srv, 'hoa');
  assert.equal((await c.post('/api/logout', {}, { origin: 'https://xau.example' })).status, 403);
  assert.equal((await c.post('/api/logout', 'x', { 'content-type': 'text/plain' })).status, 415);
  assert.equal((await c.post('/api/check', '{hỏng')).data.error.code, 'INVALID_JSON');
  assert.equal((await c.post('/api/check', JSON.stringify({ a: 'x'.repeat(70_000) }))).status, 413);
  assert.equal((await c.get('/api/progress')).status, 200, 'phiên vẫn còn');
  const status = await new Promise((resolve) => http.get({ port: srv.port, host: '127.0.0.1', path: '/', headers: { host: 'xau.example' } }, (r) => { r.resume(); resolve(r.statusCode); }));
  assert.equal(status, 421);
  const codes = [];
  for (let i = 0; i < 4; i++) codes.push((await client(srv.base).post('/api/login', { username: 'hoa', password: 'sai' })).status);
  assert.deepEqual(codes, [401, 401, 401, 429]);
});

test('không phục vụ mã nguồn, đáp án hay cơ sở dữ liệu', async (t) => {
  const srv = await startServer(t);
  const c = client(srv.base);
  for (const p of ['/content/questions.json', '/server.mjs', '/.env', '/data/mathhelp.sqlite', '/../package.json', '/%2e%2e/package.json', '/api/khong-co']) {
    assert.equal((await c.get(p)).status, 404, p);
  }
  const page = await c.get('/');
  assert.equal(page.headers.get('cache-control'), 'no-store');
  assert.match(page.headers.get('content-security-policy'), /script-src 'self'/);
  for (const text of [page.data, (await c.get('/assets/app.js')).data]) for (const q of Object.values(Q)) assert.ok(!text.includes(JSON.stringify(q.exp)));
});

test('HTTPS qua proxy: cookie Secure và tiền tố __Host-', async (t) => {
  const srv = await startServer(t, { env: { PUBLIC_ORIGIN: 'https://hoc.example.edu.vn' } });
  const r = await client(srv.base).post('/api/register', { username: 'hoa', password: PASSWORD });
  assert.match(r.headers.get('set-cookie'), /^__Host-mh_session=.*Path=\/; .*Secure$/);
  assert.ok(r.headers.get('strict-transport-security'));
});

test('hai thiết bị hoàn thành hai chương khác nhau: giữ cả hai', async (t) => {
  const srv = await startServer(t);
  const a = await signup(srv, 'hoa');
  const b = await secondDevice(srv, 'hoa');
  await a.put('/api/progress', { ops: [done(1, true, 1)] });
  const r = await b.put('/api/progress', { ops: [done(2, true, 1, B)] });
  assert.deepEqual(r.data.state.completed, { 1: true, 2: true });
  assert.deepEqual(r.data.conflicts, []);
});

test('bỏ đánh dấu mâu thuẫn: không ghi đè âm thầm, chọn lại thì áp dụng', async (t) => {
  const srv = await startServer(t);
  const a = await signup(srv, 'hoa');
  await a.put('/api/progress', { ops: [done(1, true, 1)] });                       // v2
  await a.put('/api/progress', { ops: [done(1, false, 2, B)] });                   // v3, nơi khác bỏ đánh dấu
  await a.put('/api/progress', { ops: [done(1, true, 3, B)] });                    // v4
  const r = await a.put('/api/progress', { ops: [done(1, false, 2), done(5, true, 2)] });
  assert.deepEqual(r.data.conflicts, [{ chapter: 1, yours: false, server: true }]);
  assert.deepEqual(r.data.state.completed, { 1: true, 5: true }, 'phần không mâu thuẫn vẫn được lưu');
  const again = await a.put('/api/progress', { ops: [done(1, false, r.data.version)] });
  assert.deepEqual(again.data.state.completed, { 5: true });
});

test('thao tác liên tiếp của cùng tab sau khi mất phản hồi không tạo xung đột giả, gửi lại không tăng phiên bản', async (t) => {
  const srv = await startServer(t);
  const a = await signup(srv, 'hoa');
  const first = await a.put('/api/progress', { ops: [done(1, true, 1)] });
  const retry = await a.put('/api/progress', { ops: [done(1, true, 1)] });
  assert.equal(retry.data.version, first.data.version);
  const undo = await a.put('/api/progress', { ops: [done(1, false, 1)] });
  assert.deepEqual([undo.data.conflicts, undo.data.state.completed], [[], {}]);
});

test('đặt lại: tab cũ không khôi phục được dữ liệu, gửi lại không đặt lại hai lần', async (t) => {
  const srv = await startServer(t);
  const a = await signup(srv, 'hoa');
  await a.put('/api/progress', { ops: [done(1, true, 1), op({ type: 'position', chapter: 3, step: 2 }, 1)] });
  assert.equal((await a.put('/api/progress', { ops: [op({ type: 'reset', id: rid() }, 1)] })).data.error.code, 'RESET_CONFLICT');
  const id = rid();
  const reset = await a.put('/api/progress', { ops: [op({ type: 'reset', id }, 2)] });
  assert.deepEqual([reset.data.state.completed, reset.data.state.started, reset.data.epoch], [{}, false, 2]);
  const stale = await a.put('/api/progress', { ops: [done(1, true, 2, B)] });
  assert.equal(stale.data.error.code, 'PROGRESS_WAS_RESET');
  await a.put('/api/progress', { ops: [done(7, true, 3, { epoch: 2 })] });
  const again = await a.put('/api/progress', { ops: [op({ type: 'reset', id }, 2)] });
  assert.equal(again.status, 200);
  assert.deepEqual(again.data.state.completed, { 7: true });
});

test('vị trí học: thao tác xảy ra sau cùng được giữ dù đến trước', async (t) => {
  const srv = await startServer(t);
  const a = await signup(srv, 'hoa');
  await a.put('/api/progress', { ops: [op({ type: 'position', chapter: 5, step: 3 }, 1)] });
  const r = await a.put('/api/progress', { ops: [op({ type: 'position', chapter: 2, step: 1 }, 1, { ...B, age: 60_000 })] });
  assert.deepEqual([r.data.state.currentChapter, r.data.state.currentStep], [5, 3]);
  for (const bad of [{ type: 'position', chapter: 14, step: 0 }, { type: 'position', chapter: 1, step: 6 }, { type: 'complete', chapter: 1, value: 'x' }, { type: 'khac' }]) {
    assert.equal((await a.put('/api/progress', { ops: [op(bad, 1)] })).status, 400);
  }
});

test('hàng đợi của tài khoản A không ghi được vào tài khoản B', async (t) => {
  const srv = await startServer(t);
  const a = await signup(srv, 'hoa');
  const b = await signup(srv, 'binh');
  const r = await b.put('/api/progress', { ops: [done(1, true, 1)] }, { 'x-mathhelp-user': String(a.user.id) });
  assert.equal(r.data.error.code, 'ACCOUNT_CHANGED');
  assert.deepEqual((await b.get('/api/progress')).data.state.completed, {});
});

test('nhập tiến độ khách: xem trước, nhập một lần, không ghi đè vị trí', async (t) => {
  const srv = await startServer(t);
  const a = await signup(srv, 'hoa');
  const guest = { completed: [1, 2], solved: ['c1q1', 'ex1', 'c9q9'], position: { chapter: 3, step: 4 } };
  const pre = await a.post('/api/guest-import', { ...guest, action: 'preview' });
  assert.deepEqual([pre.data.newChapters, pre.data.newSolved, pre.data.decision], [[1, 2], ['c1q1', 'ex1'], null]);
  assert.deepEqual((await a.get('/api/progress')).data.state.completed, {}, 'xem trước không ghi');
  const one = await a.post('/api/guest-import', { ...guest, action: 'import' });
  const two = await a.post('/api/guest-import', { ...guest, action: 'import' });
  assert.equal(one.data.progress.version, two.data.progress.version);
  assert.equal(two.data.decision, 'imported');
  assert.deepEqual([two.data.progress.state.currentChapter, two.data.progress.state.currentStep], [3, 4]);
  const other = await a.post('/api/guest-import', { completed: [4], solved: [], position: { chapter: 9, step: 0 }, action: 'import' });
  assert.equal(other.data.progress.state.currentChapter, 3);
  const res = (await a.get('/api/results')).data;
  assert.deepEqual([res.solved, res.unverifiedSolved, res.accuracy], [0, 2, null], 'dữ liệu khách không thành kết quả đã xác minh');
});

test('sai rồi đúng cùng một câu: 1 câu đã giải, 2 lượt, tỷ lệ 50%', async (t) => {
  const srv = await startServer(t);
  const a = await signup(srv, 'hoa');
  assert.equal((await a.get('/api/results')).data.accuracy, null);
  const w = await a.post('/api/attempts', { ...answer(Q.c1q1, wrong(Q.c1q1)), requestId: rid(), correct: true, score: 10 });
  assert.equal(w.data.correct, false, 'bỏ qua cờ đúng do trình duyệt gửi');
  const mid = (await a.get('/api/results')).data;
  assert.equal(mid.review[0].questionId, 'c1q1');
  assert.equal(mid.recommendations[0].chapter, 1);
  assert.match(mid.recommendations[0].reason, /chưa đúng/);
  const id = rid();
  const body = { ...answer(Q.c1q1, Q.c1q1.answer), requestId: id };
  const [x, y] = await Promise.all([a.post('/api/attempts', body), a.post('/api/attempts', body)]);
  assert.deepEqual([x.data.repeated, y.data.repeated].sort(), [false, true]);
  assert.equal((await a.post('/api/attempts', { ...body, option: wrong(Q.c1q1) })).data.error.code, 'REQUEST_ID_REUSED');
  const r = (await a.get('/api/results')).data;
  assert.deepEqual([r.solved, r.questionsTotal, r.answers, r.accuracy, r.review.length], [1, 36, 2, 0.5, 0]);
  assert.equal((await a.post('/api/attempts', { ...answer(Q.c1q1, 'khongco'), requestId: rid() })).status, 400);
  assert.equal((await a.post('/api/attempts', { ...answer(Q.c1q1, Q.c1q1.answer), version: 9, requestId: rid() })).status, 404);
});

test('đề 10 câu: điểm, câu trống, gửi lại, quyền xem và xóa lịch sử', async (t) => {
  const srv = await startServer(t);
  const a = await signup(srv, 'hoa');
  const b = await signup(srv, 'binh');
  const answers = EXAM.map((q, i) => answer(q, i < 6 ? q.answer : i < 9 ? wrong(q) : null));
  const id = rid();
  const one = await a.post('/api/exams', { requestId: id, answers });
  assert.deepEqual([one.data.correct, one.data.blank, one.data.total, one.data.repeated], [6, 1, 10, false]);
  const two = await a.post('/api/exams', { requestId: id, answers: [...answers].reverse() });
  assert.deepEqual([two.data.id, two.data.repeated], [one.data.id, true]);
  assert.equal((await a.post('/api/exams', { requestId: id, answers: EXAM.map((q) => answer(q, q.answer)) })).status, 409);
  assert.equal((await a.post('/api/exams', { requestId: rid(), answers: answers.slice(1) })).status, 400);
  assert.equal((await a.post('/api/exams', { requestId: rid(), answers: [...answers.slice(1), answers[1]] })).status, 400);
  const r = (await a.get('/api/results')).data;
  assert.deepEqual([r.solved, r.answers, r.correctAnswers, r.exams.length, r.review.length], [6, 9, 6, 1, 3]);
  assert.equal((await a.get('/api/exams/' + one.data.id)).data.answers.length, 10);
  assert.equal((await b.get('/api/exams/' + one.data.id)).status, 404);
  await a.put('/api/progress', { ops: [done(1, true, 1)] });
  assert.equal((await a.del('/api/results', {})).status, 400);
  assert.equal((await a.del('/api/results', { confirm: 'XOA_LICH_SU' })).status, 200);
  const after = (await a.get('/api/results')).data;
  assert.deepEqual([after.answers, after.exams.length, after.chaptersDone], [0, 0, 1], 'xóa lịch sử không đụng tiến độ');
});

test('quản trị: phân quyền, quy trình duyệt, không sửa hồi tố', async (t) => {
  const srv = await startServer(t);
  const s = await signup(srv, 'hocvien');
  const g = await signup(srv, 'giangvien');
  srv.db.prepare(`UPDATE users SET role = 'admin' WHERE username_key = 'giangvien'`).run();
  const u = '/api/admin/questions/ex1';
  for (const c of [s, client(srv.base)]) {
    const want = c === s ? 403 : 401;
    assert.equal((await c.get('/api/admin/questions')).status, want);
    assert.equal((await c.get(u)).status, want);
    assert.equal((await c.post(u + '/drafts', { fromVersion: 1 })).status, want);
    assert.equal((await c.put(u + '/versions/1', {})).status, want);
    assert.equal((await c.post(u + '/versions/1/transition', { action: 'publish' })).status, want);
    assert.equal((await c.get('/api/admin/audit')).status, want);
  }
  const exam = await s.post('/api/exams', { requestId: rid(), answers: EXAM.map((q) => answer(q, q.answer)) });
  assert.equal(exam.data.correct, 10);

  let d = (await g.post(u + '/drafts', { fromVersion: 1 })).data;
  assert.deepEqual([d.version, d.status], [2, 'draft']);
  assert.equal((await g.post(u + '/drafts', { fromVersion: 1 })).status, 409);
  assert.equal((await s.post('/api/check', { questionId: 'ex1', version: 2, option: d.opts[0].id })).status, 404, 'bản nháp không dùng để chấm');
  const edit = { q: 'Câu hỏi mới </script>?', options: ['Một', 'Hai'], correct: 1, exp: 'Vì hai.', src: '' };
  assert.equal((await g.put(u + '/versions/2', { ...edit, updatedAt: 1 })).data.error.code, 'VERSION_CHANGED');
  d = (await g.put(u + '/versions/2', { ...edit, updatedAt: d.updatedAt })).data;
  const step = async (action) => { const r = await g.post(u + '/versions/2/transition', { action, updatedAt: d.updatedAt }); if (r.status === 200) d = r.data; return r.status; };
  assert.equal(await step('publish'), 409, 'chưa duyệt thì không xuất bản được');
  assert.equal(await step('submit'), 200);
  assert.equal((await g.put(u + '/versions/2', { ...edit, updatedAt: d.updatedAt })).data.error.code, 'NOT_EDITABLE');
  assert.equal(await step('approve'), 200);
  assert.equal(await step('publish'), 200);
  assert.throws(() => srv.db.prepare(`UPDATE question_versions SET body = '{}' WHERE question_id = 'ex1' AND version = 1`).run(), /immutable/);

  const page = (await s.get('/')).data;
  assert.ok(page.includes('Câu hỏi mới <\\/script>?'), 'nội dung không thoát được khỏi thẻ script');
  const old = (await s.get('/api/exams/' + exam.data.id)).data;
  assert.deepEqual([old.correct, old.answers[0].q.version, old.answers[0].q.q], [10, 1, Q.ex1.q]);
  assert.equal((await s.post('/api/attempts', { ...answer(Q.ex1, Q.ex1.answer), requestId: rid() })).data.correct, true, 'tab cũ vẫn chấm theo phiên bản đã thấy');
  const log = (await g.get('/api/admin/audit')).data.entries.map((e) => e.action);
  assert.deepEqual(log, ['publish', 'approve', 'submit', 'edit', 'draft']);
});

test('gia sư: có sẵn khi không có khóa, AI mô phỏng, hết giờ, lỗi, hết lượt', async (t) => {
  const ask = { chapter: 3, step: 3, level: 'next', work: 'A = [[1,2],[3,4]], det(A) = 2', question: '' };
  const off = await startServer(t);
  const r0 = (await client(off.base).post('/api/tutor', { ...ask, useAi: true })).data;
  assert.equal(r0.mode, 'builtin'); assert.match(r0.notice, /chưa được bật/);
  assert.equal(r0.check.claims[0].status, 'wrong');

  let behave = async () => 'Xét A = [[1,2],[3,4]], det(A) = -2. <img src=x onerror=alert(1)>';
  let seen = null;
  const on = await startServer(t, { env: { TUTOR_ENABLED: '1', TUTOR_TIMEOUT_MS: '500', TUTOR_DAILY_LIMIT: '3' }, provider: (i) => { seen = i; return behave(i); } });
  assert.equal((await client(on.base).post('/api/tutor', { ...ask, useAi: true })).status, 401);
  const c = await signup(on, 'hoahoc');
  assert.equal((await c.post('/api/tutor', ask)).data.mode, 'builtin');
  assert.equal(seen, null, 'không gửi ra ngoài khi người học chưa chọn AI');
  const r1 = (await c.post('/api/tutor', { ...ask, useAi: true, questionId: 'c3q1', version: 1 })).data;
  assert.equal(r1.mode, 'ai'); assert.equal(r1.textCheck.claims[0].status, 'ok');
  assert.match(seen.prompt, /Chương 3/); assert.ok(!seen.prompt.includes('hoahoc') && !seen.prompt.includes(Q.c3q1.exp));
  behave = () => new Promise(() => {});
  const r2 = (await c.post('/api/tutor', { ...ask, useAi: true })).data;
  assert.equal(r2.mode, 'builtin'); assert.match(r2.notice, /quá lâu/);
  t.mock.method(console, 'error', () => {});
  behave = async () => { throw new Error('bí mật nội bộ'); };
  const r3 = (await c.post('/api/tutor', { ...ask, useAi: true })).data;
  assert.match(r3.notice, /gián đoạn/); assert.ok(!JSON.stringify(r3).includes('bí mật'));
  assert.match((await c.post('/api/tutor', { ...ask, useAi: true })).data.notice, /hết 3 lượt/);
  assert.equal((await c.post('/api/tutor', { ...ask, work: 'x'.repeat(1001) })).status, 400);
});

test('địa chỉ hỏng trả 400, ngắt giữa chừng không ghi lỗi nội bộ', async (t) => {
  const srv = await startServer(t);
  const logged = t.mock.method(console, 'error', () => {});
  const raw = (text, end) => new Promise((resolve) => {
    let out = '';
    const s = net.connect(srv.port, '127.0.0.1', () => { s.write(text); if (end) setTimeout(() => s.destroy(), 50); });
    s.on('data', (d) => { out += d; s.destroy(); });
    s.on('close', () => resolve(out.split('\r\n')[0]));
  });
  const host = `Host: 127.0.0.1:${srv.port}\r\n`;
  assert.match(await raw(`GET // HTTP/1.1\r\n${host}\r\n`), / 400 /);
  assert.match(await raw(`GET http://[x HTTP/1.1\r\n${host}\r\n`), / 400 /);
  await raw(`POST /api/login HTTP/1.1\r\n${host}Origin: ${srv.base}\r\nContent-Type: application/json\r\nContent-Length: 99\r\n\r\n{"a`, true);
  await new Promise((r) => setTimeout(r, 100));
  assert.equal(logged.mock.callCount(), 0);
  assert.equal((await client(srv.base).get('/api/health')).status, 200);
});

test('cả lớp chung một địa chỉ mạng: người ghi nhiều không chặn người khác', async (t) => {
  const srv = await startServer(t, { limits: { writePerUser: { max: 3, windowMs: 60_000 } } });
  const a = client(srv.base), b = client(srv.base);
  assert.equal((await a.post('/api/register', { username: 'hocvien1', password: PASSWORD })).status, 201);
  assert.equal((await b.post('/api/register', { username: 'hocvien2', password: PASSWORD })).status, 201);
  const codes = [];
  for (let i = 0; i < 4; i++) codes.push((await a.post('/api/check', {})).status);
  assert.deepEqual(codes, [400, 400, 400, 429]);
  assert.equal((await b.post('/api/check', {})).status, 400);
});
