/* ==========================================================================
   MathHelp — Nơi DUY NHẤT gọi máy chủ.
   Mọi hàm trả về { ok: true, data } hoặc { ok: false, code, error, fields }.
   Nhờ vậy nơi gọi luôn phải xét "ok" trước khi báo thành công.
   ========================================================================== */
(function (global) {
  'use strict';

  const BASE = 'api/v1';
  const TIMEOUT_MS = 10000;
  let csrfToken = '';
  let sessionLostHandler = function () {};

  async function send(method, path, body, options) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
    const headers = { Accept: 'application/json' };
    const isFile = body instanceof Blob; // ảnh gửi nguyên dạng, còn lại là JSON
    if (body !== undefined) headers['Content-Type'] = isFile ? body.type : 'application/json';
    if (method !== 'GET') headers['X-CSRF-Token'] = csrfToken;
    try {
      const response = await fetch(BASE + path, {
        method,
        headers,
        credentials: 'same-origin', // chỉ gửi cookie phiên tới chính máy chủ này
        body: body === undefined || isFile ? body : JSON.stringify(body),
        signal: controller.signal,
        keepalive: Boolean(options && options.keepalive)
      });
      const data = await response.json();
      if (response.ok) return { ok: true, data };
      const err = data.error || {};
      if (err.code === 'NOT_FOUND') { // giao diện đã là bản mới mà máy chủ còn chạy bản cũ
        err.message = 'Máy chủ đang chạy bản cũ. Hãy tắt cửa sổ đen MathHelp rồi mở lại MO-MATHHELP.bat.';
      }
      return {
        ok: false,
        status: response.status,
        code: err.code || 'HTTP_' + response.status,
        error: err.message || 'Máy chủ trả về lỗi.',
        fields: err.fields || {}
      };
    } catch (e) {
      // Mất mạng, quá thời gian chờ, hoặc nơi đang mở trang không phải máy chủ MathHelp.
      return {
        ok: false,
        status: 0,
        code: 'NETWORK_ERROR',
        error: 'Không kết nối được máy chủ MathHelp. Kiểm tra máy chủ đang chạy rồi thử lại.',
        fields: {}
      };
    } finally {
      clearTimeout(timer);
    }
  }

  async function loadSession() {
    const res = await send('GET', '/auth/session');
    if (res.ok) csrfToken = res.data.csrfToken;
    return res;
  }

  /**
   * @param {string|null} expectedUserId người mà giao diện đang hiển thị dữ liệu.
   * Nếu phiên đã hết hạn hoặc tab khác đã đổi tài khoản, thao tác bị chặn thay vì ghi nhầm người.
   */
  async function request(method, path, body, expectedUserId, options) {
    let res = await send(method, path, body, options);
    if (!res.ok && (res.code === 'CSRF_INVALID' || res.code === 'UNAUTHENTICATED')) {
      const session = await loadSession();
      if (!session.ok) return session;
      const actualId = session.data.user ? session.data.user.id : null;
      if (actualId !== (expectedUserId || null)) {
        sessionLostHandler(actualId);
        return {
          ok: false,
          status: 401,
          code: 'SESSION_EXPIRED',
          error: actualId
            ? 'Tài khoản đã được đổi ở một tab khác. Trang sẽ dùng tài khoản hiện tại.'
            : 'Phiên đăng nhập đã hết hạn. Hãy đăng nhập lại để lưu.',
          fields: {}
        };
      }
      // Vẫn đúng người, chỉ token cũ. Máy chủ đã từ chối TRƯỚC khi xử lý nên gửi lại đúng một lần là an toàn.
      if (res.code === 'CSRF_INVALID') res = await send(method, path, body, options);
    }
    return res;
  }

  global.MathHelpApi = {
    loadSession,
    request,
    setCsrfToken(token) { csrfToken = token; },
    onSessionLost(handler) { sessionLostHandler = handler; }
  };
})(window);
