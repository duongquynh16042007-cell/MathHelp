/* ==========================================================================
   MathHelp — Auth Controller (login.html, register.html, create-account.html)
   Registration, Sign-In, 3-Step Onboarding Wizard & 3D Preview.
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

  function callout(kind, html) {
    return '<div class="callout callout-' + kind + '" style="margin:0;">' + html + '</div>';
  }

  /* -------------------- 1. Mount 3D Visual Model on Left Pane -------------------- */
  const authCanvas = document.getElementById('auth-3d-canvas');
  if (authCanvas && M3D) {
    const sceneMap = {
      login: 'crystal3d',
      register: 'svd3d',
      create: 'quadratic3d'
    };
    M3D.mount(authCanvas, {
      scene: sceneMap[pageType] || 'crystal3d',
      preset: pageType === 'create' ? 'spd' : 'default',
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

  /* -------------------- 4. LOGIN PAGE -------------------- */
  if (pageType === 'login') {
    const signedBox = document.getElementById('already-signed-in-box');

    const renderSignedBox = () => {
      const curUser = Store.getCurrentUser();
      signedBox.hidden = !curUser;
      if (!curUser) return;
      const av = Store.getAvatarPreset(curUser.avatar);
      signedBox.innerHTML =
        '<div class="callout callout-ok" style="margin:0; display:flex; align-items:center; justify-content:space-between; gap:0.75rem; flex-wrap:wrap;">' +
        '<div style="display:flex; align-items:center; gap:0.6rem;">' +
        '<span class="mini-avatar" style="background:' + av.bg + ';">' + av.icon + '</span>' +
        '<div><strong>Đang đăng nhập: ' + esc(curUser.fullName) + '</strong><div style="font-size:0.8rem; color:var(--text-muted);">' + esc(curUser.email) + '</div></div>' +
        '</div>' +
        '<div style="display:flex; gap:0.4rem;">' +
        '<a class="btn btn-primary btn-sm" href="app.html#/overview">Vào học</a>' +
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
      setTimeout(() => { window.location.href = Store.getNextUrl(); }, 650);
    });

    // Vào học với tư cách khách: không tạo tài khoản, không lưu tiến độ.
    document.querySelectorAll('[data-guest-entry]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        await Store.ready;
        if (Store.canSave()) {
          FX.toast('Bạn đang đăng nhập. Hãy đăng xuất trước nếu muốn học ở chế độ Khách.', 'info');
          return;
        }
        await Store.setViewMode(btn.dataset.guestEntry);
        window.location.href = 'app.html#/overview';
      });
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
      setTimeout(() => { window.location.href = 'app.html#/overview'; }, 1400);
    });
  }

  /* -------------------- 6. 3-STEP CREATE ACCOUNT WIZARD -------------------- */
  if (pageType === 'create') {
    bindPasswordMeter('wiz-pw', 'wiz-pw-fill', 'wiz-pw-text');

    let currentStep = 1;
    let selectedAvatar = Store.AVATAR_PRESETS[0].id;
    let selectedTheme = Store.getSettings().theme || 'light';
    let selectedAccent = Store.getSettings().accent || 'coral';

    const nameEl = document.getElementById('wiz-name');
    const emailEl = document.getElementById('wiz-email');
    const pwEl = document.getElementById('wiz-pw');
    const roleEl = document.getElementById('wiz-role');
    const goalEl = document.getElementById('wiz-goal');
    const fbEl = document.getElementById('wizard-feedback');
    const btnPrev = document.getElementById('btn-wiz-prev');
    const btnNext = document.getElementById('btn-wiz-next');
    const btnFinish = document.getElementById('btn-wiz-finish');

    // Render avatar picker buttons
    const avatarGrid = document.getElementById('wiz-avatar-grid');
    if (avatarGrid) {
      avatarGrid.innerHTML = Store.AVATAR_PRESETS.map(
        (av, idx) =>
          '<button type="button" class="avatar-pick-btn' + (idx === 0 ? ' active' : '') + '" ' +
          'data-pick-avatar="' + av.id + '" title="' + esc(av.label) + '" style="background:' + av.bg + ';">' +
          av.icon + '</button>'
      ).join('');

      avatarGrid.querySelectorAll('[data-pick-avatar]').forEach((btn) => {
        btn.addEventListener('click', () => {
          selectedAvatar = btn.dataset.pickAvatar;
          avatarGrid.querySelectorAll('[data-pick-avatar]').forEach((b) => b.classList.toggle('active', b === btn));
          updateCardPreview();
        });
      });
    }

    function updateCardPreview() {
      const av = Store.getAvatarPreset(selectedAvatar);
      const avEl = document.getElementById('card-preview-avatar');
      if (avEl) {
        avEl.style.background = av.bg;
        avEl.textContent = av.icon;
      }
      const nEl = document.getElementById('card-preview-name');
      const eEl = document.getElementById('card-preview-email');
      const gEl = document.getElementById('card-preview-goal');
      const rEl = document.getElementById('card-preview-role');
      if (nEl) nEl.textContent = nameEl.value.trim() || 'Tên học viên của bạn';
      if (eEl) eEl.textContent = emailEl.value.trim() || 'email@example.edu.vn';
      if (gEl) gEl.textContent = 'Mục tiêu: ' + (goalEl.value.trim() || 'Ôn tập chuyên sâu Bài 9, 10, 11, 13');
      if (rEl) rEl.textContent = roleEl.value === 'instructor' ? 'Giảng viên (Xem trước)' : 'Sinh viên tự học';
    }

    [nameEl, emailEl, goalEl, roleEl].forEach((el) => {
      el?.addEventListener('input', updateCardPreview);
      el?.addEventListener('change', updateCardPreview);
    });

    // Live theme & accent preview inside Step 3
    document.querySelectorAll('[data-wiz-theme]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.wizTheme === selectedTheme);
      btn.addEventListener('click', () => {
        selectedTheme = btn.dataset.wizTheme;
        document.querySelectorAll('[data-wiz-theme]').forEach((b) => b.classList.toggle('active', b === btn));
        Store.previewSettings({ theme: selectedTheme });
      });
    });

    document.querySelectorAll('[data-wiz-accent]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.wizAccent === selectedAccent);
      btn.addEventListener('click', () => {
        selectedAccent = btn.dataset.wizAccent;
        document.querySelectorAll('[data-wiz-accent]').forEach((b) => b.classList.toggle('active', b === btn));
        Store.previewSettings({ accent: selectedAccent });
      });
    });

    function showStep(step) {
      currentStep = step;
      fbEl.innerHTML = '';
      document.querySelectorAll('[data-wizard-step]').forEach((pane) => {
        pane.hidden = Number(pane.dataset.wizardStep) !== step;
      });
      document.querySelectorAll('[data-step-ind]').forEach((ind) => {
        const n = Number(ind.dataset.stepInd);
        ind.classList.toggle('active', n === step);
        ind.classList.toggle('done', n < step);
      });
      btnPrev.hidden = step === 1;
      btnNext.hidden = step === 3;
      btnFinish.hidden = step !== 3;
      updateCardPreview();
    }

    /** Kiểm tra sơ bộ bước 1 để báo lỗi sớm; máy chủ vẫn kiểm tra lại toàn bộ. */
    function validateStepOne() {
      const form = document.getElementById('wizard-form');
      clearErrors(form);
      if (nameEl.value.trim().length < 2) {
        showFieldError(nameEl, 'Vui lòng nhập họ và tên tối thiểu 2 ký tự.');
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailEl.value.trim())) {
        showFieldError(emailEl, 'Vui lòng nhập địa chỉ email hợp lệ.');
      }
      if (pwEl.value.length < 6) {
        showFieldError(pwEl, 'Mật khẩu cần tối thiểu 6 ký tự.');
      }
      const first = form.querySelector('.is-invalid');
      if (first) first.focus();
      return !first;
    }

    btnNext?.addEventListener('click', () => {
      fbEl.innerHTML = '';
      if (currentStep === 1 && !validateStepOne()) return;
      showStep(Math.min(3, currentStep + 1));
    });

    btnPrev?.addEventListener('click', () => {
      showStep(Math.max(1, currentStep - 1));
    });

    const wizardForm = document.getElementById('wizard-form');
    wizardForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      // Nhấn Enter ở bước 1 hoặc 2 nghĩa là "Tiếp tục", chưa phải hoàn tất.
      if (currentStep < 3) {
        btnNext.click();
        return;
      }
      clearErrors(wizardForm);
      const checkedChapters = Array.from(document.querySelectorAll('input[name="wiz-ch"]:checked')).map((i) => Number(i.value));
      const res = await withBusyButton(btnFinish, 'Đang tạo tài khoản...', () => Store.registerAccount({
        fullName: nameEl.value,
        email: emailEl.value,
        password: pwEl.value,
        viewMode: roleEl.value,
        avatar: selectedAvatar,
        goal: goalEl.value,
        focusChapters: checkedChapters.length ? checkedChapters : [9, 10, 11, 13],
        preferredTheme: selectedTheme,
        preferredAccent: selectedAccent
      }));

      if (!res.ok) {
        const fields = res.fields || {};
        // Mở đúng bước chứa trường lỗi trước khi hiển thị lỗi tại trường đó.
        if (fields.fullName || fields.email || fields.password) showStep(1);
        else if (fields.goal) showStep(2);
        const first = showFieldErrors(fields, { fullName: nameEl, email: emailEl, password: pwEl, goal: goalEl });
        if (first) first.focus();
        else fbEl.innerHTML = callout('err', esc(res.error));
        return;
      }

      btnFinish.disabled = true;
      fbEl.innerHTML = callout('ok', 'Tạo tài khoản hoàn tất! Tên đăng nhập của bạn là <strong>' + esc(res.user.username) + '</strong>. Đang mở không gian học...');
      FX.burst();
      setTimeout(() => { window.location.href = 'app.html#/overview'; }, 1400);
    });

    showStep(1);

    // Tải phiên xong có thể đổi cài đặt trên màn hình: áp lại lựa chọn đang xem trước.
    Store.ready.then(() => Store.previewSettings({ theme: selectedTheme, accent: selectedAccent }));
  }
})();
