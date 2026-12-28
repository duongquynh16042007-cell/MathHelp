'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { createTestContext } = require('../helpers/test-db');
const { Client } = require('../helpers/client');

let ctx;
before(async () => { ctx = await createTestContext(); });
after(() => ctx.close());

const newUser = async (extra) => {
  const c = new Client(ctx.app);
  c.account = (await c.register(extra)).sent;
  return c;
};
const setStatus = (c, id, status) => c.send('put', `/me/progress/lessons/${id}`, { action: 'set_status', status });
const open = (c, id) => c.send('put', `/me/progress/lessons/${id}`, { action: 'open' });
const submit = (c, quizId, answer, submissionId = crypto.randomUUID()) =>
  c.send('post', `/quizzes/${quizId}/attempts`, { submissionId, ...answer });
const progressOf = async (c) => (await c.get('/me/progress').expect(200)).body;

test('mọi đường dẫn /me đều từ chối khách', async () => {
  const guest = new Client(ctx.app);
  await guest.session();
  for (const path of ['/me', '/me/settings', '/me/progress', '/me/feedback', '/me/export']) await guest.get(path).expect(401);
  await open(guest, 1).expect(401);
  await guest.send('delete', '/me/progress').expect(401);
  await guest.send('post', '/me/import', { mode: 'preview', data: {} }).expect(401);
});

test('tiến độ: mặc định, mở bài, hoàn thành, xem lại không hạ trạng thái', async () => {
  const c = await newUser();
  assert.deepEqual((await progressOf(c)).lastLessonId, 9);
  let p = (await open(c, 9).expect(200)).body;
  assert.deepEqual([p.lessonStatus['9'], p.lastLessonId], ['in_progress', 9]);
  p = (await setStatus(c, 9, 'completed').expect(200)).body;
  assert.deepEqual([p.summary.completed, p.summary.pct, p.summary.coreCompleted, p.summary.coreTotal], [1, 2, 1, 4]);
  p = (await open(c, 9)).body;
  assert.equal(p.lessonStatus['9'], 'completed');
  p = (await open(c, 3)).body;
  assert.deepEqual([p.lastLessonId, p.lessonStatus['3'], p.summary.inProgress], [3, 'in_progress', 1]);
  p = (await setStatus(c, 9, 'not_started')).body;
  assert.equal(p.summary.completed, 0);
  p = (await open(c, 9)).body;
  assert.equal(p.lessonStatus['9'], 'not_started'); // người học đã tự đặt thì giữ nguyên
});

test('tiến độ: từ chối bài và trạng thái không hợp lệ', async () => {
  const c = await newUser();
  for (const id of ['0', '55', 'abc', '1.5']) assert.equal((await open(c, id)).status, 404, id);
  await setStatus(c, 1, 'xong').expect(400);
  await c.send('put', '/me/progress/lessons/1', { action: 'open', userId: 'x' }).expect(400);
});

test('A và B tách biệt; reset của A không ảnh hưởng B hay theme của A; máy thứ hai thấy dữ liệu', async () => {
  const [a, b] = [await newUser(), await newUser()];
  await setStatus(a, 9, 'completed');
  await setStatus(b, 10, 'completed');
  await submit(a, 'q9-2', { value: '6' }).expect(200);
  await submit(b, 'q9-2', { value: '6' }).expect(200);
  await a.send('patch', '/me/settings', { theme: 'dark', rotationSpeed: 1.6 }).expect(200);

  const second = new Client(ctx.app);
  await second.login(a.account.email, a.account.password);
  assert.equal((await progressOf(second)).lessonStatus['9'], 'completed');
  assert.equal((await second.get('/me/settings')).body.settings.theme, 'dark');

  const reset = (await a.send('delete', '/me/progress').expect(200)).body;
  assert.deepEqual([reset.lastLessonId, reset.lessonStatus, reset.quizResults], [9, {}, {}]);
  assert.equal((await a.get('/me/settings')).body.settings.theme, 'dark');
  const pb = await progressOf(b);
  assert.deepEqual([pb.lessonStatus, pb.quizResults['q9-2'].correct], [{ 10: 'completed' }, true]);

  await submit(a, 'q9-2', { value: '6' });
  await a.send('delete', '/me/settings').expect(200);
  assert.equal((await a.get('/me/settings')).body.settings.theme, 'light');
  assert.equal((await progressOf(a)).summary.quizSolved, 1);
});

