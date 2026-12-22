/* ==========================================================================
   MathHelp — Synchronized Account, Progress & Settings State Store
   - Keeps synchronous local UI settings cache (60fps canvas / zero-flash theme)
   - Uses real server API (/api/v1) for auth, profile, progress, quiz grading,
     settings sync, export, and controlled legacy localStorage migration.
   - NEVER trusts localStorage role/user_id/passwordHash for server identity.
   - NEVER leaks data between accounts when logging out or switching users.
   ========================================================================== */
(function (global) {
  'use strict';

  const UI_PREFS_KEY = 'mathhelp_ui_prefs_v2';
  const LEGACY_STORAGE_KEY = 'mathhelp_demo_state_v1';
  const LEGACY_IMPORTED_MARKER = 'mathhelp_legacy_imported_ops_v1';

  const DEFAULT_SETTINGS = {
    theme: 'light',
    accent: 'coral',
    animations: true,
    motion3d: true,
    tiltHover: true,
    particles: true,
    rotationSpeed: 1.0,
    fontScale: 'md',
    readingWidth: 'standard',
    showSlideNotes: true
  };

  const AVATAR_PRESETS = [
    { id: 'coral-stack', label: 'Khối San Hô', icon: '◈', bg: 'linear-gradient(135deg, #e2705a, #c9523c)' },
    { id: 'cyan-prism', label: 'Lăng kính Cyan', icon: '◇', bg: 'linear-gradient(135deg, #0e7490, #0f766e)' },
    { id: 'ink-matrix', label: 'Ma trận Than', icon: '▦', bg: 'linear-gradient(135deg, #434247, #1f2024)' },
    { id: 'emerald-vec', label: 'Vector Lục bảo', icon: '↗', bg: 'linear-gradient(135deg, #059669, #166534)' },
    { id: 'amber-sigma', label: 'Kỳ dị Σ', icon: 'Σ', bg: 'linear-gradient(135deg, #d97706, #9a4a12)' },
    { id: 'violet-lambda', label: 'Trị riêng λ', icon: 'λ', bg: 'linear-gradient(135deg, #6d28d9, #4c1d95)' }
  ];

  function getApi() {
    return global.MathHelpAPI || null;
  }

  function normalizeSettings(raw) {
    const src = raw && typeof raw === 'object' ? raw : {};
    const validThemes = ['light', 'dark', 'system'];
    const validAccents = ['coral', 'blue', 'cyan', 'violet', 'emerald'];
    const validFonts = ['sm', 'md', 'lg'];
    const validWidths = ['compact', 'standard', 'wide'];
    const rot = Number(src.rotationSpeed !== undefined ? src.rotationSpeed : src.rotation_speed);
    return {
      theme: validThemes.includes(src.theme) ? src.theme : DEFAULT_SETTINGS.theme,
      accent: validAccents.includes(src.accent) ? src.accent : DEFAULT_SETTINGS.accent,
      animations: typeof src.animations === 'boolean' ? src.animations : DEFAULT_SETTINGS.animations,
      motion3d: typeof src.motion3d === 'boolean' ? src.motion3d : DEFAULT_SETTINGS.motion3d,
      tiltHover:
        typeof src.tiltHover === 'boolean'
          ? src.tiltHover
          : typeof src.tilt_hover === 'boolean'
          ? src.tilt_hover
          : DEFAULT_SETTINGS.tiltHover,
      particles: typeof src.particles === 'boolean' ? src.particles : DEFAULT_SETTINGS.particles,
      rotationSpeed: Number.isFinite(rot) ? Math.max(0.2, Math.min(2.4, Number(rot.toFixed(2)))) : DEFAULT_SETTINGS.rotationSpeed,
      fontScale: validFonts.includes(src.fontScale || src.font_scale)
        ? (src.fontScale || src.font_scale)
        : DEFAULT_SETTINGS.fontScale,
      readingWidth: validWidths.includes(src.readingWidth || src.reading_width)
        ? (src.readingWidth || src.reading_width)
        : DEFAULT_SETTINGS.readingWidth,
      showSlideNotes:
        typeof src.showSlideNotes === 'boolean'
          ? src.showSlideNotes
          : typeof src.show_slide_notes === 'boolean'
          ? src.show_slide_notes
          : DEFAULT_SETTINGS.showSlideNotes
    };
  }

  function toServerSettingsPatch(patch) {
    const out = {};
    if (patch.theme !== undefined) out.theme = patch.theme;
    if (patch.accent !== undefined) out.accent = patch.accent;
    if (patch.animations !== undefined) out.animations = patch.animations;
    if (patch.motion3d !== undefined) out.motion3d = patch.motion3d;
    if (patch.tiltHover !== undefined) out.tilt_hover = patch.tiltHover;
    if (patch.tilt_hover !== undefined) out.tilt_hover = patch.tilt_hover;
    if (patch.particles !== undefined) out.particles = patch.particles;
    if (patch.rotationSpeed !== undefined) out.rotation_speed = Number(patch.rotationSpeed);
    if (patch.rotation_speed !== undefined) out.rotation_speed = Number(patch.rotation_speed);
    if (patch.fontScale !== undefined) out.font_scale = patch.fontScale;
    if (patch.font_scale !== undefined) out.font_scale = patch.font_scale;
    if (patch.readingWidth !== undefined) out.reading_width = patch.readingWidth;
    if (patch.reading_width !== undefined) out.reading_width = patch.reading_width;
    if (patch.showSlideNotes !== undefined) out.show_slide_notes = patch.showSlideNotes;
    if (patch.show_slide_notes !== undefined) out.show_slide_notes = patch.show_slide_notes;
    return out;
  }

  function readLocalUiPrefs() {
    try {
      const raw = global.localStorage.getItem(UI_PREFS_KEY);
      if (raw) return normalizeSettings(JSON.parse(raw));
    } catch (e) {}
    return Object.assign({}, DEFAULT_SETTINGS);
  }

  function writeLocalUiPrefs(settingsObj) {
    try {
      global.localStorage.setItem(UI_PREFS_KEY, JSON.stringify(normalizeSettings(settingsObj)));
    } catch (e) {}
  }

  function mapServerUser(u) {
    if (!u) return null;
    const p = u.profile || {};
    return {
      id: u.id,
      email: u.email,
      username: u.username,
      role: u.role, // Server-authoritative role ('student' | 'instructor' | 'admin')
      status: u.status,
      emailVerified: Boolean(u.email_verified),
      emailVerifiedAt: u.email_verified_at || null,
      createdAt: u.created_at,
      fullName: p.full_name || u.username,
      avatar: p.avatar || 'coral-stack',
      goal: p.goal || 'Ôn tập chuyên sâu Bài 9, 10, 11, 13',
      focusLessonIds: Array.isArray(p.focus_lesson_ids) ? p.focus_lesson_ids.slice() : [9, 10, 11, 13],
      studyTrack: p.study_track || 'student',
      onboardingCompleted: Boolean(p.onboarding_completed)
    };
  }

  // Runtime in-memory state — strictly reset when user logs out or session expires
  const runtime = {
    hydrated: false,
    serverOnline: true,
    user: null,
    settings: readLocalUiPrefs(),
    lastLessonId: 9,
    lessonStatus: {},
    lessonVersions: {},
    dashboard: null,
    practiceSummary: null
  };

  function clearAccountMemoryState() {
    runtime.user = null;
    runtime.lastLessonId = 9;
    runtime.lessonStatus = {};
    runtime.lessonVersions = {};
    runtime.dashboard = null;
    runtime.practiceSummary = null;
    // Revert to default guest display preferences (or neutral local prefs) to avoid leaking User A settings
    runtime.settings = readLocalUiPrefs();
  }

  function emitChange() {
    try {
      global.dispatchEvent(new CustomEvent('mathhelp:statechange', { detail: getState() }));
    } catch (e) {}
  }

  function applyDashboardPayload(dash) {
    if (!dash) return;
    runtime.dashboard = dash;
    runtime.lastLessonId = Number(dash.last_lesson_id) || 9;
    runtime.lessonStatus = Object.assign({}, dash.lesson_statuses || {});
  }

  async function hydrate() {
    const api = getApi();
    if (!api) {
      runtime.hydrated = true;
      runtime.serverOnline = false;
      emitChange();
      return getState();
    }

    // Avoid expected 401 console noise when visiting cold as Guest without a session cookie pair
    if (!api.getCsrfToken()) {
      runtime.serverOnline = true;
      clearAccountMemoryState();
      runtime.hydrated = true;
      emitChange();
      return getState();
    }

    try {
      const sessionData = await api.auth.me();
      runtime.serverOnline = true;
      runtime.user = mapServerUser(sessionData.user);
      if (sessionData.user && sessionData.user.settings) {
        runtime.settings = normalizeSettings(sessionData.user.settings);
        writeLocalUiPrefs(runtime.settings);
      }
      const [dash, psum, prog] = await Promise.all([
        api.me.getDashboard(),
        api.me.getPracticeSummary(),
        api.me.getProgress()
      ]);
      applyDashboardPayload(dash);
      runtime.practiceSummary = psum;
      runtime.lessonVersions = {};
      (prog.items || []).forEach((row) => {
        runtime.lessonVersions[String(row.lesson_id)] = row.version;
      });
    } catch (err) {
      if (err && err.network) {
        runtime.serverOnline = false;
        clearAccountMemoryState();
      } else {
        // 401 guest mode — server is online, user is unauthenticated
        runtime.serverOnline = true;
        clearAccountMemoryState();
      }
    } finally {
      runtime.hydrated = true;
      emitChange();
    }
    return getState();
  }

  async function refreshDashboard() {
    const api = getApi();
    if (!api || !runtime.user) return null;
    const [dash, psum, prog] = await Promise.all([
      api.me.getDashboard(),
      api.me.getPracticeSummary(),
      api.me.getProgress()
    ]);
    applyDashboardPayload(dash);
    runtime.practiceSummary = psum;
    runtime.lessonVersions = {};
    (prog.items || []).forEach((row) => {
      runtime.lessonVersions[String(row.lesson_id)] = row.version;
    });
    emitChange();
    return dash;
  }

  /* ==================== SYNCHRONOUS READERS ==================== */
  function getAvatarPreset(id) {
    return AVATAR_PRESETS.find((p) => p.id === id) || AVATAR_PRESETS[0];
  }

  function getRoleLabel(role, user) {
    if (user && user.fullName) {
      if (user.role === 'admin') return user.fullName + ' (Quản trị viên)';
      if (user.role === 'instructor') return user.fullName + ' (Giảng viên)';
      return user.fullName;
    }
    if (role === 'admin') return 'Quản trị viên';
    if (role === 'instructor') return 'Giảng viên';
    if (role === 'student') return 'Sinh viên';
    return 'Khách tham quan';
  }

  function getCurrentUser() {
    return runtime.user ? Object.assign({}, runtime.user) : null;
  }

  function getSettings() {
    return Object.assign({}, runtime.settings);
  }

  function getLessonStatus(lessonId) {
    return runtime.lessonStatus[String(lessonId)] || 'not_started';
  }

  function getState() {
    const role = runtime.user ? runtime.user.role : 'guest';
    const quizResults = {};
    if (runtime.practiceSummary && runtime.practiceSummary.by_question) {
      Object.keys(runtime.practiceSummary.by_question).forEach((qid) => {
        const st = runtime.practiceSummary.by_question[qid];
        quizResults[qid] = {
          correct: Boolean(st.verified_correct),
          attempts: Number(st.verified_attempts) || 0,
          hasUnverifiedLocal: Boolean(st.has_unverified_local),
          updatedAt: st.last_attempt_at
        };
      });
    }
    return {
      hydrated: runtime.hydrated,
      serverOnline: runtime.serverOnline,
      role,
      user: getCurrentUser(),
      currentUserId: runtime.user ? runtime.user.id : null,
      lastLessonId: runtime.lastLessonId,
      lessonStatus: Object.assign({}, runtime.lessonStatus),
      quizResults,
      settings: getSettings(),
      dashboard: runtime.dashboard,
      practiceSummary: runtime.practiceSummary
    };
  }

  function getSummary(totalLessons, coreIds, totalQuizzes) {
    const dash = runtime.dashboard;
    const user = runtime.user;
    if (dash && user) {
      return {
        authenticated: true,
        serverOnline: runtime.serverOnline,
        role: user.role,
        roleLabel: getRoleLabel(user.role, user),
        user: getCurrentUser(),
        completed: dash.reading_completed,
        inProgress: dash.reading_in_progress,
        totalLessons: dash.total_lessons,
        pct: dash.reading_pct,
        coreCompleted: dash.core_reading_completed,
        coreTotal: dash.core_total,
        quizSolved: dash.practice_verified_solved,
        totalQuizzes: dash.practice_total,
        quickCheckSolved: dash.quick_check_verified_solved,
        quickCheckTotal: dash.quick_check_total,
        unverifiedLocalQuizCount: dash.unverified_local_quiz_count || 0,
        lastLessonId: dash.last_lesson_id || 9
      };
    }

    const totalL = totalLessons || 13;
    const totalQ = totalQuizzes || 16;
    return {
      authenticated: false,
      serverOnline: runtime.serverOnline,
      role: 'guest',
      roleLabel: 'Khách tham quan',
      user: null,
      completed: 0,
      inProgress: 0,
      totalLessons: totalL,
      pct: 0,
      coreCompleted: 0,
      coreTotal: (coreIds || [9, 10, 11, 13]).length,
      quizSolved: 0,
      totalQuizzes: totalQ,
      quickCheckSolved: 0,
      quickCheckTotal: 13,
      unverifiedLocalQuizCount: 0,
      lastLessonId: runtime.lastLessonId || 9
    };
  }

  /* ==================== ASYNC SERVER OPERATIONS ==================== */
  async function registerAccount(payload) {
    const api = getApi();
    try {
      const res = await api.auth.register({
        full_name: String(payload.fullName || '').trim(),
        email: String(payload.email || '').trim().toLowerCase(),
        password: String(payload.password || ''),
        username: payload.username || null,
        avatar: payload.avatar || 'coral-stack',
        goal: payload.goal || 'Ôn tập chuyên sâu Bài 9, 10, 11, 13',
        focus_lesson_ids: Array.isArray(payload.focusLessonIds)
          ? payload.focusLessonIds
          : Array.isArray(payload.focusChapters)
          ? payload.focusChapters
          : [9, 10, 11, 13],
        study_track: payload.studyTrack === 'instructor_preview' ? 'instructor_preview' : 'student',
        onboarding_completed: Boolean(payload.onboardingCompleted),
        initial_settings: payload.initialSettings || null
      });
      runtime.serverOnline = true;
      runtime.user = mapServerUser(res.user);
      if (res.user && res.user.settings) {
        runtime.settings = normalizeSettings(res.user.settings);
        writeLocalUiPrefs(runtime.settings);
      }
      await refreshDashboard();
      return {
        ok: true,
        user: getCurrentUser(),
        emailVerificationSent: res.email_verification_sent,
        message: res.message
      };
    } catch (err) {
      return { ok: false, error: err.message || 'Đăng ký thất bại.', status: err.status || 0, code: err.code };
    }
  }

  async function loginAccount(identifier, password) {
    const api = getApi();
    try {
      const res = await api.auth.login({
        identifier: String(identifier || '').trim(),
        password: String(password || '')
      });
      runtime.serverOnline = true;
      runtime.user = mapServerUser(res.user);
      if (res.user && res.user.settings) {
        runtime.settings = normalizeSettings(res.user.settings);
        writeLocalUiPrefs(runtime.settings);
      }
      await refreshDashboard();
      return { ok: true, user: getCurrentUser(), message: res.message };
    } catch (err) {
      return { ok: false, error: err.message || 'Đăng nhập thất bại.', status: err.status || 0, code: err.code };
    }
  }

  async function logoutAccount() {
    const api = getApi();
    try {
      if (api && runtime.user) {
        await api.auth.logout();
      }
    } catch (err) {
      // Even if session already expired on server, clear local memory state cleanly
    }
    writeLocalUiPrefs(DEFAULT_SETTINGS);
    clearAccountMemoryState();
    emitChange();
    return { ok: true };
  }

  async function updateProfile(patch) {
    const api = getApi();
    if (!runtime.user) return { ok: false, error: 'Bạn cần đăng nhập để cập nhật hồ sơ.' };
    try {
      const body = {};
      if (patch.fullName !== undefined) body.full_name = String(patch.fullName).trim();
      if (patch.avatar !== undefined) body.avatar = patch.avatar;
      if (patch.goal !== undefined) body.goal = String(patch.goal).trim();
      if (patch.focusLessonIds !== undefined) body.focus_lesson_ids = patch.focusLessonIds;
      if (patch.studyTrack !== undefined) body.study_track = patch.studyTrack;
      if (patch.onboardingCompleted !== undefined) body.onboarding_completed = Boolean(patch.onboardingCompleted);

      const updated = await api.me.updateProfile(body);
      runtime.user.fullName = updated.full_name;
      runtime.user.avatar = updated.avatar;
      runtime.user.goal = updated.goal;
      runtime.user.focusLessonIds = updated.focus_lesson_ids;
      runtime.user.studyTrack = updated.study_track;
      runtime.user.onboardingCompleted = updated.onboarding_completed;
      emitChange();
      return { ok: true, user: getCurrentUser() };
    } catch (err) {
      return { ok: false, error: err.message || 'Cập nhật hồ sơ thất bại.', status: err.status || 0 };
    }
  }

  async function changePassword(currentPassword, newPassword) {
    const api = getApi();
    if (!runtime.user) return { ok: false, error: 'Bạn chưa đăng nhập.' };
    try {
      const res = await api.me.changePassword(currentPassword, newPassword);
      return { ok: true, message: res.message };
    } catch (err) {
      return { ok: false, error: err.message || 'Đổi mật khẩu thất bại.', status: err.status || 0 };
    }
  }

  async function updateSettings(patch) {
    const next = normalizeSettings(Object.assign({}, runtime.settings, patch));
    const prev = Object.assign({}, runtime.settings);
    runtime.settings = next;
    writeLocalUiPrefs(next);
    emitChange();

    const api = getApi();
    if (!api || !runtime.user) {
      return { ok: true, persistedToServer: false, settings: getSettings() };
    }
    try {
      const saved = await api.me.updateSettings(toServerSettingsPatch(patch));
      runtime.settings = normalizeSettings(saved);
      writeLocalUiPrefs(runtime.settings);
      emitChange();
      return { ok: true, persistedToServer: true, settings: getSettings() };
    } catch (err) {
      // Revert optimistic update on server failure so we never misrepresent synced state
      runtime.settings = prev;
      writeLocalUiPrefs(prev);
      emitChange();
      return {
        ok: false,
        persistedToServer: false,
        error: err.message || 'Không thể lưu cài đặt lên máy chủ.',
        status: err.status || 0
      };
    }
  }

  async function resetSettings() {
    return updateSettings(Object.assign({}, DEFAULT_SETTINGS));
  }

  async function setLessonStatus(lessonId, status, stepIndex) {
    const api = getApi();
    if (!runtime.user) {
      return { ok: false, error: 'Đăng nhập tài khoản để lưu tiến độ lên máy chủ.' };
    }
    try {
      const payload = {
        reading_status: status,
        expected_version: runtime.lessonVersions[String(lessonId)] || null
      };
      if (typeof stepIndex === 'number') payload.last_step_index = stepIndex;
      const saved = await api.me.updateProgress(lessonId, payload);
      runtime.lessonStatus[String(lessonId)] = saved.reading_status;
      runtime.lessonVersions[String(lessonId)] = saved.version;
      runtime.lastLessonId = Number(lessonId);
      await refreshDashboard();
      return { ok: true, progress: saved };
    } catch (err) {
      // On 409 conflict, refresh latest server state and inform user
      if (err && err.status === 409) {
        await refreshDashboard();
      }
      return { ok: false, error: err.message || 'Không thể lưu tiến độ bài học.', status: err.status || 0 };
    }
  }

  async function touchLesson(lessonId, stepIndex) {
    runtime.lastLessonId = Number(lessonId);
    const api = getApi();
    if (!api || !runtime.user) return { ok: true, persisted: false };
    try {
      const saved = await api.me.updateProgress(lessonId, {
        touch_only: true,
        last_step_index: typeof stepIndex === 'number' ? stepIndex : 0
      });
      runtime.lessonStatus[String(lessonId)] = saved.reading_status;
      runtime.lessonVersions[String(lessonId)] = saved.version;
      if (runtime.dashboard) {
        runtime.dashboard.last_lesson_id = Number(lessonId);
        runtime.dashboard.lesson_statuses[String(lessonId)] = saved.reading_status;
      }
      emitChange();
      return { ok: true, persisted: true, progress: saved };
    } catch (err) {
      return { ok: false, persisted: false, error: err.message };
    }
  }

  async function submitQuestionAttempt(questionId, payload) {
    const api = getApi();
    try {
      const res = await api.practice.submitAttempt(questionId, payload);
      if (runtime.user && res.persisted) {
        await refreshDashboard();
      }
      return { ok: true, data: res };
    } catch (err) {
      return { ok: false, error: err.message || 'Không thể chấm bài trên máy chủ.', status: err.status || 0 };
    }
  }

  /* ==================== CONTROLLED LEGACY LOCAL MIGRATION & EXPORT ==================== */
  function getLegacyLocalPreview() {
    try {
      const raw = global.localStorage.getItem(LEGACY_STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return null;

      const lessons = parsed.lessonStatus && typeof parsed.lessonStatus === 'object'
        ? Object.entries(parsed.lessonStatus).filter(([, v]) => v === 'in_progress' || v === 'completed')
        : [];
      const quizzes = parsed.quizResults && typeof parsed.quizResults === 'object'
        ? Object.entries(parsed.quizResults)
        : [];
      const hasSettings = Boolean(parsed.settings && typeof parsed.settings === 'object');
      const accounts = Array.isArray(parsed.accounts) ? parsed.accounts : [];
      let focusLegacy = null;
      if (parsed.currentUserId && accounts.length) {
        const acc = accounts.find((a) => a.id === parsed.currentUserId);
        if (acc && Array.isArray(acc.focusChapters)) focusLegacy = acc.focusChapters;
      }

      if (!lessons.length && !quizzes.length && !hasSettings) return null;

      let importedOps = {};
      try {
        importedOps = JSON.parse(global.localStorage.getItem(LEGACY_IMPORTED_MARKER) || '{}');
      } catch (e) {}

      return {
        storageKey: LEGACY_STORAGE_KEY,
        hasSettings,
        lessonCount: lessons.length,
        quizCount: quizzes.length,
        lastLessonId: Number(parsed.lastLessonId) || 9,
        rawSettings: parsed.settings || null,
        rawLessonStatus: parsed.lessonStatus || null,
        rawQuizResults: parsed.quizResults || null,
        focusChaptersLegacy: focusLegacy,
        alreadyImportedForUser: Boolean(runtime.user && importedOps[runtime.user.id])
      };
    } catch (e) {
      return null;
    }
  }

  async function importLegacyLocalData(options) {
    const api = getApi();
    if (!runtime.user) return { ok: false, error: 'Bạn cần đăng nhập để nhập dữ liệu cục bộ.' };
    const preview = getLegacyLocalPreview();
    if (!preview) return { ok: false, error: 'Không tìm thấy dữ liệu demo cũ trên trình duyệt.' };

    const opts = options || {};
    const opId = opts.operationId || ('legacy-v1-' + runtime.user.id);
    try {
      const res = await api.me.importLocal({
        operation_id: opId,
        import_settings: opts.importSettings !== false,
        import_reading_progress: opts.importReadingProgress !== false,
        import_unverified_quiz_history: Boolean(opts.importUnverifiedQuizHistory),
        settings: preview.rawSettings,
        lesson_status: preview.rawLessonStatus,
        last_lesson_id: preview.lastLessonId,
        focus_chapters_legacy: preview.focusChaptersLegacy,
        quiz_results: preview.rawQuizResults
      });

      // Mark imported ONLY AFTER server confirms; do NOT delete original localStorage backup
      try {
        const markers = JSON.parse(global.localStorage.getItem(LEGACY_IMPORTED_MARKER) || '{}');
        markers[runtime.user.id] = { operationId: opId, importedAt: new Date().toISOString() };
        global.localStorage.setItem(LEGACY_IMPORTED_MARKER, JSON.stringify(markers));
      } catch (e) {}

      await hydrate();
      return { ok: true, data: res };
    } catch (err) {
      return { ok: false, error: err.message || 'Nhập dữ liệu cục bộ thất bại.', status: err.status || 0 };
    }
  }

  async function exportAllData() {
    const api = getApi();
    if (!runtime.user) {
      return { ok: false, error: 'Vui lòng đăng nhập để xuất dữ liệu tài khoản của riêng bạn.' };
    }
    try {
      const data = await api.me.exportData();
      return { ok: true, data };
    } catch (err) {
      return { ok: false, error: err.message || 'Không thể xuất dữ liệu từ máy chủ.' };
    }
  }

  async function deleteAccount(currentPassword) {
    const api = getApi();
    if (!runtime.user) return { ok: false, error: 'Bạn chưa đăng nhập.' };
    try {
      const res = await api.me.deleteAccount(currentPassword);
      writeLocalUiPrefs(DEFAULT_SETTINGS);
      clearAccountMemoryState();
      emitChange();
      return { ok: true, message: res.message };
    } catch (err) {
      return { ok: false, error: err.message || 'Không thể xóa tài khoản.' };
    }
  }

  global.addEventListener('mathhelp:auth-expired', () => {
    if (runtime.user) {
      clearAccountMemoryState();
      emitChange();
    }
  });

  const ready = hydrate();

  global.MathHelpStorage = {
    UI_PREFS_KEY,
    LEGACY_STORAGE_KEY,
    DEFAULT_SETTINGS,
    AVATAR_PRESETS,
    ready,
    hydrate,
    refreshDashboard,
    getState,
    getCurrentUser,
    getSettings,
    getLessonStatus,
    getSummary,
    getAvatarPreset,
    getRoleLabel,
    registerAccount,
    loginAccount,
    logoutAccount,
    updateProfile,
    changePassword,
    updateSettings,
    resetSettings,
    setLessonStatus,
    touchLesson,
    submitQuestionAttempt,
    getLegacyLocalPreview,
    importLegacyLocalData,
    exportAllData,
    deleteAccount
  };
})(window);
