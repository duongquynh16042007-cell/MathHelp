/* ==========================================================================
   MathHelp — Auth Controller (login.html, register.html)
   Local Account Registration, Sign-In & 3D Preview
   ========================================================================== */
(function () {
  'use strict';

  const Store = window.MathHelpStorage;
  const FX = window.MathHelpFX;
  const M3D = window.MathHelp3D;
  const pageType = document.body.dataset.authPage || 'login';
  // Account tabs navigate between two documents. Keep the usual first visit unchanged.
  const otherPage = pageType === 'login' ? 'register.html' : 'login.html';
  if (document.referrer.split('?')[0] === new URL(otherPage, location.href).href) {
    FX.enterPanel(document.querySelector('.auth-card'), pageType === 'login' ? -1 : 1);
  }

  function esc(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  /* -------------------- 1. Mount 3D Visual Model on Left Pane -------------------- */
  const authCanvas = document.getElementById('auth-3d-canvas');
  if (authCanvas && M3D) {
    const sceneMap = {
      login: 'sphere',
      register: 'cone'
    };
    M3D.mount(authCanvas, {
      scene: sceneMap[pageType] || 'sphere',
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
      btn.setAttribute('aria-pressed', isPw);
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

  const next = FX.studyTarget(new URLSearchParams(location.search).get('next'));
  if (next !== '#/home') {
    for (const page of ['login.html', 'register.html']) {
      document.querySelectorAll('a[href$="' + page + '"]').forEach(a => {
        a.href = FX.pageURL(page + '?next=' + encodeURIComponent(next));
      });
    }
  }
  const destination = FX.pageURL(next === '#/home' ? 'choose.html' : 'choose.html?next=' + encodeURIComponent(next));
  // Changing form is a lateral action. Back should return to the referring page.
  document.addEventListener('click', e => {
    const link = e.target.closest('a[href]');
    if (!link || e.ctrlKey || e.shiftKey || e.metaKey || e.altKey || e.button !== 0) return;
    if (link.origin !== location.origin || !/\/(login|register)\.html$/.test(link.pathname)) return;
    e.preventDefault();
    if (!busy && link.href !== location.href) location.replace(link.href);
  });
  let busy = false;
  function lock(value) {
    busy = value;
    document.querySelectorAll('form button,[data-quick-demo]').forEach(btn => btn.disabled = value);
    document.querySelector('form')?.setAttribute('aria-busy', String(value));
  }
  async function submit(action) {
    lock(true);
    try {
      const result = await action();
      if (!result.ok) lock(false);
      return result;
    } catch {
      lock(false);
      return {ok:false, error:'Không thể dùng hồ sơ cục bộ. Kiểm tra kết nối HTTPS hoặc localhost và quyền lưu dữ liệu.'};
    }
  }
  function enterApp() {
    if (Store.getCurrentUser()) location.replace(destination);
    else lock(false);
  }
  window.addEventListener('pageshow', () => {
    lock(false);
    if (Store.getCurrentUser()) enterApp();
  });
  if (Store.getCurrentUser()) { enterApp(); return; }
  document.querySelectorAll('form input').forEach(field => field.addEventListener('input', () => {
    field.classList.remove('is-invalid');
    field.removeAttribute('aria-invalid');
  }));

  /* -------------------- 4. LOGIN PAGE -------------------- */
  if (pageType === 'login') {
    const form = document.getElementById('login-form');
    const fb = document.getElementById('login-feedback');
    form?.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (busy) return;
      const idEl = document.getElementById('login-id');
      const pwEl = document.getElementById('login-pw');
      idEl.classList.remove('is-invalid');
      pwEl.classList.remove('is-invalid');

      const res = await submit(() => Store.loginAccount({ identifier: idEl.value, password: pwEl.value }));
      if (!res.ok) {
        (!idEl.value.trim() ? idEl : pwEl).focus();
        if (!idEl.value.trim()) idEl.classList.add('is-invalid');
        if (idEl.value.trim()) pwEl.classList.add('is-invalid');
        fb.innerHTML = '<div class="callout callout-err" style="margin:0;">' + esc(res.error) + '</div>';
        return;
      }

      fb.innerHTML =
        '<div class="callout callout-ok" style="margin:0;">Đăng nhập thành công! Chào mừng <strong>' +
        esc(res.user.fullName) + '</strong> — đang mở danh sách môn học...</div>';
      if (FX) {
        FX.burst();
        FX.toast('Đăng nhập thành công!', 'success');
      }
      setTimeout(enterApp, document.documentElement.classList.contains('reduce-motion') ? 0 : 220);
    });

    document.querySelectorAll('[data-quick-demo]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (busy) return;
        const res = await submit(() => Store.loginQuickDemo(btn.dataset.quickDemo));
        if (!res.ok) { document.getElementById('login-feedback').textContent = res.error; return; }
        if (res.ok) {
          if (FX) {
            FX.burst();
            FX.toast('Đã đăng nhập nhanh: ' + res.user.fullName, 'success');
          }
          setTimeout(enterApp, document.documentElement.classList.contains('reduce-motion') ? 0 : 220);
        }
      });
    });
  }

  /* -------------------- 5. QUICK REGISTER PAGE -------------------- */
  if (pageType === 'register') {
    bindPasswordMeter('reg-pw', 'reg-pw-fill', 'reg-pw-text');
    const form = document.getElementById('register-form');
    const fb = document.getElementById('register-feedback');

    form?.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (busy) return;
      const nameEl = document.getElementById('reg-name');
      const emailEl = document.getElementById('reg-email');
      const roleEl = document.getElementById('reg-role');
      const pwEl = document.getElementById('reg-pw');
      const pw2El = document.getElementById('reg-pw2');
      const agreeEl = document.getElementById('reg-agree');

      [nameEl, emailEl, pwEl, pw2El].forEach((el) => el.classList.remove('is-invalid'));

      const firstError = [
        [nameEl, nameEl.value.trim().length < 2, 'Họ và tên cần tối thiểu 2 ký tự.'],
        [emailEl, !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailEl.value.trim()), 'Email chưa đúng định dạng.'],
        [pwEl, pwEl.value.length < 6, 'Mật khẩu cần tối thiểu 6 ký tự.']
      ].find(([,invalid]) => invalid);
      if (firstError) {
        const [field,,message] = firstError;
        field.classList.add('is-invalid');
        field.setAttribute('aria-invalid','true');
        fb.innerHTML = '<div class="callout callout-err">' + message + '</div>';
        field.focus();
        return;
      }
      if (pwEl.value !== pw2El.value) {
        pw2El.focus();
        pw2El.classList.add('is-invalid');
        fb.innerHTML = '<div class="callout callout-err" style="margin:0;">Mật khẩu xác nhận không khớp.</div>';
        return;
      }
      if (!agreeEl.checked) {
        agreeEl.focus();
        fb.innerHTML = '<div class="callout callout-warn" style="margin:0;">Hãy xác nhận hiểu cơ chế lưu cục bộ trước khi đăng ký.</div>';
        return;
      }

      const res = await submit(() => Store.registerAccount({
        fullName: nameEl.value,
        email: emailEl.value,
        password: pwEl.value,
        role: roleEl.value
      }));

      if (!res.ok) {
        const field = res.error.includes('Email') ? emailEl : res.error.includes('Mật khẩu') ? pwEl : nameEl;
        field.classList.add('is-invalid');
        field.setAttribute('aria-invalid','true');
        field.focus();
        fb.innerHTML = '<div class="callout callout-err" style="margin:0;">' + esc(res.error) + '</div>';
        return;
      }

      fb.innerHTML =
        '<div class="callout callout-ok" style="margin:0;">Đăng ký thành công! Chào mừng <strong>' +
        esc(res.user.fullName) + '</strong> — đang mở danh sách môn học...</div>';
      if (FX) {
        FX.burst();
        FX.toast('Tạo tài khoản MathHelp thành công!', 'success');
      }
      setTimeout(enterApp, document.documentElement.classList.contains('reduce-motion') ? 0 : 220);
    });
  }

})();
