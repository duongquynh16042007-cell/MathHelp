'use strict';
const crypto = require('node:crypto');
const { AppError } = require('../errors');

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

function newCsrfToken() {
  return crypto.randomBytes(32).toString('hex');
}

/**
 * Chống CSRF: trang lạ có thể khiến trình duyệt gửi cookie của ta, nhưng không đọc được
 * token (do chính sách cùng nguồn gốc) nên không gửi được header X-CSRF-Token đúng.
 */
function requireCsrf(req, res, next) {
  if (SAFE_METHODS.has(req.method)) return next();
  const expected = Buffer.from(String(req.session.csrfToken || ''));
  const received = Buffer.from(String(req.get('X-CSRF-Token') || ''));
  const valid = expected.length > 0
    && expected.length === received.length
    && crypto.timingSafeEqual(expected, received);
  if (!valid) return next(new AppError(403, 'CSRF_INVALID', 'Phiên làm việc đã thay đổi. Vui lòng tải lại trang.'));
  return next();
}

module.exports = { newCsrfToken, requireCsrf };
