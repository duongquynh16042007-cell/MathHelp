// Chấm bài và lịch sử: máy chủ tự chấm, bỏ qua mọi điểm hay cờ đúng/sai do trình duyệt gửi.
import { CHAPTERS, gradableQuestion, publicQuestions } from './content.mjs';
import { transaction } from './db.mjs';
import { ApiError, badRequest, notFound } from './errors.mjs';
import { summarizeResults } from '../src/shared/results.js';
import * as v from './validate.mjs';

const REUSED = () => new ApiError(409, 'REQUEST_ID_REUSED', 'Mã yêu cầu này đã dùng cho một bài nộp khác.');

export function createPractice(db, { now, progress }) {
  function resolve(raw, { allowBlank = false } = {}) {
    v.object(raw, 'Câu trả lời');
    const id = v.string(raw.questionId, 'Mã câu hỏi', { min: 1, max: 20 });
    const version = v.integer(raw.version, 'Phiên bản câu hỏi', 1, 1e6);
    const q = gradableQuestion(db, id, version);
    if (!q) throw notFound('Không tìm thấy câu hỏi hoặc phiên bản câu hỏi này.');
    const option = raw.option ?? null;
    if (option === null) {
      if (!allowBlank) throw badRequest('Hãy chọn một phương án trước khi nộp.');
    } else if (!q.opts.some((o) => o.id === option)) throw badRequest('Phương án không thuộc câu hỏi này.');
    return { q, option, correct: option !== null && option === q.answer };
  }
  const result = ({ q, option, correct }) => ({ questionId: q.id, version: q.version, option, blank: option === null, correct, exp: q.exp });

  const insertAttempt = db.prepare(`INSERT INTO attempts
    (user_id, exam_id, request_id, question_id, question_version, option_id, correct, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`);

  function examView(exam) {
    const rows = db.prepare('SELECT * FROM attempts WHERE exam_id = ?').all(exam.id);
    const answers = rows.map((a) => ({ q: gradableQuestion(db, a.question_id, a.question_version), option: a.option_id, correct: Boolean(a.correct) }))
      .sort((a, b) => a.q.position - b.q.position);
    return { id: exam.id, at: exam.created_at, correct: exam.correct, blank: exam.blank, total: exam.total, answers };
  }

  return {
    /** Chấm không lưu, dành cho khách và phần Demo. */
    check: (body) => result(resolve(body)),

    submit(userId, body) {
      const requestId = v.requestId(body && body.requestId);
      const r = resolve(body);
      return transaction(db, () => {
        const old = db.prepare('SELECT * FROM attempts WHERE user_id = ? AND request_id = ?').get(userId, requestId);
        if (old) {
          if (old.question_id !== r.q.id || old.question_version !== r.q.version || old.option_id !== r.option || old.exam_id) throw REUSED();
          return { ...result(r), at: old.created_at, repeated: true };
        }
        const at = now();
        insertAttempt.run(userId, null, requestId, r.q.id, r.q.version, r.option, Number(r.correct), at);
        return { ...result(r), at, repeated: false };
      });
    },

    submitExam(userId, body) {
      const requestId = v.requestId(body && body.requestId);
      const answers = v.array(body.answers, 'Bài làm', 50).map((a) => resolve(a, { allowBlank: true }));
      const expected = db.prepare(`SELECT DISTINCT question_id FROM question_versions WHERE kind = 'exam' AND was_published = 1`).all().map((r) => r.question_id);
      const got = new Set(answers.map((a) => a.q.id));
      if (got.size !== answers.length || got.size !== expected.length || !expected.every((id) => got.has(id))) {
        throw badRequest(`Bài nộp phải gồm đúng ${expected.length} câu của đề tổng hợp, câu chưa làm để trống.`);
      }
      const payload = JSON.stringify(answers.map((a) => [a.q.id, a.q.version, a.option]).sort((a, b) => (a[0] < b[0] ? -1 : 1)));
      const summary = (exam, repeated) => ({
        id: exam.id, at: exam.created_at, correct: exam.correct, blank: exam.blank, total: exam.total, repeated, answers: answers.map(result)
      });
      return transaction(db, () => {
        const find = db.prepare('SELECT * FROM exams WHERE user_id = ? AND request_id = ?');
        const old = find.get(userId, requestId);
        if (old) {
          if (old.payload !== payload) throw REUSED();
          return summary(old, true);
        }
        const at = now();
        const id = Number(db.prepare('INSERT INTO exams (user_id, request_id, payload, correct, blank, total, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
          .run(userId, requestId, payload, answers.filter((a) => a.correct).length, answers.filter((a) => a.option === null).length, answers.length, at).lastInsertRowid);
        for (const a of answers) insertAttempt.run(userId, id, requestId, a.q.id, a.q.version, a.option, Number(a.correct), at);
        return summary(find.get(userId, requestId), false);
      });
    },

    results(userId) {
      const rec = progress.load(userId);
      const attempts = db.prepare('SELECT question_id AS questionId, correct, created_at AS at FROM attempts WHERE user_id = ? AND option_id IS NOT NULL ORDER BY id').all(userId)
        .map((a) => ({ ...a, correct: Boolean(a.correct) }));
      const exams = db.prepare('SELECT id, created_at AS at, correct, blank, total FROM exams WHERE user_id = ? ORDER BY id DESC LIMIT 100').all(userId);
      return summarizeResults({
        chapters: CHAPTERS, questions: publicQuestions(db), attempts, exams,
        completed: rec.state.completed, legacySolved: rec.state.legacySolved,
        position: { started: rec.state.started, chapter: rec.state.currentChapter, step: rec.state.currentStep }
      });
    },

    exam(userId, id) {
      const exam = db.prepare('SELECT * FROM exams WHERE id = ? AND user_id = ?').get(id, userId);
      if (!exam) throw notFound('Không tìm thấy bài làm này.');
      return examView(exam);
    },

    clearHistory(userId, body) {
      if (!body || body.confirm !== 'XOA_LICH_SU') throw badRequest('Thiếu xác nhận xóa lịch sử.');
      return transaction(db, () => {
        const exams = db.prepare('DELETE FROM exams WHERE user_id = ?').run(userId).changes;
        db.prepare('DELETE FROM attempts WHERE user_id = ?').run(userId);
        progress.clearSolvedMarks(userId);
        return { deletedExams: Number(exams), progress: progress.get(userId) };
      });
    }
  };
}
