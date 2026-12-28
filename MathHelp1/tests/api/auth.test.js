'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const { createTestContext } = require('../helpers/test-db');
const { createApp } = require('../../server/app');
const { migrate, seed } = require('../../scripts/lib-db');
const { Client, uniqueEmail } = require('../helpers/client');

let ctx;
before(async () => { ctx = await createTestContext(); });
after(() => ctx.close());

test('migration và seed chạy lại không trùng, không mất dữ liệu học viên', async () => {
  const a = new Client(ctx.app);
  await a.register();
  await a.send('put', '/me/progress/lessons/9', { action: 'set_status', status: 'completed' }).expect(200);
  assert.equal(await migrate(ctx.pool, () => {}), 0);
  await seed(ctx.pool, () => {});
  const { rows: [n] } = await ctx.pool.query(
    'SELECT (SELECT count(*)::int FROM lessons) AS lessons, (SELECT count(*)::int FROM quizzes) AS quizzes');
  assert.deepEqual(n, { lessons: 54, quizzes: 107 });
  assert.equal((await a.get('/me/progress')).body.summary.completed, 1);
});

test('đăng ký tạo phiên, trả hồ sơ đã lọc, mật khẩu được băm Argon2id', async () => {
  const c = new Client(ctx.app);
  const res = await c.register({ email: '  Minh.Anh@Example.EDU.vn ', fullName: ' Minh Anh ' });
  assert.equal(res.status, 201);
  assert.equal(res.body.user.email, 'minh.anh@example.edu.vn');
  assert.equal(res.body.user.username, 'minh.anh');
  assert.equal(res.body.user.fullName, 'Minh Anh');
  assert.equal(res.body.user.role, 'student');
  assert.deepEqual(res.body.user.focusChapters, [9, 10, 11, 13]);
  assert.equal(JSON.stringify(res.body).includes('argon2'), false);
  assert.match(res.headers['set-cookie'][0], /HttpOnly; SameSite=Lax/);
  const { rows } = await ctx.pool.query('SELECT password_hash FROM users WHERE email = $1', ['minh.anh@example.edu.vn']);
  assert.match(rows[0].password_hash, /^\$argon2id\$/);
  assert.equal((await c.session()).username, 'minh.anh');
});

test('trình tạo tài khoản lưu đủ avatar, mục tiêu, bài ưu tiên, theme, accent', async () => {
  const c = new Client(ctx.app);
  const res = await c.register({
    viewMode: 'instructor', avatar: 'violet-lambda', goal: 'Đạt điểm A', focusChapters: [9, 13],
    preferredTheme: 'dark', preferredAccent: 'violet'
  });
  assert.equal(res.status, 201);
  const { user } = res.body;
  assert.deepEqual([user.role, user.viewMode, user.avatar, user.goal, user.focusChapters],
    ['student', 'instructor', 'violet-lambda', 'Đạt điểm A', [9, 13]]);
  const { settings } = (await c.get('/me/settings')).body;
  assert.deepEqual([settings.theme, settings.accent, settings.rotationSpeed], ['dark', 'violet', 1]);
});

test('từ chối dữ liệu đăng ký sai và cố gắng tự cấp quyền', async () => {
  const c = new Client(ctx.app);
  const cases = [
    [{ fullName: 'A' }, 'fullName'], [{ fullName: '😀' }, 'fullName'], [{ fullName: 'A\u0000B' }, 'fullName'],
    [{ email: 'sai' }, 'email'], [{ email: 'İx@b.vn' }, 'email'], [{ password: '12345' }, 'password'],
    [{ avatar: 'violet-orb' }, 'avatar'], [{ focusChapters: [1] }, 'focusChapters'],
    [{ focusChapters: [9, 9] }, 'focusChapters'], [{ role: 'admin' }, 'role']
  ];
  for (const [bad, field] of cases) {
    const res = await c.register(bad);
    assert.equal(res.status, 400, JSON.stringify(bad));
    assert.ok(res.body.error.fields[field], `${field}: ${JSON.stringify(res.body)}`);
  }
});

