/** Lỗi có thông điệp an toàn để gửi cho người dùng. */
export class ApiError extends Error {
  constructor(status, code, message, extra = {}) {
    super(message);
    this.status = status;
    this.code = code;
    this.extra = extra;
  }
}
export const badRequest = (message, code = 'INVALID_INPUT') => new ApiError(400, code, message);
export const notFound = (message = 'Không tìm thấy nội dung yêu cầu.') => new ApiError(404, 'NOT_FOUND', message);
