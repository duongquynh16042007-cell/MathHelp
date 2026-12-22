/* ==========================================================================
   MathHelp — Real Full-Stack Auth Pages Controller
   Covers: login.html (login + forgot/reset password), register.html,
           and create-account.html (3-step onboarding wizard).
   Both registration flows call the exact same POST /api/v1/auth/register API.
   ========================================================================== */
(function () {
  'use strict';

  const Store = window.MathHelpStorage;
  const Api = window.MathHelpAPI;
  const FX = window.MathHelpFX;
  const M3D = window.MathHelp3D;
  const pageType = document.body.dataset.authPage;

  function escapeHTML(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function showBox(el, type, msg) {
    if (!el) return;
    const cls = type === 'ok' ? 'callout-ok' : type === 'warn' ? 'callout-warn' : 'callout-err';
    el.innerHTML = '<div class="callout ' + cls + '" style="margin:0;">' + escapeHTML(msg) + '</div>';
  }

  function setBusy(btn, busy, busyText) {
    if (!btn) return;
    if (busy) {
      btn.dataset.origText = btn.textContent;
      btn.disabled = true;
      btn.textContent = busyText || 'Đang xử lý...';
    } else {
      btn.disabled = false;
      if (btn.dataset.origText) btn.textContent = btn.dataset.origText;
    }
  }

  function scorePassword(pw) {
    const s = String(pw || '');
    let score = 0;
    if (s.length >= 8) score += 28;
    if (s.length >= 12) score += 20;
    if (/[A-Z]/.test(s) && /[a-z]/.test(s)) score += 20;
    if (/\d/.test(s)) score += 16;
    if (/[^A-Za-z0-9]/.test(s)) score += 16;
    if (!s.length) return { pct: 0, label: 'Nhập mật khẩu tối thiểu 8 ký tự', color: '#94a3b8' };
    if (score < 40) return { pct: 32, label: 'Độ mạnh: Yếu (nên dùng ≥ 8 ký tự kèm số)', color: '#e11d48' };
    if (score < 70) return { pct: 66, label: 'Độ mạnh: Trung bình', color: '#d97706' };
    return { pct: 100, label: 'Độ mạnh: Tốt', color: '#059669' };
  }

  // Mount interactive 3D showcase on left auth panel
  const authCanvas = document.getElementById('auth-3d-canvas');
  if (authCanvas && M3D) {
    const sceneMap = {
      login: { scene: 'crystal3d', preset: 'default' },
      register: { scene: 'svd3d', preset: 'ellipsoid' },
      create: { scene: 'quadratic3d', preset: 'spd' }
    };
    const cfg = sceneMap[pageType] || sceneMap.login;
    M3D.mount(authCanvas, { scene: cfg.scene, preset: cfg.preset, autoRotate: true, interactive: true });
  }

  // Password show/hide toggles
  document.querySelectorAll('[data-toggle-pw]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = document.getElementById(btn.dataset.togglePw);
      if (!target) return;
      const isHidden = target.type === 'password';
      target.type = isHidden ? 'text' : 'password';
      btn.textContent = isHidden ? 'Ẩn' : 'Hiện';
    });
  });

  function renderAlreadySignedInBanner() {
    const cur = Store.getCurrentUser();
    const alreadyBox = document.getElementById('already-signed-in-box');
    if (!alreadyBox) return;
    if (!cur) {
      alreadyBox.hidden = true;
      alreadyBox.innerHTML = '';
      return;
    }
    alreadyBox.hidden = false;
    alreadyBox.innerHTML =
      '<div class="callout callout-info" style="margin:0;">' +
      '<div class="callout-title">Đang đăng nhập: ' + escapeHTML(cur.fullName) + '</div>' +
      'Bạn đang ở phiên làm việc của <strong>' + escapeHTML(cur.email) + '</strong>. ' +
      '<div style="display:flex; flex-wrap:wrap; gap:0.5rem; margin-top:0.6rem;">' +
      '<a class="btn btn-primary btn-sm" href="app.html#/overview">Vào không gian học →</a>' +
      '<button type="button" id="btn-quick-logout" class="btn btn-secondary btn-sm">Đăng xuất</button>' +
      '</div></div>';

    document.getElementById('btn-quick-logout')?.addEventListener('click', async () => {
      await Store.logoutAccount();
      if (FX) FX.toast('Đã đăng xuất khỏi tài khoản.', 'info');
      renderAlreadySignedInBanner();
    });
  }

  /* =====================================================================
     PAGE 1: LOGIN + FORGOT / RESET PASSWORD (login.html)
     ===================================================================== */
  if (pageType === 'login') {
    const form = document.getElementById('login-form');
    const fb = document.getElementById('login-feedback');
    const submitBtn = form ? form.querySelector('button[type="submit"]') : null;

    Store.ready.then(renderAlreadySignedInBanner);

    if (form) {
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const identifier = document.getElementById('login-id').value.trim();
        const pw = document.getElementById('login-pw').value;
        if (!identifier || !pw) {
          showBox(fb, 'err', 'Vui lòng nhập đầy đủ Email/tên đăng nhập và mật khẩu.');
          return;
        }
        setBusy(submitBtn, true, 'Đang xác thực...');
        const res = await Store.loginAccount(identifier, pw);
        setBusy(submitBtn, false);
        if (!res.ok) {
          showBox(fb, 'err', res.error);
          return;
        }
        showBox(fb, 'ok', 'Đăng nhập thành công! Đang chuyển tới không gian học tập...');
        if (FX) {
          FX.burst();
          FX.toast('Chào mừng trở lại, ' + res.user.fullName + '!', 'success');
        }
        setTimeout(() => {
          window.location.href = 'app.html#/overview';
        }, 550);
      });
    }

    // Forgot & Reset password flow
    const toggleForgotBtn = document.getElementById('btn-toggle-forgot');
    const forgotPanel = document.getElementById('forgot-panel');
    const forgotForm = document.getElementById('forgot-form');
    const forgotFb = document.getElementById('forgot-feedback');
    const resetForm = document.getElementById('reset-form');
    const resetFb = document.getElementById('reset-feedback');
    const resetTokenInput = document.getElementById('reset-token');

    if (toggleForgotBtn && forgotPanel) {
      toggleForgotBtn.addEventListener('click', () => {
        forgotPanel.hidden = !forgotPanel.hidden;
      });
    }

    const urlParams = new URLSearchParams(window.location.search);
    const tokenFromUrl = urlParams.get('reset_token');
    if (tokenFromUrl && forgotPanel && resetTokenInput) {
      forgotPanel.hidden = false;
      resetTokenInput.value = tokenFromUrl;
    }

    if (forgotForm && Api) {
      forgotForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = document.getElementById('forgot-email').value.trim();
        if (!email) {
          showBox(forgotFb, 'err', 'Vui lòng nhập địa chỉ email.');
          return;
        }
        const btn = forgotForm.querySelector('button[type="submit"]');
        setBusy(btn, true, 'Đang gửi yêu cầu...');
        try {
          const res = await Api.auth.forgotPassword(email);
          showBox(forgotFb, 'ok', res.message);
        } catch (err) {
          showBox(forgotFb, 'err', err.message || 'Không thể xử lý yêu cầu đặt lại mật khẩu.');
        } finally {
          setBusy(btn, false);
        }
      });
    }

    if (resetForm && Api) {
      resetForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const token = document.getElementById('reset-token').value.trim();
        const newPw = document.getElementById('reset-new-pw').value;
        if (!token || newPw.length < 8) {
          showBox(resetFb, 'err', 'Vui lòng nhập mã đặt lại và mật khẩu mới từ 8 ký tự trở lên.');
          return;
        }
        const btn = resetForm.querySelector('button[type="submit"]');
        setBusy(btn, true, 'Đang cập nhật...');
        try {
          const res = await Api.auth.resetPassword(token, newPw);
          showBox(resetFb, 'ok', res.message);
          resetForm.reset();
        } catch (err) {
          showBox(resetFb, 'err', err.message || 'Đặt lại mật khẩu thất bại.');
        } finally {
          setBusy(btn, false);
        }
      });
    }
  }

  /* =====================================================================
     PAGE 2: QUICK REGISTER (register.html)
     ===================================================================== */
  if (pageType === 'register') {
    const form = document.getElementById('register-form');
    const pwInput = document.getElementById('reg-pw');
    const pwFill = document.getElementById('reg-pw-fill');
    const pwText = document.getElementById('reg-pw-text');
    const fb = document.getElementById('register-feedback');
    const submitBtn = form ? form.querySelector('button[type="submit"]') : null;

    if (pwInput && pwFill && pwText) {
      pwInput.addEventListener('input', () => {
        const s = scorePassword(pwInput.value);
        pwFill.style.width = s.pct + '%';
        pwFill.style.background = s.color;
        pwText.textContent = s.label;
      });
    }

    if (form) {
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const fullName = document.getElementById('reg-name').value.trim();
        const email = document.getElementById('reg-email').value.trim();
        const trackVal = document.getElementById('reg-role').value;
        const pw = document.getElementById('reg-pw').value;
        const pw2 = document.getElementById('reg-pw2').value;
        const agree = document.getElementById('reg-agree').checked;

        if (fullName.length < 2) {
          showBox(fb, 'err', 'Vui lòng nhập họ tên hiển thị từ 2 ký tự trở lên.');
          return;
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          showBox(fb, 'err', 'Địa chỉ email không hợp lệ.');
          return;
        }
        if (pw.length < 8) {
          showBox(fb, 'err', 'Mật khẩu cần tối thiểu 8 ký tự.');
          return;
        }
        if (pw !== pw2) {
          showBox(fb, 'err', 'Mật khẩu xác nhận không khớp.');
          return;
        }
        if (!agree) {
          showBox(fb, 'warn', 'Vui lòng xác nhận chính sách lưu trữ dữ liệu tài khoản.');
          return;
        }

        setBusy(submitBtn, true, 'Đang tạo tài khoản...');
        const res = await Store.registerAccount({
          fullName,
          email,
          password: pw,
          studyTrack: trackVal === 'instructor_preview' ? 'instructor_preview' : 'student',
          avatar: 'coral-stack',
          onboardingCompleted: false
        });
        setBusy(submitBtn, false);

        if (!res.ok) {
          showBox(fb, 'err', res.error);
          return;
        }

        showBox(fb, 'ok', res.message || 'Đăng ký tài khoản thành công! Đang chuyển tới không gian học tập...');
        if (FX) {
          FX.burst();
          FX.toast('Chào mừng ' + res.user.fullName + ' đến với MathHelp!', 'success');
        }
        setTimeout(() => {
          window.location.href = 'app.html#/overview';
        }, 700);
      });
    }
  }

  /* =====================================================================
     PAGE 3: 3-STEP ACCOUNT CREATION & ONBOARDING WIZARD (create-account.html)
     ===================================================================== */
  if (pageType === 'create') {
    let step = 1;
    let selectedAvatar = Store.AVATAR_PRESETS[0].id;
    let selectedTheme = Store.getSettings().theme || 'light';
    let selectedAccent = Store.getSettings().accent || 'coral';

    const stepPanels = document.querySelectorAll('[data-wizard-step]');
    const stepIndicators = document.querySelectorAll('[data-step-ind]');
    const btnPrev = document.getElementById('btn-wiz-prev');
    const btnNext = document.getElementById('btn-wiz-next');
    const btnFinish = document.getElementById('btn-wiz-finish');
    const fb = document.getElementById('wizard-feedback');

    const prevName = document.getElementById('card-preview-name');
    const prevEmail = document.getElementById('card-preview-email');
    const prevRole = document.getElementById('card-preview-role');
    const prevAvatar = document.getElementById('card-preview-avatar');
    const prevGoal = document.getElementById('card-preview-goal');

    const inpName = document.getElementById('wiz-name');
    const inpEmail = document.getElementById('wiz-email');
    const inpPw = document.getElementById('wiz-pw');
    const inpTrack = document.getElementById('wiz-role');
    const inpGoal = document.getElementById('wiz-goal');
    const pwFill = document.getElementById('wiz-pw-fill');
    const pwText = document.getElementById('wiz-pw-text');

    function syncPreviewCard() {
      const av = Store.getAvatarPreset(selectedAvatar);
      if (prevName) prevName.textContent = inpName.value.trim() || 'Tên học viên của bạn';
      if (prevEmail) prevEmail.textContent = inpEmail.value.trim() || 'email@example.edu.vn';
      if (prevRole) {
        prevRole.textContent =
          inpTrack.value === 'instructor_preview' ? 'Sinh viên · Xem ghi chú slide' : 'Sinh viên tự học';
      }
      if (prevGoal) prevGoal.textContent = 'Mục tiêu: ' + (inpGoal.value.trim() || 'Ôn tập Bài 9, 10, 11, 13');
      if (prevAvatar) {
        prevAvatar.style.background = av.bg;
        prevAvatar.textContent = av.icon;
      }
    }

    const avatarGrid = document.getElementById('wiz-avatar-grid');
    if (avatarGrid) {
      avatarGrid.innerHTML = Store.AVATAR_PRESETS.map(
        (av) =>
          '<button type="button" class="avatar-choice' + (av.id === selectedAvatar ? ' active' : '') + '" data-pick-avatar="' + av.id + '">' +
          '<span class="avatar-choice-dot" style="background:' + av.bg + ';">' + av.icon + '</span>' +
          '<span>' + av.label + '</span>' +
          '</button>'
      ).join('');

      avatarGrid.querySelectorAll('[data-pick-avatar]').forEach((btn) => {
        btn.addEventListener('click', () => {
          selectedAvatar = btn.dataset.pickAvatar;
          avatarGrid.querySelectorAll('[data-pick-avatar]').forEach((b) => b.classList.toggle('active', b === btn));
          syncPreviewCard();
        });
      });
    }

    document.querySelectorAll('[data-wiz-theme]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.wizTheme === selectedTheme);
      btn.addEventListener('click', () => {
        selectedTheme = btn.dataset.wizTheme;
        document.querySelectorAll('[data-wiz-theme]').forEach((b) => b.classList.toggle('active', b === btn));
        Store.updateSettings({ theme: selectedTheme });
        if (FX) FX.applySettings();
      });
    });

    document.querySelectorAll('[data-wiz-accent]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.wizAccent === selectedAccent);
      btn.addEventListener('click', () => {
        selectedAccent = btn.dataset.wizAccent;
        document.querySelectorAll('[data-wiz-accent]').forEach((b) => b.classList.toggle('active', b === btn));
        Store.updateSettings({ accent: selectedAccent });
        if (FX) FX.applySettings();
      });
    });

    [inpName, inpEmail, inpTrack, inpGoal].forEach((el) => {
      if (el) el.addEventListener('input', syncPreviewCard);
      if (el) el.addEventListener('change', syncPreviewCard);
    });

    if (inpPw && pwFill && pwText) {
      inpPw.addEventListener('input', () => {
        const s = scorePassword(inpPw.value);
        pwFill.style.width = s.pct + '%';
        pwFill.style.background = s.color;
        pwText.textContent = s.label;
      });
    }

    function paintWizardStep(scrollToStep = false) {
      fb.innerHTML = '';
      stepPanels.forEach((p) => {
        p.hidden = Number(p.dataset.wizardStep) !== step;
      });
      stepIndicators.forEach((ind) => {
        const idx = Number(ind.dataset.stepInd);
        ind.classList.toggle('active', idx === step);
        ind.classList.toggle('done', idx < step);
        if (scrollToStep && idx === step) ind.scrollIntoView({ block: 'nearest', behavior: 'instant' });
      });
      btnPrev.hidden = step === 1;
      btnNext.hidden = step === 3;
      btnFinish.hidden = step !== 3;
      syncPreviewCard();
    }

    function validateStep1() {
      const name = inpName.value.trim();
      const email = inpEmail.value.trim();
      const pw = inpPw.value;
      if (name.length < 2) {
        showBox(fb, 'err', 'Vui lòng nhập họ và tên từ 2 ký tự trở lên.');
        return false;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        showBox(fb, 'err', 'Vui lòng nhập địa chỉ email hợp lệ.');
        return false;
      }
      if (pw.length < 8) {
        showBox(fb, 'err', 'Mật khẩu cần tối thiểu 8 ký tự.');
        return false;
      }
      return true;
    }

    btnNext.addEventListener('click', () => {
      if (step === 1 && !validateStep1()) return;
      if (step < 3) {
        step++;
        paintWizardStep(true);
      }
    });

    btnPrev.addEventListener('click', () => {
      if (step > 1) {
        step--;
        paintWizardStep(true);
      }
    });

    document.getElementById('wizard-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!validateStep1()) {
        step = 1;
        paintWizardStep();
        return;
      }

      const focusLessonIds = [];
      document.querySelectorAll('input[name="wiz-ch"]:checked').forEach((chk) => {
        focusLessonIds.push(Number(chk.value));
      });

      setBusy(btnFinish, true, 'Đang khởi tạo hồ sơ...');
      const res = await Store.registerAccount({
        fullName: inpName.value.trim(),
        email: inpEmail.value.trim(),
        password: inpPw.value,
        studyTrack: inpTrack.value === 'instructor_preview' ? 'instructor_preview' : 'student',
        avatar: selectedAvatar,
        goal: inpGoal.value.trim() || 'Ôn tập chuyên sâu Bài 9, 10, 11, 13',
        focusLessonIds: focusLessonIds.length ? focusLessonIds : [9, 10, 11, 13],
        onboardingCompleted: true,
        initialSettings: { theme: selectedTheme, accent: selectedAccent }
      });
      setBusy(btnFinish, false);

      if (!res.ok) {
        showBox(fb, 'err', res.error);
        return;
      }

      showBox(fb, 'ok', res.message || 'Đã tạo tài khoản và hồ sơ thành công! Đang đưa bạn vào không gian học...');
      if (FX) {
        FX.burst();
        FX.toast('Hồ sơ ' + res.user.fullName + ' đã sẵn sàng!', 'success');
      }
      setTimeout(() => {
        window.location.href = 'app.html#/overview';
      }, 750);
    });

    paintWizardStep();
  }
})();
