// Học liệu: chương đọc từ content/*.json; câu hỏi có phiên bản nằm trong cơ sở dữ liệu.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { ROOT } from './config.mjs';

const readJson = (f) => JSON.parse(readFileSync(path.join(ROOT, 'content', f), 'utf8'));
export const CHAPTERS = readJson('chapters.json');
export const seedQuestions = () => readJson('questions.json');

const bodyOf = (q) => JSON.stringify({ q: q.q, opts: q.opts, answer: q.answer, exp: q.exp, src: q.src });

/** Nạp câu hỏi mới hoặc phiên bản cao hơn từ content/questions.json. Chạy lại không tạo bản trùng. */
export function syncContent(db, now, questions = seedQuestions()) {
  const max = db.prepare('SELECT max(version) AS v FROM question_versions WHERE question_id = ?');
  const archive = db.prepare(`UPDATE question_versions SET status = 'archived', updated_at = ? WHERE question_id = ? AND status = 'published'`);
  const insert = db.prepare(`INSERT INTO question_versions
    (question_id, version, kind, chapter, position, status, was_published, body, created_at, updated_at, published_at)
    VALUES (?, ?, ?, ?, ?, 'published', 1, ?, ?, ?, ?)`);
  const fresh = questions.filter((q) => (max.get(q.id).v || 0) < q.version);
  if (!fresh.length) return 0;
  db.exec('BEGIN IMMEDIATE');
  try {
    for (const q of fresh) {
      archive.run(now, q.id);
      insert.run(q.id, q.version, q.kind, q.chapter, q.position, bodyOf(q), now, now, now);
    }
    db.exec('COMMIT');
  } catch (e) { db.exec('ROLLBACK'); throw e; }
  return fresh.length;
}

const expand = (row) => ({
  id: row.question_id, version: row.version, kind: row.kind, chapter: row.chapter, position: row.position,
  status: row.status, ...JSON.parse(row.body)
});

export function publishedQuestions(db) {
  return db.prepare(`SELECT * FROM question_versions WHERE status = 'published' ORDER BY kind, chapter, position, question_id`).all()
    .map(expand)
    .sort((a, b) => (a.kind === b.kind ? (a.kind === 'exam' ? a.position - b.position : a.chapter - b.chapter || a.position - b.position) : a.kind === 'chapter' ? -1 : 1));
}
/** Phần được gửi cho học viên trước khi nộp: không có đáp án và lời giải. */
export function publicQuestions(db) {
  return publishedQuestions(db).map(({ answer, exp, status, ...q }) => q);
}
/** Chấm theo đúng phiên bản học viên đã thấy, miễn là phiên bản đó từng được xuất bản. */
export function gradableQuestion(db, id, version) {
  const row = db.prepare('SELECT * FROM question_versions WHERE question_id = ? AND version = ? AND was_published = 1').get(id, version);
  return row ? expand(row) : null;
}
export { expand as expandQuestion, bodyOf as questionBody };
