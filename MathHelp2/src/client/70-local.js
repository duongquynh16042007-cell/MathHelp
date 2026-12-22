  // ---- BẢN NGOẠI TUYẾN: tự chấm tại trình duyệt để tự học ----
  function gradeLocally(q, option) {
    return { questionId: q.id, version: q.version, option, blank: option === null, correct: option !== null && option === q.answer, exp: q.exp };
  }
  backend = {
    async check(q, option) { return gradeLocally(q, option); },
    async grade(q, option) {
      const r = gradeLocally(q, option);
      recordGuestAttempts([r]);
      return r;
    },
    async submitExam(answers) {
      const graded = answers.map((a) => gradeLocally(questionById(a.questionId), a.option));
      const out = { correct: graded.filter((r) => r.correct).length, blank: graded.filter((r) => r.blank).length, total: graded.length, answers: graded };
      recordGuestAttempts(graded, out);
      return out;
    },
    async results() { return guestResults(); },
    async exam(id) { return guestExam(id); },
    aiAvailable: () => false,
    async tutor(p) { return localTutor(p, ''); }
  };
  async function startBackend() {}
