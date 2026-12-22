/* ==========================================================================
   MathHelp — Live Website Settings, Profile, Change Password, Email Verify,
   Controlled Local Migration & Safe User Export (settings.html)
   ========================================================================== */
(function () {
  'use strict';

  const Store = window.MathHelpStorage;
  const Api = window.MathHelpAPI;
  const FX = window.MathHelpFX;
  const MR = window.MathRender;
  const M3D = window.MathHelp3D;

  let preview3d = null;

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

  /* -------------------- Left Settings Section Navigation -------------------- */
  const menuBtns = document.querySelectorAll('[data-sec-jump]');
  function showSection(id, behavior) {
    const target = document.getElementById(id);
    if (!target || !target.matches('.settings-panel-stack > section')) return;
    menuBtns.forEach((btn) => btn.classList.toggle('active', btn.dataset.secJump === id));
    target.scrollIntoView({ behavior, block: 'start' });
  }

  function followSectionLink() {
    const section = window.location.hash.slice(1);
    if (section) showSection('sec-' + section, 'instant');
  }

  menuBtns.forEach((btn) => {
    btn.addEventListener('click', () => showSection(btn.dataset.secJump, 'auto'));
  });
  window.addEventListener('hashchange', followSectionLink);

  /* -------------------- Sync Controls From Store -------------------- */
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

    const mapChecks = {
      'opt-animations': s.animations,
      'opt-motion3d': s.motion3d,
      'opt-tilt': s.tiltHover,
      'opt-particles': s.particles,
      'opt-slide-notes': s.showSlideNotes
    };
    Object.keys(mapChecks).forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.checked = Boolean(mapChecks[id]);
    });

    const speedInp = document.getElementById('opt-rot-speed');
    const speedVal = document.getElementById('opt-rot-speed-val');
    if (speedInp) speedInp.value = String(s.rotationSpeed);
    if (speedVal) speedVal.textContent = Number(s.rotationSpeed).toFixed(1) + '×';

    if (FX) FX.applySettings();
    if (preview3d) preview3d.redraw();
  }

  async function saveSettingPatch(patch, toastMsg) {
    const res = await Store.updateSettings(patch);
    syncSettingsControls();
    if (!res.ok) {
      if (FX) FX.toast(res.error || 'Không thể đồng bộ cài đặt lên máy chủ.', 'error');
      return;
    }
    if (toastMsg && FX) {
      FX.toast(res.persistedToServer ? toastMsg + ' (đã đồng bộ)' : toastMsg, 'info');
    }
  }

  /* -------------------- Bind Setting Interactions -------------------- */
  document.querySelectorAll('[data-set-theme]').forEach((btn) => {
    btn.addEventListener('click', () => saveSettingPatch({ theme: btn.dataset.setTheme }, 'Đã cập nhật chủ đề hiển thị'));
  });
  document.querySelectorAll('[data-set-accent]').forEach((btn) => {
    btn.addEventListener('click', () => saveSettingPatch({ accent: btn.dataset.setAccent }, 'Đã đổi tông màu nhấn'));
  });
  document.querySelectorAll('[data-set-font]').forEach((btn) => {
    btn.addEventListener('click', () => saveSettingPatch({ fontScale: btn.dataset.setFont }, 'Đã cập nhật cỡ chữ'));
  });
  document.querySelectorAll('[data-set-width]').forEach((btn) => {
    btn.addEventListener('click', () => saveSettingPatch({ readingWidth: btn.dataset.setWidth }, 'Đã cập nhật độ rộng đọc bài'));
  });

  [
    ['opt-animations', 'animations'],
    ['opt-motion3d', 'motion3d'],
    ['opt-tilt', 'tiltHover'],
    ['opt-particles', 'particles'],
    ['opt-slide-notes', 'showSlideNotes']
  ].forEach(([id, key]) => {
    const el = document.getElementById(id);
    if (el) {
      el.addEventListener('change', () => {
        const patch = {};
        patch[key] = el.checked;
        saveSettingPatch(patch);
      });
    }
  });

  const speedInp = document.getElementById('opt-rot-speed');
  const speedVal = document.getElementById('opt-rot-speed-val');
  if (speedInp) {
    speedInp.addEventListener('input', () => {
      if (speedVal) speedVal.textContent = Number(speedInp.value).toFixed(1) + '×';
    });
    speedInp.addEventListener('change', () => {
      saveSettingPatch({ rotationSpeed: Number(speedInp.value) });
    });
  }

  /* -------------------- Live 3D & Math Formula Previews -------------------- */
  const c3d = document.getElementById('settings-3d-canvas');
  if (c3d && M3D) {
    preview3d = M3D.mount(c3d, { scene: 'crystal3d', autoRotate: true, interactive: true });
  }

  const mathPrev = document.getElementById('settings-math-preview');
  if (mathPrev && MR) {
    mathPrev.innerHTML =
      '<div class="math-eq">A⁺ = V Σ⁺ Uᵀ &nbsp;⇒&nbsp; ' +
      MR.matrixHTML([[1, 2], [4, 8]]) +
      '⁺ = ' +
      MR.fracHTML('1', '85') +
      MR.matrixHTML([[1, 4], [2, 8]]) +
      '</div>';
  }

  /* -------------------- Account, Change Password & Verify Email Section -------------------- */
  function renderAccountPanel() {
    const user = Store.getCurrentUser();
    const badge = document.getElementById('account-status-badge');
    const body = document.getElementById('settings-account-body');
    if (!body) return;

    if (!user) {
      if (badge) {
        badge.className = 'pill pill-amber';
        badge.textContent = 'Chế độ Khách';
      }
      body.innerHTML =
        '<div class="callout callout-info" style="margin-top:0;">' +
        '<div class="callout-title">Bạn chưa đăng nhập tài khoản</div>' +
        'Đăng nhập hoặc tạo tài khoản MathHelp để đồng bộ tiến độ 13 bài học, kết quả chấm bài chính thức từ máy chủ và cài đặt giao diện trên mọi thiết bị.' +
        '</div>' +
        '<div style="display:flex; flex-wrap:wrap; gap:0.6rem; margin-top:0.9rem;">' +
        '<a class="btn btn-primary btn-sm" href="login.html">Đăng nhập</a>' +
        '<a class="btn btn-secondary btn-sm" href="register.html">Đăng ký nhanh</a>' +
        '<a class="btn btn-secondary btn-sm" href="create-account.html">Tạo tài khoản 3 bước</a>' +
        '</div>';
      return;
    }

    const av = Store.getAvatarPreset(user.avatar);
    const roleText =
      user.role === 'admin' ? 'Quản trị viên (máy chủ cấp)' : user.role === 'instructor' ? 'Giảng viên (máy chủ cấp)' : 'Sinh viên';
    if (badge) {
      badge.className = 'pill pill-emerald';
      badge.textContent = 'Đã đồng bộ máy chủ';
    }

    let pickedAvatar = user.avatar;
    const focusSet = new Set(user.focusLessonIds || [9, 10, 11, 13]);

    body.innerHTML =
      '<div class="account-summary-card">' +
      '<div class="account-avatar-xl" style="background:' + av.bg + ';">' + av.icon + '</div>' +
      '<div style="min-width:0; flex:1;">' +
      '<strong style="display:block; font-size:1.1rem;">' + escapeHTML(user.fullName) + '</strong>' +
      '<div style="font-size:0.86rem; color:var(--text-muted);">' + escapeHTML(user.email) + ' · @' + escapeHTML(user.username) + '</div>' +
      '<div style="display:flex; flex-wrap:wrap; gap:0.4rem; margin-top:0.35rem;">' +
      '<span class="pill pill-primary">' + escapeHTML(roleText) + '</span>' +
      (user.emailVerified
        ? '<span class="pill pill-emerald">✓ Email đã xác minh</span>'
        : '<span class="pill pill-amber">Chưa xác minh email</span> <button type="button" id="btn-resend-verify" class="btn btn-secondary btn-sm">Gửi lại email xác minh</button>') +
      '</div>' +
      '</div>' +
      '<button type="button" id="btn-settings-logout" class="btn btn-danger-outline btn-sm">Đăng xuất</button>' +
      '</div>' +

      '<div id="verify-email-feedback" role="status" aria-live="polite" style="margin-bottom:0.85rem;"></div>' +

      '<form id="profile-edit-form" style="margin-bottom:1.4rem;">' +
      '<h3 style="font-size:0.98rem; margin:0 0 0.7rem;">Cập nhật hồ sơ học tập</h3>' +
      '<div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(220px, 1fr)); gap:0.85rem; margin-bottom:0.85rem;">' +
      '<div>' +
      '<label for="prof-name" style="display:block; font-size:0.84rem; font-weight:700; margin-bottom:0.3rem;">Họ tên hiển thị</label>' +
      '<input id="prof-name" class="input" type="text" value="' + escapeHTML(user.fullName) + '" required>' +
      '</div>' +
      '<div>' +
      '<label for="prof-track" style="display:block; font-size:0.84rem; font-weight:700; margin-bottom:0.3rem;">Chế độ hiển thị ghi chú</label>' +
      '<select id="prof-track" class="select">' +
      '<option value="student"' + (user.studyTrack === 'student' ? ' selected' : '') + '>Sinh viên tự học</option>' +
      '<option value="instructor_preview"' + (user.studyTrack === 'instructor_preview' ? ' selected' : '') + '>Ưu tiên xem ghi chú đối chiếu slide</option>' +
      '</select>' +
      '</div>' +
      '</div>' +

      '<div style="margin-bottom:0.85rem;">' +
      '<label for="prof-goal" style="display:block; font-size:0.84rem; font-weight:700; margin-bottom:0.3rem;">Mục tiêu học phần</label>' +
      '<input id="prof-goal" class="input" type="text" value="' + escapeHTML(user.goal || '') + '">' +
      '</div>' +

      '<div style="margin-bottom:0.85rem;">' +
      '<label style="display:block; font-size:0.84rem; font-weight:700; margin-bottom:0.4rem;">Bài trọng tâm ưu tiên ôn tập (focus_lesson_ids)</label>' +
      '<div class="chapter-check-grid">' +
      [
        [9, 'Bài 9 · Phép chiếu'],
        [10, 'Bài 10 · Đối xứng & XĐD'],
        [11, 'Bài 11 · Đồng dạng & SVD'],
        [13, 'Bài 13 · Giả nghịch đảo A⁺']
      ]
        .map(
          ([id, label]) =>
            '<label class="chapter-pick-label"><input type="checkbox" name="prof-focus" value="' +
            id +
            '"' +
            (focusSet.has(id) ? ' checked' : '') +
            '> ' +
            label +
            '</label>'
        )
        .join('') +
      '</div></div>' +

      '<div style="margin-bottom:0.9rem;">' +
      '<label style="display:block; font-size:0.84rem; font-weight:700; margin-bottom:0.4rem;">Chọn biểu tượng Avatar 3D</label>' +
      '<div id="prof-avatar-grid" class="avatar-picker-grid">' +
      Store.AVATAR_PRESETS.map(
        (p) =>
          '<button type="button" class="avatar-choice' + (p.id === pickedAvatar ? ' active' : '') + '" data-prof-av="' + p.id + '">' +
          '<span class="avatar-choice-dot" style="background:' + p.bg + ';">' + p.icon + '</span>' +
          '<span>' + p.label + '</span>' +
          '</button>'
      ).join('') +
      '</div></div>' +

      '<div id="prof-feedback" role="status" aria-live="polite" style="margin-bottom:0.65rem;"></div>' +
      '<button type="submit" class="btn btn-primary btn-sm">Lưu thay đổi hồ sơ</button>' +
      '</form>' +

      '<hr style="border:none; border-top:1px solid var(--border); margin:1.25rem 0;">' +

      '<form id="change-password-form" style="margin-bottom:1.25rem;">' +
      '<h3 style="font-size:0.98rem; margin:0 0 0.7rem;">Đổi mật khẩu tài khoản</h3>' +
      '<div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(210px, 1fr)); gap:0.75rem; margin-bottom:0.75rem;">' +
      '<div><label for="cp-current" style="display:block; font-size:0.84rem; font-weight:700; margin-bottom:0.3rem;">Mật khẩu hiện tại</label>' +
      '<input id="cp-current" class="input" type="password" autocomplete="current-password" required></div>' +
      '<div><label for="cp-new" style="display:block; font-size:0.84rem; font-weight:700; margin-bottom:0.3rem;">Mật khẩu mới (≥ 8 ký tự)</label>' +
      '<input id="cp-new" class="input" type="password" autocomplete="new-password" required></div>' +
      '<div><label for="cp-confirm" style="display:block; font-size:0.84rem; font-weight:700; margin-bottom:0.3rem;">Xác nhận mật khẩu mới</label>' +
      '<input id="cp-confirm" class="input" type="password" autocomplete="new-password" required></div>' +
      '</div>' +
      '<div id="cp-feedback" role="status" aria-live="polite" style="margin-bottom:0.65rem;"></div>' +
      '<button type="submit" class="btn btn-secondary btn-sm">Cập nhật mật khẩu</button>' +
      '</form>' +

      '<hr style="border:none; border-top:1px solid var(--border); margin:1.25rem 0;">' +

      '<details style="font-size:0.86rem;">' +
      '<summary style="cursor:pointer; font-weight:700; color:var(--rose);">Xóa tài khoản &amp; dữ liệu cá nhân</summary>' +
      '<p style="margin:0.5rem 0; color:var(--text-muted);">Thao tác này xóa vĩnh viễn tài khoản, hồ sơ, cài đặt, tiến độ đọc và lịch sử bài tập của bạn trên máy chủ.</p>' +
      '<form id="delete-account-form" style="display:flex; flex-wrap:wrap; gap:0.5rem; align-items:center;">' +
      '<input id="del-pw" class="input" style="max-width:240px;" type="password" placeholder="Nhập mật khẩu để xác nhận" required>' +
      '<button type="submit" class="btn btn-danger-outline btn-sm">Xóa vĩnh viễn tài khoản</button>' +
      '</form>' +
      '<div id="del-feedback" role="status" aria-live="polite" style="margin-top:0.5rem;"></div>' +
      '</details>';

    body.querySelectorAll('[data-prof-av]').forEach((btn) => {
      btn.addEventListener('click', () => {
        pickedAvatar = btn.dataset.profAv;
        body.querySelectorAll('[data-prof-av]').forEach((b) => b.classList.toggle('active', b === btn));
      });
    });

    document.getElementById('btn-resend-verify')?.addEventListener('click', async (e) => {
      const btn = e.currentTarget;
      const vfb = document.getElementById('verify-email-feedback');
      btn.disabled = true;
      try {
        const res = await Api.auth.resendVerification();
        showBox(vfb, 'ok', res.message);
      } catch (err) {
        showBox(vfb, 'err', err.message || 'Không thể gửi email xác minh.');
      } finally {
        btn.disabled = false;
      }
    });

    document.getElementById('profile-edit-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = e.currentTarget.querySelector('button[type="submit"]');
      const pfb = document.getElementById('prof-feedback');
      const focusLessonIds = [];
      body.querySelectorAll('input[name="prof-focus"]:checked').forEach((chk) => {
        focusLessonIds.push(Number(chk.value));
      });
      btn.disabled = true;
      const res = await Store.updateProfile({
        fullName: document.getElementById('prof-name').value.trim(),
        studyTrack: document.getElementById('prof-track').value,
        goal: document.getElementById('prof-goal').value.trim(),
        focusLessonIds: focusLessonIds.length ? focusLessonIds : [9, 10, 11, 13],
        avatar: pickedAvatar
      });
      btn.disabled = false;
      if (!res.ok) {
        showBox(pfb, 'err', res.error);
        return;
      }
      if (FX) FX.toast('Đã lưu hồ sơ lên máy chủ!', 'success');
      renderAccountPanel();
    });

    document.getElementById('change-password-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const cpFb = document.getElementById('cp-feedback');
      const curPw = document.getElementById('cp-current').value;
      const newPw = document.getElementById('cp-new').value;
      const confPw = document.getElementById('cp-confirm').value;
      if (newPw.length < 8) {
        showBox(cpFb, 'err', 'Mật khẩu mới cần tối thiểu 8 ký tự.');
        return;
      }
      if (newPw !== confPw) {
        showBox(cpFb, 'err', 'Mật khẩu xác nhận không khớp.');
        return;
      }
      const btn = e.currentTarget.querySelector('button[type="submit"]');
      btn.disabled = true;
      const res = await Store.changePassword(curPw, newPw);
      btn.disabled = false;
      if (!res.ok) {
        showBox(cpFb, 'err', res.error);
        return;
      }
      showBox(cpFb, 'ok', res.message);
      e.currentTarget.reset();
    });

    document.getElementById('delete-account-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const pw = document.getElementById('del-pw').value;
      const dfb = document.getElementById('del-feedback');
      if (!window.confirm('Bạn chắc chắn muốn xóa vĩnh viễn tài khoản và toàn bộ dữ liệu học tập?')) return;
      const res = await Store.deleteAccount(pw);
      if (!res.ok) {
        showBox(dfb, 'err', res.error);
        return;
      }
      if (FX) FX.toast('Đã xóa tài khoản.', 'info');
      renderAccountPanel();
      renderDataSummary();
    });

    document.getElementById('btn-settings-logout').addEventListener('click', async () => {
      await Store.logoutAccount();
      if (FX) FX.toast('Đã đăng xuất.', 'info');
      renderAccountPanel();
      renderDataSummary();
    });
  }

  /* -------------------- Data Summary, Safe Export & Controlled Local Import -------------------- */
  function renderDataSummary() {
    const box = document.getElementById('settings-data-summary');
    const migrateBox = document.getElementById('legacy-migration-box');
    const sum = Store.getSummary(13, [9, 10, 11, 13], 16);

    if (box) {
      if (sum.authenticated) {
        box.innerHTML =
          '<div class="callout-title">Tóm tắt dữ liệu đồng bộ trên máy chủ</div>' +
          'Tự đánh dấu đã đọc: <strong>' + sum.completed + ' / ' + sum.totalLessons + ' bài</strong> · ' +
          'Luyện tập đã giải đúng (máy chủ chấm): <strong>' + sum.quizSolved + ' / ' + sum.totalQuizzes + ' câu</strong> · ' +
          'Kiểm tra nhanh trong bài: <strong>' + sum.quickCheckSolved + ' / ' + sum.quickCheckTotal + ' câu</strong>' +
          (sum.unverifiedLocalQuizCount
            ? ' · Bản ghi nhập từ local (chưa xác minh): <strong>' + sum.unverifiedLocalQuizCount + '</strong>'
            : '') +
          '.';
      } else {
        box.innerHTML =
          '<div class="callout-title">Chế độ Khách (chưa đồng bộ máy chủ)</div>' +
          'Đăng nhập để sao lưu tiến độ và lịch sử bài tập theo từng tài khoản riêng biệt.';
      }
    }

    if (migrateBox) {
      const legacy = Store.getLegacyLocalPreview();
      if (!legacy) {
        migrateBox.innerHTML = '';
        migrateBox.hidden = true;
        return;
      }
      migrateBox.hidden = false;
      if (!sum.authenticated) {
        migrateBox.innerHTML =
          '<div class="callout callout-warn" style="margin-top:0.9rem;">' +
          '<div class="callout-title">Phát hiện dữ liệu bản Demo cũ trên trình duyệt (mathhelp_demo_state_v1)</div>' +
          'Tìm thấy ' + legacy.lessonCount + ' bài đã đọc và ' + legacy.quizCount + ' kết quả bài tập cục bộ. ' +
          'Vui lòng <a href="login.html" style="font-weight:700;">đăng nhập tài khoản máy chủ</a> để xem trước và chọn nhập dữ liệu có kiểm soát.' +
          '</div>';
        return;
      }

      migrateBox.innerHTML =
        '<div class="callout callout-info" style="margin-top:0.9rem;">' +
        '<div class="callout-title">Nhập dữ liệu từ bản Demo cục bộ cũ (có kiểm soát)</div>' +
        '<p style="margin:0.25rem 0 0.6rem;">Phát hiện gói <code>mathhelp_demo_state_v1</code>: ' +
        '<strong>' + legacy.lessonCount + ' bài đã đánh dấu đọc</strong>, ' +
        '<strong>' + legacy.quizCount + ' kết quả bài tập cục bộ</strong>' +
        (legacy.hasSettings ? ', và <strong>cài đặt giao diện</strong>' : '') +
        '. Hệ thống không nhập mật khẩu hay vai trò cũ; kết quả bài tập cục bộ (nếu chọn) sẽ gắn nhãn <em>chưa xác minh</em> và không cộng thành điểm chính thức.</p>' +
        '<div style="display:grid; gap:0.35rem; margin-bottom:0.7rem; font-size:0.86rem;">' +
        '<label><input type="checkbox" id="imp-opt-settings" checked> Nhập cài đặt giao diện hợp lệ</label>' +
        '<label><input type="checkbox" id="imp-opt-progress" checked> Nhập trạng thái tự đánh dấu đã đọc</label>' +
        '<label><input type="checkbox" id="imp-opt-quiz"> Lưu lịch sử bài tập cũ dưới nhãn <code>local_import_unverified</code></label>' +
        '</div>' +
        '<button type="button" id="btn-run-legacy-import" class="btn btn-primary btn-sm">' +
        (legacy.alreadyImportedForUser ? 'Đã nhập trước đó (kiểm tra lại)' : 'Xác nhận nhập vào tài khoản này') +
        '</button>' +
        '<div id="legacy-import-feedback" role="status" aria-live="polite" style="margin-top:0.6rem;"></div>' +
        '</div>';

      document.getElementById('btn-run-legacy-import')?.addEventListener('click', async (e) => {
        const btn = e.currentTarget;
        const lfb = document.getElementById('legacy-import-feedback');
        btn.disabled = true;
        const res = await Store.importLegacyLocalData({
          importSettings: document.getElementById('imp-opt-settings').checked,
          importReadingProgress: document.getElementById('imp-opt-progress').checked,
          importUnverifiedQuizHistory: document.getElementById('imp-opt-quiz').checked
        });
        btn.disabled = false;
        if (!res.ok) {
          showBox(lfb, 'err', res.error);
          return;
        }
        const msg =
          res.data.message +
          ' (Bài học: ' +
          res.data.lessons_imported +
          ', Bản ghi local chưa xác minh: ' +
          res.data.unverified_quiz_records_imported +
          ').';
        renderDataSummary();
        syncSettingsControls();
        showBox(document.getElementById('legacy-import-feedback'), 'ok', msg);
        showBox(dataFb, 'ok', msg);
      });
    }
  }

  const dataFb = document.getElementById('settings-data-feedback');

  document.getElementById('btn-export-json')?.addEventListener('click', async (e) => {
    const btn = e.currentTarget;
    btn.disabled = true;
    const res = await Store.exportAllData();
    btn.disabled = false;
    if (!res.ok) {
      showBox(dataFb, 'err', res.error);
      return;
    }
    const blob = new Blob([JSON.stringify(res.data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'mathhelp-account-export-' + new Date().toISOString().slice(0, 10) + '.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showBox(dataFb, 'ok', 'Đã xuất tệp sao lưu cá nhân (schema v1.0, không chứa mật khẩu hay dữ liệu người khác).');
    if (FX) FX.toast('Đã xuất tệp sao lưu JSON!', 'success');
  });

  document.getElementById('btn-reset-settings')?.addEventListener('click', async () => {
    const res = await Store.resetSettings();
    syncSettingsControls();
    if (!res.ok) {
      showBox(dataFb, 'err', res.error || 'Không thể khôi phục cài đặt trên máy chủ.');
      return;
    }
    showBox(dataFb, 'ok', 'Đã khôi phục toàn bộ cài đặt giao diện về mặc định.');
    if (FX) FX.toast('Đã khôi phục cài đặt mặc định.', 'info');
  });

  async function handleEmailVerifyParam() {
    const params = new URLSearchParams(window.location.search);
    const token = params.get('verify_token');
    if (!token || !Api) return;
    try {
      const res = await Api.auth.verifyEmail(token);
      await Store.hydrate();
      renderAccountPanel();
      const vfb = document.getElementById('verify-email-feedback');
      showBox(vfb, 'ok', res.message || 'Đã xác minh địa chỉ email thành công.');
      if (FX) FX.toast('Đã xác minh email!', 'success');
    } catch (err) {
      const vfb = document.getElementById('verify-email-feedback');
      showBox(vfb, 'err', err.message || 'Liên kết xác minh email không hợp lệ hoặc đã hết hạn.');
    }
  }

  syncSettingsControls();
  Store.ready.then(async () => {
    syncSettingsControls();
    renderAccountPanel();
    renderDataSummary();
    await handleEmailVerifyParam();
    followSectionLink();
  });
})();
