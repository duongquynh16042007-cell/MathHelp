/* ==========================================================================
   MathHelp — Local Browser Persistence (Progress, Local Accounts & Settings)
   ========================================================================== */
(function (global) {
  'use strict';

  const STORAGE_KEY = 'mathhelp_demo_state_v1';

  const DEFAULT_SETTINGS = {
    theme: 'light',            // 'light' | 'dark' | 'system'
    accent: 'coral',           // 'coral' | 'blue' | 'cyan' | 'violet' | 'emerald'
    animations: true,          // UI scroll/micro animations
    motion3d: true,            // Auto-rotate 3D mathematical models
    tiltHover: true,           // 3D pointer tilt effect on cards
    particles: true,           // Ambient geometric lattice in hero/auth
    fontScale: 'md',           // 'sm' | 'md' | 'lg'
    readingWidth: 'standard',  // 'compact' | 'standard' | 'wide'
    showSlideNotes: true       // Display slide verification callouts
  };

  function hashLocalSecret(input) {
    // Deterministic local-only digest for demo browser storage (not for server security)
    const str = 'mh_local_v2::' + String(input || '');
    let h1 = 0x811c9dc5;
    let h2 = 0x9e3779b9;
    for (let i = 0; i < str.length; i++) {
      const c = str.charCodeAt(i);
      h1 ^= c;
      h1 = Math.imul(h1, 0x01000193);
      h2 = Math.imul(h2 ^ (c + i), 0x85ebca6b);
    }
    return ((h1 >>> 0).toString(16).padStart(8, '0') + (h2 >>> 0).toString(16).padStart(8, '0'));
  }

  function cloneDefault() {
    return {
      role: 'student',
      lastLessonId: 1,
      lessonStatus: {},
      quizResults: {},
      feedbackNotes: [],
      settings: Object.assign({}, DEFAULT_SETTINGS),
      accounts: [],
      currentUserId: null
    };
  }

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
    delete s.rotationSpeed;
    return s;
  }

  function safeRead() {
    try {
      const raw = global.localStorage.getItem(STORAGE_KEY);
      if (!raw) return cloneDefault();
      const parsed = JSON.parse(raw);
      return {
        role: ['student', 'instructor'].includes(parsed.role) ? parsed.role : 'student',
        lastLessonId: Number(parsed.lastLessonId) || 1,
        lessonStatus: parsed.lessonStatus && typeof parsed.lessonStatus === 'object' ? parsed.lessonStatus : {},
        quizResults: parsed.quizResults && typeof parsed.quizResults === 'object' ? parsed.quizResults : {},
        feedbackNotes: Array.isArray(parsed.feedbackNotes) ? parsed.feedbackNotes : [],
        settings: normalizeSettings(parsed.settings),
        accounts: Array.isArray(parsed.accounts) ? parsed.accounts.filter(Boolean).map(a => ({ ...a, role: a.role === 'instructor' ? 'instructor' : 'student' })) : [],
        currentUserId: parsed.currentUserId || null
      };
    } catch (e) {
      return cloneDefault();
    }
  }

  function emitChange(kind, data) {
    try {
      global.dispatchEvent(new CustomEvent('mathhelp:statechange', { detail: { kind, data } }));
    } catch (e) {
      // Ignore in restricted environments
    }
  }

  function safeWrite(data, kind) {
    try {
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      emitChange(kind || 'update', data);
      return true;
    } catch (e) {
      return false;
    }
  }

  function getState() {
    return safeRead();
  }

  /* -------------------- Role & Lesson Progress -------------------- */
  function setRole(role) {
    const allowed = ['student', 'instructor'];
    const data = safeRead();
    data.role = allowed.includes(role) ? role : 'student';
    const user = data.accounts.find((a) => a.id === data.currentUserId);
    if (user) {
      user.role = data.role;
    }
    safeWrite(data, 'role');
    return data;
  }

  function getRoleLabel(role) {
    if (role === 'instructor') return 'Giảng viên';
    return 'Sinh viên';
  }

  function getLessonStatus(lessonId) {
    const data = safeRead();
    return data.lessonStatus[String(lessonId)] || 'not_started';
  }

  function setLessonStatus(lessonId, status) {
    const data = safeRead();
    data.lessonStatus[String(lessonId)] = status;
    data.lastLessonId = Number(lessonId);
    safeWrite(data, 'progress');
    return data;
  }

  function touchLesson(lessonId) {
    const data = safeRead();
    data.lastLessonId = Number(lessonId);
    if (!data.lessonStatus[String(lessonId)]) {
      data.lessonStatus[String(lessonId)] = 'in_progress';
    }
    safeWrite(data, 'progress');
    return data;
  }

  function recordQuizResult(qid, isCorrect) {
    const data = safeRead();
    const prev = data.quizResults[qid] || { correct: false, attempts: 0 };
    data.quizResults[qid] = {
      correct: prev.correct || Boolean(isCorrect),
      attempts: prev.attempts + 1
    };
    return safeWrite(data, 'quiz') ? data : null;
  }

  function addFeedback(entry) {
    const data = safeRead();
    data.feedbackNotes.unshift({
      name: entry.name,
      topic: entry.topic,
      message: entry.message,
      createdAt: new Date().toLocaleString('vi-VN')
    });
    if (data.feedbackNotes.length > 15) {
      data.feedbackNotes = data.feedbackNotes.slice(0, 15);
    }
    return safeWrite(data, 'feedback') ? data : null;
  }

  function clearFeedback() {
    const data = safeRead();
    data.feedbackNotes = [];
    safeWrite(data, 'feedback');
    return data;
  }

  function resetProgress() {
    const data = safeRead();
    data.lessonStatus = {};
    data.quizResults = {};
    data.lastLessonId = 1;
    safeWrite(data, 'progress');
    return data;
  }

  /* -------------------- Website Settings -------------------- */
  function getSettings() {
    return safeRead().settings;
  }

  function updateSettings(patch) {
    const data = safeRead();
    data.settings = normalizeSettings(Object.assign({}, data.settings, patch));
    safeWrite(data, 'settings');
    return data.settings;
  }

  function resetSettings() {
    const data = safeRead();
    data.settings = Object.assign({}, DEFAULT_SETTINGS);
    safeWrite(data, 'settings');
    return data.settings;
  }

  /* -------------------- Local Account Management -------------------- */
  function validPhoto(value) {
    return typeof value === 'string' && value.length <= 100000 &&
      /^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(value);
  }

  function sanitizeUser(acc) {
    if (!acc) return null;
    return {
      id: acc.id,
      fullName: acc.fullName,
      email: acc.email,
      username: acc.username || acc.email.split('@')[0],
      role: acc.role || 'student',
      photo: validPhoto(acc.photo) ? acc.photo : '',
      goal: acc.goal || 'Nắm vững trọng tâm Giải tích hàm nhiều biến (Bài 3, 6, 8, 12)',
      focusChapters: Array.isArray(acc.focusChapters) ? acc.focusChapters : [3, 6, 8, 12],
      createdAt: acc.createdAt || ''
    };
  }

  function getCurrentUser() {
    const data = safeRead();
    if (!data.currentUserId) return null;
    const found = data.accounts.find((a) => a.id === data.currentUserId);
    return sanitizeUser(found);
  }

  function getAccountsCount() {
    return safeRead().accounts.length;
  }

  function registerAccount(payload) {
    const fullName = String(payload.fullName || '').trim();
    const email = String(payload.email || '').trim().toLowerCase();
    const password = String(payload.password || '');
    const role = ['student', 'instructor'].includes(payload.role) ? payload.role : 'student';

    if (fullName.length < 2) {
      return { ok: false, error: 'Họ và tên cần tối thiểu 2 ký tự.' };
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return { ok: false, error: 'Email chưa đúng định dạng hợp lệ.' };
    }
    if (password.length < 6) {
      return { ok: false, error: 'Mật khẩu cần tối thiểu 6 ký tự.' };
    }

    const data = safeRead();
    const exists = data.accounts.some((a) => a.email === email);
    if (exists) {
      return { ok: false, error: 'Email này đã được đăng ký trên trình duyệt. Hãy chuyển sang trang Đăng nhập.' };
    }

    const newAcc = {
      id: 'usr_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6),
      fullName,
      email,
      username: String(payload.username || email.split('@')[0]).trim(),
      passwordHash: hashLocalSecret(password),
      role,
      goal: String(payload.goal || 'Nắm vững trọng tâm Bài 3, 6, 8, 12').trim(),
      focusChapters: Array.isArray(payload.focusChapters) && payload.focusChapters.length
        ? payload.focusChapters
        : [3, 6, 8, 12],
      createdAt: new Date().toLocaleString('vi-VN')
    };

    data.accounts.push(newAcc);
    data.currentUserId = newAcc.id;
    data.role = role;
    if (payload.preferredTheme) {
      data.settings = normalizeSettings(Object.assign({}, data.settings, { theme: payload.preferredTheme }));
    }
    if (payload.preferredAccent) {
      data.settings = normalizeSettings(Object.assign({}, data.settings, { accent: payload.preferredAccent }));
    }
    if (!safeWrite(data, 'account')) return { ok: false, error: 'Không thể lưu hồ sơ. Hãy kiểm tra bộ nhớ và quyền lưu dữ liệu của trình duyệt.' };
    return { ok: true, user: sanitizeUser(newAcc) };
  }

  function loginAccount(payload) {
    const identifier = String(payload.identifier || payload.email || '').trim().toLowerCase();
    const password = String(payload.password || '');
    if (!identifier || !password) {
      return { ok: false, error: 'Vui lòng nhập đầy đủ email/tên đăng nhập và mật khẩu.' };
    }

    const data = safeRead();
    const found = data.accounts.find(
      (a) => a.email === identifier || String(a.username || '').toLowerCase() === identifier
    );
    if (!found) {
      return {
        ok: false,
        error: 'Không tìm thấy tài khoản trên trình duyệt này. Bạn có thể tạo tài khoản mới hoặc dùng hồ sơ mẫu.'
      };
    }
    if (found.passwordHash !== hashLocalSecret(password)) {
      return { ok: false, error: 'Mật khẩu chưa chính xác. Vui lòng thử lại.' };
    }

    data.currentUserId = found.id;
    data.role = found.role || 'student';
    if (!safeWrite(data, 'account')) return { ok: false, error: 'Không thể lưu hồ sơ. Hãy kiểm tra bộ nhớ và quyền lưu dữ liệu của trình duyệt.' };
    return { ok: true, user: sanitizeUser(found) };
  }

  function loginQuickDemo(role) {
    const targetRole = role === 'instructor' ? 'instructor' : 'student';
    const email = targetRole === 'instructor' ? 'giangvien.demo@mathhelp.local' : 'sinhvien.demo@mathhelp.local';
    const fullName = targetRole === 'instructor' ? 'TS. Nguyễn Minh (Demo)' : 'Minh Anh — K65 CNTT';
    const data = safeRead();
    let acc = data.accounts.find((a) => a.email === email);
    if (!acc) {
      acc = {
        id: 'demo_' + targetRole,
        fullName,
        email,
        username: targetRole === 'instructor' ? 'giangvien_demo' : 'sinhvien_demo',
        passwordHash: hashLocalSecret('mathhelp123'),
        role: targetRole,
        goal: targetRole === 'instructor'
          ? 'Trình chiếu mô hình 3D & đối chiếu bài giảng Giải tích hàm nhiều biến'
          : 'Nắm chắc đạo hàm riêng, cực trị Lagrange, tích phân bội & định lý Green/Gauss (Bài 3, 6, 8, 12)',
        focusChapters: [3, 6, 8, 12],
        createdAt: new Date().toLocaleString('vi-VN')
      };
      data.accounts.push(acc);
    }
    if (acc.id !== 'demo_' + targetRole || acc.passwordHash !== hashLocalSecret('mathhelp123')) {
      return { ok: false, error: 'Hãy đăng nhập bằng email và mật khẩu của tài khoản này.' };
    }
    acc.role = targetRole;
    data.currentUserId = acc.id;
    data.role = targetRole;
    if (!safeWrite(data, 'account')) return { ok: false, error: 'Không thể lưu hồ sơ. Hãy kiểm tra bộ nhớ và quyền lưu dữ liệu của trình duyệt.' };
    return { ok: true, user: sanitizeUser(acc) };
  }

  function logoutAccount() {
    const data = safeRead();
    data.currentUserId = null;
    return safeWrite(data, 'account');
  }

  function updateProfile(patch) {
    const data = safeRead();
    const acc = data.accounts.find((a) => a.id === data.currentUserId);
    if (!acc) return { ok: false, error: 'Chưa có tài khoản đang đăng nhập.' };

    if (patch.fullName !== undefined) {
      const name = String(patch.fullName).trim();
      if (name.length < 2) return { ok: false, error: 'Họ và tên cần tối thiểu 2 ký tự.' };
      acc.fullName = name;
    }
    if (patch.role && ['student', 'instructor'].includes(patch.role)) {
      acc.role = patch.role;
      data.role = patch.role;
    }
    if (patch.photo !== undefined) {
      if (patch.photo !== '' && !validPhoto(patch.photo)) {
        return { ok: false, error: 'Ảnh không hợp lệ. Hãy chọn ảnh khác.' };
      }
      acc.photo = patch.photo;
      delete acc.avatar;
    }
    if (patch.goal !== undefined) acc.goal = String(patch.goal).trim();
    if (Array.isArray(patch.focusChapters) && patch.focusChapters.length) {
      acc.focusChapters = patch.focusChapters;
    }

    if (!safeWrite(data, 'account')) return { ok: false, error: 'Không thể lưu hồ sơ. Hãy kiểm tra bộ nhớ và quyền lưu dữ liệu của trình duyệt.' };
    return { ok: true, user: sanitizeUser(acc) };
  }

  function changePassword(currentPassword, newPassword) {
    const data = safeRead();
    const acc = data.accounts.find((a) => a.id === data.currentUserId);
    if (!acc) return { ok: false, error: 'Chưa có tài khoản đang đăng nhập.' };
    if (acc.passwordHash !== hashLocalSecret(currentPassword)) {
      return { ok: false, error: 'Mật khẩu hiện tại không đúng.' };
    }
    if (String(newPassword || '').length < 6) {
      return { ok: false, error: 'Mật khẩu mới cần tối thiểu 6 ký tự.' };
    }
    if (currentPassword === newPassword) {
      return { ok: false, error: 'Hãy chọn mật khẩu mới khác mật khẩu hiện tại.' };
    }
    acc.passwordHash = hashLocalSecret(newPassword);
    if (!safeWrite(data, 'account')) {
      return { ok: false, error: 'Không thể lưu mật khẩu. Hãy kiểm tra quyền lưu dữ liệu.' };
    }
    return { ok: true };
  }

  function exportAllData() {
    const data = safeRead();
    // Omit password hashes in exported backup for cleanliness
    const safeExport = Object.assign({}, data, {
      exportedAt: new Date().toISOString(),
      app: 'MathHelp',
      accounts: data.accounts.map(sanitizeUser)
    });
    return JSON.stringify(safeExport, null, 2);
  }

  function importProgressAndSettings(jsonStr) {
    try {
      const parsed = JSON.parse(String(jsonStr || ''));
      if (!parsed || typeof parsed !== 'object' || !['lessonStatus','quizResults','settings'].some(key => parsed[key] && typeof parsed[key] === 'object' && !Array.isArray(parsed[key]))) {
        return { ok: false, error: 'Tệp JSON không hợp lệ.' };
      }
      const data = safeRead();
      if (parsed.lessonStatus && typeof parsed.lessonStatus === 'object') {
        data.lessonStatus = parsed.lessonStatus;
      }
      if (parsed.quizResults && typeof parsed.quizResults === 'object') {
        data.quizResults = parsed.quizResults;
      }
      if (Number.isInteger(Number(parsed.lastLessonId)) && parsed.lastLessonId >= 1 && parsed.lastLessonId <= 13) {
        data.lastLessonId = Number(parsed.lastLessonId) || 1;
      }
      if (parsed.settings && typeof parsed.settings === 'object') {
        data.settings = normalizeSettings(parsed.settings);
      }
      if (!safeWrite(data, 'import')) return { ok: false, error: 'Không thể lưu dữ liệu trên trình duyệt này.' };
      return { ok: true };
    } catch (e) {
      return { ok: false, error: 'Không thể đọc dữ liệu JSON. Vui lòng kiểm tra định dạng tệp.' };
    }
  }

  function getSummary(totalLessons, coreIds, totalQuizzes) {
    const data = safeRead();
    let completed = 0;
    let inProgress = 0;
    let coreCompleted = 0;
    const coreSet = new Set(coreIds || [3, 6, 8, 12]);

    Object.keys(data.lessonStatus).forEach((idStr) => {
      const st = data.lessonStatus[idStr];
      if (st === 'completed') {
        completed++;
        if (coreSet.has(Number(idStr))) coreCompleted++;
      } else if (st === 'in_progress') {
        inProgress++;
      }
    });

    let quizSolved = 0;
    Object.keys(data.quizResults).forEach((qid) => {
      if (data.quizResults[qid] && data.quizResults[qid].correct) quizSolved++;
    });

    const pct = totalLessons > 0 ? Math.round((completed / totalLessons) * 100) : 0;
    const user = getCurrentUser();
    return {
      role: data.role,
      roleLabel: user ? user.fullName : getRoleLabel(data.role),
      user,
      lastLessonId: data.lastLessonId || 1,
      completed,
      inProgress,
      totalLessons,
      pct,
      coreCompleted,
      coreTotal: coreSet.size,
      quizSolved,
      totalQuizzes: totalQuizzes || 0
    };
  }

  global.MathHelpStorage = {
    DEFAULT_SETTINGS,
    getState,
    setRole,
    getRoleLabel,
    getLessonStatus,
    setLessonStatus,
    touchLesson,
    recordQuizResult,
    addFeedback,
    clearFeedback,
    resetProgress,
    getSummary,
    getSettings,
    updateSettings,
    resetSettings,
    getCurrentUser,
    getAccountsCount,
    registerAccount,
    loginAccount,
    loginQuickDemo,
    logoutAccount,
    updateProfile,
    changePassword,
    exportAllData,
    importProgressAndSettings
  };
})(window);
