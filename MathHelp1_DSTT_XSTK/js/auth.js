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

  const wanted = new URLSearchParams(location.search).get('next');
  if (window.MathHelpSession) {
    const login = pageType === 'login';
    document.querySelector('.auth-subtitle').textContent = login
      ? 'Đăng nhập bằng email đã đăng ký trên máy chủ MathHelp này.'
      : 'Dữ liệu học được lưu riêng trên máy chủ MathHelp này. Chọn đúng vai trò khi tạo tài khoản.';
    if (login) {
      document.getElementById('login-scope').textContent = 'Máy chủ cục bộ';
      document.querySelector('[for=login-id]').textContent = 'Email';
      document.getElementById('local-choice').hidden = !Store.getAccountsCount() || !!window.MathHelpSession.user;
    } else {
      document.querySelector('[for=reg-pw]').textContent = 'Mật khẩu (8–256 ký tự)';
      document.getElementById('reg-pw').minLength = 8;
      document.getElementById('reg-pw').placeholder = 'Ít nhất 8 ký tự';
    }
  }
  const Courses = window.MathHelpCourses;
  // Không có đích thì app.html tự mở môn học gần nhất, hoặc mời người mới chọn môn.
  const target = () => (wanted ? FX.studyTarget(wanted) : '');
  if (wanted) {
    const next = target();
    for (const page of ['login.html', 'register.html']) {
      document.querySelectorAll('a[href$="' + page + '"]').forEach(a => {
        a.href = FX.pageURL(page + '?next=' + encodeURIComponent(next));
      });
    }
  }
  const destination = () => window.MathHelpSession?.user?.role === 'instructor' ? 'classes.html' : 'app.html' + target();
  function enterApp() {
    if (Store.getCurrentUser()) location.replace(FX.pageURL(destination()));
  }

  /* -------------------- 4. LOGIN PAGE -------------------- */
  if (pageType === 'login') {
    const signedBox = document.getElementById('already-signed-in-box');
    function syncSignedIn() {
      signedBox.hidden = !Store.getCurrentUser();
      signedBox.replaceChildren();
      if (signedBox.hidden) return;
      const resume = document.createElement('a');
      resume.className = 'btn btn-secondary btn-sm';
      resume.href = destination();
      resume.textContent = /lesson/.test(target()) ? 'Tiếp tục học' : 'Vào không gian học';
      signedBox.append(resume);
    }
    syncSignedIn();
    window.addEventListener('pageshow',syncSignedIn);
    window.addEventListener('storage',syncSignedIn);

    const form = document.getElementById('login-form');
    const fb = document.getElementById('login-feedback');
    form?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const idEl = document.getElementById('login-id');
      const pwEl = document.getElementById('login-pw');
      idEl.classList.remove('is-invalid');
      pwEl.classList.remove('is-invalid');

      const submit = form.querySelector('[type=submit]');
      submit.disabled = true;
      const res = await Store.loginAccount({ identifier: idEl.value, password: pwEl.value, local:document.getElementById('local-login').checked });
      submit.disabled = res.ok;
      if (!res.ok) {
        (!idEl.value.trim() ? idEl : pwEl).focus();
        if (!idEl.value.trim()) idEl.classList.add('is-invalid');
        if (!pwEl.value) pwEl.classList.add('is-invalid');
        fb.innerHTML = '<div class="callout callout-err" style="margin:0;">' + esc(res.error) + '</div>';
        return;
      }

      fb.innerHTML =
        '<div class="callout callout-ok" style="margin:0;">Đăng nhập thành công! Chào mừng <strong>' +
        esc(res.user.fullName) + '</strong> — đang chuyển vào không gian học...</div>';
      if (FX) {
        FX.burst();
        FX.toast('Đăng nhập thành công!', 'success');
      }
      setTimeout(enterApp, 650);
    });

    document.querySelectorAll('[data-quick-demo]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const res = Store.loginQuickDemo(btn.dataset.quickDemo);
        if (!res.ok) { document.getElementById('login-feedback').textContent = res.error; return; }
        if (res.ok) {
          if (FX) {
            FX.burst();
            FX.toast('Đã đăng nhập nhanh: ' + res.user.fullName, 'success');
          }
          setTimeout(enterApp, 520);
        }
      });
    });
  }

  /* -------------------- 5. QUICK REGISTER PAGE -------------------- */
  if (pageType === 'register') {
    bindPasswordMeter('reg-pw', 'reg-pw-fill', 'reg-pw-text');
    const form = document.getElementById('register-form');
    const fb = document.getElementById('register-feedback');
    const guest = !Store.getCurrentUser() && Store.getState();
    const hasTrial = guest && Object.values(guest.progressByCourse).some(p=>p.lessonStatus[1] || p.checks[1]);
    document.getElementById('trial-choice').hidden = !hasTrial;

    form?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const nameEl = document.getElementById('reg-name');
      const emailEl = document.getElementById('reg-email');
      const roleEl = document.getElementById('reg-role');
      const pwEl = document.getElementById('reg-pw');
      const pw2El = document.getElementById('reg-pw2');
      const agreeEl = document.getElementById('reg-agree');

      [nameEl, emailEl, pwEl, pw2El].forEach((el) => el.classList.remove('is-invalid'));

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

      const submit = form.querySelector('[type=submit]');
      submit.disabled = true;
      const res = await Store.registerAccount({
        fullName: nameEl.value,
        email: emailEl.value,
        password: pwEl.value,
        role: roleEl.value
      });
      submit.disabled = res.ok;

      if (!res.ok) {
        const field = res.error.includes('Email') ? emailEl : res.error.includes('Mật khẩu') ? pwEl : nameEl;
        field.classList.add('is-invalid');
        field.focus();
        fb.innerHTML = '<div class="callout callout-err" style="margin:0;">' + esc(res.error) + '</div>';
        return;
      }

      if (hasTrial && document.getElementById('keep-trial').checked) {
        const result = Store.importProgressAndSettings(JSON.stringify({progressByCourse:guest.progressByCourse,lastCourseId:guest.lastCourseId}));
        if (!result.ok || (window.MathHelpSession?.user && !await window.MathHelpSession.flush())) FX.toast('Chưa chuyển được tiến độ. Bản học thử vẫn còn trên trình duyệt.', 'error');
      }
      fb.innerHTML =
        '<div class="callout callout-ok" style="margin:0;">Đăng ký thành công! Chào mừng <strong>' +
        esc(res.user.fullName) + '</strong> — đang chuyển đến không gian học...</div>';
      if (FX) {
        FX.burst();
        FX.toast('Tạo tài khoản MathHelp thành công!', 'success');
      }
      if (res.recovery) {
        form.reset();
        form.innerHTML='<section class="callout callout-ok"><h2>Lưu mã khôi phục</h2><p>Máy chủ không gửi email. Lưu mã ở nơi riêng tư. Mã chỉ hiện lần này và dùng được một lần.</p><code class="recovery-code"></code><button type="button" id="continue-after-register" class="btn btn-primary">Đã lưu mã, tiếp tục →</button></section>';
        form.querySelector('code').textContent=res.recovery;
        const next=form.querySelector('button');
        next.onclick=()=>{form.replaceChildren(); enterApp();};
        next.focus();
      } else setTimeout(enterApp, 750);
    });
  }

})();