test('cài đặt: cập nhật một phần, kiểm tra giới hạn', async () => {
  const c = await newUser();
  await c.send('patch', '/me/settings', { accent: 'cyan' }).expect(200);
  const { settings } = (await c.send('patch', '/me/settings', { showSlideNotes: false })).body;
  assert.deepEqual([settings.accent, settings.showSlideNotes, settings.animations], ['cyan', false, true]);
  for (const rotationSpeed of [0.4, 2.2, 0.2, 2.4]) await c.send('patch', '/me/settings', { rotationSpeed }).expect(200);
  for (const bad of [{ rotationSpeed: 0.1 }, { rotationSpeed: 2.5 }, { rotationSpeed: '1' }, { theme: 'neon' },
    { animations: 'yes' }, { la: 1 }, {}]) {
    await c.send('patch', '/me/settings', bad).expect(400);
  }
});

test('luyện tập: sai → đúng → sai là 3 lần làm và 1 câu đã giải', async () => {
  const c = await newUser();
  const seen = [];
  for (const value of ['7', '6,0', '5']) {
    const { body } = await submit(c, 'q9-2', { value }).expect(200);
    seen.push([body.correct, body.result.correct, body.result.attempts, body.progress.summary.quizSolved]);
    assert.match(body.solutionHTML, /<strong>6<\/strong>/);
  }
  assert.deepEqual(seen, [[false, false, 1, 0], [true, true, 2, 1], [false, true, 3, 1]]);
});

test('nộp lặp cùng submissionId (kể cả đồng thời) chỉ tính một lần', async () => {
  const c = await newUser();
  const id = crypto.randomUUID();
  const results = await Promise.all(Array.from({ length: 5 }, () => submit(c, 'q9-1', { optionId: 'a' }, id)));
  assert.ok(results.every((r) => r.status === 200 && r.body.result.attempts === 1));
  assert.equal(results.filter((r) => !r.body.replayed).length, 1);
  await submit(c, 'q9-1', { optionId: 'b' }, id).expect(409);
  await submit(c, 'q9-4', { optionId: 'a' }, id).expect(409);
  assert.equal((await progressOf(c)).quizResults['q9-1'].attempts, 1);
});

test('luyện tập: từ chối câu trả lời sai kiểu và điểm tự khai', async () => {
  const c = await newUser();
  const bad = [
    ['q9-2', { value: '' }], ['q9-2', { value: 'abc' }], ['q9-2', { value: '1e999' }], ['q9-2', { value: 1000001 }],
    ['q9-2', { optionId: 'a' }], ['q9-1', { optionId: 'z' }], ['q9-1', { value: 1 }], ['q9-1', {}],
    ['q9-1', { optionId: 'a', value: 1 }], ['q9-1', { optionId: 'b', correct: true }]
  ];
  for (const [quizId, answer] of bad) assert.equal((await submit(c, quizId, answer)).status, 400, JSON.stringify(answer));
  await submit(c, 'q9-1', { optionId: 'a' }, 'khong-phai-uuid').expect(400);
  await submit(c, 'q99-1', { optionId: 'a' }).expect(404);
  assert.deepEqual((await progressOf(c)).quizResults, {});
});

