// Cách tính kết quả học tập, dùng chung cho máy chủ và bản ngoại tuyến.
// - "Đã giải": số câu khác nhau từng được trả lời đúng ít nhất một lần.
// - "Tỷ lệ đúng": số lượt đúng / tổng số lượt trả lời. Câu bỏ trống trong đề không phải một lượt trả lời.
// - Câu cần ôn: câu có lượt trả lời gần nhất bị sai.

const SIM_BY_CHAPTER = {
  2: { tab: 'simmini', mini: 0 }, 3: { tab: 'sim2d' }, 6: { tab: 'simmini', mini: 1 },
  9: { tab: 'simmini', mini: 2 }, 11: { tab: 'simmini', mini: 3 }, 12: { tab: 'sim2d' }
};

export function simForChapter(chapter) {
  return SIM_BY_CHAPTER[chapter] || { tab: 'sim3d' };
}

/**
 * attempts: [{ questionId, correct, at }] theo thứ tự thời gian tăng dần.
 */
export function summarizeResults({ chapters, questions, attempts, exams, completed, position, legacySolved }) {
  const known = new Map(questions.map((q) => [q.id, q]));
  const solved = new Set();
  const last = new Map();
  let correctAnswers = 0;
  for (const a of attempts) {
    if (a.correct) { correctAnswers++; if (known.has(a.questionId)) solved.add(a.questionId); }
    last.delete(a.questionId);
    last.set(a.questionId, a);
  }
  const unverified = Object.keys(legacySolved || {}).filter((id) => legacySolved[id] && known.has(id) && !solved.has(id));
  const review = [...last.values()].reverse().filter((a) => !a.correct && known.has(a.questionId)).map((a) => {
    const q = known.get(a.questionId);
    return { questionId: q.id, kind: q.kind, chapter: q.chapter, position: q.position, q: q.q, at: a.at };
  });
  const doneCount = chapters.filter((c) => completed[c.id]).length;

  const recommendations = [];
  const title = (id) => { const c = chapters.find((x) => x.id === id); return c ? c.title : ''; };
  for (const r of review) {
    if (recommendations.length === 2) break;
    if (recommendations.some((x) => x.chapter === r.chapter)) continue;
    const label = (r.kind === 'exam' ? 'câu ' + r.position + ' của đề tổng hợp' : 'câu ' + r.position + ' của Bài ' + r.chapter);
    recommendations.push({
      type: 'review', chapter: r.chapter, step: 3, questionId: r.questionId, sim: simForChapter(r.chapter),
      title: 'Ôn lại Bài ' + r.chapter + ': ' + title(r.chapter),
      reason: 'Lượt trả lời gần nhất của bạn ở ' + label + ' chưa đúng. Xem lại công thức và ví dụ rồi làm lại câu này.'
    });
  }
  const current = position && position.started && !completed[position.chapter] ? position.chapter : null;
  const firstOpen = chapters.find((c) => !completed[c.id]);
  if (current) {
    recommendations.push({
      type: 'continue', chapter: current, step: position.step, sim: simForChapter(current),
      title: 'Học tiếp Bài ' + current + ': ' + title(current),
      reason: 'Bạn đang học dở bài này ở bước ' + (position.step + 1) + '/6.'
    });
  } else if (firstOpen) {
    recommendations.push({
      type: 'next', chapter: firstOpen.id, step: 0, sim: simForChapter(firstOpen.id),
      title: 'Học Bài ' + firstOpen.id + ': ' + firstOpen.title,
      reason: 'Đây là bài đầu tiên theo lộ trình mà bạn chưa đánh dấu hoàn thành.'
    });
  } else if (!review.length) {
    recommendations.push({
      type: 'exam', chapter: null, step: null, sim: null, title: 'Làm đề tổng hợp 10 câu',
      reason: 'Bạn đã học xong 13 chương và không còn câu nào sai ở lượt gần nhất.'
    });
  }

  return {
    chaptersDone: doneCount, chaptersTotal: chapters.length,
    solved: solved.size, solvedIds: [...solved], questionsTotal: questions.length,
    unverifiedSolved: unverified.length, unverifiedIds: unverified,
    answers: attempts.length, correctAnswers,
    accuracy: attempts.length ? correctAnswers / attempts.length : null,
    exams, review, recommendations
  };
}
