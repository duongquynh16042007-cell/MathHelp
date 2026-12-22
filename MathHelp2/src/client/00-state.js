/* ========================================================================
   1. HỌC LIỆU VÀ TRẠNG THÁI KHÁCH (localStorage)
   ======================================================================== */
const STORE_KEY = 'mathhelp_standalone_mvp_v1';
const CHAPTERS = CONTENT.chapters;
const APPLICATIONS = CONTENT.applications;
const INSTRUCTOR_GUIDE = CONTENT.instructorGuide;
const PRESETS_3D = CONTENT.presets3d;
const PRESETS_2D = CONTENT.presets2d;
// Bản máy chủ nhận câu hỏi không kèm đáp án; bản ngoại tuyến có đủ để tự chấm.
const QUESTIONS = CONTENT.questions || JSON.parse(document.getElementById('mh-questions').textContent);
const COMPREHENSIVE_EXAM = QUESTIONS.filter((q) => q.kind === 'exam').sort((a, b) => a.position - b.position);
const questionsOf = (chId) => QUESTIONS.filter((q) => q.kind === 'chapter' && q.chapter === chId).sort((a, b) => a.position - b.position);
const questionById = (id) => QUESTIONS.find((q) => q.id === id);

const isObject = (x) => Boolean(x) && typeof x === 'object' && !Array.isArray(x);
const clampInt = (x, lo, hi, d) => (Number.isInteger(Number(x)) ? Math.max(lo, Math.min(hi, Number(x))) : d);

function loadGuestState() {
  let p = {};
  try { p = JSON.parse(localStorage.getItem(STORE_KEY)) || {}; } catch (e) { p = {}; }
  const currentChapter = clampInt(p.currentChapter || 1, 1, 13, 1);
  const currentStep = clampInt(p.currentStep || 0, 0, 5, 0);
  return {
    theme: p.theme === 'dark' ? 'dark' : 'light',
    reduceMotion: Boolean(p.reduceMotion),
    currentChapter, currentStep,
    started: Boolean(p.started) || currentChapter > 1 || currentStep > 0,
    completed: isObject(p.completed) ? p.completed : {},
    quizCorrect: isObject(p.quizCorrect) ? p.quizCorrect : {},
    attempts: Array.isArray(p.attempts) ? p.attempts.filter((a) => isObject(a) && typeof a.questionId === 'string') : [],
    exams: Array.isArray(p.exams) ? p.exams.filter((x) => isObject(x) && Array.isArray(x.answers)) : []
  };
}

let account = null; // { id, username, role } khi đã đăng nhập ở bản máy chủ
let appState = loadGuestState();
let guestStorageOk = true;

function saveGuestState() {
  if (account) return;
  try { localStorage.setItem(STORE_KEY, JSON.stringify(appState)); guestStorageOk = true; } catch (e) { guestStorageOk = false; }
}
function updateFooterNote() {
  const note = document.getElementById('footer-progress-note');
  if (note) note.textContent = completedCount() + ' / 13 chương hoàn thành' + (guestStorageOk ? '' : ' (trình duyệt không cho lưu)');
}
const systemReducesMotion = () => Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

function newRequestId() {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}
const formatTime = (ms) => new Date(ms).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' });

/* ---- Thao tác của người học. accountActions được gán ở bản máy chủ. ---- */
let accountActions = null;
const actions = {
  setPosition(chapter, step) {
    if (appState.started && appState.currentChapter === chapter && appState.currentStep === step) return;
    appState.currentChapter = chapter; appState.currentStep = step; appState.started = true;
    if (account) accountActions.queue({ type: 'position', chapter, step });
    saveGuestState();
  },
  setCompleted(chapter, value) {
    if (Boolean(appState.completed[chapter]) === value) return;
    if (value) appState.completed[chapter] = true; else delete appState.completed[chapter];
    if (account) accountActions.queue({ type: 'complete', chapter, value });
    saveGuestState();
    updateFooterNote();
  },
  savePrefs() {
    if (account) accountActions.queue({ type: 'prefs', theme: appState.theme, reduceMotion: appState.reduceMotion });
    saveGuestState();
  },
  /** Chỉ đặt lại chương và vị trí học, không đụng lịch sử làm bài. */
  async resetProgress() {
    if (account) { await accountActions.reset(); } else {
      appState.completed = {}; appState.currentChapter = 1; appState.currentStep = 0; appState.started = false;
      saveGuestState();
    }
    updateFooterNote();
  },
  /** Chỉ xóa lượt trả lời, lịch sử đề và dấu câu đã giải. */
  async clearHistory() {
    if (account) { await accountActions.clearHistory(); } else {
      appState.attempts = []; appState.exams = []; appState.quizCorrect = {};
      saveGuestState();
    }
  }
};

/* ---- Chấm bài. `backend.grade` do 70-local.js hoặc 70-sync.js cung cấp. ---- */
let backend = null;
const MAX_LOCAL_ATTEMPTS = 1000;
const MAX_LOCAL_EXAMS = 50;

function recordGuestAttempts(items, exam) {
  const at = Date.now();
  items.filter((r) => r.option !== null).forEach((r) => {
    appState.attempts.push({ questionId: r.questionId, version: r.version, option: r.option, correct: r.correct, at });
    if (r.correct) appState.quizCorrect[r.questionId] = true;
  });
  appState.attempts = appState.attempts.slice(-MAX_LOCAL_ATTEMPTS);
  if (exam) {
    appState.exams.unshift({ id: at, at, correct: exam.correct, blank: exam.blank, total: exam.total, answers: items.map((r) => ({ questionId: r.questionId, version: r.version, option: r.option, correct: r.correct })) });
    appState.exams = appState.exams.slice(0, MAX_LOCAL_EXAMS);
  }
  saveGuestState();
}
function guestResults() {
  return Results.summarizeResults({
    chapters: CHAPTERS, questions: QUESTIONS, attempts: appState.attempts, exams: appState.exams,
    completed: appState.completed, legacySolved: appState.quizCorrect,
    position: { started: appState.started, chapter: appState.currentChapter, step: appState.currentStep }
  });
}