test('khách làm thử: được chấm nhưng không ghi DB; danh sách không lộ đáp án; gợi ý có đường dẫn riêng', async () => {
  const guest = new Client(ctx.app);
  await guest.session();
  const count = async () => (await ctx.pool.query('SELECT count(*)::int AS n FROM quiz_attempts')).rows[0].n;
  const before = await count();
  const { body } = await submit(guest, 'q10-2', { value: 5 }).expect(200);
  assert.deepEqual([body.correct, body.saved, body.progress], [true, false, null]);
  assert.equal(await count(), before);
  const list = await guest.get('/quizzes').expect(200);
  assert.equal(list.body.quizzes.length, 107);
  assert.doesNotMatch(list.text, /"(correct|answer|tolerance|solutionHTML|hint)"/);
  assert.match((await guest.get('/quizzes/q10-2/hint')).body.hint, /ad − bc/);
});

test('góp ý: khách gửi được, chỉ chủ nhân xem lại, tối đa 15 mục, giữ nguyên ký tự HTML', async () => {
  const topic = 'Góp ý giao diện & trải nghiệm';
  const guest = new Client(ctx.app);
  await guest.session();
  await guest.send('post', '/feedback', { name: 'Khách', topic, message: 'Xin chào nhóm' }).expect(201);
  const [a, b] = [await newUser(), await newUser()];
  const html = '<img src=x onerror=alert(1)>';
  for (let i = 0; i < 16; i++) await a.send('post', '/feedback', { name: 'A', topic, message: `${html} ${i}` }).expect(201);
  const { items } = (await a.get('/me/feedback')).body;
  assert.equal(items.length, 15);
  assert.equal(items[0].message, `${html} 15`);
  assert.deepEqual((await b.get('/me/feedback')).body.items, []);
  for (const bad of [{ name: '', topic, message: 'du sau ky tu' }, { name: 'A', topic: 'khác', message: 'du sau ky tu' },
    { name: 'A', topic, message: 'ngan' }, { name: 'A', topic, message: 'x'.repeat(2001) }]) {
    await a.send('post', '/feedback', bad).expect(400);
  }
});

test('xuất rồi nhập sang tài khoản khác: khôi phục đủ, chấm lại, nhập hai lần không trùng', async () => {
  const [a, b] = [await newUser(), await newUser()];
  await setStatus(a, 9, 'completed');
  await open(a, 4);
  await a.send('patch', '/me/settings', { theme: 'dark', accent: 'emerald' });
  await submit(a, 'q9-2', { value: '7' });
  await submit(a, 'q9-2', { value: '6' });
  await submit(a, 'q9-1', { optionId: 'a' });
  const backup = (await a.get('/me/export').expect(200)).body;
  assert.equal(backup.schemaVersion, 2);
  assert.doesNotMatch(JSON.stringify(backup), new RegExp(`password|argon2|csrf|${a.account.email}`));

  const preview = (await b.send('post', '/me/import', { mode: 'preview', data: backup }).expect(200)).body;
  assert.deepEqual([preview.applied, preview.report.lessons, preview.report.attemptsNew], [false, 2, 3]);
  assert.deepEqual((await progressOf(b)).lessonStatus, {}); // xem trước chưa ghi gì

  const applied = (await b.send('post', '/me/import', { mode: 'apply', data: backup }).expect(200)).body;
  assert.deepEqual(applied.progress.lessonStatus, { 4: 'in_progress', 9: 'completed' });
  assert.deepEqual([applied.progress.lastLessonId, applied.settings.theme, applied.settings.accent], [4, 'dark', 'emerald']);
  assert.deepEqual(applied.progress.quizResults['q9-2'], { correct: true, attempts: 2 });

  const again = (await b.send('post', '/me/import', { mode: 'apply', data: backup })).body;
  assert.deepEqual([again.report.attemptsNew, again.report.attemptsDuplicate], [0, 3]);
  assert.equal(again.progress.quizResults['q9-2'].attempts, 2);
});

