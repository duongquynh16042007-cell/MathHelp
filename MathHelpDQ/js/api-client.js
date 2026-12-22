/* ==========================================================================
   MathHelp — Centralized Same-Origin API Client (/api/v1)
   Handles HttpOnly session cookies, CSRF double-submit token, structured errors
   (401 / 403 / 422 / 429 / 5xx / network), and idempotency operation IDs.
   ========================================================================== */
(function (global) {
  'use strict';

  const API_BASE = '/api/v1';
  let cachedCsrfToken = '';

  class ApiError extends Error {
    constructor(opts) {
      super(opts.message || 'Đã xảy ra lỗi kết nối máy chủ.');
      this.name = 'ApiError';
      this.status = opts.status || 0;
      this.code = opts.code || 'UNKNOWN_ERROR';
      this.errors = opts.errors || [];
      this.retryAfter = opts.retryAfter || null;
      this.requestId = opts.requestId || null;
      this.network = Boolean(opts.network);
    }
  }

  function readCookie(name) {
    const parts = (document.cookie || '').split(';');
    for (let i = 0; i < parts.length; i++) {
      const item = parts[i].trim();
      if (item.startsWith(name + '=')) {
        return decodeURIComponent(item.slice(name.length + 1));
      }
    }
    return '';
  }

  function setCsrfToken(tok) {
    cachedCsrfToken = String(tok || '');
  }

  function getCsrfToken() {
    return readCookie('mh_csrf') || cachedCsrfToken || '';
  }

  function newOperationId(prefix) {
    const p = prefix || 'op';
    if (global.crypto && typeof global.crypto.randomUUID === 'function') {
      return p + '-' + global.crypto.randomUUID();
    }
    return p + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 12);
  }

  function friendlyStatusMessage(status, fallback) {
    if (fallback) return fallback;
    if (status === 401) return 'Phiên đăng nhập đã hết hạn hoặc bạn chưa đăng nhập.';
    if (status === 403) return 'Bạn không có quyền thực hiện thao tác này hoặc mã CSRF không hợp lệ.';
    if (status === 404) return 'Không tìm thấy API trên máy chủ (404). Hãy đảm bảo bạn đang mở qua backend FastAPI (http://127.0.0.1:8000), không phải Live Server tĩnh.';
    if (status === 405) return 'Máy chủ hiện tại không hỗ trợ gửi dữ liệu API (405). Bạn đang mở qua Live Server tĩnh (vd. cổng 5500); hãy chạy backend và mở tại http://127.0.0.1:8000.';
    if (status === 409) return 'Xung đột dữ liệu. Vui lòng tải lại và thử lại.';
    if (status === 413) return 'Dữ liệu gửi lên vượt quá dung lượng cho phép.';
    if (status === 422) return 'Dữ liệu nhập chưa hợp lệ. Vui lòng kiểm tra lại.';
    if (status === 429) return 'Bạn thao tác quá nhanh. Vui lòng đợi một lát rồi thử lại.';
    if (status >= 500) return 'Máy chủ gặp lỗi tạm thời. Vui lòng thử lại sau.';
    return 'Yêu cầu thất bại.';
  }

  async function request(method, path, options) {
    const opts = options || {};
    const headers = Object.assign({ Accept: 'application/json' }, opts.headers || {});
    const isWrite = !['GET', 'HEAD', 'OPTIONS'].includes(method.toUpperCase());

    if (opts.body !== undefined) {
      headers['Content-Type'] = 'application/json';
    }
    if (isWrite) {
      const csrf = getCsrfToken();
      if (csrf) headers['X-CSRF-Token'] = csrf;
    }

    let response;
    try {
      response = await global.fetch(API_BASE + path, {
        method: method.toUpperCase(),
        credentials: 'same-origin',
        headers,
        body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
        signal: opts.signal
      });
    } catch (err) {
      throw new ApiError({
        status: 0,
        code: 'NETWORK_ERROR',
        message: 'Không thể kết nối tới máy chủ MathHelp. Kiểm tra kết nối mạng và thử lại.',
        network: true
      });
    }

    const requestId = response.headers.get('X-Request-ID') || null;
    const retryAfter = response.headers.get('Retry-After') ? Number(response.headers.get('Retry-After')) : null;

    let data = null;
    const ct = response.headers.get('content-type') || '';
    if (ct.includes('application/json')) {
      try {
        data = await response.json();
      } catch (e) {
        data = null;
      }
    }

    if (data && typeof data.csrf_token === 'string' && data.csrf_token) {
      setCsrfToken(data.csrf_token);
    }

    if (!response.ok) {
      const detail = data && data.detail ? data.detail : null;
      const code = (detail && detail.code) || ('HTTP_' + response.status);
      const msg =
        (detail && detail.message) ||
        (typeof detail === 'string' ? detail : '') ||
        friendlyStatusMessage(response.status);
      const errors = (detail && Array.isArray(detail.errors) ? detail.errors : []);

      if (response.status === 401 && !opts.suppressAuthEvent) {
        global.dispatchEvent(new CustomEvent('mathhelp:auth-expired', { detail: { code, message: msg } }));
      }

      throw new ApiError({
        status: response.status,
        code,
        message: msg,
        errors,
        retryAfter,
        requestId,
        network: false
      });
    }

    return data;
  }

  function qs(params) {
    const sp = new URLSearchParams();
    Object.keys(params || {}).forEach((k) => {
      const v = params[k];
      if (v !== undefined && v !== null && v !== '') sp.set(k, String(v));
    });
    const str = sp.toString();
    return str ? '?' + str : '';
  }

  const Api = {
    API_BASE,
    ApiError,
    setCsrfToken,
    getCsrfToken,
    newOperationId,

    health: {
      live: () => request('GET', '/health/live', { suppressAuthEvent: true }),
      ready: () => request('GET', '/health/ready', { suppressAuthEvent: true })
    },

    auth: {
      register: (payload) => request('POST', '/auth/register', { body: payload }),
      login: (payload) => request('POST', '/auth/login', { body: payload, suppressAuthEvent: true }),
      logout: () => request('POST', '/auth/logout'),
      me: () => request('GET', '/auth/me', { suppressAuthEvent: true }),
      verifyEmail: (token) => request('POST', '/auth/verify-email', { body: { token } }),
      resendVerification: () => request('POST', '/auth/resend-verification'),
      forgotPassword: (email) => request('POST', '/auth/forgot-password', { body: { email } }),
      resetPassword: (token, newPassword) =>
        request('POST', '/auth/reset-password', { body: { token, new_password: newPassword } })
    },

    me: {
      getProfile: () => request('GET', '/me/profile'),
      updateProfile: (patch) => request('PATCH', '/me/profile', { body: patch }),
      changePassword: (currentPassword, newPassword) =>
        request('POST', '/me/change-password', {
          body: { current_password: currentPassword, new_password: newPassword }
        }),
      getSettings: () => request('GET', '/me/settings'),
      updateSettings: (patch) => request('PATCH', '/me/settings', { body: patch }),
      getProgress: () => request('GET', '/me/progress'),
      updateProgress: (lessonId, payload) =>
        request('PUT', '/me/progress/' + encodeURIComponent(lessonId), { body: payload }),
      getDashboard: () => request('GET', '/me/dashboard'),
      getAttempts: (params) => request('GET', '/me/attempts' + qs(params)),
      getPracticeSummary: () => request('GET', '/me/practice-summary'),
      importLocal: (payload) => request('POST', '/me/local-import', { body: payload }),
      exportData: () => request('GET', '/me/export'),
      deleteAccount: (currentPassword) =>
        request('DELETE', '/me/account', {
          body: { current_password: currentPassword, confirm_text: 'DELETE' }
        }),
      getMyFeedback: () => request('GET', '/me/feedback')
    },

    content: {
      getChapters: () => request('GET', '/chapters'),
      getLessons: (params) => request('GET', '/lessons' + qs(params)),
      getLesson: (lessonId) => request('GET', '/lessons/' + encodeURIComponent(lessonId)),
      getQuestions: (params) => request('GET', '/questions' + qs(params)),
      getQuestion: (questionId) => request('GET', '/questions/' + encodeURIComponent(questionId)),
      getQuestionHint: (questionId) =>
        request('GET', '/questions/' + encodeURIComponent(questionId) + '/hint')
    },

    practice: {
      submitAttempt: (questionId, payload) =>
        request('POST', '/questions/' + encodeURIComponent(questionId) + '/attempts', { body: payload })
    },

    feedback: {
      submit: (payload) => request('POST', '/feedback', { body: payload })
    },

    math: {
      verifyProjection: (payload) => request('POST', '/math/projection', { body: payload }),
      verifySvd: (payload) => request('POST', '/math/svd', { body: payload }),
      verifySymmetric: (payload) => request('POST', '/math/symmetric', { body: payload })
    }
  };

  global.MathHelpAPI = Api;
})(window);
