/* ==========================================================================
   MathHelp — Auth Controller (login.html, register.html)
   Registration, Sign-In & 3D Visual.
   Mật khẩu chỉ được gửi tới máy chủ; trình duyệt không lưu lại.
   ========================================================================== */
(function () {
  'use strict';

  const Store = window.MathHelpStorage;
  const FX = window.MathHelpFX;
  const M3D = window.MathHelp3D;
  const pageType = document.body.dataset.authPage || 'login';

  function esc(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  /* -------------------- Hiển thị lỗi ngay tại trường liên quan -------------------- */
  function clearErrors(form) {
    form.querySelectorAll('.field-error').forEach((el) => el.remove());
    form.querySelectorAll('.is-invalid').forEach((el) => {
      el.classList.remove('is-invalid');
      el.removeAttribute('aria-invalid');
      el.removeAttribute('aria-describedby');
    });
  }

  function showFieldError(input, message) {
    input.classList.add('is-invalid');
    input.setAttribute('aria-invalid', 'true');
    const note = document.createElement('div');
    note.className = 'field-error';
    note.id = input.id + '-error';
    note.textContent = message;
    input.setAttribute('aria-describedby', note.id);
    (input.closest('.field-group') || input.parentElement).appendChild(note);
  }

  /** inputs: { tên trường của API: ô nhập }. Trả về ô lỗi đầu tiên. */
  function showFieldErrors(fields, inputs) {
    let first = null;
    Object.keys(fields || {}).forEach((key) => {
      if (!inputs[key]) return;
      showFieldError(inputs[key], fields[key]);
      first = first || inputs[key];
    });
    return first;
  }

  /** Khóa nút khi đang gửi để nhấp đúp không tạo hai yêu cầu. */
  async function withBusyButton(btn, label, work) {
    const oldLabel = btn.textContent;
    btn.disabled = true;
    btn.classList.add('is-busy');
    btn.textContent = label;
    try {
      return await work();
    } finally {
      btn.disabled = false;
      btn.classList.remove('is-busy');
      btn.textContent = oldLabel;
    }
  }

  /** Đăng nhập xong: khách tới bài được phép đọc, người khác tới trang đang muốn vào. */
  function enterStudy(user) {
    window.location.href = user.isGuest ? Store.GUEST_URL : Store.getNextUrl();
  }

  function callout(kind, html) {
    return '<div class="callout callout-' + kind + '" style="margin:0;">' + html + '</div>';
  }

  /* -------------------- 1. Mount 3D Visual Model on Left Pane -------------------- */
  const authCanvas = document.getElementById('auth-3d-canvas');
  if (authCanvas && M3D) {
    const sceneMap = {
      login: 'crystal3d',
      register: 'svd3d'
    };
    M3D.mount(authCanvas, {
      scene: sceneMap[pageType] || 'crystal3d',
      preset: 'default',
      autoRotate: true,
      interactive: true
    });
  }

  /* -------------------- 2. Show/Hide Password Toggles -------------------- */
  document.querySelectorAll('[data-toggle-pw]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const inp = document.getElementById(btn.dataset.togglePw);
      if (!inp) return;
      const isPw = inp.type === 'password';
      inp.type = isPw ? 'text' : 'password';
      btn.textContent = isPw ? 'Ẩn' : 'Hiện';
    });
  });

  /* -------------------- 3. Password Strength Helper -------------------- */
  function bindPasswordMeter(inputId, fillId, textId) {
    const inp = document.getElementById(inputId);
    const fill = document.getElementById(fillId);
    const label = document.getElementById(textId);
    if (!inp || !fill || !label) return;

    inp.addEventListener('input', () => {
      const v = inp.value;
      let score = 0;
      if (v.length >= 6) score++;
      if (v.length >= 10) score++;
      if (/[A-Z]/.test(v) && /[a-z]/.test(v)) score++;
      if (/[0-9]/.test(v) || /[^A-Za-z0-9]/.test(v)) score++;

      const levels = [
        { pct: '0%', color: '#94a3b8', msg: 'Nhập mật khẩu để kiểm tra độ mạnh' },
        { pct: '28%', color: '#ef4444', msg: 'Yếu — nên dùng ít nhất 6–8 ký tự kèm số' },
        { pct: '55%', color: '#f59e0b', msg: 'Trung bình — thêm chữ hoa hoặc ký tự đặc biệt' },
        { pct: '80%', color: '#06b6d4', msg: 'Khá mạnh — đủ tốt cho hồ sơ học tập' },
        { pct: '100%', color: '#10b981', msg: 'Rất mạnh — độ an toàn cao' }
      ];
      const lv = v.length === 0 ? levels[0] : levels[Math.max(1, Math.min(4, score))];
      fill.style.width = lv.pct;
      fill.style.backgroundColor = lv.color;
      label.textContent = lv.msg;
    });
  }

  /* -------------------- Đăng nhập nhanh bằng Google (cả hai trang) -------------------- */
  const GOOGLE_ERRORS = {
    google_off: 'Đăng nhập bằng Google chưa được bật trên máy chủ này. Hãy dùng email và mật khẩu.',
    google_cancelled: 'Bạn đã hủy đăng nhập bằng Google.',
    google_expired: 'Lượt đăng nhập Google đã hết hạn. Hãy bấm lại nút Google.',
    google_email_taken: 'Email này đã đăng ký bằng mật khẩu. Hãy đăng nhập bằng email và mật khẩu.',
    google_failed: 'Chưa đăng nhập được bằng Google. Hãy thử lại sau ít phút.'
  };
  // Chuyển qua lại giữa Đăng nhập và Đăng ký vẫn nhớ trang cần quay lại.
  const nextParam = new URLSearchParams(window.location.search).get('next');
  if (nextParam) {
    document.querySelectorAll('.auth-card a[href="login.html"], .auth-card a[href="register.html"]').forEach((link) => {
      link.search = new URLSearchParams({ next: nextParam });
    });
  }

  document.querySelector('[data-google-login]').addEventListener('click', (e) => {
    const remember = document.getElementById('login-remember');
    e.currentTarget.search = new URLSearchParams({
      next: Store.getNextUrl(),
      remember: !remember || remember.checked ? '1' : '0'
    });
  });

  /* -------------------- 4. LOGIN PAGE -------------------- */
  if (pageType === 'login') {
    const signedBox = document.getElementById('already-signed-in-box');

    const renderSignedBox = () => {
      const curUser = Store.getCurrentUser();
      signedBox.hidden = !curUser;
      if (!curUser) return;
      const av = Store.getAvatar(curUser);
      signedBox.innerHTML =
        '<div class="callout callout-ok" style="margin:0; display:flex; align-items:center; justify-content:space-between; gap:0.75rem; flex-wrap:wrap;">' +
        '<div style="display:flex; align-items:center; gap:0.6rem;">' +
        '<span class="mini-avatar" style="background:' + av.bg + ';">' + av.icon + '</span>' +
        '<div><strong>Đang đăng nhập: ' + esc(curUser.fullName) + '</strong><div style="font-size:0.8rem; color:var(--text-muted);">' + esc(Store.maskEmail(curUser.email)) + '</div></div>' +
        '</div>' +
        '<div style="display:flex; gap:0.4rem;">' +
        '<a class="btn btn-primary btn-sm" href="' + (curUser.isGuest ? Store.GUEST_URL : 'app.html#/overview') + '">Vào học</a>' +
        '<button type="button" id="btn-login-logout" class="btn btn-secondary btn-sm">Đăng xuất</button>' +
        '</div>' +
        '</div>';
      const btn = document.getElementById('btn-login-logout');
      btn.addEventListener('click', () => withBusyButton(btn, 'Đang thoát...', async () => {
        const res = await Store.logoutAccount();
        if (!res.ok) return FX.toastSaveError(res);
        renderSignedBox();
        FX.toast('Đã đăng xuất.', 'info');
      }));
    };
    Store.ready.then(renderSignedBox);

    const form = document.getElementById('login-form');
    const fb = document.getElementById('login-feedback');
    const params = new URLSearchParams(window.location.search);
    const googleError = GOOGLE_ERRORS[params.get('error')];
    if (googleError) fb.innerHTML = callout('err', esc(googleError));
    else if (params.has('next')) fb.innerHTML = callout('info', 'Bạn cần đăng nhập để vào học.');
    const guestBtn = document.getElementById('btn-guest-login');
    guestBtn.addEventListener('click', async () => {
      clearErrors(form);
      fb.innerHTML = '';
      const res = await withBusyButton(guestBtn, 'Đang vào...', () => Store.loginGuest());
      if (!res.ok) {
        fb.innerHTML = callout('err', esc(res.error));
        return;
      }
      guestBtn.disabled = true; // đang chuyển trang
      enterStudy(res.user);
    });

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const idEl = document.getElementById('login-id');
      const pwEl = document.getElementById('login-pw');
      clearErrors(form);
      fb.innerHTML = '';
      if (!idEl.value.trim()) showFieldError(idEl, 'Vui lòng nhập email hoặc tên đăng nhập.');
      if (!pwEl.value) showFieldError(pwEl, 'Vui lòng nhập mật khẩu.');
      if (!idEl.value.trim() || !pwEl.value) return;

      const btn = form.querySelector('button[type="submit"]');
      const res = await withBusyButton(btn, 'Đang đăng nhập...', () => Store.loginAccount({
        identifier: idEl.value,
        password: pwEl.value,
        remember: document.getElementById('login-remember').checked
      }));
      if (!res.ok) {
        showFieldErrors(res.fields, { identifier: idEl, password: pwEl });
        fb.innerHTML = callout('err', esc(res.error));
        return;
      }
      btn.disabled = true; // đang chuyển trang
      fb.innerHTML = callout('ok', 'Đăng nhập thành công! Chào mừng <strong>' + esc(res.user.fullName) + '</strong>, đang chuyển vào không gian học...');
      FX.burst();
      setTimeout(() => { enterStudy(res.user); }, 650);
    });
  }

  /* -------------------- 5. QUICK REGISTER PAGE -------------------- */
  if (pageType === 'register') {
    bindPasswordMeter('reg-pw', 'reg-pw-fill', 'reg-pw-text');
    const form = document.getElementById('register-form');
    const fb = document.getElementById('register-feedback');

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const nameEl = document.getElementById('reg-name');
      const emailEl = document.getElementById('reg-email');
      const roleEl = document.getElementById('reg-role');
      const pwEl = document.getElementById('reg-pw');
      const pw2El = document.getElementById('reg-pw2');
      const agreeEl = document.getElementById('reg-agree');
      clearErrors(form);
      fb.innerHTML = '';

      if (pwEl.value !== pw2El.value) {
        showFieldError(pw2El, 'Mật khẩu xác nhận không khớp.');
        pw2El.focus();
        return;
      }
      if (!agreeEl.checked) {
        fb.innerHTML = callout('warn', 'Hãy xác nhận bạn đã hiểu cách MathHelp lưu dữ liệu trước khi đăng ký.');
        return;
      }

      const btn = form.querySelector('button[type="submit"]');
      const current = Store.getSettings(); // giữ chủ đề đang xem cho tài khoản mới
      const res = await withBusyButton(btn, 'Đang tạo tài khoản...', () => Store.registerAccount({
        fullName: nameEl.value,
        email: emailEl.value,
        password: pwEl.value,
        viewMode: roleEl.value,
        preferredTheme: current.theme,
        preferredAccent: current.accent
      }));

      if (!res.ok) {
        const first = showFieldErrors(res.fields, { fullName: nameEl, email: emailEl, password: pwEl });
        if (first) first.focus();
        else fb.innerHTML = callout('err', esc(res.error));
        return;
      }

      btn.disabled = true;
      fb.innerHTML = callout('ok', 'Đăng ký thành công! Tên đăng nhập của bạn là <strong>' + esc(res.user.username) + '</strong>. Đang chuyển đến không gian học...');
      FX.burst();
      setTimeout(() => { enterStudy(res.user); }, 1400);
    });
  }
})();
