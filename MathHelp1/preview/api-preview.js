/* Thay cho js/api.js trong BẢN XEM TRƯỚC: không có máy chủ nên không gọi mạng.
   Người xem luôn là khách. Việc nào cần máy chủ thì trả lỗi PREVIEW, không giả vờ thành công. */
(function (global) {
  'use strict';
  async function request() {
    return {
      ok: false, status: 0, code: 'PREVIEW', fields: {},
      error: 'Bản xem trước không có máy chủ nên không làm được việc này. Hãy dùng bản đầy đủ.'
    };
  }

  global.MathHelpApi = {
    loadSession: async () => ({ ok: true, data: { user: null, csrfToken: '' } }),
    request,
    setCsrfToken() {},
    onSessionLost() {}
  };

  // Các trang nằm trong một khung do preview/shell.html dựng, nên việc chuyển trang được gửi ra ngoài đó.
  function goTo(href) {
    const m = /^([a-z-]+\.html)(?:\?[^#]*)?(#.*)?$/.exec(href || '');
    if (m) global.parent.postMessage({ mathhelpPage: m[1], hash: m[2] || '' }, '*');
    return Boolean(m);
  }
  global.MathHelpPreviewGo = goTo;
  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[href]');
    if (link && goTo(link.getAttribute('href'))) e.preventDefault();
  });

  // Ghi rõ ngay tại biểu mẫu và khóa nút gửi.
  const NOTES = {
    'login-form': 'Bản xem trước không có máy chủ nên chưa đăng nhập được.',
    'register-form': 'Bản xem trước không có máy chủ nên chưa đăng ký được. Đừng nhập mật khẩu thật ở đây.',
    'feedback-form': 'Bản xem trước chưa gửi được góp ý vì không có máy chủ.'
  };
  const HOW_TO = ' Hãy mở tệp MO-MATHHELP.bat trong thư mục MathHelp1 để chạy bản đầy đủ, rồi vào http://127.0.0.1:8780/';
  document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('[data-google-login]').forEach((link) => {
      link.removeAttribute('href');
      link.setAttribute('aria-disabled', 'true');
      link.style.cssText += ';opacity:0.5;cursor:not-allowed';
    });
    const guestBtn = document.getElementById('btn-guest-login');
    if (guestBtn) {
      guestBtn.disabled = true;
      guestBtn.style.cssText += ';opacity:0.5;cursor:not-allowed';
    }
    Object.keys(NOTES).forEach((id) => {
      const form = document.getElementById(id);
      if (!form) return;
      const note = document.createElement('div');
      note.className = 'callout callout-info';
      note.style.margin = '0 0 1rem';
      note.textContent = NOTES[id] + (id === 'feedback-form' ? '' : HOW_TO);
      form.prepend(note);
      const submit = form.querySelector('button[type="submit"]');
      submit.disabled = true;
      submit.style.cssText += ';opacity:0.5;cursor:not-allowed';
      form.addEventListener('submit', (e) => { // nhấn Enter cũng không gửi
        e.preventDefault();
        e.stopImmediatePropagation();
      }, true);
    });
  });
})(window);
