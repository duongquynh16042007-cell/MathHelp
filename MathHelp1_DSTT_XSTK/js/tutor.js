// MathHelp — nội dung tra cứu tại chỗ và hội thoại theo bài học.
(function () {
  'use strict';

  const Courses = window.MathHelpCourses;
  const displayName = 'MathHelpAI';

  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.onload = resolve;
      script.onerror = reject;
      script.src = window.MathHelpFX.scriptURL(src);
      document.head.append(script);
    });
  }

  function plainText(html) {
    const node = document.createElement('template');
    node.innerHTML = html;
    node.content.querySelectorAll('td').forEach(cell => cell.append(' '));
    node.content.querySelectorAll('tr').forEach(row => row.append(' | '));
    return node.content.textContent.replace(/\s+/g, ' ').trim();
  }

  // Bản tĩnh không có máy chủ riêng. Trả chuỗi rỗng khi Gemini đã sẵn sàng, ngược lại là lý do.
  async function unavailable(signal) {
    if (!window.MathHelpSession) return 'Đang dùng học liệu tại chỗ. Trò chuyện trực tuyến cần máy chủ MathHelp.';
    try {
      const response = await fetch('/api/tutor', { signal: AbortSignal.any([signal, AbortSignal.timeout(4000)]) });
      if (response.ok && (await response.json()).configured) return '';
      return 'Chưa kết nối Gemini. Bạn có thể ôn bài và xem gợi ý tại chỗ.';
    } catch {
      return 'Máy chủ ' + displayName + ' không phản hồi. Hãy kiểm tra cửa sổ đang chạy node server.cjs.';
    }
  }

  // Lỗi ném ra luôn mang thông báo tiếng Việt hiển thị được cho người học.
  async function ask(payload, signal) {
    let response, data;
    try {
      response = await fetch('/api/tutor', {
        method:'POST',
        headers:{ 'Content-Type':'application/json' },
        body:JSON.stringify(payload),
        signal:AbortSignal.any([signal, AbortSignal.timeout(80000)])
      });
      data = await response.json();
    } catch {
      throw new Error('Không nhận được phản hồi từ máy chủ. Hãy thử lại.');
    }
    if (response.ok) return data;
    if (response.status === 429) throw new Error('Đã đạt giới hạn yêu cầu. Hãy thử lại sau.');
    if (data.error === 'key') throw new Error('Google không chấp nhận khóa Gemini. Hãy kiểm tra GEMINI_API_KEY trong tệp .env.local.');
    if (data.error === 'model') throw new Error('Khóa này không dùng được mô hình đã chọn. Hãy kiểm tra GEMINI_MODEL trong tệp .env.local.');
    throw new Error(displayName + ' chưa trả lời được. Hãy thử lại sau ít phút.');
  }

  // Nạp học liệu của môn khi trang hiện tại chưa có, ví dụ trang Cài đặt.
  async function loadCourse(courseId) {
    if (window.MathSubjects) return window.MathSubjects.content(courseId);
    if (!window.MathRender) await loadScript('js/math-render.js');
    const course = Courses.get(courseId);
    if (!Courses.data(courseId).lessons.length) {
      for (const src of course.scripts) await loadScript(src);
    }
    return course;
  }

  // Bài khác đang có lỗi, xếp theo số câu còn sai. Chỉ hiển thị tại chỗ, không nằm trong nội dung gửi đi.
  function reviewNext(course, lesson) {
    const weak = window.MathLearning.report(course.id).weak.filter(r => r.lesson.id !== lesson.id).slice(0, 3);
    return weak.length ? '\n\nBài khác cần ôn\n' + weak.map(r => '• ' + r.lesson.code + ': ' + r.lesson.shortTitle +
      (r.missed.length ? ' (còn sai “' + r.missed[0].title + '”)' : '')).join('\n') : '';
  }

  function studyContext(course, quizId, forcedLesson) {
    const { lessons, quizzes } = Courses.data(course.id);
    // Chỉ đọc phần đang hiển thị khi trang học thật sự đang mở môn này.
    const route = Courses.parse(location.hash);
    const here = document.body.classList.contains('app-body') && route.valid && route.courseId === course.id;
    const text = selector => (here && document.querySelector(selector)?.innerText.trim()) || '';
    const cards = !here ? [] : [...document.querySelectorAll('[data-qcard]')];
    const card = cards.find(el => el.dataset.qcard === quizId) || cards.find(el => el.getBoundingClientRect().bottom > 140) || cards.at(-1);
    const quiz = !forcedLesson && quizzes.find(q => q.id === card?.dataset.qcard);
    const tool = here && route.page === 'tools' ? route.tool : '';
    const svdLesson = location.hash.includes('preset=ch11_') ? 11 : 13;
    // Trên trang công cụ, liên kết “Quay lại bài” cho biết bài của bộ dữ liệu đang mở.
    const toolLesson = tool && (course.id === 'dstt' ? { projection:9, svd:svdLesson, symmetric:10 }[tool]
      : Courses.parse(document.querySelector('.tool-back')?.hash).lessonId);
    const lessonId = forcedLesson || quiz?.lessonId || toolLesson || (here && route.lessonId) || window.MathHelpStorage.getProgress(course.id).lastLessonId;
    const lesson = lessons.find(item => item.id === lessonId) || lessons[0];
    const title = course.name + ' · ' + lesson.code + ' · ' + lesson.title;
    const result = text('#pm-output, #poly-output, #svd-output, #sym-output, #xs-summary');
    const example = lesson.examples[0];
    const row = window.MathLearning?.report(course.id).rows.find(r=>r.lesson.id===lesson.id);
    const detail = quiz ? card.querySelector('h3').textContent :
      tool ? text('.tool-tab-link.active') : text('.al-step-title');
    const context = [
      title, detail, lesson.summary, text('.lab-fact'),
      quiz ? plainText(quiz.questionHTML) : '', quiz ? quiz.hint : '',
      result.slice(0, 1200), text('.al-step-body').slice(0, 1200),
      'Dễ nhầm: ' + lesson.mistakes.join(' ')
    ].filter(Boolean).join('\n').slice(0, 3200);
    return {
      title, detail, context, lessonId: lesson.id, onTool: Boolean(tool),
      references: [
        ['Ý chính', lesson.summary + '\n\n' + lesson.objectives.map(line => '• ' + line).join('\n')],
        ['Ví dụ', [example.title, plainText(example.statementHTML), ...example.stepsHTML.map(plainText)].join('\n')],
        ['Lỗi dễ nhầm', lesson.mistakes.map(line => '• ' + line).join('\n')],
        ...(row ? [['Ôn tập', window.MathLearning.guidance(row) + (row.repeated.length
          ? '\n\nCâu đã sai nhiều lần\n' + row.repeated.map(q=>'• '+q.title).join('\n') : '') + reviewNext(course, lesson)]] : []),
        ...(quiz ? [['Gợi ý', quiz.hint]] : [])
      ]
    };
  }

  // request: { quizId, lessonId, question, context } để gửi ngay một câu hỏi mà người học vừa bấm chọn.
  async function open(request = {}) {
    // Hộp thoại vừa đóng có thể chưa kịp gỡ khỏi trang.
    const previous = document.getElementById('account-dialog');
    if (previous?.open) return;
    previous?.remove();
    const dialog = document.createElement('dialog');
    dialog.id = 'account-dialog';
    dialog.className = 'modal-backdrop';
    dialog.setAttribute('aria-labelledby', 'account-dialog-title');
    dialog.innerHTML = `<section class="modal-dialog tutor">
      <div class="modal-head">
        <h2 id="account-dialog-title">${displayName}</h2>
        <button type="button" class="modal-close" aria-label="Đóng">×</button>
      </div>
      <div class="tutor-context"><a></a><small></small></div>
      <div class="tutor-log" role="log" aria-label="Trao đổi và học liệu" tabindex="0"></div>
      <div class="tutor-actions" aria-label="Tra cứu học liệu"></div>
      <div class="tutor-status" role="status">Đang mở học liệu…</div>
      <form hidden>
        <div class="tutor-suggestions"></div>
        <label for="tutor-question">Hỏi ${displayName}</label>
        <div class="tutor-send">
          <textarea class="textarea" rows="2" id="tutor-question" maxlength="1200" required
            placeholder="Bạn muốn hiểu rõ bước nào?"></textarea>
          <button type="submit" class="btn btn-primary btn-sm">Gửi</button>
        </div>
        <small>Khi gửi, Gemini nhận câu hỏi, nội dung bài liên quan và tối đa hai lượt trao đổi gần nhất.</small>
      </form>
    </section>`;
    const get = selector => dialog.querySelector(selector);
    const status = get('[role=status]');
    const log = get('[role=log]');
    const controller = new AbortController();
    const { signal } = controller;
    dialog.addEventListener('click', e => {
      if (e.target === dialog || e.target.closest('.modal-close, a')) dialog.close();
    });
    dialog.addEventListener('close', () => { controller.abort(); dialog.remove(); }, { once:true });
    document.body.append(dialog);
    dialog.showModal();
    const courseId = request.courseId || Courses.currentId();

    function append(author, content) {
      const item = document.createElement('div');
      const heading = document.createElement('strong');
      heading.textContent = author;
      item.append(heading, document.createTextNode(content));
      log.append(item);
      log.scrollTop = item.offsetTop;
    }
    function action(parent, label, handler) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'btn btn-secondary btn-sm';
      button.textContent = label;
      button.addEventListener('click', handler);
      get(parent).append(button);
    }

    let study;
    try {
      const course = await loadCourse(courseId);
      if (signal.aborted) return;
      study = studyContext(course, request.quizId, request.lessonId);
      if (request.context) Object.assign(study, { context:request.context, detail:'Câu hỏi do AI tạo' });
    } catch {
      status.textContent = 'Không mở được bài học. Hãy tải lại trang.';
      return;
    }
    get('a').href = 'app.html' + Courses.href(courseId, '/lesson/' + study.lessonId);
    get('a').textContent = study.title;
    get('.tutor-context small').textContent = study.detail;
    for (const [name, content] of study.references) {
      action('.tutor-actions', name, () => append('Học liệu · ' + name, content));
    }
    const intro = study.references.at(-1)[0] === 'Gợi ý' ? study.references.at(-1) : study.references[0];
    append('Học liệu · ' + intro[0], intro[1]);
    const practice = document.createElement('a');
    practice.className = 'btn btn-secondary btn-sm';
    practice.href = 'app.html' + Courses.href(courseId, '/practice?lesson=' + study.lessonId);
    practice.textContent = 'Luyện bài này';
    get('.tutor-actions').append(practice);

    status.textContent = 'Đang kết nối ' + displayName + '…';
    const problem = await unavailable(signal);
    if (signal.aborted) return;
    if (problem) {
      status.textContent = problem;
      return;
    }

    const form = get('form');
    const input = get('textarea');
    const send = get('[type=submit]');
    const history = [];
    status.textContent = '';
    form.hidden = false;
    for (const [label, question] of [
      ...(study.onTool ? [['Đọc kết quả', 'Giải thích ý nghĩa của kết quả công cụ vừa tính và cách tự kiểm tra lại.']] : []),
      ['Giải thích', 'Giải thích ý chính của phần này bằng một ví dụ số đơn giản.'],
      ['Từng bước', 'Gợi ý bước đầu tiên và chờ mình thử trước khi hướng dẫn tiếp.'],
      ['Tự kiểm tra', 'Đặt một câu hỏi về lỗi dễ mắc trong phần này. Chờ mình trả lời trước khi chấm.']
    ]) {
      action('.tutor-suggestions', label, () => { input.value = question; input.focus(); });
    }
    input.addEventListener('keydown', e => {
      if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
        e.preventDefault();
        if (!send.disabled) form.requestSubmit();
      }
    });
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const question = input.value.trim();
      if (!question || send.disabled) return;
      send.disabled = true;
      status.textContent = displayName + ' đang trả lời…';
      try {
        const { answer } = await ask({ courseId, question, context:study.context, history }, signal);
        history.push('Sinh viên: ' + question, 'Gia sư: ' + answer.slice(0, 1380));
        if (history.length > 4) history.splice(0, 2);
        append('Bạn', question);
        append(displayName, answer);
        if (input.value.trim() === question) input.value = '';
        status.textContent = '';
        input.focus();
      } catch (error) {
        status.textContent = error.message;
      } finally {
        send.disabled = false;
      }
    });
    if (request.question) {
      input.value = request.question;
      input.focus();
    }
  }

  window.MathTutor = { displayName, open, ask, unavailable, plainText };
})();
