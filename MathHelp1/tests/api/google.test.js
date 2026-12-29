'use strict';
// Dùng một "Google" giả chạy tại chỗ: không cần mạng hay khóa thật.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const { createTestContext } = require('../helpers/test-db');
const { Client, uniqueEmail } = require('../helpers/client');

let ctx;
let fake;
let claims; // nội dung ID token mà "Google" sẽ trả
let lastBody;
const google = { clientId: 'id-thu', clientSecret: 'bi-mat-thu', authUrl: 'https://google.test/auth' };

before(async () => {
  fake = http.createServer(async (req, res) => {
    let body = '';
    for await (const chunk of req) body += chunk;
    lastBody = new URLSearchParams(body);
    const part = (value) => Buffer.from(JSON.stringify(value)).toString('base64url');
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ id_token: `${part({})}.${part(claims)}.chu-ky` }));
  });
  await new Promise((resolve) => fake.listen(0, '127.0.0.1', resolve));
  google.tokenUrl = `http://127.0.0.1:${fake.address().port}/token`;
  ctx = await createTestContext({ google });
});
after(async () => { fake.close(); await ctx.close(); });

/** Đi hết vòng đăng nhập; change sửa ID token hoặc query để thử trường hợp xấu. */
async function signIn(c, { sub, email, name = 'Lan Anh', token = {}, query = {}, start = 'next=app.html%23/lesson/9' }) {
  const begin = await c.get('/auth/google?' + start).expect(302);
  const url = new URL(begin.headers.location);
  assert.equal(url.origin + url.pathname, google.authUrl);
  claims = {
    iss: 'https://accounts.google.com', aud: google.clientId, exp: Date.now() / 1000 + 60,
    nonce: url.searchParams.get('nonce'), sub, email, email_verified: true, name, ...token
  };
  const params = new URLSearchParams({ code: 'ma-thu', state: url.searchParams.get('state'), ...query });
  return (await c.get('/auth/google/callback?' + params).expect(302)).headers.location;
}

test('lần đầu tạo tài khoản, lần sau vào lại đúng tài khoản đó và quay về đúng bài', async () => {
  const email = uniqueEmail('Google');
  const a = new Client(ctx.app);
  assert.equal(await signIn(a, { sub: 'g-1', email }), '/app.html#/lesson/9');
  assert.equal(lastBody.get('client_secret'), google.clientSecret);
  assert.match(lastBody.get('redirect_uri'), /\/api\/v1\/auth\/google\/callback$/);
  const user = await a.session();
  assert.deepEqual([user.email, user.fullName], [email.toLowerCase(), 'Lan Anh']);
  await a.get('/me/progress').expect(200);

  const b = new Client(ctx.app);
  await signIn(b, { sub: 'g-1', email: uniqueEmail('doi-email') });
  assert.equal((await b.session()).id, user.id);
  // Tài khoản Google không có mật khẩu nên không ai đăng nhập được bằng mật khẩu.
  assert.equal((await new Client(ctx.app).login(email, 'matkhau123')).status, 401);
  assert.equal(user.hasPassword, false);
  await a.send('post', '/me/password', { currentPassword: 'x', newPassword: 'matkhaumoi' }).expect(409);
});

test('email đã đăng ký bằng mật khẩu thì không tự gộp', async () => {
  const c = new Client(ctx.app);
  const { sent } = await c.register();
  const other = new Client(ctx.app);
  assert.equal(await signIn(other, { sub: 'g-2', email: sent.email }), '/login.html?error=google_email_taken');
  assert.equal(await other.session(), null);
});

test('từ chối state sai, token sai và email chưa xác minh', async () => {
  const cases = [
    [{ query: { state: 'sai' } }, 'google_expired'],
    [{ query: { error: 'access_denied' } }, 'google_cancelled'],
    [{ token: { nonce: 'sai' } }, 'google_failed'],
    [{ token: { aud: 'ung-dung-khac' } }, 'google_failed'],
    [{ token: { iss: 'https://evil.example' } }, 'google_failed'],
    [{ token: { exp: 1 } }, 'google_failed'],
    [{ token: { email_verified: false } }, 'google_failed']
  ];
  for (const [change, error] of cases) {
    const c = new Client(ctx.app);
    assert.equal(await signIn(c, { sub: 'g-3', email: uniqueEmail(), ...change }), '/login.html?error=' + error);
    assert.equal(await c.session(), null);
  }
  const { rows } = await ctx.pool.query("SELECT 1 FROM users WHERE google_sub = 'g-3'");
  assert.equal(rows.length, 0);
});

test('next lạ bị bỏ qua; tên quá ngắn dùng phần đầu email', async () => {
  const c = new Client(ctx.app);
  const location = await signIn(c, { sub: 'g-4', email: 'ngan.ten@example.vn', name: 'A', start: 'next=https://evil.example' });
  assert.equal(location, '/app.html#/overview');
  assert.equal((await c.session()).fullName, 'ngan.ten');
});
