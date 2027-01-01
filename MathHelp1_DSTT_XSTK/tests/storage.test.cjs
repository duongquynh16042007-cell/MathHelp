'use strict';
// Kiểm tra tách tiến độ theo môn, chuyển bản lưu cũ và nhập tệp sao lưu.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const KEY = 'mathhelp_demo_state_v1';
const LEGACY = {
  role: 'instructor', lastLessonId: 9, lessonStatus: { 9: 'completed', 3: 'in_progress' },
  quizResults: { 'q9-1': { correct: true, attempts: 2 } }, settings: { theme: 'dark', fontScale: 'lg' },
  feedbackNotes: [{ id: 1, name: 'An', topic: 't', message: 'ghi chú' }],
  accounts: [{ id: 'u1', fullName: 'Người thử', username: 'thu', role: 'student' }], currentUserId: 'u1'
};

// Mỗi lần gọi là một lần mở trang mới trên cùng bộ nhớ trình duyệt.
function open(memory, { full = false } = {}) {
  const context = vm.createContext({
    console, CustomEvent: class { constructor(type, init) { Object.assign(this, { type }, init); } }, dispatchEvent() {},
    localStorage: { getItem: k => memory.get(k) ?? null, setItem(k, v) { if (full) throw new Error('quota'); memory.set(k, String(v)); }, removeItem: k => memory.delete(k) }
  });
  context.window = context;
  for (const name of ['course-registry', 'storage']) vm.runInContext(fs.readFileSync(path.join(__dirname, '../js', name + '.js'), 'utf8'), context);
  return context.MathHelpStorage;
}
const plain = value => JSON.parse(JSON.stringify(value));

test('Bản lưu cũ chuyển nguyên vẹn vào Đại số và chỉ chuyển một lần', () => {
  const memory = new Map([[KEY, JSON.stringify(LEGACY)]]);
  let store = open(memory);
  assert.deepEqual(plain(store.getProgress('dstt').quizResults), LEGACY.quizResults);
  assert.equal(store.getSummary('dstt').lastLessonId, 9);
  assert.equal(store.getSummary('dstt').completed, 1);
  assert.equal(store.getSummary('xstk').started, false);

  store.touchLesson(2, 'xstk');
  store.recordQuizResult('xstk-q02-01', true, 'xstk');
  store.setLessonStatus(3, 'completed', 'dstt');
  const first = memory.get(KEY);
  // Mở lại nhiều lần không lấy lại ba trường cũ.
  store = open(memory);
  store = open(memory);
  assert.equal(memory.get(KEY), first);
  assert.equal(store.getLessonStatus(3, 'dstt'), 'completed');
  assert.equal(store.getLessonStatus(3, 'xstk'), 'not_started');
  assert.equal(store.getProgress('xstk').lastLessonId, 2);
  assert.equal(store.getProgress('dstt').quizResults['q9-1'].correct, true);
  assert.equal(store.getProgress('dstt').quizResults['xstk-q02-01'], undefined);
  const state = store.getState();
  assert.equal(state.role, 'instructor');
  assert.equal(state.settings.theme, 'dark');
  assert.equal(state.feedbackNotes.length, 1);
  assert.equal(state.currentUserId, 'u1');
  assert.equal(state.lastCourseId, 'dstt');
});

test('Cùng số bài ở hai môn là hai trạng thái khác nhau', () => {
  const store = open(new Map());
  store.setLessonStatus(3, 'completed', 'dstt');
  store.touchLesson(3, 'xstk');
  assert.equal(store.getLessonStatus(3, 'dstt'), 'completed');
  assert.equal(store.getLessonStatus(3, 'xstk'), 'in_progress');
  store.resetProgress('xstk');
  assert.equal(store.getLessonStatus(3, 'dstt'), 'completed');
  assert.equal(store.getSummary('xstk').started, false);
});

test('Nhập tệp sao lưu cũ chỉ thay Đại số, tệp mới thay từng môn', () => {
  const store = open(new Map());
  store.recordQuizResult('xstk-q01-01', true, 'xstk');
  assert.equal(store.importProgressAndSettings(JSON.stringify(LEGACY)).ok, true);
  assert.equal(store.getSummary('dstt').quizSolved, 1);
  assert.equal(store.getSummary('xstk').quizSolved, 1);

  const other = open(new Map());
  assert.equal(other.importProgressAndSettings(store.exportAllData()).ok, true);
  assert.equal(other.getSummary('dstt').quizSolved, 1);
  assert.equal(other.getSummary('xstk').quizSolved, 1);
  assert.equal(other.importProgressAndSettings('[]').ok, false);
  assert.equal(other.importProgressAndSettings('{').ok, false);
});

test('Bản lưu hỏng được cất riêng, bộ nhớ đầy báo không lưu được', () => {
  const memory = new Map([[KEY, '{hỏng']]);
  open(memory).touchLesson(1, 'dstt');
  assert.ok([...memory].some(([key, value]) => key !== KEY && value === '{hỏng'));
  assert.equal(open(new Map(), { full: true }).recordQuizResult('q9-1', true, 'dstt'), null);
});
