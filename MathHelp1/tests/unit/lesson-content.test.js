'use strict';
// Kiểm tra nội dung 54 bài: đủ thành phần, công thức dựng được, bản đồ môn học khớp, số câu khớp giao diện.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const kit = require('../../public/js/lesson-kit.js');
const { FILES, runLessonFiles } = require('../../server/data/lessons');
const { TOTAL_LESSONS } = require('../../server/constants');
const quizBank = require('../../server/data/quiz-bank');

const read = (file) => fs.readFileSync(path.join(__dirname, '../../public', file), 'utf8');
const { MATHHELP_LESSONS, MATHHELP_COURSE } = runLessonFiles();
const lessons = Array.from(MATHHELP_LESSONS); // mảng tạo trong vm khác kiểu với mảng của test


test('cú pháp viết gọn: phân số, mũ, cận, bảng; ký tự < được chuyển an toàn', () => {
  assert.equal(kit.inline('x^2 < y_{10}'), 'x<sup>2</sup> &lt; y<sub>10</sub>');
  assert.match(kit.inline('#{a}{√{b}}'), /class="num">a<.*class="den">√<span class="math-sqrt">b</);
  assert.match(kit.inline('∫_{0}^{1} x dx'), /math-lims"><span>1<\/span><span>0<\/span>/);
  assert.equal(kit.html('- a\n- **b**'), '<ul><li>a</li><li><strong>b</strong></li></ul>');
  assert.match(kit.html('| | X\n| |a| | 2'), /<th><\/th><th>X<\/th>.*<td>\|a\|<\/td><td>2<\/td>/);
  assert.throws(() => kit.inline('**quên đóng'));
  assert.throws(() => kit.inline('#{thiếu'));
});

test('bài nào cũng có phần Hiểu nhanh, 5 công thức, mục lý thuyết, ví dụ, lỗi thường gặp và câu tự kiểm tra', () => {
  assert.equal(lessons.length, TOTAL_LESSONS);
  for (const l of lessons) {
    assert.ok(l.plainHTML && l.objectives.length && l.sections.length && l.examples.length && l.mistakes.length, l.code);
    assert.equal(l.formulas.length, 5, l.code);
    assert.equal(l.quickCheck.options.filter((o) => o.correct).length, 1, l.code);
    assert.doesNotMatch(JSON.stringify(l), /undefined|NaN|\*\*|[#@√]\{/, l.code);
  }
});

test('mọi hàng trong một bảng có cùng số cột', () => {
  for (const l of lessons) {
    for (const s of l.sections) {
      for (const [table] of s.html.matchAll(/<table class="lesson-table">.*?<\/tbody>/g)) {
        const widths = table.split('<tr>').filter((r) => /<t[hd]>/.test(r) && !r.includes('math-matrix'))
          .map((r) => r.match(/<t[hd]>/g).length);
        assert.equal(new Set(widths).size, 1, `${l.code}: ${s.title} (${widths})`);
      }
    }
  }
});

test('hình minh họa của 41 bài mới vẽ được, không có tọa độ hỏng', () => {
  const withFigure = lessons.filter((l) => l.figure);
  assert.equal(withFigure.length, 41);
  for (const l of withFigure) {
    const svg = kit.figureSVG(l.figure, 1.1);
    assert.match(svg, /<path/, l.code);
    assert.doesNotMatch(svg, /NaN|Infinity|undefined/, l.code);
  }
});

test('mỗi bài thuộc đúng một chương; mọi trang nạp đủ tệp; bài nào cũng có câu luyện tập', () => {
  assert.deepEqual(Array.from(MATHHELP_COURSE.SUBJECTS).flatMap((s) => Array.from(s.ids)), lessons.map((l) => l.id));
  for (const page of ['app.html', 'index.html', 'settings.html']) {
    const loaded = [...read(page).matchAll(/src="js\/([^"]+)"/g)].map((m) => m[1]).filter((f) => FILES.includes(f));
    assert.deepEqual(loaded, FILES, page);
  }
  for (const l of lessons) assert.ok(quizBank.some((q) => q.lessonId === l.id), l.code);
  assert.match(read('js/storage.js'), new RegExp(`TOTAL_QUIZZES = ${quizBank.length};`));
});