test('hai đăng ký đồng thời cùng email: đúng một thành công', async () => {
  const email = uniqueEmail('dongthoi');
  const results = await Promise.all([1, 2, 3, 4].map(() => new Client(ctx.app).register({ email })));
  assert.deepEqual(results.map((r) => r.status).sort(), [201, 409, 409, 409]);
  const loser = results.find((r) => r.status === 409);
  assert.equal(loser.body.error.code, 'EMAIL_TAKEN');
  assert.ok(loser.body.error.fields.email);
});

test('hai email trùng phần đầu nhận username khác nhau', async () => {
  const a = await new Client(ctx.app).register({ email: 'trungten@a.vn' });
  const b = await new Client(ctx.app).register({ email: 'trungten@b.vn' });
  assert.equal(a.body.user.username, 'trungten');
  assert.match(b.body.user.username, /^trungten-\d+$/);
});

test('đăng nhập bằng email hoặc username; sai thì báo chung một thông báo', async () => {
  const { sent, body } = await new Client(ctx.app).register();
  const c = new Client(ctx.app);
  assert.equal((await c.login(sent.email.toUpperCase(), sent.password)).status, 200);
  assert.equal((await new Client(ctx.app).login(body.user.username, sent.password)).status, 200);
  const wrongPassword = await new Client(ctx.app).login(sent.email, 'saimatkhau');
  const noAccount = await new Client(ctx.app).login('khongton@tai.vn', 'saimatkhau');
  assert.equal(wrongPassword.status, 401);
  assert.deepEqual(wrongPassword.body, noAccount.body);
});

test('ghi nhớ đăng nhập: cookie 30 ngày; không ghi nhớ: cookie phiên; ID phiên đổi sau đăng nhập', async () => {
  const { sent } = await new Client(ctx.app).register();
  const c = new Client(ctx.app);
  const before = (await c.get('/auth/session')).headers['set-cookie'][0].split(';')[0];
  const remembered = await c.login(sent.email, sent.password, true);
  const cookie = remembered.headers['set-cookie'].at(-1);
  assert.notEqual(cookie.split(';')[0], before);
  const days = (new Date(/Expires=([^;]+)/.exec(cookie)[1]) - Date.now()) / 86400000;
  assert.ok(days > 29 && days < 31, String(days));
  const short = await new Client(ctx.app).login(sent.email, sent.password, false);
  assert.doesNotMatch(short.headers['set-cookie'].at(-1), /Expires/);
});

test('đăng xuất hủy phiên trên server, cookie cũ không dùng lại được', async () => {
  const c = new Client(ctx.app);
  await c.register();
  const oldCookie = (await c.get('/me')).headers['set-cookie'][0].split(';')[0];
  await c.send('post', '/auth/logout').expect(200);
  await c.get('/me').expect(401);
  await request(ctx.app).get('/api/v1/me').set('Cookie', oldCookie).expect(401);
});

test('phiên hết hạn trong DB thì bị coi là chưa đăng nhập', async () => {
  const c = new Client(ctx.app);
  const { body } = await c.register();
  await ctx.pool.query("UPDATE sessions SET expire = now() - interval '1 minute' WHERE sess->>'userId' = $1", [body.user.id]);
  await c.get('/me').expect(401);
  const res = await c.send('put', '/me/progress/lessons/1', { action: 'open' });
  assert.equal(res.status, 403); // token gắn với phiên cũ
});

test('thiếu hoặc sai CSRF thì mọi thao tác ghi đều bị chặn', async () => {
  const c = new Client(ctx.app);
  await c.register();
  for (const token of ['', 'sai', 'a'.repeat(64)]) {
    c.csrf = token;
    const res = await c.send('patch', '/me/settings', { theme: 'dark' });
    assert.equal(res.status, 403);
    assert.equal(res.body.error.code, 'CSRF_INVALID');
  }
});

