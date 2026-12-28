'use strict';
const { AppError } = require('../errors');

function send(res, status, code, message, fields = {}) {
  res.status(status).json({ error: { code, message, fields } });
}

function notFound(req, res) {
  send(res, 404, 'NOT_FOUND', 'Không tìm thấy đường dẫn API này.');
}

// Express nhận ra handler lỗi nhờ có đủ 4 tham số, nên phải giữ cả "next".
function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);
  if (err instanceof AppError) return send(res, err.status, err.code, err.message, err.fields);
  if (err.type === 'entity.parse.failed') return send(res, 400, 'INVALID_JSON', 'Nội dung gửi lên không phải JSON hợp lệ.');
  if (err.type === 'entity.too.large') return send(res, 413, 'PAYLOAD_TOO_LARGE', 'Dữ liệu gửi lên quá lớn.');
  if (err.status >= 400 && err.status < 500) return send(res, 400, 'BAD_REQUEST', 'Yêu cầu không hợp lệ.');
  // Lỗi ngoài dự kiến: ghi log phía server, không lộ chi tiết và không log body (có thể chứa mật khẩu).
  console.error(`[lỗi] ${req.method} ${req.originalUrl}:`, err);
  return send(res, 500, 'INTERNAL_ERROR', 'Máy chủ gặp sự cố. Vui lòng thử lại sau.');
}

module.exports = { notFound, errorHandler };
