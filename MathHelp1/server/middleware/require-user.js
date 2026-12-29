'use strict';
const { AppError } = require('../errors');
const { findById } = require('../services/users');

/** userId CHỈ lấy từ phiên phía server, không bao giờ từ URL hay body. */
function requireUser(pool) {
  return async (req, res, next) => {
    const user = req.session.userId ? await findById(pool, req.session.userId) : null;
    if (!user) throw new AppError(401, 'UNAUTHENTICATED', 'Bạn cần đăng nhập để tiếp tục.');
    req.user = user;
    next();
  };
}

/** Tài khoản khách nhiều người dùng chung nên không được ghi gì. Đặt sau requireUser. */
function requireMember(req, res, next) {
  if (!req.user.isGuest) return next();
  throw new AppError(403, 'GUEST_READ_ONLY', 'Tài khoản khách chỉ đọc được Bài 1 của Giải tích một biến. Hãy đăng ký miễn phí để dùng phần này.');
}
module.exports = { requireUser, requireMember };