test('nhập tệp demo cũ: nhận bài và cài đặt, báo rõ phần bỏ qua', async () => {
  const c = await newUser();
  const legacy = {
    role: 'instructor', lastLessonId: 11, lessonStatus: { 9: 'completed' },
    quizResults: { 'q9-1': { correct: true, attempts: 2 } }, feedbackNotes: [{ name: 'x' }],
    settings: { theme: 'dark', rotationSpeed: 1.2 }, accounts: [{ email: 'cu@x.vn', passwordHash: 'abc' }], app: 'MathHelp'
  };
  const { body } = await c.send('post', '/me/import', { mode: 'apply', data: legacy }).expect(200);
  assert.equal(body.report.skipped.length, 3);
  assert.deepEqual([body.progress.lessonStatus, body.progress.quizResults, body.progress.lastLessonId, body.settings.theme],
    [{ 9: 'completed' }, {}, 11, 'dark']);
  assert.equal((await c.get('/me')).body.user.viewMode, 'student');
});

test('nhập dữ liệu sai: báo lỗi và không ghi dở dang', async () => {
  const c = await newUser();
  const attempt = { submissionId: crypto.randomUUID(), quizId: 'q9-1', optionId: 'a', submittedAt: new Date().toISOString() };
  const base = { app: 'MathHelp', schemaVersion: 2, lessonStatus: { 1: 'completed' }, settings: { theme: 'dark' } };
  const bad = [
    {}, { la: 1 }, { ...base, schemaVersion: 3 }, { ...base, schemaVersion: '2' }, { ...base, app: 'Khac' },
    { ...base, lessonStatus: { 55: 'completed' } }, { ...base, lessonStatus: { 1: 'xong' } }, { ...base, lastLessonId: 0 },
    { ...base, settings: { theme: 'neon' } }, { ...base, userId: 'x' }, { ...base, role: 'admin' },
    { ...base, quizAttempts: [{ ...attempt, quizId: 'q1-1' }] }, { ...base, quizAttempts: [{ ...attempt, optionId: 'z' }] },
    { ...base, quizAttempts: [{ ...attempt, isCorrect: true }] }, { ...base, quizAttempts: [{ ...attempt, submittedAt: 'hôm qua' }] }
  ];
  for (const data of bad) {
    const res = await c.send('post', '/me/import', { mode: 'apply', data });
    assert.ok([400, 404].includes(res.status), `${res.status} ${JSON.stringify(data)}`);
  }
  await c.send('post', '/me/import', { mode: 'apply', data: { ...base, exportedAt: 'x'.repeat(1100000) } }).expect(413);
  assert.deepEqual((await progressOf(c)).lessonStatus, {});
  assert.equal((await c.get('/me/settings')).body.settings.theme, 'light');
});

test('nhập lỗi giữa chừng trong DB thì transaction hoàn tác toàn bộ', async () => {
  const c = await newUser();
  const originalError = console.error;
  console.error = () => {}; // lỗi 500 này là cố ý
  // Ép bước cuối cùng (ghi lần làm bài) thất bại sau khi bài học và cài đặt đã được ghi.
  await ctx.pool.query('ALTER TABLE quiz_attempts ADD CONSTRAINT tam_thoi CHECK (answer_option_id IS DISTINCT FROM \'d\') NOT VALID');
  try {
    const data = {
      app: 'MathHelp', schemaVersion: 2, lessonStatus: { 1: 'completed' }, settings: { theme: 'dark' },
      quizAttempts: [{ submissionId: crypto.randomUUID(), quizId: 'q9-1', optionId: 'd', submittedAt: new Date().toISOString() }]
    };
    const res = await c.send('post', '/me/import', { mode: 'apply', data }).expect(500);
    assert.equal(res.body.error.code, 'INTERNAL_ERROR');
    assert.doesNotMatch(res.text, /tam_thoi|constraint/);
  } finally {
    console.error = originalError;
    await ctx.pool.query('ALTER TABLE quiz_attempts DROP CONSTRAINT tam_thoi');
  }
  assert.deepEqual((await progressOf(c)).lessonStatus, {});
  assert.equal((await c.get('/me/settings')).body.settings.theme, 'light');
});
