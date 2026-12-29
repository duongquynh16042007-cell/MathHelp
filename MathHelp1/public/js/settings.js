/* ==========================================================================
   MathHelp — Website Settings Page Controller (settings.html)
   Live Theme/Accent/3D/Typography Controls, Profile Management & JSON Backup
   ========================================================================== */
(function () {
  'use strict';

  const Store = window.MathHelpStorage;
  const FX = window.MathHelpFX;
  const M3D = window.MathHelp3D;
  const MR = window.MathRender;
  const LESSONS = window.MATHHELP_LESSONS || [];

  function esc(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  /* -------------------- 1. Sidebar Section Jump -------------------- */
  document.querySelectorAll('[data-sec-jump]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-sec-jump]').forEach((b) => b.classList.toggle('active', b === btn));
      const target = document.getElementById(btn.dataset.secJump);
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });

  /* -------------------- 2. Mount Live 3D Speed Preview -------------------- */
  const preview3dCanvas = document.getElementById('settings-3d-canvas');
  if (preview3dCanvas && M3D) {
    M3D.mount(preview3dCanvas, {
      scene: 'crystal3d',
      autoRotate: true,
      interactive: true
    });
  }

  /* -------------------- 3. Render Sample Math Formula Preview -------------------- */
  const mathPreviewEl = document.getElementById('settings-math-preview');
  if (mathPreviewEl && MR) {
    mathPreviewEl.innerHTML =
      MR.eqBlockHTML(
        'A⁺ = V Σ⁺ Uᵀ,&nbsp;&nbsp; ' +
        '<span class="math-vec">p</span> = A(AᵀA)⁻¹Aᵀ<span class="math-vec">b</span>,&nbsp;&nbsp; ' +
        'A = ' + MR.matrixHTML([[2, 1], [1, 2]]) + ',&nbsp;&nbsp; ' +
        '<span class="math-vec">b</span> = ' + MR.vecHTML([3, 1])
      );
  }

  /* -------------------- 4. Sync All Settings Controls -------------------- */
  const optAnim = document.getElementById('opt-animations');
  const optMotion3d = document.getElementById('opt-motion3d');
  const optTilt = document.getElementById('opt-tilt');
  const optParticles = document.getElementById('opt-particles');
  const optRotSpeed = document.getElementById('opt-rot-speed');
  const optRotSpeedVal = document.getElementById('opt-rot-speed-val');
  const optSlideNotes = document.getElementById('opt-slide-notes');

  function syncSettingsControls() {
    const s = Store.getSettings();

    document.querySelectorAll('[data-set-theme]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.setTheme === s.theme);
    });
    document.querySelectorAll('[data-set-accent]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.setAccent === s.accent);
    });
    document.querySelectorAll('[data-set-font]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.setFont === s.fontScale);
    });
    document.querySelectorAll('[data-set-width]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.setWidth === s.readingWidth);
    });

    if (optAnim) optAnim.checked = s.animations;
    if (optMotion3d) optMotion3d.checked = s.motion3d;
    if (optTilt) optTilt.checked = s.tiltHover;
    if (optParticles) optParticles.checked = s.particles;
    if (optSlideNotes) optSlideNotes.checked = s.showSlideNotes;
    if (optRotSpeed) optRotSpeed.value = String(s.rotationSpeed);
    if (optRotSpeedVal) optRotSpeedVal.textContent = Number(s.rotationSpeed).toFixed(1) + '×';
  }

  /** Giao diện đổi ngay (qua sự kiện statechange); thông báo chỉ hiện khi máy chủ đã lưu. */
  async function saveSettings(patch, message) {
    const res = await FX.reportSettingsSave(Store.updateSettings(patch));
    if (res.ok && message) FX.toast(message, 'info');
  }

  document.querySelectorAll('[data-set-theme]').forEach((btn) => {
    btn.addEventListener('click', () => {
      saveSettings({ theme: btn.dataset.setTheme }, 'Đã cập nhật chủ đề hiển thị.');
    });
  });

  document.querySelectorAll('[data-set-accent]').forEach((btn) => {
    btn.addEventListener('click', () => {
      saveSettings({ accent: btn.dataset.setAccent }, 'Đã đổi bảng màu nhấn toàn trang.');
    });
  });

  document.querySelectorAll('[data-set-font]').forEach((btn) => {
    btn.addEventListener('click', () => {
      saveSettings({ fontScale: btn.dataset.setFont });
    });
  });

  document.querySelectorAll('[data-set-width]').forEach((btn) => {
    btn.addEventListener('click', () => {
      saveSettings({ readingWidth: btn.dataset.setWidth });
    });
  });

  optAnim?.addEventListener('change', () => saveSettings({ animations: optAnim.checked }));
  optMotion3d?.addEventListener('change', () => saveSettings({ motion3d: optMotion3d.checked }));
  optTilt?.addEventListener('change', () => saveSettings({ tiltHover: optTilt.checked }));
  optParticles?.addEventListener('change', () => saveSettings({ particles: optParticles.checked }));
  optSlideNotes?.addEventListener('change', () => saveSettings({ showSlideNotes: optSlideNotes.checked }));
  optRotSpeed?.addEventListener('input', () => {
    const val = Number(optRotSpeed.value);
    if (optRotSpeedVal) optRotSpeedVal.textContent = val.toFixed(1) + '×';
    saveSettings({ rotationSpeed: val });
  });

  /* -------------------- 5. Account & Profile Panel -------------------- */
  const accBody = document.getElementById('settings-account-body');
  const accBadge = document.getElementById('account-status-badge');

  function renderAccountPanel() {
    if (!accBody) return;
    renderPasswordSection();
    if (Store.getState().status === 'loading') {
      accBody.innerHTML = '<p style="color:var(--text-muted); margin:0;">Đang tải hồ sơ...</p>';
      return;
    }
    const user = Store.getCurrentUser();
    if (!user) {
      if (accBadge) {
        accBadge.className = 'pill pill-amber';
        accBadge.textContent = 'Chưa đăng nhập';
      }
      accBody.innerHTML =
        '<div class="callout callout-info" style="margin-top:0;">' +
        '<div class="callout-title">Bạn chưa đăng nhập</div>' +
        'Đăng ký để vào học và lưu tiến độ, kết quả luyện tập, ảnh đại diện và mục tiêu học tập trên mọi thiết bị.' +
        '</div>' +
        '<div style="display:flex; flex-wrap:wrap; gap:0.6rem; margin-top:0.85rem;">' +
        '<a class="btn btn-primary btn-sm" href="login.html">Đăng nhập</a>' +
        '<a class="btn btn-secondary btn-sm" href="register.html">Đăng ký nhanh</a>' +
        '</div>';
      return;
    }

    if (user.isGuest) {
      if (accBadge) {
        accBadge.className = 'pill pill-amber';
        accBadge.textContent = 'Tài khoản khách';
      }
      accBody.innerHTML =
        '<div class="callout callout-info" style="margin-top:0;">' +
        '<div class="callout-title">Bạn đang dùng tài khoản khách</div>' +
        'Tài khoản này dùng chung nên không có hồ sơ, mật khẩu hay ảnh riêng, và chỉ đọc được Bài 1 của Giải tích một biến. ' +
        'Đăng ký miễn phí để học đủ các bài và lưu tiến độ.' +
        '</div>' +
        '<div style="display:flex; flex-wrap:wrap; gap:0.6rem; margin-top:0.85rem;">' +
        '<a class="btn btn-primary btn-sm" href="register.html">Đăng ký miễn phí</a>' +
        '<a class="btn btn-secondary btn-sm" href="login.html">Đăng nhập</a>' +
        '<button type="button" id="btn-settings-logout" class="btn btn-danger-outline btn-sm">Thoát tài khoản khách</button>' +
        '</div>';
      bindLogout();
      return;
    }

    const av = Store.getAvatar(user);
    if (accBadge) {
      accBadge.className = 'pill pill-emerald';
      accBadge.textContent = 'Đang đăng nhập';
    }

    accBody.innerHTML =
      '<div class="id-card-3d" style="margin-bottom:1.15rem;">' +
      '<div class="id-card-user">' +
      '<div class="id-card-avatar-lg" style="background:' + av.bg + ';">' + av.icon + '</div>' +
      '<div>' +
      '<strong style="display:block; font-size:1.1rem; color:#fff;">' + esc(user.fullName) + '</strong>' +
      '<span style="display:block; font-size:0.84rem; color:#cbd5e1;">' + esc(Store.maskEmail(user.email)) + ' · ' + esc(Store.getRoleLabel(user.viewMode)) + '</span>' +
      '<span style="display:block; font-size:0.84rem; color:#cbd5e1;">Tên đăng nhập: <strong>' + esc(user.username) + '</strong></span>' +
      '<span style="display:block; font-size:0.78rem; color:#7dd3fc;">Mục tiêu: ' + esc(user.goal) + '</span>' +
      '</div>' +
      '</div>' +
      '</div>' +

      '<form id="profile-edit-form" style="display:grid; gap:0.85rem;">' +
      '<div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(220px, 1fr)); gap:0.85rem;">' +
      '<div class="field-group" style="margin:0;">' +
      '<label for="prof-name">Tên hiển thị</label>' +
      '<input id="prof-name" class="input" type="text" maxlength="80" value="' + esc(user.fullName) + '" required>' +
      '</div>' +
      '<div class="field-group" style="margin:0;">' +
      '<label for="prof-role">Chế độ hiển thị</label>' +
      '<select id="prof-role" class="select">' +
      '<option value="student"' + (user.viewMode === 'student' ? ' selected' : '') + '>Sinh viên tự học</option>' +
      '<option value="instructor"' + (user.viewMode === 'instructor' ? ' selected' : '') + '>Giảng viên (Xem trước)</option>' +
      '</select>' +
      '</div>' +
      '</div>' +

      '<div class="field-group" style="margin:0;">' +
      '<label for="prof-goal">Mục tiêu học tập</label>' +
      '<input id="prof-goal" class="input" type="text" maxlength="200" value="' + esc(user.goal) + '">' +
      '</div>' +

      '<div class="field-group" style="margin:0;">' +
      '<label id="prof-avatar-label">Ảnh đại diện</label>' +
      '<div class="avatar-picker-grid" id="prof-avatar-grid" role="group" aria-labelledby="prof-avatar-label">' +
      '<button type="button" class="avatar-pick-btn' + (user.avatarUrl ? ' active' : '') + '" data-prof-photo title="Ảnh của bạn" aria-label="Ảnh của bạn"' +
      (user.avatarUrl ? ' style="background:' + av.bg + ';"' : ' hidden') + '></button>' +
      Store.AVATAR_PRESETS.map(
        (p) =>
          '<button type="button" class="avatar-pick-btn' + (!user.avatarUrl && p.id === user.avatar ? ' active' : '') + '" ' +
          'data-prof-av="' + p.id + '" title="' + esc(p.label) + '" aria-label="' + esc(p.label) + '" style="background:' + p.bg + ';">' + p.icon + '</button>'
      ).join('') +
      '<button type="button" id="btn-avatar-upload" class="btn btn-secondary btn-sm">⬆ Tải ảnh lên</button>' +
      '<input id="input-avatar" type="file" accept="image/*" hidden>' +
      '</div>' +
      '</div>' +

      '<div id="prof-feedback" role="status" aria-live="polite"></div>' +

      '<div style="display:flex; flex-wrap:wrap; justify-content:space-between; gap:0.6rem;">' +
      '<button type="submit" class="btn btn-primary btn-sm">Lưu thay đổi hồ sơ</button>' +
      '<button type="button" id="btn-settings-logout" class="btn btn-danger-outline btn-sm">Đăng xuất tài khoản</button>' +
      '</div>' +
      '</form>';

    // Chỉ một trong hai có giá trị; cả hai null = giữ avatar hiện tại. Bấm "Lưu thay đổi hồ sơ" mới gửi đi.
    let chosenPreset = null;
    let chosenPhoto = null;
    let photo = null; // ảnh vừa chọn từ máy, chưa lưu
    const photoTile = accBody.querySelector('[data-prof-photo]');
    const tiles = accBody.querySelectorAll('.avatar-pick-btn');
    const choose = (tile) => {
      tiles.forEach((b) => b.classList.toggle('active', b === tile));
      chosenPreset = tile === photoTile ? null : tile.dataset.profAv;
      chosenPhoto = tile === photoTile ? photo : null;
    };
    tiles.forEach((tile) => tile.addEventListener('click', () => choose(tile)));

    const fileInput = document.getElementById('input-avatar');
    document.getElementById('btn-avatar-upload').addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', async () => {
      const file = fileInput.files[0];
      fileInput.value = ''; // chọn lại đúng tệp đó vẫn nhận
      if (!file) return;
      const fb = document.getElementById('prof-feedback');
      try {
        photo = await toSquareJpeg(file);
      } catch (err) {
        fb.innerHTML = '<div class="callout callout-err" style="margin:0;">Không đọc được ảnh này. Hãy chọn ảnh JPG, PNG hoặc WebP dưới 15 MB.</div>';
        return;
      }
      photoTile.style.background = "url('" + URL.createObjectURL(photo) + "') center / cover no-repeat";
      photoTile.hidden = false;
      choose(photoTile);
      fb.innerHTML = '<div class="callout callout-info" style="margin:0;">Đã chọn ảnh. Bấm “Lưu thay đổi hồ sơ” để dùng ảnh này.</div>';
    });

    document.getElementById('profile-edit-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = e.target.querySelector('button[type="submit"]');
      const fb = document.getElementById('prof-feedback');
      btn.disabled = true;
      fb.innerHTML = '<div class="callout callout-info" style="margin:0;">Đang lưu hồ sơ...</div>';
      const patch = {
        fullName: document.getElementById('prof-name').value,
        viewMode: document.getElementById('prof-role').value,
        goal: document.getElementById('prof-goal').value
      };
      if (chosenPreset) patch.avatar = chosenPreset;
      // Lưu hồ sơ trước: nếu tên hoặc mục tiêu sai thì dừng ở đây, nội dung và ảnh đang chọn vẫn còn trên màn hình.
      const newPhoto = chosenPhoto;
      let res = await Store.updateProfile(patch);
      if (res.ok && newPhoto) {
        res = await Store.uploadAvatar(newPhoto);
        if (!res.ok) { // hồ sơ đã lưu và bảng đã vẽ lại, chỉ còn ảnh chưa lên
          FX.toast('Đã lưu hồ sơ nhưng chưa tải được ảnh lên. ' + res.error, 'error');
          return;
        }
      }
      if (!res.ok) {
        btn.disabled = false; // giữ nguyên nội dung đang sửa
        const detail = Object.values(res.fields || {}).join(' ') || res.error;
        fb.innerHTML = '<div class="callout callout-err" style="margin:0;">' + esc(detail) + '</div>';
        return;
      }
      if (FX) FX.toast('Đã lưu cập nhật hồ sơ học tập!', 'success');
    });

    bindLogout();
  }

  function bindLogout() {
    document.getElementById('btn-settings-logout').addEventListener('click', async (e) => {
      e.target.disabled = true;
      const res = await Store.logoutAccount();
      if (!res.ok) {
        e.target.disabled = false;
        FX.toastSaveError(res);
        return;
      }
      dataFbEl.innerHTML = '';
      FX.toast('Đã đăng xuất.', 'info');
    });
  }

  /** Cắt vuông ở giữa và thu về 256×256. Vẽ lại ảnh cũng bỏ luôn vị trí chụp và thông tin máy ảnh trong tệp gốc. */
  async function toSquareJpeg(file) {
    if (file.size > 15 * 1024 * 1024) throw new Error('Ảnh quá lớn');
    const image = await createImageBitmap(file);
    const side = Math.min(image.width, image.height);
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 256;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff'; // nền cho ảnh PNG trong suốt
    ctx.fillRect(0, 0, 256, 256);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(image, (image.width - side) / 2, (image.height - side) / 2, side, side, 0, 0, 256, 256);
    image.close();
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.88));
    if (!blob) throw new Error('Không tạo được ảnh');
    return blob;
  }

  /* -------------------- Đổi mật khẩu -------------------- */
  const pwSection = document.getElementById('password-section');
  const pwForm = document.getElementById('password-form');
  const pwOpenBtn = document.getElementById('btn-password-open');
  const pwConfirm = document.getElementById('password-confirm');
  const pwFeedback = document.getElementById('password-feedback');
  const pwInputs = {
    currentPassword: document.getElementById('pw-current'),
    newPassword: document.getElementById('pw-new'),
    repeat: document.getElementById('pw-new2')
  };
  let pwUserId = null;

  function clearPasswordErrors() {
    pwForm.querySelectorAll('.field-error').forEach((el) => el.remove());
    Object.values(pwInputs).forEach((input) => {
      input.classList.remove('is-invalid');
      input.removeAttribute('aria-invalid');
      input.removeAttribute('aria-describedby');
    });
    pwFeedback.innerHTML = '';
  }

  function showPasswordErrors(errors) {
    const keys = Object.keys(errors).filter((key) => pwInputs[key]);
    keys.forEach((key) => {
      const input = pwInputs[key];
      const note = document.createElement('div');
      note.className = 'field-error';
      note.id = input.id + '-error';
      note.textContent = errors[key];
      input.classList.add('is-invalid');
      input.setAttribute('aria-invalid', 'true');
      input.setAttribute('aria-describedby', note.id);
      input.after(note);
    });
    if (keys.length) pwInputs[keys[0]].focus();
    return keys.length > 0;
  }

  function togglePasswordForm(open) {
    pwForm.reset(); // đóng hay mở đều không giữ mật khẩu đã gõ
    clearPasswordErrors();
    pwForm.hidden = !open;
    pwOpenBtn.hidden = open;
    pwOpenBtn.setAttribute('aria-expanded', String(open));
    if (open) pwInputs.currentPassword.focus();
  }

  function renderPasswordSection() {
    const user = Store.getCurrentUser();
    pwSection.hidden = !user || user.isGuest;
    if ((user ? user.id : null) !== pwUserId) { // đăng xuất hoặc đổi người: bỏ hết những gì đang gõ
      pwUserId = user ? user.id : null;
      if (pwConfirm.open) pwConfirm.close('no');
      togglePasswordForm(false);
    }
    if (!user) return;
    if (!user.hasPassword) pwOpenBtn.hidden = true;
    let note = 'Đổi xong, các thiết bị khác đang đăng nhập tài khoản này sẽ bị đăng xuất.';
    if (user.hasPassword === false) note = 'Tài khoản này đăng nhập bằng Google nên không có mật khẩu riêng.';
    // Máy chủ bản cũ không gửi hasPassword: đừng đoán loại tài khoản, hãy chỉ cách bật bản mới.
    if (user.hasPassword === undefined) note = 'Máy chủ đang chạy bản cũ nên chưa đổi được mật khẩu. Hãy tắt cửa sổ đen MathHelp rồi mở lại MO-MATHHELP.bat.';
    document.getElementById('password-note').textContent = note;
  }

  /** Hỏi lại trước khi đổi. Bấm Esc cũng tính là "Không". */
  function askPasswordConfirm() {
    return new Promise((resolve) => {
      pwConfirm.returnValue = 'no';
      pwConfirm.addEventListener('close', () => resolve(pwConfirm.returnValue === 'yes'), { once: true });
      pwConfirm.showModal();
    });
  }

  pwOpenBtn.addEventListener('click', () => togglePasswordForm(true));
  document.getElementById('btn-password-cancel').addEventListener('click', () => {
    togglePasswordForm(false);
    pwOpenBtn.focus();
  });
  pwForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearPasswordErrors();
    const current = pwInputs.currentPassword.value;
    const next = pwInputs.newPassword.value;
    const errors = {};
    if (!current) errors.currentPassword = 'Vui lòng nhập mật khẩu cũ.';
    if (next.length < 6) errors.newPassword = 'Mật khẩu cần tối thiểu 6 ký tự.';
    else if (next === current) errors.newPassword = 'Mật khẩu mới phải khác mật khẩu cũ.';
    if (pwInputs.repeat.value !== next) errors.repeat = 'Mật khẩu nhập lại không khớp.';
    if (showPasswordErrors(errors)) return;

    if (!await askPasswordConfirm()) {
      togglePasswordForm(false);
      FX.toast('Đã giữ nguyên mật khẩu cũ.', 'info');
      return;
    }
    const buttons = pwForm.querySelectorAll('button');
    buttons.forEach((b) => { b.disabled = true; });
    const res = await Store.changePassword(current, next);
    buttons.forEach((b) => { b.disabled = false; });
    if (res.ok) {
      togglePasswordForm(false);
      FX.toast('Đã đổi mật khẩu.', 'success');
    } else if (!showPasswordErrors(res.fields || {})) {
      pwFeedback.innerHTML = '<div class="callout callout-err" style="margin:0 0 0.85rem;">' + esc(res.error) + '</div>';
    }
  });

  /* -------------------- 6. Data & Backup Panel -------------------- */
  const dataSummaryEl = document.getElementById('settings-data-summary');
  const dataFbEl = document.getElementById('settings-data-feedback');

  function renderDataSummary() {
    if (!dataSummaryEl) return;
    if (Store.getState().status === 'loading') {
      dataSummaryEl.textContent = 'Đang tải dữ liệu...';
      return;
    }
    const signedIn = Store.canSave();
    const isGuest = Store.isGuestAccount(); // tài khoản dùng chung: không có dữ liệu riêng để sao lưu hay xóa
    ['btn-export-json', 'input-import-json', 'btn-reset-progress-all'].forEach((id) => {
      const el = document.getElementById(id);
      el.disabled = !signedIn;
      (el.closest('label') || el).hidden = isGuest;
    });
    document.getElementById('input-import-json').closest('label').classList.toggle('is-busy', !signedIn);
    if (!signedIn) {
      dataSummaryEl.innerHTML =
        '<div class="callout-title">' + (isGuest ? 'Tài khoản khách không lưu dữ liệu' : 'Bạn chưa đăng nhập') + '</div>' +
        'Tùy chọn giao diện được nhớ riêng trên trình duyệt này. ' +
        '<a href="login.html?next=settings.html">Đăng nhập</a> để sao lưu, khôi phục hoặc đặt lại dữ liệu học tập.';
      return;
    }
    const sum = Store.getSummary(LESSONS.length, [9, 10, 11, 13], Store.TOTAL_QUIZZES);
    dataSummaryEl.innerHTML =
      '<div class="callout-title">Dữ liệu đang lưu trong tài khoản của bạn</div>' +
      'Tiến độ: <strong>' + sum.completed + '/' + sum.totalLessons + ' bài hoàn thành</strong> (' + sum.pct + '%), ' +
      'Bài tập đúng: <strong>' + sum.quizSolved + '/' + sum.totalQuizzes + ' câu</strong>, ' +
      'Góp ý gần đây: <strong>' + Store.getState().feedbackNotes.length + '</strong>.' +
      (Store.getLegacyDemoData()
        ? '<div style="margin-top:0.6rem;">Trình duyệt này còn dữ liệu của bản demo cũ. ' +
          '<button type="button" id="btn-import-legacy" class="btn btn-secondary btn-sm">Xem và nhập vào tài khoản này</button></div>'
        : '');
    document.getElementById('btn-import-legacy')?.addEventListener('click', () => previewImport(Store.getLegacyDemoData()));
  }

  function showDataMessage(kind, text) {
    dataFbEl.innerHTML = '<div class="callout callout-' + kind + '" style="margin:0;">' + esc(text) + '</div>';
  }

  function describeError(res) {
    const details = Object.entries(res.fields || {}).slice(0, 3).map((e) => (e[0] === '_' ? '' : e[0] + ': ') + e[1]);
    return res.error + (details.length ? ' ' + details.join(' ') : '');
  }

  document.getElementById('btn-export-json')?.addEventListener('click', async () => {
    const res = await Store.exportAllData();
    if (!res.ok) {
      FX.toastSaveError(res);
      return;
    }
    const url = URL.createObjectURL(new Blob([res.json], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'mathhelp-backup.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    FX.toast('Đã tải xuống tệp sao lưu mathhelp-backup.json', 'success');
  });

  /** Bước 1: máy chủ kiểm tra tệp và cho biết sẽ thay đổi gì, chưa ghi. Bước 2: người dùng xác nhận mới ghi. */
  async function previewImport(data) {
    showDataMessage('info', 'Đang kiểm tra dữ liệu...');
    const res = await Store.importBackup('preview', data);
    if (!res.ok) {
      showDataMessage('err', describeError(res));
      return;
    }
    const r = res.report;
    const lines = [
      r.lessons + ' trạng thái bài học sẽ được ghi đè',
      r.attemptsNew + ' lần làm bài mới sẽ được chấm lại và thêm vào' + (r.attemptsDuplicate ? ' (' + r.attemptsDuplicate + ' lần đã có, bỏ qua)' : ''),
      r.settings + ' tùy chọn giao diện sẽ được ghi đè'
    ];
    dataFbEl.innerHTML =
      '<div class="callout callout-warn" style="margin:0;">' +
      '<div class="callout-title">Xem trước, chưa ghi gì</div>' +
      '<ul style="margin:0.3rem 0 0.6rem 1.1rem;">' + lines.map((t) => '<li>' + esc(t) + '</li>').join('') + '</ul>' +
      (r.skipped.length
        ? '<strong>Phần bị bỏ qua:</strong><ul style="margin:0.3rem 0 0.6rem 1.1rem;">' + r.skipped.map((t) => '<li>' + esc(t) + '</li>').join('') + '</ul>'
        : '') +
      '<div style="display:flex; gap:0.5rem; flex-wrap:wrap;">' +
      '<button type="button" id="btn-import-apply" class="btn btn-primary btn-sm">Xác nhận nhập</button>' +
      '<button type="button" id="btn-import-cancel" class="btn btn-secondary btn-sm">Hủy</button>' +
      '</div></div>';
    document.getElementById('btn-import-cancel').addEventListener('click', () => { dataFbEl.innerHTML = ''; });
    const applyBtn = document.getElementById('btn-import-apply');
    applyBtn.addEventListener('click', async () => {
      applyBtn.disabled = true;
      const done = await Store.importBackup('apply', data);
      if (!done.ok) {
        showDataMessage('err', 'Chưa ghi dữ liệu nào. ' + describeError(done));
        return;
      }
      showDataMessage('ok', 'Đã nhập dữ liệu vào tài khoản của bạn.');
      FX.toast('Khôi phục dữ liệu thành công!', 'success');
    });
  }

  document.getElementById('input-import-json')?.addEventListener('change', async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const content = await file.text();
    e.target.value = '';
    if (file.size > 900 * 1024) {
      showDataMessage('err', 'Tệp quá lớn (tối đa 900 KB).');
      return;
    }
    let data;
    try {
      data = JSON.parse(content);
    } catch (err) {
      showDataMessage('err', 'Không thể đọc dữ liệu JSON. Vui lòng kiểm tra định dạng tệp.');
      return;
    }
    previewImport(data);
  });

  document.getElementById('btn-reset-settings')?.addEventListener('click', async () => {
    const res = await Store.resetSettings();
    if (res.ok) FX.toast('Đã khôi phục cài đặt giao diện mặc định.', 'info');
    else FX.toastSaveError(res);
  });

  document.getElementById('btn-reset-progress-all')?.addEventListener('click', async () => {
    if (!window.confirm('Xóa toàn bộ trạng thái bài học và kết quả luyện tập của tài khoản này? Không thể hoàn tác.')) return;
    const res = await Store.resetProgress();
    if (res.ok) FX.toast('Đã đặt lại tiến độ học tập.', 'info');
    else FX.toastSaveError(res);
  });

  window.addEventListener('mathhelp:statechange', (e) => {
    const kind = e.detail.kind;
    syncSettingsControls();
    renderDataSummary();
    // Chỉ dựng lại form hồ sơ khi tài khoản đổi, để không xóa nội dung đang gõ dở.
    if (kind === 'session' || kind === 'session-lost' || kind === 'account') renderAccountPanel();
    if (kind === 'session') Store.loadFeedback();
  });

  // Init
  syncSettingsControls();
  renderAccountPanel();
  renderDataSummary();

  if (window.location.hash === '#account') {
    Store.ready.then(() => document.getElementById('sec-account')?.scrollIntoView({ behavior: 'smooth' }));
  }
})();
