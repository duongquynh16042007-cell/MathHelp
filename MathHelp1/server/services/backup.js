'use strict';
const { withTransaction } = require('../db');
const { AppError } = require('../errors');
const { BACKUP_SCHEMA_VERSION, MAX_BACKUP_ATTEMPTS } = require('../constants');
const v = require('../validation');
const { getSettings, updateSettings } = require('./settings');
const { getProgress, saveStatus, setLastLesson } = require('./progress');
const { getQuiz, gradeAnswer } = require('./quizzes');

async function exportData(db, userId) {
  const [progress, settings, attempts] = await Promise.all([
    getProgress(db, userId),
    getSettings(db, userId),
    db.query(
      `SELECT submission_id, quiz_id, answer_option_id, answer_value, submitted_at
         FROM quiz_attempts WHERE user_id = $1 ORDER BY submitted_at DESC, id DESC LIMIT $2`,
      [userId, MAX_BACKUP_ATTEMPTS + 1])
  ]);
  return {
    app: 'MathHelp',
    schemaVersion: BACKUP_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    attemptsTruncated: attempts.rows.length > MAX_BACKUP_ATTEMPTS,
    lastLessonId: progress.lastLessonId,
    lessonStatus: progress.lessonStatus,
    settings,
    // Xuất câu trả lời chứ không xuất đúng/sai: khi nhập lại server sẽ tự chấm.
    quizAttempts: attempts.rows.slice(0, MAX_BACKUP_ATTEMPTS).reverse().map((row) => ({
      submissionId: row.submission_id,
      quizId: row.quiz_id,
      ...(row.answer_option_id !== null ? { optionId: row.answer_option_id } : { value: row.answer_value }),
      submittedAt: row.submitted_at.toISOString()
    }))
  };
}

/** Kiểm tra tệp và đổi về một dạng chung. Chưa ghi gì vào DB. */
function readBackup(data) {
  const skipped = [];
  if (data.schemaVersion !== undefined) {
    if (data.schemaVersion !== BACKUP_SCHEMA_VERSION) {
      throw new AppError(400, 'UNSUPPORTED_BACKUP_VERSION',
        `Chỉ hỗ trợ tệp sao lưu phiên bản ${BACKUP_SCHEMA_VERSION}.`);
    }
    const backup = v.parse(v.backupV2, data);
    const attempts = new Map();
    for (const item of backup.quizAttempts ?? []) {
      attempts.set(item.submissionId.toLowerCase(), { ...item, graded: gradeAnswer(getQuiz(item.quizId), item) });
    }
    return { ...backup, attempts, skipped };
  }

  const looksLegacy = ['lessonStatus', 'quizResults', 'settings'].some((key) => key in data);
  if (!looksLegacy) throw new AppError(400, 'INVALID_BACKUP', 'Đây không phải tệp sao lưu MathHelp.');
  const backup = v.parse(v.backupLegacy, data);
  const oldResults = Object.keys(data.quizResults ?? {}).length;
  if (oldResults) {
    skipped.push(`${oldResults} kết quả luyện tập của bản demo cũ: chỉ có số lần đúng, không có câu trả lời nên không thể chấm lại.`);
  }
  if (data.accounts?.length) skipped.push('Tài khoản demo cũ: cần đăng ký tài khoản mới.');
  if (data.feedbackNotes?.length) skipped.push('Ghi chú góp ý của bản demo cũ.');
  return { ...backup, attempts: new Map(), skipped };
}

async function importData(pool, userId, { mode, data }) {
  const backup = readBackup(data);
  const ids = [...backup.attempts.keys()];
  const { rows } = await pool.query(
    'SELECT count(*)::int AS n FROM quiz_attempts WHERE user_id = $1 AND submission_id = ANY($2::uuid[])', [userId, ids]);
  const report = {
    lessons: Object.keys(backup.lessonStatus ?? {}).length,
    lastLessonId: backup.lastLessonId ?? null,
    settings: Object.keys(backup.settings ?? {}).length,
    attemptsNew: ids.length - rows[0].n,
    attemptsDuplicate: rows[0].n,
    skipped: backup.skipped
  };
  if (mode === 'preview') return { applied: false, report };

  // Tất cả nằm trong một transaction: lỗi ở bất kỳ bước nào thì không có gì bị ghi dở dang.
  await withTransaction(pool, async (client) => {
    for (const [lessonId, status] of Object.entries(backup.lessonStatus ?? {})) {
      await saveStatus(client, userId, Number(lessonId), status);
    }
    if (backup.lastLessonId) await setLastLesson(client, userId, backup.lastLessonId);
    if (backup.settings) await updateSettings(client, userId, backup.settings);
    const items = [...backup.attempts.entries()].map(([submissionId, item]) => ({
      submission_id: submissionId,
      quiz_id: item.quizId,
      answer_option_id: item.graded.optionId,
      answer_value: item.graded.value,
      is_correct: item.graded.isCorrect,
      submitted_at: item.submittedAt
    }));
    await client.query(
      `INSERT INTO quiz_attempts (user_id, quiz_id, submission_id, answer_option_id, answer_value, is_correct, submitted_at)
       SELECT $1, quiz_id, submission_id, answer_option_id, answer_value, is_correct, LEAST(submitted_at, now())
         FROM json_to_recordset($2::json) AS item(
           quiz_id text, submission_id uuid, answer_option_id text, answer_value double precision,
           is_correct boolean, submitted_at timestamptz)
       ON CONFLICT (user_id, submission_id) DO NOTHING`,
      [userId, JSON.stringify(items)]);
  });
  return {
    applied: true,
    report,
    progress: await getProgress(pool, userId),
    settings: await getSettings(pool, userId)
  };
}

module.exports = { exportData, importData };
