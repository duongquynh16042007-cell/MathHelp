'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { buildPreview, OUTPUT } = require('../../scripts/build-preview');
const quizBank = require('../../server/data/quiz-bank');

test('bản xem trước index.html khớp với mã trong public/ (nếu lỗi: npm run build:preview)', () => {
  assert.ok(fs.readFileSync(OUTPUT, 'utf8').replaceAll('\r\n', '\n') === buildPreview());
});

test('bản xem trước không chứa đáp án hay lời giải của câu luyện tập', () => {
  const html = buildPreview();
  for (const quiz of quizBank) {
    const solution = JSON.stringify(quiz.solutionHTML).slice(1, -1).replaceAll('<', '\\u003c');
    assert.ok(!html.includes(solution), quiz.id);
  }
  assert.doesNotMatch(html, /\\"(correct|answer|tolerance|solutionHTML)\\":/);
});
