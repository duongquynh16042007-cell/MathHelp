'use strict';
// So nội dung câu hỏi sau khi chuyển sang server với bản gốc ở commit nền (chụp lại bằng mã băm).
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const quizBank = require('../../server/data/quiz-bank');
const { readLessonCatalog } = require('../../server/data/lessons');

test('HTML, lựa chọn, gợi ý và lời giải của 16 câu giống hệt bản gốc d4f4c3a', () => {
  const digest = crypto.createHash('sha256').update(JSON.stringify(quizBank.slice(0, 16))).digest('hex');
  assert.equal(digest, '533256cd09f346c3287c26561b98ec8c33fa5f42721f27f95013eb4233161aa1');
});

test('danh mục có đúng 54 bài, mã không trùng, trọng tâm là 9, 10, 11, 13', () => {
  const lessons = readLessonCatalog();
  const range = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => from + i);
  // Lộ trình: Giải tích 1 (28–40) → Giải tích 2 (41–54) → Đại số tuyến tính (1–13) → Xác suất thống kê (14–27)
  assert.deepEqual(lessons.map((l) => l.id), [...range(28, 54), ...range(1, 27)]);
  assert.equal(new Set(lessons.map((l) => l.code)).size, 54);
  assert.deepEqual(lessons.filter((l) => l.isCore).map((l) => l.id), [9, 10, 11, 13]);
});
