'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createTestContext } = require('../helpers/test-db');
const { seed } = require('../../scripts/lib-db');
const { GUEST_LESSON_ID } = require('../../server/constants');
const { runLessonFiles } = require('../../server/data/lessons');
const { Client } = require('../helpers/client');

const EMAIL = 'khach@mathhelp.local';
const PASSWORD = 'khach123'; // công khai trong README
let ctx;
before(async () => { ctx = await createTestContext(); });
after(() => ctx.close());

async function enterAsGuest() {
  const c = new Client(ctx.app);
  await c.session();
  const res = await c.send('post', '/auth/guest').expect(200);
  c.csrf = res.body.csrfToken;
  return Object.assign(c, { loginRes: res });
}

test('vào bằng nút khách và bằng email + mật khẩu ra cùng một tài khoản', async () => {
  const c = await enterAsGuest();
  const { user } = c.loginRes.body;
  assert.deepEqual([user.isGuest, user.email, user.fullName, user.role], [true, EMAIL, 'Khách tham quan', 'student']);
  assert.doesNotMatch(c.loginRes.headers['set-cookie'][0], /Expires|Max-Age/); // đóng trình duyệt là hết phiên
  assert.equal((await c.session()).id, user.id);
  const viaPassword = await new Client(ctx.app).login(EMAIL, PASSWORD);
  assert.equal(viaPassword.status, 200);
  assert.equal(viaPassword.body.user.id, user.id);
});

test('vào bằng tài khoản khách vẫn cần token CSRF và bị giới hạn tần suất', async () => {
  const noToken = new Client(ctx.app);
  assert.equal((await noToken.send('post', '/auth/guest')).body.error.code, 'CSRF_INVALID');
  const strict = await createTestContext({ limits: { guestPerIp: 1 } });
  try {
    const c = new Client(strict.app);
    await c.session();
    const first = await c.send('post', '/auth/guest').expect(200);
    c.csrf = first.body.csrfToken;
    await c.send('post', '/auth/guest').expect(429);
  } finally {
    await strict.close();
  }
});

test('khách chỉ đọc được hồ sơ, cài đặt, tiến độ; mọi thứ khác bị từ chối', async () => {
  const c = await enterAsGuest();
  const before = (await c.get('/me/progress').expect(200)).body;
  assert.equal(before.lastLessonId, GUEST_LESSON_ID);
  const settings = (await c.get('/me/settings').expect(200)).body;
  await c.get('/me').expect(200);

  const refused = [
    ['patch', '/me', { fullName: 'Đổi tên' }],
    ['post', '/me/password', { currentPassword: PASSWORD, newPassword: 'matkhaumoi' }],
    ['get', '/me/avatar'], ['put', '/me/avatar'],
    ['patch', '/me/settings', { theme: 'dark' }], ['delete', '/me/settings'],
    ['put', '/me/progress/lessons/' + GUEST_LESSON_ID, { action: 'open' }],
    ['put', '/me/progress/lessons/9', { action: 'set_status', status: 'completed' }],
    ['delete', '/me/progress'], ['get', '/me/export'], ['post', '/me/import', { mode: 'preview', data: {} }],
    ['get', '/quizzes'], ['get', '/quizzes/q9-2/hint'],
    ['post', '/quizzes/q9-2/attempts', { submissionId: '3f1c9a52-6f0e-4f0e-9a43-0f5b1d2c7e11', value: '6' }]
  ];
  for (const [method, url, body] of refused) {
    const res = await c.send(method, url, body);
    assert.deepEqual([res.status, res.body.error?.code], [403, 'GUEST_READ_ONLY'], method + ' ' + url);
  }
  assert.deepEqual((await c.get('/me/progress')).body, before);
  assert.deepEqual((await c.get('/me/settings')).body, settings);
  assert.equal((await new Client(ctx.app).login(EMAIL, PASSWORD)).status, 200); // mật khẩu không đổi
});

test('góp ý của khách không hiện cho khách khác', async () => {
  const a = await enterAsGuest();
  const message = 'Góp ý riêng của khách A';
  await a.send('post', '/feedback', { name: 'A', topic: 'Phản hồi công cụ tính toán', message }).expect(201);
  const { rows } = await ctx.pool.query('SELECT user_id FROM feedback WHERE message = $1', [message]);
  assert.deepEqual(rows, [{ user_id: null }]);
  const b = await enterAsGuest();
  assert.deepEqual((await b.get('/me/feedback').expect(200)).body, { items: [] });
});

test('nạp dữ liệu lại không tạo thêm khách; DB chỉ cho phép một tài khoản khách', async () => {
  const guests = async () => (await ctx.pool.query('SELECT id FROM users WHERE is_guest')).rows;
  const before = await guests();
  await seed(ctx.pool, () => {});
  assert.equal(before.length, 1);
  assert.deepEqual(await guests(), before);
  const c = new Client(ctx.app);
  const { body } = await c.register();
  await assert.rejects(ctx.pool.query('UPDATE users SET is_guest = TRUE WHERE id = $1', [body.user.id]), { code: '23505' });
});

test('từ tài khoản khách đăng ký được tài khoản thật với đủ quyền', async () => {
  const c = await enterAsGuest();
  const res = await c.register();
  assert.equal(res.status, 201);
  assert.equal(res.body.user.isGuest, false);
  await c.send('put', '/me/progress/lessons/9', { action: 'open' }).expect(200);
  assert.equal((await c.get('/quizzes').expect(200)).body.quizzes.length, 107);
});

test('mã bài của khách khớp nhau ở máy chủ, giao diện và CSS, và đúng là Bài 1 Giải tích một biến', () => {
  const read = (file) => fs.readFileSync(path.join(__dirname, '../../public', file), 'utf8');
  assert.match(read('js/storage.js'), new RegExp('GUEST_LESSON_ID = ' + GUEST_LESSON_ID + ';'));
  assert.ok(read('css/app.css').includes(':not([href="#/lesson/' + GUEST_LESSON_ID + '"])::after'));
  const { MATHHELP_LESSONS, MATHHELP_COURSE } = runLessonFiles();
  assert.equal(MATHHELP_LESSONS.find((l) => l.id === GUEST_LESSON_ID).code, 'GT1 Bài 1');
  assert.equal(MATHHELP_COURSE.subjectOf(GUEST_LESSON_ID).ids[0], GUEST_LESSON_ID);
});

// Để cuối tệp: bài này xóa tài khoản khách trong DB test dùng chung.
test('email khách đã thuộc về tài khoản thường: giữ nguyên tài khoản đó, máy chủ vẫn chạy', async () => {
  const other = await createTestContext();
  try {
    await other.pool.query('DELETE FROM users WHERE is_guest');
    const c = new Client(other.app);
    await c.register({ email: EMAIL });
    const log = [];
    await seed(other.pool, (line) => log.push(line));
    assert.ok(log.some((line) => line.startsWith('CẢNH BÁO')));
    assert.equal((await c.session()).isGuest, false);
    const visitor = new Client(other.app);
    await visitor.session();
    assert.equal((await visitor.send('post', '/auth/guest')).body.error.code, 'GUEST_OFF');
  } finally {
    await other.close();
  }
});
