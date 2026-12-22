  // ---- KẾT QUẢ CỦA TÔI ----
  const percent = (x) => (Math.round(x * 1000) / 10).toLocaleString('vi-VN') + '%';
  const questionLabel = (q) => (q.kind === 'exam' ? 'Đề tổng hợp, câu ' + q.position : 'Bài ' + q.chapter + ', câu ' + q.position);

  async function renderResults(mount) {
    mount.innerHTML = '<div class="card" role="status">Đang tải kết quả…</div>';
    let r;
    try { r = await backend.results(); } catch (e) {
      if (!mount.isConnected) return;
      mount.innerHTML = callout('rose', '<strong>Chưa tải được kết quả.</strong> ' + esc(e.message)) + '<button type="button" class="btn btn-primary btn-sm" style="margin-top:0.6rem;">Thử lại</button>';
      mount.querySelector('button').addEventListener('click', () => renderResults(mount));
      return;
    }
    if (!mount.isConnected) return;
    const none = 'Chưa có dữ liệu';
    const tile = (k, val, note) => '<div class="tele-tile"><span class="tele-k">' + k + '</span><span class="tele-v" style="font-size:1.1rem;">' + val + '</span><span style="font-size:0.76rem; color:var(--ink-3);">' + note + '</span></div>';
    mount.innerHTML =
      '<p style="font-size:0.86rem; color:var(--ink-2);">' + (account
        ? 'Kết quả của tài khoản <strong>' + esc(account.username) + '</strong>, do máy chủ chấm và lưu.'
        : 'Kết quả tự chấm, chỉ lưu trên trình duyệt này.') + '</p>' +
      '<div class="telemetry-strip" style="margin-bottom:0.8rem;">' +
        tile('Chương đã học xong', r.chaptersDone + ' / ' + r.chaptersTotal, 'Theo đánh dấu hoàn thành') +
        tile('Câu đã giải đúng', r.answers ? r.solved + ' / ' + r.questionsTotal : none, 'Mỗi câu chỉ tính một lần') +
        tile('Tỷ lệ đúng', r.accuracy === null ? none : percent(r.accuracy), r.accuracy === null ? 'Tính theo từng lượt trả lời' : r.correctAnswers + ' đúng / ' + r.answers + ' lượt trả lời') +
        tile('Đề tổng hợp', r.exams.length ? r.exams[0].correct + ' / ' + r.exams[0].total : none, r.exams.length ? 'Lần gần nhất, đã nộp ' + r.exams.length + ' lần' : 'Chưa nộp đề nào') +
      '</div>' +
      (r.unverifiedSolved ? '<div style="margin-bottom:0.8rem;">' + callout('amber', 'Có thêm <strong>' + r.unverifiedSolved + ' câu</strong> được đánh dấu đã giải từ dữ liệu trước đây. Các câu này không có lượt làm bài đi kèm nên không tính vào số câu và tỷ lệ ở trên.') + '</div>' : '') +

      '<section class="card" style="margin-bottom:0.9rem;" aria-labelledby="rec-title"><h2 id="rec-title" style="font-size:1.1rem;">Nên làm gì tiếp theo</h2>' +
        '<div style="display:grid; gap:0.6rem;">' + r.recommendations.map((x, i) =>
          '<div class="result-row"><div><strong>' + esc(x.title) + '</strong><div style="font-size:0.85rem; color:var(--ink-2);">' + esc(x.reason) + '</div></div>' +
          '<div class="result-actions">' +
            (x.type === 'exam' ? '<button type="button" class="btn btn-primary btn-sm" data-rec="' + i + '" data-go="exam">Mở đề</button>' :
              '<button type="button" class="btn btn-primary btn-sm" data-rec="' + i + '" data-go="lesson">Mở bài</button>' +
              '<button type="button" class="btn btn-soft btn-sm" data-rec="' + i + '" data-go="sim">Mở mô phỏng</button>') +
            (x.questionId ? '<button type="button" class="btn btn-soft btn-sm" data-rec="' + i + '" data-go="question">Làm lại câu</button>' : '') +
          '</div></div>').join('') + '</div></section>' +

      '<section class="card" style="margin-bottom:0.9rem;" aria-labelledby="rev-title"><h2 id="rev-title" style="font-size:1.1rem;">Câu cần ôn</h2>' +
        (r.review.length
          ? '<p style="font-size:0.83rem; color:var(--ink-3);">Các câu có lượt trả lời gần nhất chưa đúng.</p><div style="display:grid; gap:0.5rem;">' + r.review.map((q) =>
            '<div class="result-row"><div><span class="pill pill-rose">' + questionLabel(q) + '</span> <span style="font-size:0.88rem;">' + esc(q.q) + '</span></div>' +
            '<div class="result-actions"><button type="button" class="btn btn-soft btn-sm" data-redo="' + q.questionId + '">Làm lại</button></div></div>').join('') + '</div>'
          : '<p style="margin:0; font-size:0.88rem;">' + (r.answers ? 'Không có câu nào sai ở lượt trả lời gần nhất.' : none) + '</p>') + '</section>' +

      '<section class="card" style="margin-bottom:0.9rem;" aria-labelledby="his-title"><h2 id="his-title" style="font-size:1.1rem;">Lịch sử đề tổng hợp</h2>' +
        (r.exams.length
          ? '<div style="display:grid; gap:0.5rem;">' + r.exams.map((x) =>
            '<div class="result-row"><div><strong class="mono">' + x.correct + ' / ' + x.total + '</strong> <span style="font-size:0.85rem; color:var(--ink-2);">' + esc(formatTime(x.at)) + (x.blank ? ' • ' + x.blank + ' câu bỏ trống' : '') + '</span></div>' +
            '<div class="result-actions"><button type="button" class="btn btn-soft btn-sm" data-exam="' + x.id + '">Xem bài làm</button></div></div>').join('') + '</div>'
          : '<p style="margin:0; font-size:0.88rem;">' + none + '</p>') + '</section>' +

      '<div style="display:flex; justify-content:flex-end;"><button type="button" id="btn-clear-history" class="btn btn-soft btn-sm"' + (r.answers || r.exams.length || r.unverifiedSolved ? '' : ' disabled') + '>Xóa lịch sử làm bài…</button></div>' +
      '<div id="clear-history-msg" role="status" style="margin-top:0.6rem;"></div>';

    mount.querySelectorAll('[data-rec]').forEach((b) => b.addEventListener('click', () => {
      const x = r.recommendations[Number(b.dataset.rec)];
      if (b.dataset.go === 'exam') renderView('practice', { tab: 'exam' });
      else if (b.dataset.go === 'question') openQuestion(x.questionId);
      else if (b.dataset.go === 'sim') renderView('sim', { tab: x.sim.tab, mini: x.sim.mini });
      else renderView('lesson', { chId: x.chapter, stepIdx: x.step });
    }));
    mount.querySelectorAll('[data-redo]').forEach((b) => b.addEventListener('click', () => openQuestion(b.dataset.redo)));
    mount.querySelectorAll('[data-exam]').forEach((b) => b.addEventListener('click', async () => {
      try { showExam(await withBusy(b, 'Đang mở…', () => backend.exam(Number(b.dataset.exam)))); } catch (e) {
        document.getElementById('clear-history-msg').innerHTML = callout('rose', esc(e.message));
      }
    }));
    document.getElementById('btn-clear-history').addEventListener('click', async (e) => {
      const btn = e.currentTarget;
      const ok = await askDialog({
        title: 'Xóa lịch sử làm bài?',
        html: '<p>Sẽ xóa vĩnh viễn <strong>' + r.answers + ' lượt trả lời</strong>, <strong>' + r.exams.length + ' lần nộp đề</strong> và dấu các câu đã giải' + (account ? ' của tài khoản này trên mọi thiết bị' : ' trên trình duyệt này') + '.</p><p>Chương đã hoàn thành và vị trí đang học <strong>không</strong> bị ảnh hưởng.</p>',
        options: [{ value: false, label: 'Giữ lại', cls: 'btn-primary' }, { value: true, label: 'Xóa lịch sử' }]
      });
      if (!ok) return;
      try { await withBusy(btn, 'Đang xóa…', () => actions.clearHistory()); } catch (err) {
        document.getElementById('clear-history-msg').innerHTML = callout('rose', '<strong>Chưa xóa được.</strong> ' + esc(err.message));
        return;
      }
      if (mount.isConnected) renderResults(mount);
    });
  }

  function showExam(x) {
    openDialog({
      title: 'Bài làm ngày ' + formatTime(x.at), width: 760,
      html: '<p><strong>' + x.correct + ' / ' + x.total + ' câu đúng</strong>' + (x.blank ? ', ' + x.blank + ' câu bỏ trống' : '') + '. Câu hỏi hiển thị đúng phiên bản bạn đã làm.</p>' +
        x.answers.map((a, i) => {
          if (!a.q) return '<div class="card quiz-card"><strong>Câu ' + (i + 1) + '.</strong> Nội dung phiên bản cũ của câu này không còn trong bản ngoại tuyến. Kết quả: ' + (a.correct ? 'đúng' : a.option === null ? 'bỏ trống' : 'chưa đúng') + '.</div>';
          const text = (id) => { const o = a.q.opts.find((y) => y.id === id); return o ? o.t : ''; };
          return '<div class="card quiz-card"><p style="font-weight:700; margin-bottom:0.4rem;">Câu ' + (i + 1) + '. ' + esc(a.q.q) + ' <span class="pill">v' + a.q.version + '</span></p>' +
            '<p style="font-size:0.88rem; margin-bottom:0.4rem;">Bạn chọn: ' + (a.option === null ? '<em>bỏ trống</em>' : esc(text(a.option))) + '</p>' +
            feedbackHTML({ blank: a.option === null, correct: a.correct, exp: a.q.exp }) + '</div>';
        }).join('')
    });
  }

  function guestExam(id) {
    const x = appState.exams.find((e) => e.id === id);
    if (!x) throw new Error('Không tìm thấy bài làm này.');
    return {
      ...x,
      answers: x.answers.map((a) => {
        const q = questionById(a.questionId);
        return { q: q && q.version === a.version ? { exp: 'Mở lại đề và bấm "Kiểm tra câu này" để xem lời giải.', ...q } : null, option: a.option, correct: a.correct };
      })
    };
  }
  function localTutor(p, notice) {
    const q = p.questionId ? questionById(p.questionId) : null;
    return {
      mode: 'builtin', notice, level: p.level,
      check: p.work ? Matrix.verifyMatrixWork(p.work) : null,
      text: Hints.builtinHint({ chapter: CHAPTERS.find((c) => c.id === p.chapter), step: p.step, level: p.level, questionText: q ? q.q : '' })
    };
  }
