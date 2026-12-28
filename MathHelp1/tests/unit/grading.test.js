'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const quizBank = require('../../server/data/quiz-bank');
const { gradeAnswer, parseNumericAnswer, publicQuizzes } = require('../../server/services/quizzes');
const { summarize } = require('../../server/services/progress');
const { usernameFromEmail } = require('../../server/services/users');
const { assertSafeTestUrl } = require('../helpers/test-db');

const quiz = (id) => quizBank.find((q) => q.id === id);

/* Đáp án đối chiếu ĐỘC LẬP: câu số được tính lại từ đề bài, không đọc từ quiz-bank. */
const norm2 = (v) => v.reduce((s, x) => s + x * x, 0);
const sum = (v) => v.reduce((s, x) => s + x, 0);
const abs = (v) => v.map(Math.abs);
const NUMERIC_ANSWERS = {
  'q9-2': norm2([6 - 5, 0 - 2, 0 - -1]),                                             // ||b - p||²
  'q10-2': 2 * 3 - 1 * 1,                                                            // det
  'q10-3': sum(abs([3, -4, 0])) + Math.sqrt(norm2([3, -4, 0])) + Math.max(...abs([3, -4, 0])),
  'q10-4': Math.max(sum(abs([1, -2])), sum(abs([3, 4]))),                            // chuẩn hàng
  'q11-2': 3,                                                                        // = dim N(A - 2I)
  'q11-3': Math.sqrt(900) + Math.sqrt(225),
  'q13-3': norm2([1, 2, 4, 8])                                                       // hạng 1: k = ||A||_F²
};
/* Câu trắc nghiệm: đối chiếu theo NỘI DUNG phương án đúng, suy từ lý thuyết. */
const MCQ_ANSWERS = {
  'q9-1': /^AᵀA x̂ = Aᵀb$/,
  'q9-3': /p ∈ C\(A\) vẫn duy nhất/,
  'q9-4': /^P² = P, Pᵀ = P và I − P là ma trận chiếu lên N\(Aᵀ\)$/,
  'q10-1': /^Xác định dương$/,          // x₁²+6x₁x₂+10x₂² = (x₁+3x₂)²+x₂² > 0
  'q11-1': /^Các vector riêng/,
  'q11-4': /^r cột đầu của U là cơ sở trực chuẩn của C\(A\)/,
  'q13-1': /^U⁻¹ A V = Σ/,
  'q13-2': /^AA⁺ = Iₘ và A⁺A = Iₙ$/,
  'q13-4': /^A⁺ = Aᵀ\(AAᵀ\)⁻¹/
};

test('16 câu gốc và 91 câu bổ sung, mỗi bài trọng tâm 4 câu, ID không trùng', () => {
  assert.equal(quizBank.length, 107);
  assert.equal(new Set(quizBank.map((q) => q.id)).size, 107);
  for (const lesson of [9, 10, 11, 13]) assert.equal(quizBank.filter((q) => q.lessonId === lesson).length, 4);
  assert.equal(Object.keys(NUMERIC_ANSWERS).length + Object.keys(MCQ_ANSWERS).length, 16);
});

for (const [id, value] of Object.entries(NUMERIC_ANSWERS)) {
  test(`chấm ${id} (nhập số) khớp giá trị tính độc lập`, () => {
    assert.equal(gradeAnswer(quiz(id), { value }).isCorrect, true);
    assert.equal(gradeAnswer(quiz(id), { value: value + 1 }).isCorrect, false);
  });
}

for (const [id, pattern] of Object.entries(MCQ_ANSWERS)) {
  test(`chấm ${id} (trắc nghiệm) đúng duy nhất một phương án`, () => {
    for (const option of quiz(id).options) {
      assert.equal(gradeAnswer(quiz(id), { optionId: option.id }).isCorrect, pattern.test(option.text), option.text);
    }
  });
}

test('đọc số: dấu phẩy, rỗng, vô hạn, quá lớn', () => {
  assert.equal(parseNumericAnswer(' 6,0 '), 6);
  assert.equal(parseNumericAnswer('-1.5'), -1.5);
  assert.equal(parseNumericAnswer('1000000'), 1e6);
  for (const bad of ['', '   ', 'abc', 'Infinity', 'NaN', '1000001', '-1000001', '1,2,3', '6 6']) {
    assert.equal(parseNumericAnswer(bad), null, `"${bad}" phải bị từ chối`);
  }
});

test('ngưỡng sai số: đúng bằng 1e-3 thì nhận, vượt thì không', () => {
  for (const ok of ['5.999', '6.001', '6,0005']) assert.equal(gradeAnswer(quiz('q9-2'), { value: ok }).isCorrect, true, ok);
  for (const no of ['5.9989', '6.0011']) assert.equal(gradeAnswer(quiz('q9-2'), { value: no }).isCorrect, false, no);
  const noTolerance = { type: 'numeric', answer: 1 };
  assert.equal(gradeAnswer(noTolerance, { value: 1.0009 }).isCorrect, true);
  assert.equal(gradeAnswer(noTolerance, { value: 1.0011 }).isCorrect, false);
});

test('danh sách công khai không chứa đáp án, gợi ý hay lời giải', () => {
  const json = JSON.stringify(publicQuizzes);
  for (const secret of ['"correct"', '"answer"', '"tolerance"', '"solutionHTML"', '"hint"']) {
    assert.equal(json.includes(secret), false, secret);
  }
  const allowed = new Set(['id', 'lessonId', 'type', 'title', 'questionHTML', 'options', 'unitHint']);
  for (const q of publicQuizzes) assert.ok(Object.keys(q).every((key) => allowed.has(key)));
});

test('phần trăm tiến độ: 1/54 = 2%, trọng tâm đếm riêng', () => {
  const s = summarize({ 9: 'completed', 1: 'in_progress', 2: 'not_started' }, { a: { correct: true }, b: { correct: false } });
  assert.deepEqual([s.completed, s.pct, s.coreCompleted, s.inProgress, s.quizSolved], [1, 2, 1, 1, 1]);
});

test('sinh username hợp lệ từ mọi email', () => {
  for (const email of ['a@b.vn', '+++@b.vn', 'minh.anh+k65@b.vn', '.x@b.vn', 'x'.repeat(64) + '@b.vn']) {
    assert.match(usernameFromEmail(email), /^[a-z0-9][a-z0-9._-]{2,39}$/);
  }
});

test('không cho chạy test trên DB thật', () => {
  assert.throws(() => assertSafeTestUrl('postgresql://u:p@h/mathhelp', ''), /_test/);
  assert.throws(() => assertSafeTestUrl('postgresql://u:p@h/x_test', 'postgresql://a:b@h2/x_test'), /trùng/);
  assert.throws(() => assertSafeTestUrl(undefined, ''), /Thiếu/);
});
