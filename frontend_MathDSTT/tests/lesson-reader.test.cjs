'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

// Load the production scripts in their browser order, without a user session.
const context = vm.createContext({ window: {} });
for (const file of ['math-render', 'data-lessons', 'lesson-reader']) {
  const filename = path.join(__dirname, '../js', file + '.js');
  vm.runInContext(fs.readFileSync(filename, 'utf8'), context, { filename });
}
const { MATHHELP_LESSONS: lessons, MathLessonReader: reader, MathRender: math } = context.window;
const esc = math.escapeHTML;
const fingerprints = [
  'A ⊙ B', 'A⁻¹CB⁻¹', 'tⁿ det A', 'N(Aᵀ)', 'Axₚ = b', 'dim N(Aᵀ) = m − r',
  'SΛᵏS⁻¹', 'QᵀQ = I', 'aaᵀ / (aᵀa)', 'A = LLᵀ', 'VᵀV = Iₙ', 'A = U⁻¹V', '(A⁺A)ᴴ = A⁺A'
];

test('Đủ 13 bài, 34 mục lý thuyết, 27 ví dụ, 52 lựa chọn và 5 mục lưu ý', () => {
  assert.deepEqual(Array.from(lessons, l => l.id), Array.from({length: 13}, (_, i) => i + 1));
  assert.equal(lessons.flatMap(l => l.sections).length, 34);
  assert.equal(lessons.flatMap(l => l.examples).length, 27);
  assert.equal(lessons.flatMap(l => l.quickCheck.options).length, 52);
  assert.equal(lessons.filter(l => l.cautions?.length).length, 5);
});

for (const lesson of lessons) {
  test(lesson.code + ' · nội dung, thứ tự, công thức và liên kết của hai chế độ đọc', () => {
    const withNotes = reader.buildSteps(lesson, true);
    const withoutNotes = reader.buildSteps(lesson, false);
    const expected = ['sec-objectives', ...lesson.sections.map(s => s.id), 'sec-examples',
      ...(lesson.cautions?.length ? ['sec-cautions'] : []), 'sec-mistakes', 'sec-quickcheck'];
    assert.deepEqual(Array.from(withNotes, s => s.id), expected);
    assert.deepEqual(withoutNotes, withNotes.filter(s => s.id !== 'sec-cautions'));
    assert.equal(new Set(expected).size, expected.length);
    const lines = reader.formulas(lesson);
    assert.ok(lines.some(line => line.text.includes(fingerprints[lesson.id - 1])));
    for (const line of lines) {
      assert.ok(line.text.trim());
      for (const id of line.targets) assert.ok(expected.includes(id), 'Liên kết sai tới ' + id);
    }
    for (const s of withNotes) {
      assert.ok(s.html.trim() && s.title.trim());
      assert.doesNotMatch(s.html, /undefined|NaN|\[object Object\]|Nguồn tài liệu/);
      if (s.id !== 'sec-objectives') assert.ok(lines.some(line => line.targets.includes(s.id)), s.id);
      assert.doesNotMatch(reader.navigationTitle(s), /^(?:[IVX]+|\d+)\.\s/);
      const article = reader.sectionHTML(s, true);
      const card = reader.sectionHTML(s, false);
      assert.ok(article.includes('id="' + s.id + '"') && card.includes('id="' + s.id + '"'));
      assert.ok(article.includes('<h2>' + esc(s.title) + '</h2>' + s.html + '</section>'));
      assert.ok(card.includes('>' + esc(s.title) + '</h2>') && card.endsWith('>' + s.html + '</div>'));
    }
    const part = id => withNotes.find(s => s.id === id).html;
    for (const s of lesson.sections) assert.equal(part(s.id), s.html);
    for (const text of lesson.objectives) assert.ok(part('sec-objectives').includes(esc(text)));
    for (const text of lesson.mistakes) assert.ok(part('sec-mistakes').includes(esc(text)));
    for (const c of lesson.cautions || []) {
      assert.ok(part('sec-cautions').includes(esc(c.title)) && part('sec-cautions').includes(esc(c.body)));
    }

    const examples = part('sec-examples');
    let position = -1;
    for (const ex of lesson.examples) {
      for (const value of [esc(ex.title), ex.statementHTML, ...ex.stepsHTML]) {
        position = examples.indexOf(value, position + 1);
        assert.ok(position >= 0, ex.title);
      }
      if (ex.toolLink) {
        const { route, preset } = ex.toolLink;
        assert.ok(examples.includes('href="' + route + (preset ? '?preset=' + encodeURIComponent(preset) : '') + '"'));
      }
    }
    const quiz = part('sec-quickcheck');
    const qc = lesson.quickCheck;
    assert.ok(quiz.includes(qc.questionHTML) && quiz.includes(esc(qc.hint)) && qc.explanation.trim());
    assert.equal(qc.options.filter(o => o.correct).length, 1);
    assert.equal(new Set(qc.options.map(o => o.id)).size, 4);
    assert.deepEqual(Array.from(quiz.matchAll(/name="lesson-qc" value="([^"]+)"/g), m => m[1]),
      Array.from(qc.options, o => o.id));
    for (const option of qc.options) assert.ok(quiz.includes('<span>' + esc(option.text) + '</span>'));
  });
}
