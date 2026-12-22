  // ---- VIEW 4: LUYỆN TẬP (26 CÂU THEO CHƯƠNG + ĐỀ TỔNG HỢP 10 CÂU + KẾT QUẢ) ----
  function optionsHTML(q, prefix, chosen) {
    return '<div class="q-opts" role="radiogroup" aria-label="Các phương án">' +
      q.opts.map((op) =>
        '<label class="q-opt"><input type="radio" name="' + prefix + q.id + '" value="' + op.id + '"' + (chosen === op.id ? ' checked' : '') + '><span>' + esc(op.t) + '</span></label>'
      ).join('') +
    '</div>';
  }
  function feedbackHTML(r) {
    if (r.blank) return callout('amber', '<strong>Bỏ trống.</strong> ' + esc(r.exp));
    return r.correct
      ? callout('mint', '<strong>✓ Chính xác!</strong> ' + esc(r.exp))
      : callout('rose', '<strong>✕ Chưa chính xác.</strong> ' + esc(r.exp));
  }

  /**
   * Gắn luồng kiểm tra một câu. Mã yêu cầu được giữ nguyên khi thử lại cùng phương án,
   * nên mất kết nối rồi gửi lại không tạo hai lượt trả lời.
   */
  function wireQuestion(root, q, { prefix, button, feedback, grade, onGraded }) {
    const radios = [...root.querySelectorAll('input[name="' + prefix + q.id + '"]')];
    const label = button.textContent;
    let pending = null;
    radios.forEach((r) => r.addEventListener('change', () => {
      if (button.getAttribute('aria-busy')) return;
      button.disabled = false;
      button.textContent = label;
      feedback.innerHTML = '';
    }));
    button.addEventListener('click', async () => {
      const sel = radios.find((r) => r.checked);
      if (!sel) { feedback.innerHTML = callout('amber', 'Hãy chọn một phương án trước khi kiểm tra.'); return; }
      if (!pending || pending.option !== sel.value) pending = { option: sel.value, requestId: newRequestId() };
      button.disabled = true;
      button.setAttribute('aria-busy', 'true');
      button.textContent = 'Đang chấm…';
      radios.forEach((r) => { r.disabled = true; });
      try {
        const r = await (grade || backend.grade)(q, sel.value, pending.requestId);
        pending = null;
        feedback.innerHTML = feedbackHTML(r);
        button.textContent = r.correct ? 'Đã chấm' : 'Chọn phương án khác để làm lại';
        if (onGraded) onGraded(r);
      } catch (e) {
        feedback.innerHTML = callout('rose', '<strong>Chưa chấm được.</strong> ' + esc(e.message));
        button.disabled = false;
        button.textContent = 'Thử lại';
      } finally {
        button.removeAttribute('aria-busy');
        radios.forEach((r) => { r.disabled = false; });
      }
    });
  }

  let examDraft = {};       // phương án đang chọn của đề
  let examRequestId = null; // giữ nguyên khi thử nộp lại cùng bài
  let examRestored = 0;     // số câu vừa lấy lại sau khi tải lại trang
  /* Bài đang làm dở nằm trong sessionStorage: còn sau khi tải lại, chỉ thuộc tab này và tách theo tài khoản. */
  const examKey = (uid) => 'mathhelp_exam_v1:' + (uid === null ? 'guest' : uid);
  function saveExamDraft() {
    examRestored = 0;
    const answers = COMPREHENSIVE_EXAM.filter((q) => examDraft[q.id]).map((q) => [q.id, q.version, examDraft[q.id]]);
    try {
      if (answers.length || examRequestId) sessionStorage.setItem(examKey(viewOwner()), JSON.stringify({ answers, requestId: examRequestId }));
      else sessionStorage.removeItem(examKey(viewOwner()));
    } catch (e) { /* trình duyệt không cho lưu thì chỉ giữ trong bộ nhớ trang */ }
  }
  function loadExamDraft() {
    examDraft = {}; examRequestId = null; examRestored = 0;
    let saved = null;
    try { saved = JSON.parse(sessionStorage.getItem(examKey(viewOwner()))); } catch (e) { /* dữ liệu hỏng thì bỏ qua */ }
    if (!isObject(saved) || !Array.isArray(saved.answers)) return;
    // Bỏ câu đã đổi phiên bản: phương án cũ có thể không còn đúng nghĩa.
    const kept = saved.answers.filter((a) => {
      const q = Array.isArray(a) && COMPREHENSIVE_EXAM.find((x) => x.id === a[0]);
      return q && q.version === a[1] && q.opts.some((o) => o.id === a[2]);
    });
    kept.forEach((a) => { examDraft[a[0]] = a[2]; });
    if (kept.length === saved.answers.length && typeof saved.requestId === 'string') examRequestId = saved.requestId;
    examRestored = kept.length;
  }
  function forgetExamDraft(uid) {
    examDraft = {}; examRequestId = null; examRestored = 0;
    try { sessionStorage.removeItem(examKey(uid)); } catch (e) { /* không có gì để xóa */ }
  }

  function renderPractice() {
    let bodyHTML = '';
    if (activePracticeTab === 'exam') {
      bodyHTML =
        '<div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.6rem; margin-bottom:0.85rem;">' +
          '<div><h2 style="font-size:1.22rem; margin:0;">Bài kiểm tra tổng hợp 10 câu (Mô phỏng cấu trúc Đề 1–5 &amp; BT Toán 3)</h2>' +
          '<p style="font-size:0.82rem; color:var(--ink-3); margin:0.3rem 0 0;">Mỗi câu đúng 1 điểm, câu bỏ trống 0 điểm. Được làm lại không giới hạn, mỗi lần nộp là một kết quả riêng.</p></div>' +
          '<button type="button" id="btn-grade-all" class="btn btn-solid btn-sm">Chấm điểm toàn bộ 10 câu</button>' +
        '</div>' +
        '<div id="exam-score-banner" aria-live="polite" tabindex="-1">' + (examRestored ? '<div style="margin-bottom:0.9rem;">' + callout('blue', 'Đã lấy lại <strong>' + examRestored + ' câu</strong> bạn chọn trước khi tải lại trang. Bài chưa được nộp.') + '</div>' : '') + '</div>' +
        COMPREHENSIVE_EXAM.map((q, idx) =>
          '<div class="card quiz-card" id="q-' + q.id + '">' +
            '<div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.4rem; margin-bottom:0.45rem;">' +
              '<span class="pill pill-blue">Câu ' + (idx + 1) + ' / ' + COMPREHENSIVE_EXAM.length + ' • Bài ' + q.chapter + '</span>' +
              '<span class="mono" style="font-size:0.75rem; color:var(--ink-3);">' + esc(q.src) + '</span>' +
            '</div>' +
            '<p style="font-weight:700; margin-bottom:0.4rem;">' + esc(q.q) + '</p>' +
            optionsHTML(q, 'ex_', examDraft[q.id]) +
            '<div style="display:flex; gap:0.45rem; flex-wrap:wrap;">' +
              '<button type="button" class="btn btn-primary btn-sm grade-btn" data-qid="' + q.id + '">Kiểm tra câu này</button>' +
              '<button type="button" class="btn btn-soft btn-sm review-ch-btn" data-ch="' + q.chapter + '">Xem lại Bài ' + q.chapter + '</button>' +
            '</div>' +
            '<div id="fb-' + q.id + '" aria-live="polite" style="margin-top:0.55rem;"></div>' +
          '</div>'
        ).join('');
    } else if (activePracticeTab === 'bank') {
      const filtered = activePracticeFilter === 'all'
        ? CHAPTERS
        : CHAPTERS.filter((c) => String(c.id) === String(activePracticeFilter));

      bodyHTML =
        '<div style="display:flex; flex-wrap:wrap; align-items:center; gap:0.5rem; margin-bottom:0.9rem;">' +
          '<label for="bank-filter" style="font-weight:700; font-size:0.88rem;">Lọc theo chương:</label>' +
          '<select id="bank-filter" class="select" style="max-width:100%;">' +
            '<option value="all">Tất cả 13 chương (26 câu)</option>' +
            CHAPTERS.map((c) => '<option value="' + c.id + '"' + (String(activePracticeFilter) === String(c.id) ? ' selected' : '') + '>Bài ' + c.id + ': ' + esc(c.short) + '</option>').join('') +
          '</select>' +
        '</div>' +
        filtered.map((ch) =>
          questionsOf(ch.id).map((qz, qi) =>
            '<div class="card quiz-card" id="q-' + qz.id + '">' +
              '<div style="display:flex; justify-content:space-between; align-items:center; gap:0.4rem; flex-wrap:wrap; margin-bottom:0.4rem;">' +
                '<span class="pill pill-mint">Bài ' + ch.id + ' • Câu ' + (qi + 1) + '</span>' +
                '<button type="button" class="btn btn-soft btn-sm review-ch-btn" data-ch="' + ch.id + '">Mở Bài ' + ch.id + ' →</button>' +
              '</div>' +
              '<p style="font-weight:700; margin-bottom:0.4rem;">' + esc(qz.q) + '</p>' +
              optionsHTML(qz, 'bk_') +
              '<button type="button" class="btn btn-primary btn-sm grade-btn" data-qid="' + qz.id + '">Kiểm tra</button>' +
              '<div id="fb-' + qz.id + '" aria-live="polite" style="margin-top:0.55rem;"></div>' +
            '</div>'
          ).join('')
        ).join('');
    } else {
      bodyHTML = '<div id="results-mount"></div>';
    }

    const tab = (id, label) => '<button type="button" class="btn ' + (activePracticeTab === id ? 'btn-primary' : 'btn-soft') + ' btn-sm prac-tab" data-tab="' + id + '" aria-pressed="' + (activePracticeTab === id) + '">' + label + '</button>';
    mainRoot.innerHTML =
      '<div style="display:flex; justify-content:space-between; align-items:flex-end; flex-wrap:wrap; gap:0.75rem; margin-bottom:0.85rem;">' +
        '<div>' +
          '<h1 style="font-size:1.55rem;">Luyện tập &amp; Kiểm tra tổng hợp</h1>' +
          '<p style="color:var(--ink-2); margin:0; font-size:0.9rem;">Tổng cộng 36 câu hỏi tự kiểm chứng (26 câu theo 13 chương + 10 câu đề tổng hợp).</p>' +
        '</div>' +
        '<div style="display:flex; gap:0.45rem; flex-wrap:wrap;">' +
          tab('exam', 'Đề tổng hợp (10 câu)') + tab('bank', 'Ngân hàng 13 chương (26 câu)') + tab('results', 'Kết quả của tôi') +
        '</div>' +
      '</div>' +
      (activePracticeTab === 'results' ? '' :
      '<div class="callout callout-amber" style="margin-bottom:1rem;">' +
        '<div class="callout-title">Minh bạch học thuật</div>' +
        'Lời giải và đáp án dưới đây do <strong>MathHelp biên soạn và kiểm chứng độc lập</strong> dựa trên hệ thống bài tập môn học — dùng cho mục đích tự luyện tập, không phải đáp án chính thức hay chứng chỉ đánh giá học phần.' +
      '</div>') +
      bodyHTML;

    mainRoot.querySelectorAll('.prac-tab').forEach((btn) => {
      btn.addEventListener('click', () => renderView('practice', { tab: btn.getAttribute('data-tab') }));
    });
    mainRoot.querySelectorAll('.review-ch-btn').forEach((btn) => {
      btn.addEventListener('click', () => renderView('lesson', { chId: Number(btn.getAttribute('data-ch')), stepIdx: 0 }));
    });
    if (activePracticeTab === 'results') { renderResults(document.getElementById('results-mount')); return; }

    const prefix = activePracticeTab === 'exam' ? 'ex_' : 'bk_';
    mainRoot.querySelectorAll('.grade-btn').forEach((button) => {
      const q = questionById(button.dataset.qid);
      wireQuestion(mainRoot, q, { prefix, button, feedback: document.getElementById('fb-' + q.id) });
    });
    if (activePracticeTab === 'exam') wireExam();

    const filterEl = document.getElementById('bank-filter');
    if (filterEl) filterEl.addEventListener('change', () => { activePracticeFilter = filterEl.value; renderPractice(); noteView(); document.getElementById('bank-filter').focus(); });
  }

  function wireExam() {
    const gradeAll = document.getElementById('btn-grade-all');
    const banner = document.getElementById('exam-score-banner');
    COMPREHENSIVE_EXAM.forEach((q) => mainRoot.querySelectorAll('input[name="ex_' + q.id + '"]').forEach((r) =>
      r.addEventListener('change', () => { examDraft[q.id] = r.value; examRequestId = null; saveExamDraft(); })));
    let finished = false;
    gradeAll.addEventListener('click', async () => {
      if (finished) { examDraft = {}; examRequestId = null; saveExamDraft(); renderView('practice', { tab: 'exam' }); return; }
      const answers = COMPREHENSIVE_EXAM.map((q) => ({ questionId: q.id, version: q.version, option: examDraft[q.id] || null }));
      const blank = answers.filter((a) => a.option === null).length;
      if (blank) {
        const go = await askDialog({
          title: 'Nộp bài khi còn câu trống?',
          html: '<p>Còn <strong>' + blank + ' câu</strong> chưa chọn phương án. Câu bỏ trống được 0 điểm và không tính vào tỷ lệ đúng.</p>',
          options: [{ value: false, label: 'Làm tiếp', cls: 'btn-primary' }, { value: true, label: 'Nộp bài' }]
        });
        if (!go) return;
      }
      examRequestId = examRequestId || newRequestId();
      saveExamDraft(); // tải lại giữa lúc nộp rồi nộp lại vẫn là cùng một bài
      const inputs = [...mainRoot.querySelectorAll('.quiz-card input, .grade-btn')];
      inputs.forEach((x) => { x.disabled = true; });
      try {
        const r = await withBusy(gradeAll, 'Đang chấm…', () => backend.submitExam(answers, examRequestId));
        finished = true;
        examRequestId = null;
        gradeAll.textContent = 'Làm lại đề';
        r.answers.forEach((a) => { const fb = document.getElementById('fb-' + a.questionId); if (fb) fb.innerHTML = feedbackHTML(a); });
        const weak = [...new Set(r.answers.filter((a) => !a.correct).map((a) => questionById(a.questionId).chapter))].sort((a, b) => a - b);
        banner.innerHTML =
          '<div class="callout ' + (r.correct >= 8 ? 'callout-mint' : r.correct >= 5 ? 'callout-blue' : 'callout-amber') + '" style="margin-bottom:0.9rem;">' +
            '<div class="callout-title">Kết quả tự luyện tổng hợp</div>' +
            '<strong>' + r.correct + ' / ' + r.total + ' câu đúng' + (r.blank ? ', ' + r.blank + ' câu bỏ trống' : '') + '.</strong> ' +
            (weak.length
              ? 'Gợi ý ôn lại nhanh các bài: <strong>' + weak.map((c) => 'Bài ' + c).join(', ') + '</strong>.'
              : 'Xuất sắc! Bạn trả lời đúng toàn bộ đề.') +
          '</div>';
        examDraft = {};
        saveExamDraft();
      } catch (e) {
        inputs.forEach((x) => { x.disabled = false; });
        banner.innerHTML = '<div style="margin-bottom:0.9rem;">' + callout('rose', '<strong>Chưa nộp được bài.</strong> ' + esc(e.message) + ' Các phương án bạn chọn vẫn còn, bấm nút chấm để gửi lại; bài chỉ được ghi một lần.') + '</div>';
      }
      banner.focus();
      banner.scrollIntoView({ block: 'center' });
    });
  }

  /** Mở đúng câu cần làm lại. */
  function openQuestion(id) {
    const q = questionById(id);
    if (!q) return;
    if (q.kind === 'chapter') activePracticeFilter = String(q.chapter);
    renderView('practice', { tab: q.kind === 'exam' ? 'exam' : 'bank', noScroll: true });
    const card = document.getElementById('q-' + id);
    card.scrollIntoView({ block: 'center' });
    card.querySelector('input').focus({ preventScroll: true });
  }
