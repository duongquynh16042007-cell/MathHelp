// npm run content:export: đưa câu hỏi đang xuất bản về content/questions.json rồi tạo lại index.html ngoại tuyến.
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { ROOT } from '../server/config.mjs';
import { publishedQuestions } from '../server/content.mjs';
import { needsManualMigration, openDatabase } from '../server/db.mjs';
import { cli } from './_cli.mjs';

cli(async (config) => {
  const db = openDatabase(config.dbPath);
  let questions;
  try {
    if (needsManualMigration(db)) throw new Error('Hãy chạy "npm run migrate" trước.');
    questions = publishedQuestions(db).map(({ id, version, kind, chapter, position, src, q, opts, answer, exp }) => ({ id, version, kind, chapter, position, src, q, opts, answer, exp }));
  } finally { db.close(); }
  if (!questions.length) throw new Error('Cơ sở dữ liệu chưa có câu hỏi nào.');
  writeFileSync(path.join(ROOT, 'content', 'questions.json'), JSON.stringify(questions, null, 2) + '\n');
  console.log(`Đã xuất ${questions.length} câu hỏi.`);
  await import('./build.mjs');
});