test('cập nhật hồ sơ chỉ nhận trường cho phép', async () => {
  const c = new Client(ctx.app);
  await c.register();
  const ok = await c.send('patch', '/me', { fullName: 'Tên Mới', avatar: 'ink-matrix', goal: '', focusChapters: [11] });
  assert.deepEqual([ok.body.user.fullName, ok.body.user.avatar, ok.body.user.goal, ok.body.user.focusChapters],
    ['Tên Mới', 'ink-matrix', '', [11]]);
  for (const bad of [{ role: 'admin' }, { email: 'x@y.vn' }, { id: '1' }, {}]) {
    await c.send('patch', '/me', bad).expect(400);
  }
});

test('health, 404 API và JSON hỏng trả lỗi nhất quán', async () => {
  assert.deepEqual((await request(ctx.app).get('/api/v1/health')).body, { status: 'ok', database: 'ok' });
  assert.equal((await request(ctx.app).get('/api/v1/khong-co')).body.error.code, 'NOT_FOUND');
  const c = new Client(ctx.app);
  await c.session();
  const broken = await c.send('post', '/feedback').set('Content-Type', 'application/json').send('{hong');
  assert.equal(broken.status, 400);
  assert.equal(broken.body.error.code, 'INVALID_JSON');
  const huge = await c.send('post', '/feedback', { name: 'x'.repeat(40000) });
  assert.equal(huge.status, 413);
});

test('chỉ public/ được phục vụ; mã server, .env, đáp án không tải được', async () => {
  for (const page of ['', 'index.html', 'app.html', 'login.html', 'register.html', 'create-account.html', 'settings.html']) {
    await request(ctx.app).get('/' + page).expect(200);
  }
  for (const secret of ['.env', '.env.example', 'package.json', 'server/app.js', 'server/data/quiz-bank.js',
    'js/data-quizzes.js', 'migrations/001_initial_schema.sql', '..%2f.env', '%2e%2e/package.json']) {
    const res = await request(ctx.app).get('/' + secret);
    assert.ok([400, 403, 404].includes(res.status), `${secret}: ${res.status}`);
  }
});

test('khởi động lại server: phiên và tiến độ vẫn còn vì nằm trong PostgreSQL', async () => {
  const c = new Client(ctx.app);
  await c.register();
  await c.send('put', '/me/progress/lessons/5', { action: 'set_status', status: 'completed' }).expect(200);
  const cookie = (await c.get('/me')).headers['set-cookie'][0].split(';')[0];
  const restarted = createApp({ pool: ctx.pool, config: ctx.config }); // tiến trình mới, RAM trống
  try {
    const res = await request(restarted.app).get('/api/v1/me/progress').set('Cookie', cookie).expect(200);
    assert.equal(res.body.lessonStatus['5'], 'completed');
  } finally {
    restarted.close();
  }
});

test('chạy sau proxy HTTPS thì cookie phiên có cờ Secure, HTTP thì không', async () => {
  const proxied = createApp({ pool: ctx.pool, config: { ...ctx.config, trustProxy: 1 } });
  try {
    const cookieOf = async (proto) => (await request(proxied.app).get('/api/v1/auth/session')
      .set('X-Forwarded-Proto', proto)).headers['set-cookie'][0];
    assert.match(await cookieOf('https'), /; Secure/);
    assert.doesNotMatch(await cookieOf('http'), /; Secure/);
  } finally {
    proxied.close();
  }
});

test('giới hạn tần suất đăng nhập sai và góp ý', async () => {
  const strict = await createTestContext({ limits: { loginPerAccount: 3, feedbackPerIp: 2 } });
  try {
    const c = new Client(strict.app);
    await c.session();
    const statuses = [];
    for (let i = 0; i < 4; i++) statuses.push((await c.send('post', '/auth/login', { identifier: 'a@b.vn', password: 'sai123' })).status);
    assert.deepEqual(statuses, [401, 401, 401, 429]);
    const note = { name: 'A', topic: 'Phản hồi công cụ tính toán', message: 'Nội dung góp ý' };
    const sent = [];
    for (let i = 0; i < 3; i++) sent.push((await c.send('post', '/feedback', note)).status);
    assert.deepEqual(sent, [201, 201, 429]);
  } finally {
    await strict.close();
  }
});
