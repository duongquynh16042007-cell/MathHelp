'use strict';
const express = require('express');
const v = require('../validation');
const users = require('../services/users');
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

module.exports = function authRoutes({ pool, limiters }) {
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

  router.post('/logout', async (req, res) => {
    const { path, sameSite, httpOnly } = req.session.cookie;
    await new Promise((resolve, reject) => req.session.destroy((err) => (err ? reject(err) : resolve())));
    res.clearCookie(SESSION_COOKIE, { path, sameSite, httpOnly, secure: req.secure });
    res.json({ ok: true });
  });

  return router;
};
