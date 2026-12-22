'use strict';
const session = require('express-session');
const PgSession = require('connect-pg-simple')(session);

const SESSION_COOKIE = 'mathhelp.sid';
const REMEMBER_MS = 30 * 24 * 60 * 60 * 1000; // 30 ngày
const DEFAULT_TTL_SECONDS = 12 * 60 * 60;     // 12 giờ không hoạt động

function createSession({ pool, config }) {
  const store = new PgSession({ pool, tableName: 'sessions', ttl: DEFAULT_TTL_SECONDS });
  const middleware = session({
    store,
    name: SESSION_COOKIE,
    secret: config.sessionSecret,
    resave: false,
    saveUninitialized: false,
    rolling: true, // còn dùng thì hạn phiên được gia hạn
    cookie: { httpOnly: true, sameSite: 'lax', secure: 'auto', path: '/' } // auto: bật Secure khi chạy HTTPS
  });
  return { store, middleware };
}

module.exports = { createSession, SESSION_COOKIE, REMEMBER_MS };
