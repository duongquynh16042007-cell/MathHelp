'use strict';
/* Đáp án các câu bổ sung được tính lại ĐỘC LẬP từ đề bài, không đọc từ ngân hàng câu hỏi. */
const test = require('node:test');
const assert = require('node:assert/strict');
const quizBank = require('../../server/data/quiz-bank');
const { gradeAnswer } = require('../../server/services/quizzes');

const { sqrt, exp, sin, cos, PI, hypot, log } = Math;
const sum = (a) => a.reduce((s, x) => s + x, 0);
/** Tích phân bằng quy tắc Simpson. */
function integral(f, a, b, n = 2000) {
  const h = (b - a) / n;
  let s = f(a) + f(b);
  for (let i = 1; i < n; i++) s += (i % 2 ? 4 : 2) * f(a + i * h);
  return (s * h) / 3;
}
const d = (f, x, h = 1e-4) => (f(x + h) - f(x - h)) / (2 * h);
const variance = (xs, ps) => sum(xs.map((x, i) => x * x * ps[i])) - sum(xs.map((x, i) => x * ps[i])) ** 2;
const F54 = { P: (x, y) => y * y, Q: (x, y, z) => x * z };

const EXPECTED = {
  'q1-1': 1 * 4 + 2 * -1 + -3 * 2,
  'q3-1': 2 * (3 * 2 - 4 * 1) - 1 * (0 * 2 - 4 * 0) + 0,
  'q5-1': 7 - 3,
  'q6-1': 5 - 3,
  'q7-1': 2 * (7 - 2),
  'q14-1': Array.from({ length: 1000 }, (_, i) => String(i).padStart(3, '0')).filter((s) => new Set(s).size === 3).length,
  'q15-1': (0.01 * 0.9) / (0.01 * 0.9 + 0.99 * 0.05),
  'q16-1': 1 / integral((x) => 2 - x, 0, 2),
  'q17-1': 0.05 * 90 + 0.95 * -10,
  'q17-2': variance([1, 2, 3], [0.2, 0.5, 0.3]),
  'q18-1': 1 / integral((x) => integral((y) => x * y, 0, 2, 20), 0, 1, 20),
  'q19-1': 4 + 9 + 2 * 2,
  'q19-2': (18 - 3 * 5) / (2 * 3),
  'q20-1': 10 / 4,
  'q20-2': integral((z) => exp(-z * z / 2) / sqrt(2 * PI), -12, (58 - 50) / 4),
  'q21-1': 12 / sqrt(36),
  'q21-2': sum([2, 4, 6, 8].map((x) => (x - 5) ** 2)) / 3,
  'q22-1': Math.ceil((1.96 * 15 / 3) ** 2),
  'q23-1': 1.96 * sqrt(0.5 * 0.5 / 100),
  'q24-1': (103 - 100) / (12 / sqrt(64)),
  'q25-1': (40 + 110) / (100 + 400),
  'q25-2': (0.58 - 0.5) / sqrt(0.25 / 100),
  'q26-1': (60 - (10 * 20) / 4) / (30 - 10 ** 2 / 4),
  'q27-1': 20 - 2,
  'q28-1': ((x) => (x * x - 5 * x + 6) / (x - 2))(2 + 1e-6),
  'q28-2': sin(3e-6) / sin(4e-6),
  'q29-1': Math.log1p(6e-7) / Math.expm1(2e-7),
  'q30-1': d((x) => x / (x + 1), 1),
  'q31-1': 2 + 0.12 * d(Math.cbrt, 8),
  'q31-2': 2 ** 5,
  'q32-1': Math.max(...Array.from({ length: 501 }, (_, i) => -((i / 100) ** 2) + 4 * (i / 100) + 1)),
  'q32-2': (0.01 - sin(0.01)) / 0.01 ** 3,
  'q34-1': integral((x) => 3 * x * x - 2 * x, 0, 2),
  'q34-2': d((x) => integral((t) => sqrt(t + 5), 1, x * x), 2),
  'q35-1': integral((u) => u, 0, 1),                                  // đổi biến u = 1/x
  'q36-1': d((t) => t ** 3, 2) / d((t) => t * t + 1, 2),
  'q37-1': integral((x) => 4 - x * x, -2, 2),
  'q37-2': integral((x) => 200 * x, 0, 0.3),
  'q38-1': integral((x) => x * x, 0, 3),
  'q38-2': integral(() => hypot(3, 4), 0, 2),
  'q39-1': sum(Array.from({ length: 60 }, (_, i) => 5 / 6 ** (i + 1))),
  'q40-1': (1e6 + 1) * 4 / 1e6,
  'q40-2': 1 / 2,
  'q41-1': integral((t) => hypot(-3 * sin(t), 3 * cos(t), 4), 0, 2),
  'q42-1': d((y) => d((x) => x ** 3 * y * y, 1), 2),
  'q43-1': d((s) => (1 + 0.8 * s) ** 2 + (2 + 0.6 * s) ** 2, 0),
  'q44-1': d((t) => (2 * t) ** 2 + 2 * t * (t + 1), 1),
  'q44-2': d((x) => (-x + sqrt(x * x - 4 * (x * x - 7))) / 2, 1),
  'q45-1': 2 ** 2 + (-3) ** 2 - 8 - 18,
  'q46-1': (10 / hypot(1, 2)) ** 2,                                   // bình phương khoảng cách từ O tới đường thẳng
  'q47-1': integral((x) => integral((y) => x + y, 0, 2, 20), 0, 1, 20),
  'q48-1': 2 * integral((r) => r ** 3, 0, 2),
  'q48-2': Math.abs(2 * -3 - 1 * 1),
  'q49-1': integral((x) => integral((z) => x + z, 0, 3, 20), 0, 2, 20),
  'q50-1': 2 * integral((r) => (6 - r * r) * r, 0, sqrt(6)),
  'q50-2': (2 / 3) * 27,
  'q51-1': integral((t) => 3 * t * 2 + 2 * t * 3, 0, 1),
  'q52-1': 2 ** 2 + 2 ** 3 - (1 + 0),
  'q52-2': integral(() => 0, 0, 3) + integral(() => 2 * 3, 0, 2) + integral(() => -2 * -1, 0, 3), // đáy, phải, trên; cạnh trái bằng 0
  'q53-1': d((x) => x * x * 2, 1) + d((y) => y * 3, 2) + d((z) => z * z, 3),
  'q53-2': 2 * 4 * 4,                                                 // F·n = 2 trên mặt cầu, diện tích 4π·2²
  'q54-1': d((x) => F54.Q(x, 2, 5), 1) - d((y) => F54.P(1, y, 5), 2)
};

