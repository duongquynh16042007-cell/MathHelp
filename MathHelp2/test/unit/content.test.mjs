import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { buildServerAssets, buildServerPage, buildStandalone } from '../../src/bundle.mjs';

const json = (f) => JSON.parse(readFileSync(new URL('../../' + f, import.meta.url), 'utf8'));
const questions = json('content/questions.json');
const originals = json('test/fixtures/original-questions.json');

test('đủ 26 câu theo chương và 10 câu tổng hợp, mã không trùng, mỗi câu một đáp án', () => {
  assert.equal(questions.filter((q) => q.kind === 'chapter').length, 26);
  assert.equal(questions.filter((q) => q.kind === 'exam').length, 10);
  assert.equal(new Set(questions.map((q) => q.id)).size, 36);
  for (const q of questions) {
    assert.equal(new Set(q.opts.map((o) => o.id)).size, q.opts.length, q.id);
    assert.ok(q.opts.some((o) => o.id === q.answer), q.id);
  }
});

test('36 câu phiên bản 1 khớp câu hỏi, phương án, đáp án và lời giải của giao diện gốc', () => {
  for (const o of originals) {
    const q = questions.find((x) => x.id === o.id);
    assert.ok(q, o.id);
    assert.equal(q.kind, o.kind); assert.equal(q.chapter, o.chapter);
    if (q.version !== 1) continue; // câu đã được quản trị viên xuất bản phiên bản mới
    assert.equal(q.q, o.q); assert.equal(q.exp, o.exp); assert.equal(q.src, o.src);
    assert.deepEqual(q.opts.map((x) => x.t).sort(), [...o.opts].sort());
    assert.deepEqual([q.opts.find((x) => x.id === q.answer).t], o.correct, o.id);
  }
});

test('vị trí đáp án không cố định', () => {
  const spots = new Set(questions.map((q) => q.opts.findIndex((o) => o.id === q.answer)));
  assert.ok(spots.size >= 3);
});

test('13 chương giữ nguyên nội dung gốc', () => {
  assert.deepEqual(json('content/chapters.json'), json('test/fixtures/original-chapters.json'));
});

test('bản độc lập không tải tài nguyên ngoài; bản máy chủ không chứa đáp án', () => {
  const html = buildStandalone();
  assert.doesNotMatch(html, /<script[^>]+src=|<link[^>]+href="(?!data:)|@import|url\(https?:/);
  assert.doesNotMatch(html, /\/api\/|\{\{\w+\}\}/);
  const pub = questions.map(({ answer, exp, ...q }) => q);
  const served = buildServerPage(pub, 'x') + buildServerAssets().js;
  for (const q of questions) assert.ok(!served.includes(JSON.stringify(q.exp)), q.id);
  assert.doesNotMatch(buildServerPage(pub, 'x'), /"answer"|"exp"/);
});
