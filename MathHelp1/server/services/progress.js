'use strict';
const { withTransaction } = require('../db');
const { TOTAL_LESSONS, CORE_LESSON_IDS, DEFAULT_LAST_LESSON_ID } = require('../constants');
const quizBank = require('../data/quiz-bank');

/** Cùng công thức với getSummary của giao diện gốc. */
function summarize(lessonStatus, quizResults) {
  const entries = Object.entries(lessonStatus);
  const completedIds = entries.filter(([, status]) => status === 'completed').map(([id]) => Number(id));
  return {
    completed: completedIds.length,
    inProgress: entries.filter(([, status]) => status === 'in_progress').length,
    totalLessons: TOTAL_LESSONS,
    pct: Math.round((completedIds.length / TOTAL_LESSONS) * 100),
    coreCompleted: completedIds.filter((id) => CORE_LESSON_IDS.includes(id)).length,
    coreTotal: CORE_LESSON_IDS.length,
    quizSolved: Object.values(quizResults).filter((result) => result.correct).length,
    totalQuizzes: quizBank.length
  };
}

async function getProgress(db, userId) {
  // Một câu lệnh duy nhất để ba phần dữ liệu luôn thuộc cùng một thời điểm.
  const { rows } = await db.query(
    `SELECT
       (SELECT last_lesson_id FROM learning_state WHERE user_id = $1) AS last_lesson_id,
       (SELECT COALESCE(json_object_agg(lesson_id, status), '{}')
          FROM lesson_progress WHERE user_id = $1) AS lesson_status,
       (SELECT COALESCE(json_object_agg(quiz_id, json_build_object('correct', solved, 'attempts', attempts)), '{}')
          FROM (SELECT quiz_id, bool_or(is_correct) AS solved, count(*) AS attempts
                  FROM quiz_attempts WHERE user_id = $1 GROUP BY quiz_id) AS per_quiz) AS quiz_results`,
    [userId]
  );
  const lessonStatus = rows[0].lesson_status;
  const quizResults = rows[0].quiz_results;
  return {
    lastLessonId: rows[0].last_lesson_id ?? DEFAULT_LAST_LESSON_ID,
    lessonStatus,
    quizResults,
    summary: summarize(lessonStatus, quizResults)
  };
}

async function setLastLesson(client, userId, lessonId) {
  await client.query(
    `INSERT INTO learning_state (user_id, last_lesson_id) VALUES ($1, $2)
     ON CONFLICT (user_id) DO UPDATE SET last_lesson_id = EXCLUDED.last_lesson_id, updated_at = now()`,
    [userId, lessonId]);
}

async function saveStatus(client, userId, lessonId, status) {
  // Đặt lại "completed" cho bài đã xong thì giữ nguyên ngày hoàn thành đầu tiên.
  await client.query(
    `INSERT INTO lesson_progress (user_id, lesson_id, status, completed_at)
     VALUES ($1, $2, $3, CASE WHEN $3 = 'completed' THEN now() END)
     ON CONFLICT (user_id, lesson_id) DO UPDATE
       SET status = EXCLUDED.status,
           completed_at = CASE WHEN EXCLUDED.status = 'completed'
                               THEN COALESCE(lesson_progress.completed_at, now()) END,
           updated_at = now()`,
    [userId, lessonId, status]);
}

function openLesson(pool, userId, lessonId) {
  return withTransaction(pool, async (client) => {
    // DO NOTHING: bài đã có trạng thái (kể cả completed) thì xem lại không làm thay đổi.
    await client.query(
      `INSERT INTO lesson_progress (user_id, lesson_id, status) VALUES ($1, $2, 'in_progress')
       ON CONFLICT (user_id, lesson_id) DO NOTHING`, [userId, lessonId]);
    await setLastLesson(client, userId, lessonId);
    return getProgress(client, userId);
  });
}

function setLessonStatus(pool, userId, lessonId, status) {
  return withTransaction(pool, async (client) => {
    await saveStatus(client, userId, lessonId, status);
    await setLastLesson(client, userId, lessonId);
    return getProgress(client, userId);
  });
}

function resetProgress(pool, userId) {
  return withTransaction(pool, async (client) => {
    await client.query('DELETE FROM lesson_progress WHERE user_id = $1', [userId]);
    await client.query('DELETE FROM quiz_attempts WHERE user_id = $1', [userId]);
    await setLastLesson(client, userId, DEFAULT_LAST_LESSON_ID);
    return getProgress(client, userId);
  });
}

module.exports = { getProgress, openLesson, setLessonStatus, resetProgress, saveStatus, setLastLesson, summarize };
