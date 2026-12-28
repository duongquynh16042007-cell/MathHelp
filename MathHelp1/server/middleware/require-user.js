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
module.exports = { requireUser };
