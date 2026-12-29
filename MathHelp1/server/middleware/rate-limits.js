'use strict';
const { rateLimit, ipKeyGenerator } = require('express-rate-limit');

const MINUTE = 60 * 1000;

// Bộ đếm nằm trong RAM: đủ cho một tiến trình Node. Chạy nhiều tiến trình thì cần kho đếm chung.
function createLimiters(limits) {
  const make = (windowMs, limit, message, extra = {}) => rateLimit({
    windowMs,
    limit,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    handler: (req, res) => res.status(429).json({ error: { code: 'RATE_LIMITED', message, fields: {} } }),
    ...extra
  });
  const loginMessage = 'Bạn đã thử đăng nhập sai quá nhiều lần. Vui lòng đợi khoảng 15 phút.';
  return {
    login: [
      make(15 * MINUTE, limits.loginPerIp, loginMessage, { skipSuccessfulRequests: true }),
      make(15 * MINUTE, limits.loginPerAccount, loginMessage, {
        skipSuccessfulRequests: true,
        keyGenerator: (req) =>
          ipKeyGenerator(req.ip) + '|' + String(req.body?.identifier ?? '').trim().toLowerCase().slice(0, 254)
      })
    ],
    password: make(15 * MINUTE, limits.passwordPerUser, 'Bạn đã nhập sai mật khẩu cũ quá nhiều lần. Vui lòng đợi khoảng 15 phút.', {
      skipSuccessfulRequests: true,
      keyGenerator: (req) => req.user.id // chạy sau requireUser
    }),
    guest: make(15 * MINUTE, limits.guestPerIp, 'Có quá nhiều lượt vào bằng tài khoản khách từ mạng này. Vui lòng đợi khoảng 15 phút.'),
    register: make(60 * MINUTE, limits.registerPerIp, 'Có quá nhiều lượt đăng ký từ mạng này. Vui lòng thử lại sau.'),
    feedback: make(10 * MINUTE, limits.feedbackPerIp, 'Bạn gửi góp ý hơi nhanh. Vui lòng thử lại sau ít phút.')
  };
}
module.exports = { createLimiters };
