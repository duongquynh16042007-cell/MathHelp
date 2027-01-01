// MathHelp — Tài khoản và tùy chọn hiển thị.
(function () {
  'use strict';

  const Store = window.MathHelpStorage;
  const FX = window.MathHelpFX;
  const MR = window.MathRender;

  // Sidebar Section Jump
  const sections = [...document.querySelectorAll('[data-sec-jump]')];
  function selectSection(scroll = true) {
    const room = document.getElementById('classroom');
    if (location.hash === '#classroom' && room && !room.hidden) {
      room.open = true;
      if (scroll) room.scrollIntoView({block:'start'});
      return;
    }
    const id = 'sec-' + location.hash.slice(1);
    const current = sections.find(b => b.dataset.secJump === id) || sections[0];
    for (const btn of sections) {
      btn.classList.toggle('active', btn === current);
      if (btn === current) btn.setAttribute('aria-current', 'location');
      else btn.removeAttribute('aria-current');
    }
    if (scroll) {
      const section = document.getElementById(current.dataset.secJump);
      section.tabIndex = -1;
      section.focus({preventScroll:true});
      if (section.id === 'sec-account') window.scrollTo({top:0});
      else section.scrollIntoView({block:'start'});
    }
  }
  sections.forEach(btn => btn.addEventListener('click', () => {
    const target = '#' + btn.dataset.secJump.slice(4);
    if (location.hash === target) selectSection();
    else location.hash = target;
  }));
  window.addEventListener('hashchange', () => selectSection(location.hash !== '#settings-main'));
  document.querySelector('[data-nav-auth-slot]').addEventListener('click', e => {
    const link = e.target.closest('a');
    if (link?.hash && link.hash === location.hash) selectSection();
  });

  // Render Sample Math Formula Preview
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

  // Sync All Settings Controls
  const optAnim = document.getElementById('opt-animations');
  const optMotion3d = document.getElementById('opt-motion3d');
  const optTilt = document.getElementById('opt-tilt');
  const optParticles = document.getElementById('opt-particles');
  const optSlideNotes = document.getElementById('opt-slide-notes');

  function syncSettingsControls() {
    const s = Store.getSettings();

    document.querySelectorAll('[data-set-theme]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.setTheme === s.theme);
      btn.setAttribute('aria-pressed', btn.classList.contains('active'));
    });
    document.querySelectorAll('[data-set-accent]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.setAccent === s.accent);
      btn.setAttribute('aria-pressed', btn.classList.contains('active'));
    });
    document.querySelectorAll('[data-set-font]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.setFont === s.fontScale);
      btn.setAttribute('aria-pressed', btn.classList.contains('active'));
    });
    document.querySelectorAll('[data-set-width]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.setWidth === s.readingWidth);
      btn.setAttribute('aria-pressed', btn.classList.contains('active'));
    });

    if (optAnim) optAnim.checked = s.animations;
    if (optMotion3d) optMotion3d.checked = s.motion3d;
    if (optTilt) optTilt.checked = s.tiltHover;
    if (optParticles) optParticles.checked = s.particles;
    if (optSlideNotes) optSlideNotes.checked = s.showSlideNotes;
  }

  document.querySelectorAll('[data-set-theme]').forEach((btn) => {
    btn.addEventListener('click', () => {
      Store.updateSettings({ theme: btn.dataset.setTheme });
      syncSettingsControls();
      if (FX) FX.toast('Đã cập nhật chủ đề hiển thị.', 'info');
    });
  });

  document.querySelectorAll('[data-set-accent]').forEach((btn) => {
    btn.addEventListener('click', () => {
      Store.updateSettings({ accent: btn.dataset.setAccent });
      syncSettingsControls();
      if (FX) FX.toast('Đã đổi bảng màu nhấn toàn trang.', 'info');
    });
  });

  document.querySelectorAll('[data-set-font]').forEach((btn) => {
    btn.addEventListener('click', () => {
      Store.updateSettings({ fontScale: btn.dataset.setFont });
      syncSettingsControls();
    });
  });

  document.querySelectorAll('[data-set-width]').forEach((btn) => {
    btn.addEventListener('click', () => {
      Store.updateSettings({ readingWidth: btn.dataset.setWidth });
      syncSettingsControls();
    });
  });

  optAnim?.addEventListener('change', () => Store.updateSettings({ animations: optAnim.checked }));
  optMotion3d?.addEventListener('change', () => Store.updateSettings({ motion3d: optMotion3d.checked }));
  optTilt?.addEventListener('change', () => Store.updateSettings({ tiltHover: optTilt.checked }));
  optParticles?.addEventListener('change', () => Store.updateSettings({ particles: optParticles.checked }));
  optSlideNotes?.addEventListener('change', () => Store.updateSettings({ showSlideNotes: optSlideNotes.checked }));

  const byId = id => document.getElementById(id);
  const profile = byId('profile-edit-form');
  const password = byId('password-form');
  const picker = byId('prof-photo');
  const save = profile.querySelector('[type=submit]');
  const feedback = byId('prof-feedback');
  let displayedProfile;
  let photo;
  let selection = 0;

  function message(el, text, error = false) {
    el.classList.toggle('field-error', error);
    el.textContent = text;
  }

  function previewPhoto() {
    FX.renderPhoto(byId('photo-preview'), {fullName: byId('prof-name').value, photo});
    byId('remove-photo').hidden = !photo;
    byId('choose-photo').textContent = photo ? 'Đổi ảnh đại diện' : 'Thêm ảnh đại diện';
  }

  function renderAccountPanel() {
    const user = Store.getCurrentUser();
    displayedProfile = JSON.stringify(user);
    const badge = byId('account-status-badge');
    badge.className = user ? 'pill pill-emerald' : 'pill pill-amber';
    badge.textContent = user ? 'Đã đăng nhập' : 'Chưa đăng nhập';
    byId('account-access').hidden = !!user;
    byId('settings-account-body').hidden = !user;
    selection++;
    save.disabled = false;
    profile.reset();
    password.reset();
    password.closest('details').open = false;
    message(feedback, '');
    message(byId('password-feedback'), '');
    byId('profile-display').textContent = user?.fullName || '';
    byId('profile-email').textContent = user?.email || '';
    byId('password-user').value = user?.username || '';
    byId('prof-name').value = user?.fullName || '';
    byId('prof-role').value = user?.role || 'student';
    byId('prof-goal').value = user?.goal || '';
    photo = user?.photo || '';
    previewPhoto();
  }

  async function cropPhoto(file) {
    if (!['image/png','image/jpeg','image/webp'].includes(file.type)) {
      throw new Error('Chọn ảnh JPG, PNG hoặc WebP.');
    }
    if (file.size > 5 * 1024 * 1024) throw new Error('Ảnh vượt quá 5 MB.');
    const bitmap = await createImageBitmap(file).catch(() => null);
    if (!bitmap) throw new Error('Không đọc được ảnh. Hãy thử tệp khác.');
    try {
      const size = Math.min(bitmap.width, bitmap.height);
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 192;
      const context = canvas.getContext('2d');
      context.fillStyle = '#fff';
      context.fillRect(0, 0, 192, 192);
      context.drawImage(bitmap, (bitmap.width-size)/2, (bitmap.height-size)/2, size, size, 0, 0, 192, 192);
      return canvas.toDataURL('image/jpeg', 0.87);
    } finally {
      bitmap.close();
    }
  }

  byId('choose-photo').addEventListener('click', () => picker.click());
  byId('prof-name').addEventListener('input', previewPhoto);
  picker.addEventListener('change', async () => {
    const file = picker.files[0];
    if (!file) return;
    const request = ++selection;
    picker.value = '';
    save.disabled = true;
    try {
      const result = await cropPhoto(file);
      if (request !== selection) return;
      photo = result;
      previewPhoto();
      message(feedback, 'Bấm Lưu thay đổi để dùng ảnh này.');
    } catch (error) {
      if (request === selection) message(feedback, error.message, true);
    } finally {
      if (request === selection) save.disabled = false;
    }
  });

  byId('remove-photo').addEventListener('click', () => {
    selection++;
    save.disabled = false;
    photo = '';
    previewPhoto();
    message(feedback, 'Bấm Lưu thay đổi để gỡ ảnh.');
  });

  profile.addEventListener('submit', async e => {
    e.preventDefault();
    if (save.disabled) return;
    const result = await Store.updateProfile({
      fullName: byId('prof-name').value,
      role: byId('prof-role').value,
      goal: byId('prof-goal').value,
      photo
    });
    if (result.ok) renderAccountPanel();
    message(feedback, result.ok ? 'Đã lưu hồ sơ.' : result.error, !result.ok);
  });

  password.addEventListener('submit', async e => {
    e.preventDefault();
    const next = byId('new-password').value;
    const notice = byId('password-feedback');
    if (next !== byId('confirm-password').value) {
      message(notice, 'Mật khẩu xác nhận không khớp.', true);
      byId('confirm-password').focus();
      return;
    }
    const result = await Store.changePassword(byId('current-password').value, next);
    if (result.ok) password.reset();
    message(notice, result.ok ? 'Đã đổi mật khẩu.' : result.error, !result.ok);
  });

  window.addEventListener('mathhelp:statechange', syncSettingsControls);

  // Init
  if (window.MathHelpSession?.user) {
    byId('prof-role').disabled = true;
    byId('prof-role').options[1].textContent = 'Giảng viên';
    byId('new-password').minLength = 8;
    byId('new-password').placeholder = 'Ít nhất 8 ký tự';
  }
  syncSettingsControls();
  renderAccountPanel();

  function syncOtherTab() {
    // Navigation in another tab also saves progress. Preserve unfinished profile edits.
    if (JSON.stringify(Store.getCurrentUser()) !== displayedProfile) renderAccountPanel();
    syncSettingsControls();
  }
  window.addEventListener('pageshow', e => { if (e.persisted) syncOtherTab(); });
  window.addEventListener('storage', syncOtherTab);
  selectSection(!!location.hash && location.hash !== '#settings-main');
})();
