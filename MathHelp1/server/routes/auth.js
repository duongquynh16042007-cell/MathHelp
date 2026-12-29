'use strict';
const crypto = require('node:crypto');
const express = require('express');
const v = require('../validation');
const users = require('../services/users');
const google = require('../services/google');
const { newCsrfToken } = require('../middleware/csrf');
const { SESSION_COOKIE, REMEMBER_MS } = require('../session');

/** Đổi ID phiên ngay sau khi xác thực để chống "session fixation". */
async function startSession(req, user, remember) {
  await new Promise((resolve, reject) => req.session.regenerate((err) => (err ? reject(err) : resolve())));
  req.session.userId = user.id;
  req.session.csrfToken = newCsrfToken();
  // Có ghi nhớ: cookie sống 30 ngày. Không ghi nhớ: cookie mất khi đóng trình duyệt.
  if (remember) req.session.cookie.maxAge = REMEMBER_MS;
  await new Promise((resolve, reject) => req.session.save((err) => (err ? reject(err) : resolve())));
  return { user, csrfToken: req.session.csrfToken };
}

// Chỉ quay lại trang nội bộ, giống SAFE_NEXT trong public/js/storage.js.
const SAFE_NEXT = /^(index|app|settings)\.html(#[A-Za-z0-9/_?=&.-]*)?$/;
const GOOGLE_LOGIN_MS = 10 * 60 * 1000;

module.exports = function authRoutes({ pool, limiters, config }) {
  const router = express.Router();

  router.get('/session', async (req, res) => {
    const user = req.session.userId ? await users.findById(pool, req.session.userId) : null;
    req.session.csrfToken ??= newCsrfToken();
    res.json({ user, csrfToken: req.session.csrfToken });
  });

  router.post('/register', limiters.register, async (req, res) => {
    const user = await users.registerUser(pool, v.parse(v.register, req.body));
    res.status(201).json(await startSession(req, user, false));
  });

  router.post('/login', limiters.login, async (req, res) => {
    const input = v.parse(v.login, req.body);
    const user = await users.authenticate(pool, input.identifier, input.password);
    res.json(await startSession(req, user, input.remember));
  });

  // Vào bằng tài khoản khách dùng chung, không cần mật khẩu. Không ghi nhớ: đóng trình duyệt là hết phiên.
  router.post('/guest', limiters.guest, async (req, res) => {
    res.json(await startSession(req, await users.findGuest(pool), false));
  });

  // Hai đường dẫn Google là trang mở trực tiếp chứ không phải gọi bằng fetch, nên lỗi cũng trả về bằng chuyển trang.
  const loginError = (res, code) => res.redirect('/login.html?error=' + code);

  router.get('/google', async (req, res) => {
    if (!config.google) return loginError(res, 'google_off');
    // Google luôn trả về PUBLIC_URL. Cookie của localhost và 127.0.0.1 tách nhau nên phải bắt đầu ở đúng địa chỉ đó.
    if (req.hostname === 'localhost' && new URL(config.publicUrl).hostname === '127.0.0.1') {
      return res.redirect(config.publicUrl + req.originalUrl);
    }
    const next = String(req.query.next ?? '');
    req.session.google = {
      state: crypto.randomBytes(24).toString('base64url'),
      nonce: crypto.randomBytes(24).toString('base64url'),
      next: SAFE_NEXT.test(next) ? next : 'app.html#/overview',
      remember: req.query.remember === '1',
      expires: Date.now() + GOOGLE_LOGIN_MS
    };
    await new Promise((resolve, reject) => req.session.save((err) => (err ? reject(err) : resolve())));
    return res.redirect(google.authorizationUrl(config, req.session.google));
  });

  router.get('/google/callback', async (req, res) => {
    const pending = req.session.google;
    delete req.session.google; // mỗi lượt chỉ dùng một lần
    if (!config.google) return loginError(res, 'google_off');
    if (!pending || pending.expires < Date.now() || req.query.state !== pending.state) return loginError(res, 'google_expired');
    if (req.query.error === 'access_denied') return loginError(res, 'google_cancelled');
    if (typeof req.query.code !== 'string') return loginError(res, 'google_failed');
    let user;
    try {
      user = await users.signInWithGoogle(pool, await google.fetchProfile(config, { code: req.query.code, nonce: pending.nonce }));
    } catch (err) {
      if (err.code === 'EMAIL_TAKEN') return loginError(res, 'google_email_taken');
      console.error('[đăng nhập Google]', err.message);
      return loginError(res, 'google_failed');
    }
    await startSession(req, user, pending.remember);
    return res.redirect('/' + pending.next);
  });

  router.post('/logout', async (req, res) => {
    const { path, sameSite, httpOnly } = req.session.cookie;
    await new Promise((resolve, reject) => req.session.destroy((err) => (err ? reject(err) : resolve())));
    res.clearCookie(SESSION_COOKIE, { path, sameSite, httpOnly, secure: req.secure });
    res.json({ ok: true });
  });

  return router;
};
