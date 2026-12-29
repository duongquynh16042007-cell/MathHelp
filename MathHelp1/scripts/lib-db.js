'use strict';
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { ROOT_DIR } = require('../server/config');
const { withTransaction } = require('../server/db');
const { readLessonCatalog } = require('../server/data/lessons');
const quizBank = require('../server/data/quiz-bank');
const { ensureGuest } = require('../server/services/users');

const MIGRATIONS_DIR = path.join(ROOT_DIR, 'migrations');

/** Chạy các tệp SQL chưa áp dụng, theo thứ tự tên. Mỗi tệp chỉ chạy đúng một lần. */
async function migrate(pool, log = console.log) {
  return withTransaction(pool, async (client) => {
    // Khóa để hai tiến trình không migrate cùng lúc; tự nhả khi transaction kết thúc.
    await client.query('SELECT pg_advisory_xact_lock(816201)');
    await client.query(`CREATE TABLE IF NOT EXISTS schema_migrations (
      version TEXT PRIMARY KEY, checksum TEXT NOT NULL, applied_at TIMESTAMPTZ NOT NULL DEFAULT now())`);
    const { rows } = await client.query('SELECT version, checksum FROM schema_migrations');
    const applied = new Map(rows.map((row) => [row.version, row.checksum]));
    let count = 0;
    for (const file of fs.readdirSync(MIGRATIONS_DIR).filter((name) => name.endsWith('.sql')).sort()) {
      // Bỏ khác biệt xuống dòng Windows/Linux trước khi tính mã kiểm tra.
      const sql = fs.readFileSync(path.join(MIGRATIONS_DIR, file), 'utf8').replace(/\r\n/g, '\n');
      const checksum = crypto.createHash('sha256').update(sql).digest('hex');
      if (applied.has(file)) {
        if (applied.get(file) !== checksum) {
          throw new Error(`${file} đã áp dụng nhưng nội dung bị sửa. Hãy tạo tệp migration mới thay vì sửa tệp cũ.`);
        }
        continue;
      }
      await client.query(sql);
      await client.query('INSERT INTO schema_migrations (version, checksum) VALUES ($1, $2)', [file, checksum]);
      log('Đã áp dụng ' + file);
      count++;
    }
    log(count ? `Hoàn tất ${count} migration.` : 'Lược đồ DB đã là bản mới nhất.');
    return count;
  });
}

/** Nạp danh mục bài, câu hỏi và tài khoản khách. Chạy lại chỉ cập nhật tên, không đụng dữ liệu học viên. */
async function seed(pool, log = console.log) {
  const lessons = readLessonCatalog();
  await withTransaction(pool, async (client) => {
    for (const lesson of lessons) {
      await client.query(
        `INSERT INTO lessons (id, code, title, is_core) VALUES ($1, $2, $3, $4)
         ON CONFLICT (id) DO UPDATE SET code = EXCLUDED.code, title = EXCLUDED.title, is_core = EXCLUDED.is_core`,
        [lesson.id, lesson.code, lesson.title, lesson.isCore]);
    }
    for (const [index, quiz] of quizBank.entries()) {
      await client.query(
        `INSERT INTO quizzes (id, lesson_id, type, title, position) VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT (id) DO UPDATE SET lesson_id = EXCLUDED.lesson_id, type = EXCLUDED.type,
                                        title = EXCLUDED.title, position = EXCLUDED.position`,
        [quiz.id, quiz.lessonId, quiz.type, quiz.title, index + 1]);
    }
  });
  await ensureGuest(pool, log);
  log(`Đã nạp ${lessons.length} bài học và ${quizBank.length} câu luyện tập.`);
}

module.exports = { migrate, seed };
