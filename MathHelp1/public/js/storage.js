/* ==========================================================================
   MathHelp — Lớp dữ liệu phía trình duyệt.
   Giữ tên MathHelpStorage như bản gốc, nhưng dữ liệu tài khoản nay nằm ở máy chủ:
     - Hàm ĐỌC (get...) đồng bộ, lấy từ cache trong bộ nhớ.
     - Hàm GHI trả Promise {ok, ...}; cache chỉ đổi sau khi máy chủ xác nhận đã lưu.
     - Riêng cài đặt giao diện được áp dụng ngay lên màn hình rồi mới lưu.
   localStorage chỉ còn giữ tùy chọn hiển thị của KHÁCH, gợi ý chủ đề để trang không bị nháy màu,
   và chỗ đang đọc dở trong bài học gần nhất.
   ========================================================================== */
(function (global) {
  'use strict';

  const Api = global.MathHelpApi;
  const LEGACY_KEY = 'mathhelp_demo_state_v1';     // bản demo cũ: chỉ đọc khi người dùng yêu cầu, không tự xóa
  const GUEST_KEY = 'mathhelp_guest_prefs_v2';
  const THEME_HINT_KEY = 'mathhelp_theme_hint_v2';
  const PLACE_KEY = 'mathhelp_reading_place_v1';
  const SETTINGS_DELAY_MS = 350;
  const TOTAL_QUIZZES = 107;
  const GUEST_LESSON_ID = 28;                      // bài duy nhất tài khoản khách được đọc (khớp server/constants.js và app.css)
  const GUEST_URL = 'app.html#/lesson/' + GUEST_LESSON_ID;

  const DEFAULT_SETTINGS = {
    theme: 'light',            // 'light' | 'dark' | 'system'
    accent: 'coral',           // 'coral' | 'blue' | 'cyan' | 'violet' | 'emerald'
    animations: true,          // UI scroll/micro animations
    motion3d: true,            // Auto-rotate 3D mathematical models
    tiltHover: true,           // 3D pointer tilt effect on cards
    particles: true,           // Ambient geometric lattice in hero/auth
    rotationSpeed: 1.0,        // 0.4 .. 2.2 (thanh trượt)
    fontScale: 'md',           // 'sm' | 'md' | 'lg'
    readingWidth: 'standard',  // 'compact' | 'standard' | 'wide'
    showSlideNotes: true       // Display slide verification callouts
  };

  const AVATAR_PRESETS = [
    { id: 'coral-stack', label: 'San hô Algo', bg: 'linear-gradient(135deg, #e2705a, #c9523c)', icon: '◈' },
    { id: 'cyan-prism', label: 'Lăng kính Cyan', bg: 'linear-gradient(135deg, #0e7490, #2563eb)', icon: '✦' },
    { id: 'ink-matrix', label: 'Mực than', bg: 'linear-gradient(135deg, #2a2b2f, #4b4d55)', icon: '⊞' },
    { id: 'emerald-vec', label: 'Vector Lục bảo', bg: 'linear-gradient(135deg, #059669, #0d9488)', icon: '↗' },
    { id: 'amber-sigma', label: 'Kỳ dị Hổ phách', bg: 'linear-gradient(135deg, #d97706, #b45309)', icon: 'Σ' },
    { id: 'violet-lambda', label: 'Trị riêng Tím', bg: 'linear-gradient(135deg, #6d28d9, #9333ea)', icon: 'λ' }
  ];

  function normalizeSettings(raw) {
    const s = Object.assign({}, DEFAULT_SETTINGS, raw && typeof raw === 'object' ? raw : {});
    if (!['light', 'dark', 'system'].includes(s.theme)) s.theme = 'light';
    if (!['coral', 'blue', 'cyan', 'violet', 'emerald'].includes(s.accent)) s.accent = 'coral';
    if (!['sm', 'md', 'lg'].includes(s.fontScale)) s.fontScale = 'md';
    if (!['compact', 'standard', 'wide'].includes(s.readingWidth)) s.readingWidth = 'standard';
    s.animations = Boolean(s.animations);
    s.motion3d = Boolean(s.motion3d);
    s.tiltHover = Boolean(s.tiltHover);
    s.particles = Boolean(s.particles);
    s.showSlideNotes = Boolean(s.showSlideNotes);
    const spd = Number(s.rotationSpeed);
    s.rotationSpeed = Number.isFinite(spd) ? Math.max(0.2, Math.min(2.4, spd)) : 1.0;
    return s;
  }

  /* -------------------- localStorage an toàn -------------------- */
  function readLocal(key) {
    try {
      return JSON.parse(global.localStorage.getItem(key)) || null;
    } catch (e) {
      return null;
    }
  }

  function writeLocal(key, value) {
    try {
      if (value === null) global.localStorage.removeItem(key);
      else global.localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      return false; // trình duyệt chặn lưu trữ
    }
  }

  /* -------------------- Cache trong bộ nhớ -------------------- */
  function emptyProgress() {
    return { lastLessonId: 9, lessonStatus: {}, quizResults: {} };
  }

  const guest = readLocal(GUEST_KEY) || {};
  const state = {
    status: 'loading',         // 'loading' | 'ready' | 'offline'
    user: null,
    progress: emptyProgress(),
    feedbackNotes: [],
    settings: normalizeSettings(readLocal(THEME_HINT_KEY) || guest.settings)
  };

  function emitChange(kind) {
    global.dispatchEvent(new CustomEvent('mathhelp:statechange', { detail: { kind } }));
  }

  const channel = typeof BroadcastChannel === 'function' ? new BroadcastChannel('mathhelp-session') : null;
  // Tab khác vừa đăng nhập/đăng xuất: nạp lại để không hiển thị dữ liệu của người trước.
  if (channel) channel.onmessage = () => { reload(); };
  function announceSessionChange() {
    if (channel) channel.postMessage('changed');
  }

  /** Tùy chọn hiển thị giữ trên trình duyệt này: dùng khi chưa đăng nhập hoặc đang ở tài khoản khách. */
  const localSettings = () => normalizeSettings((readLocal(GUEST_KEY) || {}).settings);

  function clearPersonalData() {
    dropPendingSettings();
    state.user = null;
    state.progress = emptyProgress();
    state.feedbackNotes = [];
    writeLocal(THEME_HINT_KEY, null);
    state.settings = localSettings();
  }

  function rememberThemeHint() {
    if (canSave()) writeLocal(THEME_HINT_KEY, { theme: state.settings.theme, accent: state.settings.accent });
  }

  /* -------------------- Tải phiên và dữ liệu ban đầu -------------------- */
  let loadCounter = 0;

  async function load() {
    const ticket = ++loadCounter;
    const isStale = () => ticket !== loadCounter; // đã có lần tải mới hơn
    const session = await Api.loadSession();
    if (isStale()) return;
    if (!session.ok) {
      state.status = 'offline';
      emitChange('session');
      return;
    }
    const user = session.data.user;
    if (!user) {
      clearPersonalData();
      state.status = 'ready';
      emitChange('session');
      return;
    }
    const [settings, progress] = await Promise.all([
      Api.request('GET', '/me/settings', undefined, user.id),
      Api.request('GET', '/me/progress', undefined, user.id)
    ]);
    if (isStale()) return;
    if (!settings.ok || !progress.ok) {
      clearPersonalData();
      state.status = 'offline';
      emitChange('session');
      return;
    }
    if (!state.user || state.user.id !== user.id) clearPersonalData();
    state.user = user;
    state.settings = isGuestAccount() ? localSettings() : Object.assign(normalizeSettings(settings.data.settings), pendingPatch);
    state.progress = progress.data;
    state.status = 'ready';
    rememberThemeHint();
    emitChange('session');
  }

  function reload() {
    state.status = 'loading';
    return load();
  }

  Api.onSessionLost(() => {
    clearPersonalData(); // giấu dữ liệu cá nhân ngay, rồi nạp lại theo phiên hiện tại
    emitChange('session-lost');
    reload();
  });

  /* -------------------- Ghi tuần tự -------------------- */
  // Các thao tác ghi nối đuôi nhau, nên phản hồi cũ không thể đến sau và đè lên phản hồi mới.
  let writeQueue = Promise.resolve();

  function write(method, path, body, options) {
    const userId = state.user ? state.user.id : null;
    const run = async () => {
      if ((state.user ? state.user.id : null) !== userId) {
        return { ok: false, code: 'SESSION_EXPIRED', error: 'Tài khoản đã thay đổi trước khi lưu xong.', fields: {} };
      }
      return Api.request(method, path, body, userId, options);
    };
    const result = writeQueue.then(run);
    writeQueue = result.catch(() => {});
    return result;
  }

  function needAccount() {
    return Promise.resolve({
      ok: false, code: 'GUEST', error: 'Bạn chưa đăng nhập. Hãy đăng nhập để tiếp tục.', fields: {}
    });
  }

  function applyProgress(progress, kind) {
    state.progress = progress;
    emitChange(kind);
  }

  /* -------------------- Vai trò hiển thị -------------------- */
  function getRole() {
    return canSave() ? state.user.viewMode : 'guest';
  }

  function getRoleLabel(role) {
    if (role === 'guest') return 'Khách tham quan';
    if (role === 'instructor') return 'Giảng viên (Xem trước)';
    return 'Sinh viên';
  }

  /** Đang dùng tài khoản khách chung: vào học được nhưng chỉ đọc một bài và không lưu gì. */
  function isGuestAccount() {
    return Boolean(state.user && state.user.isGuest);
  }

  /** Đã đăng nhập, kể cả bằng tài khoản khách. */
  function canStudy() {
    return Boolean(state.user);
  }

  function canSave() {
    return canStudy() && !isGuestAccount();
  }

  /** Đổi chế độ HIỂN THỊ. Không cấp quyền; quyền thật do máy chủ giữ. */
  async function setViewMode(mode) {
    if (canSave()) return updateProfile({ viewMode: mode });
    return mode === 'guest' ? { ok: true } : needAccount();
  }

  function saveGuestPrefs() {
    return writeLocal(GUEST_KEY, { settings: state.settings });
  }

  /* -------------------- Tiến độ -------------------- */
  function getState() {
    return {
      status: state.status,
      role: getRole(),
      lastLessonId: state.progress.lastLessonId,
      lessonStatus: state.progress.lessonStatus,
      quizResults: state.progress.quizResults,
      feedbackNotes: state.feedbackNotes,
      settings: state.settings
    };
  }

  function getLessonStatus(lessonId) {
    return state.progress.lessonStatus[String(lessonId)] || 'not_started';
  }

  async function putLesson(lessonId, body) {
    if (!canSave()) return needAccount();
    const res = await write('PUT', '/me/progress/lessons/' + Number(lessonId), body);
    if (res.ok) applyProgress(res.data, 'progress');
    return res;
  }

  const setLessonStatus = (lessonId, status) => putLesson(lessonId, { action: 'set_status', status });
  const touchLesson = (lessonId) => putLesson(lessonId, { action: 'open' });

  async function resetProgress() {
    if (!canSave()) return needAccount();
    const res = await write('DELETE', '/me/progress');
    if (res.ok) applyProgress(res.data, 'progress');
    return res;
  }

  function getSummary(totalLessons, coreIds, totalQuizzes) {
    const coreSet = new Set(coreIds || [9, 10, 11, 13]);
    const entries = Object.entries(state.progress.lessonStatus);
    const done = entries.filter((e) => e[1] === 'completed');
    const completed = done.length;
    return {
      role: getRole(),
      roleLabel: state.user ? state.user.fullName : getRoleLabel(getRole()),
      user: state.user,
      canSave: canSave(),
      lastLessonId: state.progress.lastLessonId || 9,
      completed,
      inProgress: entries.filter((e) => e[1] === 'in_progress').length,
      totalLessons,
      pct: totalLessons > 0 ? Math.round((completed / totalLessons) * 100) : 0,
      coreCompleted: done.filter((e) => coreSet.has(Number(e[0]))).length,
      coreTotal: coreSet.size,
      quizSolved: Object.values(state.progress.quizResults).filter((r) => r.correct).length,
      totalQuizzes: totalQuizzes || TOTAL_QUIZZES
    };
  }

  /* -------------------- Luyện tập -------------------- */
  let quizCache = null;

  async function loadQuizzes() {
    if (quizCache) return { ok: true, quizzes: quizCache };
    const res = await Api.request('GET', '/quizzes');
    if (!res.ok) return res;
    quizCache = res.data.quizzes;
    return { ok: true, quizzes: quizCache };
  }

  async function loadQuizHint(quizId) {
    const res = await Api.request('GET', '/quizzes/' + encodeURIComponent(quizId) + '/hint');
    return res.ok ? { ok: true, hint: res.data.hint } : res;
  }

  function newSubmissionId() {
    if (global.crypto.randomUUID) return global.crypto.randomUUID();
    // randomUUID chỉ có trên HTTPS/localhost; dự phòng khi mở qua địa chỉ LAN.
    const b = global.crypto.getRandomValues(new Uint8Array(16));
    b[6] = (b[6] & 0x0f) | 0x40;
    b[8] = (b[8] & 0x3f) | 0x80;
    const h = Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
    return [h.slice(0, 8), h.slice(8, 12), h.slice(12, 16), h.slice(16, 20), h.slice(20)].join('-');
  }

  /** answer = { optionId } hoặc { value }. Trình duyệt KHÔNG gửi đúng/sai; máy chủ tự chấm. */
  async function submitQuizAnswer(quizId, submissionId, answer) {
    const res = await write('POST', '/quizzes/' + encodeURIComponent(quizId) + '/attempts',
      Object.assign({ submissionId }, answer));
    if (res.ok && res.data.progress) applyProgress(res.data.progress, 'quiz');
    return res;
  }

  /* -------------------- Góp ý -------------------- */
  async function loadFeedback() {
    if (!canSave()) return { ok: true };
    const userId = state.user.id;
    const res = await Api.request('GET', '/me/feedback', undefined, userId);
    if (res.ok && state.user && state.user.id === userId) {
      state.feedbackNotes = res.data.items;
      emitChange('feedback');
    }
    return res;
  }

  async function addFeedback(entry) {
    const res = await write('POST', '/feedback', { name: entry.name, topic: entry.topic, message: entry.message });
    if (res.ok) {
      state.feedbackNotes = [res.data.item].concat(state.feedbackNotes).slice(0, 15);
      emitChange('feedback');
    }
    return res;
  }

  /* -------------------- Cài đặt giao diện -------------------- */
  // Kéo thanh trượt tạo hàng chục thay đổi: gộp lại, đợi 350 ms yên lặng rồi gửi một lần.
  let pendingPatch = {};
  let pendingTimer = 0;
  let pendingWaiters = [];

  function dropPendingSettings() {
    clearTimeout(pendingTimer);
    pendingPatch = {};
    const waiters = pendingWaiters;
    pendingWaiters = [];
    waiters.forEach((resolve) => resolve({ ok: false, code: 'CANCELLED', error: 'Đã hủy.', fields: {} }));
  }

  async function flushSettings(options) {
    clearTimeout(pendingTimer);
    if (!state.user || !Object.keys(pendingPatch).length) return { ok: true };
    const patch = pendingPatch;
    const waiters = pendingWaiters;
    const userId = state.user.id;
    pendingPatch = {};
    pendingWaiters = [];
    const res = await write('PATCH', '/me/settings', patch, options);
    if (state.user && state.user.id === userId) {
      if (res.ok) {
        // Thay đổi mới hơn (đang chờ gửi) luôn thắng phản hồi vừa về.
        state.settings = Object.assign(normalizeSettings(res.data.settings), pendingPatch);
        rememberThemeHint();
      } else {
        pendingPatch = Object.assign({}, patch, pendingPatch); // giữ lại để lần sau gửi tiếp
      }
    }
    waiters.forEach((resolve) => resolve(res));
    return res;
  }

  /** Áp dụng ngay lên màn hình; Promise chỉ báo ok khi đã lưu thật. */
  function updateSettings(patch) {
    state.settings = normalizeSettings(Object.assign({}, state.settings, patch));
    emitChange('settings');
    if (!canSave()) {
      const saved = saveGuestPrefs();
      return Promise.resolve(saved ? { ok: true } : { ok: false, code: 'BLOCKED', error: 'Trình duyệt chặn lưu tùy chọn.', fields: {} });
    }
    Object.assign(pendingPatch, patch);
    clearTimeout(pendingTimer);
    pendingTimer = setTimeout(flushSettings, SETTINGS_DELAY_MS);
    return new Promise((resolve) => pendingWaiters.push(resolve));
  }

  async function resetSettings() {
    if (canSave()) {
      dropPendingSettings();
      const res = await write('DELETE', '/me/settings');
      if (!res.ok) return res;
      state.settings = normalizeSettings(res.data.settings);
      rememberThemeHint();
    } else {
      state.settings = Object.assign({}, DEFAULT_SETTINGS);
      saveGuestPrefs();
    }
    emitChange('settings');
    return { ok: true };
  }

  // Rời trang khi còn thay đổi chưa gửi: keepalive cho phép yêu cầu chạy nốt sau khi trang đóng.
  global.addEventListener('pagehide', () => { flushSettings({ keepalive: true }); });

  /* -------------------- Tài khoản -------------------- */
  function getAvatarPreset(avatarId) {
    return AVATAR_PRESETS.find((p) => p.id === avatarId) || AVATAR_PRESETS[0];
  }

  /** Avatar đang dùng, ở dạng { bg, icon } để gán vào style background: ảnh đã tải lên hoặc mẫu có sẵn. */
  function getAvatar(user) {
    return user.avatarUrl
      ? { bg: "url('" + user.avatarUrl + "') center / cover no-repeat", icon: '' }
      : getAvatarPreset(user.avatar);
  }

  /** "nguyenvana@gmail.com" → "ng******@gmail.com". Luôn 6 dấu sao để không lộ độ dài. */
  function maskEmail(email) {
    const at = email.lastIndexOf('@');
    return email.slice(0, Math.min(2, at - 1)) + '******' + email.slice(at);
  }

  async function enterSession(res) {
    if (!res.ok) return res;
    Api.setCsrfToken(res.data.csrfToken);
    clearPersonalData();
    announceSessionChange();
    await reload();
    return { ok: true, user: res.data.user };
  }

  async function registerAccount(payload) {
    return enterSession(await write('POST', '/auth/register', payload));
  }

  async function loginAccount(payload) {
    return enterSession(await write('POST', '/auth/login', {
      identifier: payload.identifier, password: payload.password, remember: Boolean(payload.remember)
    }));
  }

  /** Vào bằng tài khoản khách dùng chung, không cần mật khẩu. */
  async function loginGuest() {
    return enterSession(await write('POST', '/auth/guest'));
  }

  /* Chỗ đang xem trên trang chính trước khi vào học. Chỉ giữ trong tab này, đóng tab là hết. */
  const HOME_PLACE_KEY = 'mathhelp_home_place';

  function saveHomePlace(place) {
    try {
      if (place) global.sessionStorage.setItem(HOME_PLACE_KEY, JSON.stringify(place));
      else global.sessionStorage.removeItem(HOME_PLACE_KEY);
    } catch (err) { /* trình duyệt chặn lưu: trang chính mở từ đầu như thường */ }
  }

  function getHomePlace() {
    try {
      return JSON.parse(global.sessionStorage.getItem(HOME_PLACE_KEY));
    } catch (err) {
      return null;
    }
  }

  let signedOutHere = false;

  async function logoutAccount() {
    await flushSettings();
    const res = await write('POST', '/auth/logout');
    if (!res.ok && res.code !== 'SESSION_EXPIRED') return res;
    signedOutHere = true;
    saveHomePlace(null); // người dùng sau mở trang chính từ đầu
    loadCounter++; // hủy mọi lần tải đang dở của tài khoản vừa thoát
    clearPersonalData();
    announceSessionChange();
    await reload(); // lấy phiên khách và token mới
    return { ok: true };
  }

  async function updateProfile(patch) {
    if (!canSave()) return needAccount();
    const res = await write('PATCH', '/me', patch);
    if (!res.ok) return res;
    state.user = res.data.user;
    emitChange('account');
    return { ok: true, user: state.user };
  }

  async function uploadAvatar(blob) {
    if (!canSave()) return needAccount();
    const res = await write('PUT', '/me/avatar', blob);
    if (!res.ok) return res;
    state.user = res.data.user;
    emitChange('account');
    return { ok: true, user: state.user };
  }

  async function changePassword(currentPassword, newPassword) {
    if (!canSave()) return needAccount();
    return write('POST', '/me/password', { currentPassword, newPassword });
  }

  /* -------------------- Nhập / xuất -------------------- */
  async function exportAllData() {
    if (!canSave()) return needAccount();
    await flushSettings();
    const res = await write('GET', '/me/export');
    return res.ok ? { ok: true, json: JSON.stringify(res.data, null, 2) } : res;
  }

  async function importBackup(mode, data) {
    if (!canSave()) return needAccount();
    if (mode === 'apply') await flushSettings();
    const res = await write('POST', '/me/import', { mode, data });
    if (!res.ok) return res;
    if (res.data.applied) {
      state.settings = normalizeSettings(res.data.settings);
      rememberThemeHint();
      applyProgress(res.data.progress, 'import');
    }
    return { ok: true, report: res.data.report };
  }

  /** Dữ liệu demo cũ còn trên máy này (nếu có), đã bỏ hẳn tài khoản và hash cũ. */
  function getLegacyDemoData() {
    const old = readLocal(LEGACY_KEY);
    if (!old || typeof old !== 'object') return null;
    const hasLessons = old.lessonStatus && Object.keys(old.lessonStatus).length > 0;
    const hasQuizzes = old.quizResults && Object.keys(old.quizResults).length > 0;
    if (!hasLessons && !hasQuizzes) return null;
    return {
      lastLessonId: old.lastLessonId,
      lessonStatus: old.lessonStatus || {},
      quizResults: old.quizResults || {}
    };
  }

  /* -------------------- Chỗ đang đọc dở: { lessonId, section, offset } -------------------- */
  // Kèm mã người dùng để người khác dùng chung máy không bị đưa tới chỗ đọc của người trước.
  function saveReadingPlace(place) {
    if (canStudy()) writeLocal(PLACE_KEY, Object.assign({ userId: state.user.id }, place));
  }

  function getReadingPlace() {
    const place = readLocal(PLACE_KEY);
    return place && state.user && place.userId === state.user.id ? place : null;
  }

  /* -------------------- Đường dẫn quay lại sau đăng nhập -------------------- */
  const SAFE_NEXT = /^(index|app|settings)\.html(#[A-Za-z0-9/_?=&.-]*)?$/;

  function getNextUrl() {
    const next = new URLSearchParams(global.location.search).get('next') || '';
    return SAFE_NEXT.test(next) ? next : 'app.html#/overview'; // chỉ cho quay lại trang nội bộ
  }

  function loginUrl() {
    const page = (global.location.pathname.split('/').pop() || 'index.html') + global.location.hash;
    return 'login.html' + (SAFE_NEXT.test(page) ? '?next=' + encodeURIComponent(page) : '');
  }

  /** Trang đăng nhập, đăng nhập xong thì mở đúng phần này của không gian học. route dạng "/lesson/5". */
  function loginUrlFor(route) {
    const page = 'app.html#' + route;
    return 'login.html' + (SAFE_NEXT.test(page) ? '?next=' + encodeURIComponent(page) : '');
  }

  /** Nơi đưa người chưa đăng nhập tới khi rời khu vực học: tự đăng xuất thì về trang chính, còn lại thì đăng nhập. */
  const exitUrl = () => (signedOutHere ? 'index.html' : loginUrl());

  global.MathHelpStorage = {
    saveHomePlace,
    getHomePlace,
    AVATAR_PRESETS,
    DEFAULT_SETTINGS,
    TOTAL_QUIZZES,
    GUEST_LESSON_ID,
    GUEST_URL,
    ready: load(),
    reload,
    getState,
    canSave,
    canStudy,
    isGuestAccount,
    setViewMode,
    getRoleLabel,
    getLessonStatus,
    setLessonStatus,
    touchLesson,
    resetProgress,
    getSummary,
    loadQuizzes,
    loadQuizHint,
    newSubmissionId,
    submitQuizAnswer,
    loadFeedback,
    addFeedback,
    getSettings: () => state.settings,
    updateSettings,
    retrySettings: () => flushSettings(),
    resetSettings,
    getAvatar,
    maskEmail,
    getCurrentUser: () => state.user,
    registerAccount,
    loginAccount,
    loginGuest,
    logoutAccount,
    updateProfile,
    uploadAvatar,
    changePassword,
    exportAllData,
    importBackup,
    getLegacyDemoData,
    saveReadingPlace,
    getReadingPlace,
    getNextUrl,
    loginUrl,
    loginUrlFor,
    exitUrl
  };
})(window);
