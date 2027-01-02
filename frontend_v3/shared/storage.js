/* ==========================================================================
   MathHelp — Local Browser Persistence (Progress, Local Accounts & Settings)
   ========================================================================== */
(function (global) {
  'use strict';

  // Local prototype only. A server must own identity and authorization in a deployment.
  const STORAGE_KEY = 'mathhelp_v3_local_1';
  const COURSE = global.document.documentElement.dataset.course;
  const defaults = COURSE === 'gthmb' ? [3, 7, 11, 13] : [9, 10, 11, 13];
  const defaultGoal = COURSE === 'gthmb' ? 'Nắm vững giới hạn, đạo hàm, tích phân và chuỗi' : 'Nắm vững vectơ, ma trận và ánh xạ tuyến tính';

  // Never store a cleartext password, including for local test profiles.
  async function derive(password, salt = crypto.getRandomValues(new Uint8Array(16))) {
    const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 600000 }, key, 256);
    return { salt: Array.from(salt), passwordHash: btoa(String.fromCharCode(...new Uint8Array(bits))) };
  }
  async function matches(account, password) {
    if (!account.salt) return false;
    const actual = await derive(password, new Uint8Array(account.salt));
    return actual.passwordHash === account.passwordHash;
  }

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

  function readRoot() {
    return JSON.parse(global.localStorage.getItem(STORAGE_KEY) || '{"accounts":[],"progress":{}}');
  }
  function safeRead(course = COURSE) {
    try {
      const state = readRoot();
      const current = state.accounts.find(a => a.id === state.currentUserId);
      const id = current?.id || 'anonymous';
      const scope = state.progress[id]?.[course];
      return {
        ...cloneDefault(), ...scope,
        role: current?.role || 'student',
        settings: normalizeSettings(state.settings),
        accounts: state.accounts.map(a => ({ ...a, ...a.courses?.[course] })),
        currentUserId: current?.id || null
      };
    } catch {
      return cloneDefault();
    }
  }
  function getCourseProgress(course) {
    const {lessonStatus, lastLessonId} = safeRead(course);
    const completed = Array.from({length:13}, (_,i) => lessonStatus[i+1]).filter(v=>v==='completed').length;
    return {completed, lastLessonId};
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
      const root = readRoot();
      // A sign-in/out changes identity, never reassign the previous user's work.
      if (kind !== 'account') {
        if ((root.currentUserId || null) !== data.currentUserId) return false;
        const id = data.currentUserId || 'anonymous';
        const {lastLessonId,lessonStatus,quizResults,feedbackNotes} = data;
        root.progress[id] ||= {};
        root.progress[id][COURSE] = {lastLessonId,lessonStatus,quizResults,feedbackNotes};
      }
      root.currentUserId = data.currentUserId;
      root.settings = data.settings;
      root.accounts = data.accounts.map(({goal,focusChapters,courses,...user}) => ({
        ...user, courses:{...courses,[COURSE]:{goal,focusChapters}}
      }));
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(root));
      emitChange(kind || 'update', { currentUserId:data.currentUserId });
      return true;
    } catch {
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
      demo: !!acc.demo,
      fullName: acc.fullName,
      email: acc.email,
      username: acc.username || acc.email.split('@')[0],
      role: acc.role || 'student',
      photo: validPhoto(acc.photo) ? acc.photo : '',
      goal: acc.goal || defaultGoal,
      focusChapters: Array.isArray(acc.focusChapters) ? acc.focusChapters : defaults,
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

  async function registerAccount(payload) {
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

    if (email.endsWith('@mathhelp.local')) return {ok:false,error:'Email dành riêng cho hồ sơ mẫu.'};
    const secret = await derive(password);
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
      ...secret,
      role,
      goal: String(payload.goal || defaultGoal).trim(),
      focusChapters: Array.isArray(payload.focusChapters) && payload.focusChapters.length
        ? payload.focusChapters
        : defaults,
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

  async function loginAccount(payload) {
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
        error: 'Thông tin đăng nhập không đúng. Hãy kiểm tra hồ sơ trên trình duyệt này.'
      };
    }
    if (!(await matches(found, password))) {
      return { ok: false, error: 'Thông tin đăng nhập không đúng. Hãy kiểm tra hồ sơ trên trình duyệt này.' };
    }

    const latest = safeRead();
    if (!latest.accounts.some(a => a.id === found.id && a.passwordHash === found.passwordHash)) return {ok:false,error:'Hồ sơ đã đổi. Hãy thử lại.'};
    latest.currentUserId = found.id;
    latest.role = found.role || 'student';
    if (!safeWrite(latest, 'account')) return { ok: false, error: 'Không thể lưu hồ sơ. Hãy kiểm tra bộ nhớ và quyền lưu dữ liệu của trình duyệt.' };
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
        demo: true,
        role: targetRole,
        goal: defaultGoal,
        focusChapters: defaults,
        createdAt: new Date().toLocaleString('vi-VN')
      };
      data.accounts.push(acc);
    }
    if (acc.id !== 'demo_' + targetRole || !acc.demo) {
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

  async function changePassword(currentPassword, newPassword) {
    const data = safeRead();
    const acc = data.accounts.find((a) => a.id === data.currentUserId);
    if (!acc) return { ok: false, error: 'Chưa có tài khoản đang đăng nhập.' };
    if (!(await matches(acc,currentPassword))) {
      return { ok: false, error: 'Mật khẩu hiện tại không đúng.' };
    }
    if (String(newPassword || '').length < 6) {
      return { ok: false, error: 'Mật khẩu mới cần tối thiểu 6 ký tự.' };
    }
    if (currentPassword === newPassword) {
      return { ok: false, error: 'Hãy chọn mật khẩu mới khác mật khẩu hiện tại.' };
    }
    const secret = await derive(newPassword);
    const current = safeRead();
    const user = current.accounts.find(a => a.id === current.currentUserId && a.id === acc.id && a.passwordHash === acc.passwordHash);
    if (!user) return {ok:false,error:'Hồ sơ đã đổi. Hãy thử lại.'};
    Object.assign(user,secret);
    if (!safeWrite(current, 'account')) {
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
      course: COURSE,
      accounts: data.accounts.filter(a => a.id === data.currentUserId).map(sanitizeUser)
    });
    return JSON.stringify(safeExport, null, 2);
  }

  function importProgressAndSettings(jsonStr) {
    try {
      const parsed = JSON.parse(String(jsonStr || ''));
      if (parsed?.course && parsed.course !== COURSE) return {ok:false,error:'Tệp thuộc môn học khác.'};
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
    const coreSet = new Set(coreIds || [9, 10, 11, 13]);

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
    getCourseProgress,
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
