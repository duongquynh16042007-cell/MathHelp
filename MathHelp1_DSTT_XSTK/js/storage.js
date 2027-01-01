/* ==========================================================================
   MathHelp — Local Browser Persistence (Progress, Local Accounts & Settings)
   ========================================================================== */
(function (global) {
  'use strict';

  const STORAGE_KEY = 'mathhelp_demo_state_v1';
  const BACKUP_KEY = STORAGE_KEY + '_unreadable';
  const DATA_VERSION = 3;
  const session = global.MathHelpSession;
  const profiles = Symbol('profiles');
  const ownerKey = id => id ? 'account:' + id : 'guest';
  const Courses = global.MathHelpCourses;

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

  // Câu từng sai phải được làm đúng lại sau khoảng này mới tính vào mức thành thạo.
  const REVIEW_GAP = 10 * 60000;

  const isRecord = (value) => Boolean(value) && typeof value === 'object' && !Array.isArray(value);

  function emptyProgress() {
    return { lastLessonId: 1, lessonStatus: {}, quizResults: {}, checks: {}, reader: {}, history: [], exam:null, scores:[] };
  }

  // Chỉ giữ bài và câu hỏi có trong môn, nên dữ liệu lạ không bao giờ được cộng vào tiến độ.
  function cleanResult(result) {
    const count = Math.min(1000000, Math.max(0, Math.floor(Number(result.attempts)) || 0));
    const r = { correct: result.correct === true, attempts: count };
    if (typeof result.latest === 'boolean') {
      r.latest = result.latest;
      if (Number.isFinite(result.correctAt) && result.correctAt > 0) r.correctAt = Math.min(result.correctAt, Date.now());
      r.wrong = Math.min(count, Math.max(0, Math.floor(Number(result.wrong)) || 0));
      if (result.wrongAt > 0) r.wrongAt = Math.min(Date.now(), Number(result.wrongAt));
      if (result.latest && result.firm === false) r.firm = false;
    }
    return r;
  }

  function cleanProgress(courseId, raw) {
    const course = Courses.get(courseId);
    const progress = emptyProgress();
    if (!isRecord(raw)) return progress;
    if (course.lessonIds.includes(Number(raw.lastLessonId))) progress.lastLessonId = Number(raw.lastLessonId);
    for (const id of course.lessonIds) {
      const status = isRecord(raw.lessonStatus) && raw.lessonStatus[id];
      if (['not_started', 'in_progress', 'completed'].includes(status)) progress.lessonStatus[id] = status;
    }
    for (const id of course.lessonIds) {
      const pos = raw.reader?.[id];
      if (isRecord(pos)) progress.reader[id] = {
        step: Math.min(100, Math.max(0, Number(pos.step) || 0) | 0),
        mode: pos.mode === 'full' ? 'full' : 'steps',
        section: typeof pos.section === 'string' && /^[a-z0-9_-]{1,100}$/i.test(pos.section) ? pos.section : ''
      };
      if (isRecord(raw.checks?.[id])) progress.checks[id] = cleanResult(raw.checks[id]);
    }
    if (Array.isArray(raw.history)) {
      progress.history = raw.history.slice(-150).filter(e => course.lessonIds.includes(e?.lesson) && typeof e.ok === 'boolean')
        .map(e => ({lesson:e.lesson,ok:e.ok,at:Number(e.at)||0}));
    }
    for (const id of course.quizIds) {
      const result = isRecord(raw.quizResults) && raw.quizResults[id];
      if (isRecord(result)) {
        progress.quizResults[id] = cleanResult(result);
      }
    }
    const exam=raw.exam;
    if (Array.isArray(exam?.ids) && exam.ids.length && exam.ids.length<=course.quizIds.length &&
        new Set(exam.ids).size===exam.ids.length && exam.ids.every(id=>course.quizIds.includes(id)) &&
        Number.isSafeInteger(exam.end) && Number.isSafeInteger(exam.start) && exam.end>exam.start && exam.end-exam.start<=180*60000) {
      const answers={};
      for (const id of exam.ids) if (typeof exam.answers?.[id]==='string') answers[id]=exam.answers[id].slice(0,80);
      progress.exam={ids:exam.ids,start:exam.start,end:exam.end,answers};
    }
    if (Array.isArray(raw.scores)) progress.scores=raw.scores.filter(row=>Number.isSafeInteger(row?.at) &&
      Number.isInteger(row.right) && Number.isInteger(row.total) && row.right>=0 && row.right<=row.total &&
      row.total>0 && row.total<=course.quizIds.length).map(({at,right,total})=>({at,right,total}));
    return progress;
  }

  // Bản lưu cũ có một bộ tiến độ duy nhất, thuộc môn Đại số. Khi đã có progressByCourse thì không đọc lại ba trường cũ.
  function readProgress(parsed) {
    const byCourse = isRecord(parsed.progressByCourse) ? parsed.progressByCourse : { dstt: parsed };
    return Object.fromEntries(Courses.ids.map((id) => [id, cleanProgress(id, byCourse[id])]));
  }

  function cloneDefault() {
    return {
      version: DATA_VERSION,
      role: 'student',
      lastCourseId: 'dstt',
      progressByCourse: readProgress({}),
      feedbackNotes: [],
      settings: Object.assign({}, DEFAULT_SETTINGS),
      [profiles]: {}, accounts: [],
      currentUserId: null
    };
  }

  function normalizeSettings(raw) {
    const s = { ...DEFAULT_SETTINGS };
    if (isRecord(raw)) for (const key of Object.keys(s)) {
      if (Object.hasOwn(raw,key)) s[key]=raw[key];
    }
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

  function workspace(raw = {}) {
    return {
      role: raw.role === 'instructor' ? 'instructor' : 'student',
      lastCourseId: Courses.isKnown(raw.lastCourseId) ? raw.lastCourseId : 'dstt',
      progressByCourse: readProgress(raw),
      feedbackNotes: Array.isArray(raw.feedbackNotes) ? raw.feedbackNotes.filter(isRecord).slice(0, 15).map(note =>
        Object.fromEntries(['name','topic','message','createdAt'].map(k => [k, String(note[k] ?? '')]))) : [],
      settings: normalizeSettings(raw.settings)
    };
  }

  function switchOwner(data, id) {
    const map = data[profiles];
    map[ownerKey(data.currentUserId)] = workspace(data);
    data.currentUserId = id;
    Object.assign(data, workspace(map[ownerKey(id)]));
  }

  function safeRead() {
    if (session?.user) {
      const user = session.user;
      return { version: DATA_VERSION, ...workspace(session.state), accounts: [user], currentUserId: user.id, role: user.role };
    }
    try {
      const raw = global.localStorage.getItem(STORAGE_KEY);
      if (!raw) return cloneDefault();
      const parsed = JSON.parse(raw);
      const accounts = Array.isArray(parsed.accounts) ? parsed.accounts.filter(a => isRecord(a) && a.id) : [];
      const id = accounts.some(a => a.id === parsed.currentUserId) ? parsed.currentUserId : null;
      // Bản cũ thuộc phiên hiện hành. Khi đã đăng xuất, giữ bản chưa xác định chủ riêng.
      const legacyKey = !id && accounts.length ? 'legacy' : ownerKey(id);
      const map = isRecord(parsed.profiles) ? parsed.profiles : { [legacyKey]: workspace(parsed) };
      return { version: DATA_VERSION, accounts, currentUserId: id, [profiles]: map, ...workspace(map[ownerKey(id)]) };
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

  function isReadable(raw) {
    try { return isRecord(JSON.parse(raw)); } catch { return false; }
  }

  function safeWrite(data, kind) {
    try {
      if (session?.user) {
        if (data.currentUserId !== session.user.id) return false;
        session.save(workspace(data));
        emitChange(kind, getState());
        return true;
      }
      // Bản lưu hỏng được cất sang khóa khác trước khi bị thay, để không mất dữ liệu không đọc được.
      const raw = global.localStorage.getItem(STORAGE_KEY);
      if (raw && !isReadable(raw)) global.localStorage.setItem(BACKUP_KEY, raw);
      const map = data[profiles];
      map[ownerKey(data.currentUserId)] = workspace(data);
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify({
        version: DATA_VERSION, accounts: data.accounts, currentUserId: data.currentUserId, profiles: map
      }));
      emitChange(kind || 'update', getState());
      return true;
    } catch (e) {
      try { global.dispatchEvent(new CustomEvent('mathhelp:savefailed')); } catch { /* Không có cửa sổ để báo. */ }
      return false;
    }
  }

  function getState() {
    const data = safeRead();
    return { version: DATA_VERSION, currentUserId: data.currentUserId, ...workspace(data) };
  }

  /* -------------------- Role & Lesson Progress -------------------- */
  function setRole(role) {
    if (session?.user) return getState();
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

  function getProgress(courseId) {
    return safeRead().progressByCourse[Courses.get(courseId).id];
  }

  function getLessonStatus(lessonId, courseId) {
    return getProgress(courseId).lessonStatus[lessonId] || 'not_started';
  }

  // Mọi thay đổi tiến độ đi qua đây và luôn kèm mã môn. Trả null nếu trình duyệt không lưu được.
  function editProgress(courseId, kind, edit) {
    const data = safeRead();
    const id = Courses.get(courseId).id;
    edit(data.progressByCourse[id]);
    data.lastCourseId = id;
    return safeWrite(data, kind) ? data : null;
  }

  function setLessonStatus(lessonId, status, courseId) {
    return editProgress(courseId, 'progress', (progress) => {
      progress.lessonStatus[lessonId] = status;
      progress.lastLessonId = Number(lessonId);
    });
  }

  function touchLesson(lessonId, courseId) {
    const saved = getProgress(courseId);
    if (saved.lastLessonId === Number(lessonId) && saved.lessonStatus[lessonId] && saved.lessonStatus[lessonId] !== 'not_started') return saved;
    return editProgress(courseId, 'progress', (progress) => {
      progress.lastLessonId = Number(lessonId);
      if (!progress.lessonStatus[lessonId] || progress.lessonStatus[lessonId] === 'not_started') progress.lessonStatus[lessonId] = 'in_progress';
    });
  }

  function setLastCourse(courseId) {
    if (safeRead().lastCourseId !== courseId) editProgress(courseId, 'course', () => {});
  }

  function savePosition(courseId, lesson, pos) {
    return editProgress(courseId, 'reader', p => { p.reader[lesson] = pos; });
  }

  function recordAttempt(courseId, lesson, field, key, correct) {
    if (!Courses.get(courseId).lessonIds.includes(lesson)) return null;
    return editProgress(courseId, 'quiz', progress => {
      const old = progress[field][key] || { correct:false, attempts:0 };
      const now = Date.now();
      const repeat = correct && old.correctAt != null && now - old.correctAt < REVIEW_GAP;
      const correctAt = correct && !repeat ? now : old.correctAt;
      const wrongAt = correct ? old.wrongAt : now;
      progress[field][key] = {
        ...(wrongAt && { wrongAt }), ...(correctAt && { correctAt }),
        ...(correct && wrongAt && now - wrongAt < REVIEW_GAP && { firm:false }),
        correct: old.correct || correct, latest:correct, attempts:old.attempts + (repeat ? 0 : 1),
        wrong: (old.wrong ?? (old.correct ? 0 : old.attempts)) + (correct ? 0 : 1)
      };
      if (!repeat) progress.history.push({ lesson, ok:correct, at:now });
      progress.history = progress.history.slice(-150);
    });
  }

  function recordCheck(lesson, correct, courseId) {
    return recordAttempt(courseId, Number(lesson), 'checks', lesson, Boolean(correct));
  }

  function recordQuizResult(qid, isCorrect, courseId) {
    if (!Courses.get(courseId).quizIds.includes(qid)) return null;
    const lesson = Number(qid.match(/q(\d+)-/)[1]);
    return recordAttempt(courseId, lesson, 'quizResults', qid, Boolean(isCorrect));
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

  function resetProgress(courseId) {
    return editProgress(courseId, 'progress', (progress) => Object.assign(progress, emptyProgress()));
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
      goal: acc.goal || 'Nắm vững kiến thức qua mô phỏng và luyện tập',
      focusChapters: Array.isArray(acc.focusChapters) ? acc.focusChapters : [9, 10, 11, 13],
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
    if (session) return session.signIn('register', payload);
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
      goal: String(payload.goal || 'Nắm vững kiến thức qua mô phỏng và luyện tập').trim(),
      focusChapters: Array.isArray(payload.focusChapters) && payload.focusChapters.length
        ? payload.focusChapters
        : [9, 10, 11, 13],
      createdAt: new Date().toLocaleString('vi-VN')
    };

    data.accounts.push(newAcc);
    switchOwner(data, newAcc.id);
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
    if (session && !payload.local) return session.signIn('login', payload);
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

    switchOwner(data, found.id);
    data.role = found.role || 'student';
    if (!safeWrite(data, 'account')) return { ok: false, error: 'Không thể lưu hồ sơ. Hãy kiểm tra bộ nhớ và quyền lưu dữ liệu của trình duyệt.' };
    return { ok: true, user: sanitizeUser(found) };
  }

  function loginQuickDemo(role) {
    if (session?.user) return {ok:false, error:'Vui lòng đăng xuất trước khi mở hồ sơ mẫu.'};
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
          ? 'Minh họa bài giảng bằng mô phỏng và ví dụ'
          : 'Luyện tập các chủ đề còn hay nhầm',
        focusChapters: [9, 10, 11, 13],
        createdAt: new Date().toLocaleString('vi-VN')
      };
      data.accounts.push(acc);
    }
    if (acc.id !== 'demo_' + targetRole || acc.passwordHash !== hashLocalSecret('mathhelp123')) {
      return { ok: false, error: 'Hãy đăng nhập bằng email và mật khẩu của tài khoản này.' };
    }
    acc.role = targetRole;
    switchOwner(data, acc.id);
    data.role = targetRole;
    if (!safeWrite(data, 'account')) return { ok: false, error: 'Không thể lưu hồ sơ. Hãy kiểm tra bộ nhớ và quyền lưu dữ liệu của trình duyệt.' };
    return { ok: true, user: sanitizeUser(acc) };
  }

  function logoutAccount() {
    if (session?.user) return session.signOut();
    const data = safeRead();
    switchOwner(data, null);
    return safeWrite(data, 'account');
  }

  function updateProfile(patch) {
    if (session?.user) return session.update('profile', patch);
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
    if (session?.user) return session.update('password', {currentPassword, newPassword});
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
    return JSON.stringify({ ...workspace(data), version: DATA_VERSION, exportedAt: new Date().toISOString(), app: 'MathHelp' }, null, 2);
  }

  // Bản cũ không rõ chủ chỉ được tải về theo yêu cầu, không tự gắn cho tài khoản nào.
  function getLegacy() {
    try {
      const parsed = JSON.parse(global.localStorage.getItem(STORAGE_KEY));
      const signedIn = parsed.accounts?.some(a => a?.id === parsed.currentUserId);
      const raw = isRecord(parsed.profiles) ? parsed.profiles.legacy : parsed.accounts?.length && !signedIn ? parsed : null;
      if (!raw) return null;
      const copy = workspace(raw);
      const used = copy.feedbackNotes.length || Object.values(copy.progressByCourse).some(p => Object.keys(p.lessonStatus).length || Object.keys(p.quizResults).length);
      return used ? JSON.stringify({ ...copy, version: DATA_VERSION, app: 'MathHelp' }, null, 2) : null;
    } catch { return null; }
  }

  function importProgressAndSettings(jsonStr) {
    try {
      const parsed = JSON.parse(String(jsonStr || ''));
      const separated = isRecord(parsed?.progressByCourse);
      const single = isRecord(parsed?.lessonStatus) || isRecord(parsed?.quizResults);
      if (!isRecord(parsed) || !(separated || single || isRecord(parsed.settings))) {
        return { ok: false, error: 'Tệp JSON không hợp lệ.' };
      }
      const data = safeRead();
      if (separated) {
        for (const id of Courses.ids) {
          if (isRecord(parsed.progressByCourse[id])) data.progressByCourse[id] = cleanProgress(id, parsed.progressByCourse[id]);
        }
      } else if (single) {
        // Tệp sao lưu cũ chỉ có môn Đại số và không động tới môn khác. Trường thiếu giữ nguyên bản đang có.
        data.progressByCourse.dstt = cleanProgress('dstt', { ...data.progressByCourse.dstt, ...parsed });
      }
      if (parsed.settings && typeof parsed.settings === 'object') {
        data.settings = normalizeSettings(parsed.settings);
      }
      if (parsed.app === 'MathHelp' && Array.isArray(parsed.feedbackNotes)) data.feedbackNotes = workspace(parsed).feedbackNotes;
      if (Courses.isKnown(parsed.lastCourseId)) data.lastCourseId = parsed.lastCourseId;
      if (!safeWrite(data, 'import')) return { ok: false, error: 'Không thể lưu dữ liệu trên trình duyệt này.' };
      return { ok: true };
    } catch (e) {
      return { ok: false, error: 'Không thể đọc dữ liệu JSON. Vui lòng kiểm tra định dạng tệp.' };
    }
  }

  function getSummary(courseId) {
    const course = Courses.get(courseId);
    const data = safeRead();
    const { lastLessonId, lessonStatus, quizResults } = data.progressByCourse[course.id];
    const count = (ids, status) => ids.filter((id) => lessonStatus[id] === status).length;
    const completed = count(course.lessonIds, 'completed');
    const user = getCurrentUser();
    return {
      role: data.role,
      roleLabel: user ? user.fullName : getRoleLabel(data.role),
      user,
      lastLessonId,
      completed,
      inProgress: count(course.lessonIds, 'in_progress'),
      started: Object.values(lessonStatus).some(value => value === 'in_progress' || value === 'completed'),
      totalLessons: course.lessonIds.length,
      pct: Math.round((completed / course.lessonIds.length) * 100),
      coreCompleted: count(course.coreIds, 'completed'),
      coreTotal: course.coreIds.length,
      quizSolved: course.quizIds.filter((id) => quizResults[id]?.latest ?? quizResults[id]?.correct).length,
      totalQuizzes: course.quizIds.length
    };
  }

  global.MathHelpStorage = {
    DEFAULT_SETTINGS,
    getState,
    getProgress,
    setLastCourse,
    setRole,
    getRoleLabel,
    getLessonStatus,
    setLessonStatus,
    touchLesson,
    recordQuizResult, recordCheck, savePosition,
    saveExam(id,exam,score) {
      return editProgress(id,'exam',p=>{
        p.exam=exam;
        if (score) p.scores.push(score);
      });
    },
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
    getLegacy,
    REVIEW_GAP,
    importProgressAndSettings
  };
})(window);
