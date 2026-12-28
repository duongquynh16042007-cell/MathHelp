'use strict';
/** Lỗi nghiệp vụ có chủ đích: được phép hiển thị cho người dùng. */
class AppError extends Error {
  constructor(status, code, message, fields = {}) {
    super(message);
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}
module.exports = { AppError };
