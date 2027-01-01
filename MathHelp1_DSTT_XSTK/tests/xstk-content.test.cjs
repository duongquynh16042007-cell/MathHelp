'use strict';
// Kiểm tra danh mục môn, đường dẫn và nội dung của cả hai môn.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const context = vm.createContext({ console });
context.window = context;
for (const name of ['math-render', 'course-registry', 'xstk-engine', 'data-lessons', 'data-quizzes', 'xstk-lessons', 'xstk-quizzes']) {
  vm.runInContext(fs.readFileSync(path.join(root, 'js', name + '.js'), 'utf8'), context, { filename: name + '.js' });
}
const Courses = context.MathHelpCourses;
const same = (actual, expected) => assert.deepEqual(JSON.parse(JSON.stringify(actual)), expected);

test('Môn đang xem trên trang giới thiệu được ưu tiên hơn môn học gần nhất', () => {
  const page = vm.createContext({
    document: { body: { dataset: {} } },
    location: { hash: '#trai-nghiem' },
    MathHelpStorage: { getState: () => ({ lastCourseId: 'dstt' }) }
  });
  vm.runInContext(fs.readFileSync(path.join(root, 'js/course-registry.js'), 'utf8'), page);
  const { currentId } = page.MathHelpCourses;
  assert.equal(currentId(), 'dstt');
  page.document.body.dataset.courseId = 'xstk';
  assert.equal(currentId(), 'xstk');
  page.location.hash = '#/lesson/3';
  assert.equal(currentId(), 'dstt');
});

for (const id of ['dstt', 'xstk']) {
  test(id + ': danh mục khớp với dữ liệu bài học và câu hỏi', () => {
    const course = Courses.get(id);
    const { lessons, quizzes } = Courses.data(id);
    same(lessons.map(l => l.id), JSON.parse(JSON.stringify(course.lessonIds)));
    same(quizzes.map(q => q.id), JSON.parse(JSON.stringify(course.quizIds)));
    same(lessons.filter(l => l.isCore).map(l => l.id), JSON.parse(JSON.stringify(course.coreIds)));
    same(course.chapters.flatMap(c => [...c.ids]).sort((a, b) => a - b), [...course.lessonIds]);
    assert.equal(new Set(quizzes.map(q => q.id)).size, quizzes.length);
    for (const quiz of quizzes) {
      assert.ok(course.lessonIds.includes(quiz.lessonId), quiz.id);
      if (quiz.type === 'numeric') assert.ok(Number.isFinite(quiz.answer) && quiz.tolerance > 0, quiz.id);
      else assert.equal(quiz.options.filter(o => o.correct).length, 1, quiz.id);
    }
    for (const lesson of lessons) assert.equal(lesson.quickCheck.options.filter(o => o.correct).length, 1, 'quickCheck ' + lesson.id);
  });
}

test('Mỗi bài xstk có đủ phần học, ba mức luyện tập và nguồn giáo án', () => {
  const { lessons, quizzes } = Courses.data('xstk');
  for (const lesson of lessons) {
    for (const field of ['title', 'summary', 'sourceNote']) assert.ok(lesson[field], lesson.id + ' ' + field);
    for (const field of ['objectives', 'prerequisites', 'formulas', 'sections', 'examples', 'mistakes', 'keywords']) {
      assert.ok(lesson[field].length > 0, lesson.id + ' ' + field);
    }
    assert.match(lesson.sourceNote, /\.pdf/);
    const own = quizzes.filter(q => q.lessonId === lesson.id);
    same(own.map(q => q.level), ['Nhận biết', 'Thông hiểu', 'Vận dụng','Nhận biết', 'Thông hiểu', 'Vận dụng']);
    assert.equal(own.filter(q => q.type === 'numeric').length, 4);
    own.forEach(q => assert.ok(q.hint && q.solutionHTML, q.id));
  }
  // Vị trí đáp án đúng không dồn vào một phương án.
  const places = quizzes.filter(q => q.type === 'mcq').map(q => q.options.find(o => o.correct).id);
  for (const id of 'abcd') assert.ok(places.filter(p => p === id).length >= 4, 'đáp án ' + id);
});

test('Nội dung không có giá trị hỏng và thẻ HTML cân bằng', () => {
  const { lessons, quizzes } = Courses.data('xstk');
  const walk = (value, at) => {
    if (typeof value === 'string') {
      assert.doesNotMatch(value, /undefined|NaN|\[object/, at);
      const stack = [];
      for (const [, close, tag, self] of value.matchAll(/<(\/?)([a-z][a-z0-9]*)[^>]*?(\/?)>/gi)) {
        if (self || /^(br|img|hr|input)$/i.test(tag)) continue;
        if (close) assert.equal(stack.pop(), tag, at + ' đóng thẻ ' + tag);
        else stack.push(tag);
      }
      same(stack, []);
    } else if (value && typeof value === 'object') Object.entries(value).forEach(([k, v]) => walk(v, at + '.' + k));
  };
  lessons.forEach(l => walk(l, 'bài ' + l.id));
  quizzes.forEach(q => walk(q, q.id));
});

test('Mọi liên kết từ bài xstk tới công cụ đều mở được với mẫu có thật', () => {
  for (const lesson of Courses.data('xstk').lessons) {
    const links = [...lesson.relatedTools, ...lesson.examples.map(e => e.toolLink).filter(Boolean)];
    for (const link of links) {
      const route = Courses.parse(link.route + (link.preset ? '?preset=' + link.preset : ''));
      assert.equal(route.valid, true, link.route + ' ' + link.preset);
      assert.equal(route.courseId, 'xstk');
    }
  }
});

test('Đường dẫn cũ vẫn thuộc Đại số, đường dẫn mới thuộc xstk', () => {
  same(Courses.parse('#/lesson/9'), { courseId: 'dstt', page: 'lesson', valid: true, lessonId: 9 });
  same(Courses.parse('#/practice?lesson=9').valid, true);
  assert.equal(Courses.parse('#/lesson/14').valid, false);
  assert.equal(Courses.parse('#/xstk/lesson/14').lessonId, 14);
  assert.equal(Courses.parse('#/xstk/lesson/15').valid, false);
  assert.equal(Courses.parse('#/tools/bayes').valid, false);
  assert.equal(Courses.parse('#/xstk/tools/bayes?preset=loi_san_pham').preset, 'loi_san_pham');
  assert.equal(Courses.parse('#/xstk/khong-co').valid, false);
  assert.equal(Courses.href('dstt', '/lesson/9'), '#/lesson/9');
  assert.equal(Courses.href('xstk', '/lesson/9'), '#/xstk/lesson/9');
});

test('Đọc số nhập: dấu phẩy, dấu chấm, phân số, phần trăm và mẫu số bằng 0', () => {
  const read = text => Courses.parseNumber(text);
  assert.equal(read('0,25').value, 0.25);
  assert.equal(read('0.25').value, 0.25);
  assert.equal(read('1/4').value, 0.25);
  assert.equal(read('25%').value, 0.25);
  assert.equal(read('1/0').ok, false);
  assert.equal(read('').reason, 'empty');
  assert.equal(read('abc').reason, 'nan');
});