/* Ví dụ có đáp số trong bài học: kiểm tra bằng cách tính số. */
const EXAMPLES = [
  ['bài 20: chuẩn', integral((z) => exp(-z * z / 2) / sqrt(2 * PI), -1, 1.5), 0.7745],
  ['bài 27: KTC β', 3.182 * sqrt(1.1 / 3) / sqrt(10), 0.609],
  ['bài 34: ∫ x(x²+1)³', integral((x) => x * (x * x + 1) ** 3, 0, 1), 1.875],
  ['bài 37: cardioid', 0.5 * integral((t) => (1 + cos(t)) ** 2, 0, 2 * PI), 1.5 * PI],
  ['bài 38: độ dài cung', integral((x) => sqrt(1 + x), 0, 3), 14 / 3],
  ['bài 47: ∬ xy', integral((x) => integral((y) => x * y, x * x, x, 20), 0, 1), 1 / 24],
  ['bài 47: đổi thứ tự', integral((x) => x * exp(x * x), 0, 1), (Math.E - 1) / 2],
  ['bài 48: mặt cong', 2 * PI * integral((r) => r * sqrt(1 + 4 * r * r), 0, sqrt(2)), 13 * PI / 3],
  ['bài 50: ∭ z', 2 * PI * integral((r) => r * (16 - r ** 4) / 2, 0, 2), 64 * PI / 3],
  ['bài 51: loại 2', integral((t) => t * t + 2 * t ** 3, 0, 1), 5 / 6],
  ['bài 33: ∫ ln x', integral(log, 1, 2), 2 * log(2) - 1]
];

test('mọi câu nhập số bổ sung đều được đối chiếu', () => {
  const ids = quizBank.slice(16).filter((q) => q.type === 'numeric').map((q) => q.id).sort();
  assert.deepEqual(Object.keys(EXPECTED).sort(), ids);
});

for (const [id, value] of Object.entries(EXPECTED)) {
  test(`chấm ${id} khớp giá trị tính độc lập`, () => {
    const quiz = quizBank.find((q) => q.id === id);
    assert.equal(gradeAnswer(quiz, { value }).isCorrect, true, `${value} so với ${quiz.answer}`);
    assert.equal(gradeAnswer(quiz, { value: value + 0.1 }).isCorrect, false);
  });
}

test('câu trắc nghiệm bổ sung: 4 phương án khác nhau, đúng một đáp án', () => {
  for (const q of quizBank.slice(16).filter((x) => x.type === 'mcq')) {
    assert.equal(new Set(q.options.map((o) => o.text)).size, 4, q.id);
    assert.equal(q.options.filter((o) => o.correct).length, 1, q.id);
  }
});

test('đáp số của các ví dụ trong bài học', () => {
  for (const [name, computed, stated] of EXAMPLES) assert.ok(Math.abs(computed - stated) < 6e-4, `${name}: ${computed} so với ${stated}`);
});
