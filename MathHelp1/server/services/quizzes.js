'use strict';
const quizBank = require('../data/quiz-bank');
const { AppError } = require('../errors');
const { getProgress } = require('./progress');

const DEFAULT_TOLERANCE = 1e-3;
const MAX_ABS_VALUE = 1e6;
// Số thực trong máy tính không chính xác tuyệt đối: 45.001 - 45 = 0.00100000000000477.
// Cộng một lượng rất nhỏ để giá trị đúng bằng ngưỡng vẫn được chấp nhận.
const FLOAT_SLACK = 1e-9;

const byId = new Map(quizBank.map((quiz) => [quiz.id, quiz]));

/** Danh sách gửi cho trình duyệt: liệt kê tường minh từng trường, nên đáp án không thể lọt ra. */
const publicQuizzes = quizBank.map((quiz) => ({
  id: quiz.id,
  lessonId: quiz.lessonId,
  type: quiz.type,
  title: quiz.title,
  questionHTML: quiz.questionHTML,
  ...(quiz.type === 'mcq'
    ? { options: quiz.options.map(({ id, text }) => ({ id, text })) }
    : { unitHint: quiz.unitHint })
}));

function getQuiz(quizId) {
  const quiz = byId.get(quizId);
  if (!quiz) throw new AppError(404, 'QUIZ_NOT_FOUND', 'Không tìm thấy câu hỏi này.');
  return quiz;
}

/** Giống parseNumberCell ở giao diện: nhận dấu phẩy thập phân, từ chối rỗng / không hữu hạn / quá lớn. */
function parseNumericAnswer(raw) {
  const cleaned = String(raw).trim().replace(',', '.');
  const value = cleaned === '' ? NaN : Number(cleaned);
  if (!Number.isFinite(value) || Math.abs(value) > MAX_ABS_VALUE) return null;
  return value;
}

/** Hàm thuần: nhận câu hỏi + câu trả lời, trả câu trả lời đã chuẩn hóa và đúng/sai. */
function gradeAnswer(quiz, { optionId, value }) {
  if (quiz.type === 'mcq') {
    const option = quiz.options.find((item) => item.id === optionId);
    if (!option) {
      throw new AppError(400, 'INVALID_INPUT', 'Dữ liệu chưa hợp lệ.', { optionId: 'Phương án không thuộc câu hỏi này.' });
    }
    return { optionId: option.id, value: null, isCorrect: option.correct === true };
  }
  const number = value === undefined ? null : parseNumericAnswer(value);
  if (number === null) {
    throw new AppError(400, 'INVALID_INPUT', 'Dữ liệu chưa hợp lệ.', { value: 'Vui lòng nhập một giá trị số hợp lệ.' });
  }
  const tolerance = quiz.tolerance ?? DEFAULT_TOLERANCE;
  return { optionId: null, value: number, isCorrect: Math.abs(number - quiz.answer) <= tolerance + FLOAT_SLACK };
}

async function submitAttempt(pool, userId, quizId, input) {
  const quiz = getQuiz(quizId);
  const graded = gradeAnswer(quiz, input);
  const response = {
    quizId,
    correct: graded.isCorrect,
    solutionHTML: quiz.solutionHTML,
    saved: false,
    replayed: false,
    result: null,
    progress: null
  };
  if (!userId) return response; // khách: chấm để luyện tập, không ghi DB

  const inserted = await pool.query(
    `INSERT INTO quiz_attempts (user_id, quiz_id, submission_id, answer_option_id, answer_value, is_correct)
     VALUES ($1, $2, $3, $4, $5, $6)
     ON CONFLICT (user_id, submission_id) DO NOTHING RETURNING id`,
    [userId, quizId, input.submissionId, graded.optionId, graded.value, graded.isCorrect]);

  if (inserted.rowCount === 0) {
    // submissionId đã có: đây là yêu cầu gửi lại. Phải đúng là cùng câu và cùng đáp án.
    const { rows } = await pool.query(
      'SELECT quiz_id, answer_option_id, answer_value FROM quiz_attempts WHERE user_id = $1 AND submission_id = $2',
      [userId, input.submissionId]);
    const old = rows[0];
    if (!old || old.quiz_id !== quizId || old.answer_option_id !== graded.optionId || old.answer_value !== graded.value) {
      throw new AppError(409, 'SUBMISSION_CONFLICT', 'Mã lần nộp này đã dùng cho một câu trả lời khác.');
    }
    response.replayed = true;
  }
  response.progress = await getProgress(pool, userId);
  response.saved = true;
  response.result = response.progress.quizResults[quizId] ?? null; // { correct: đã từng đúng, attempts }
  return response;
}

module.exports = { publicQuizzes, getQuiz, gradeAnswer, parseNumericAnswer, submitAttempt };
