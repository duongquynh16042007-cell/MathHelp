// MathHelp — nội dung tra cứu tại chỗ và hội thoại theo bài học.
(function () {
  'use strict';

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

  function studyContext() {
    const text = selector => document.querySelector(selector)?.innerText.trim() || '';
    const cards = [...document.querySelectorAll('[data-qcard]')];
    const card = cards.find(el => el.getBoundingClientRect().bottom > 140) || cards.at(-1);
    const quiz = window.MATHHELP_QUIZZES?.find(q => q.id === card?.dataset.qcard);
    const tool = document.querySelector('.tool-tab-link.active')?.hash.split('/').pop();
    const svdLesson = location.hash.includes('preset=cart_') ? 7 :
      location.hash.includes('preset=polar_') ? 8 :
      (location.hash.includes('preset=cyl_') || location.hash.includes('preset=sph_')) ? 10 : 8;
    const lessonId = quiz?.lessonId || { projection: 3, svd: svdLesson, symmetric: 6 }[tool] ||
      Number(location.hash.match(/^#\/lesson\/(\d+)/)?.[1]) || window.MathHelpStorage.getState().lastLessonId;
    const lessons = window.MATHHELP_LESSONS;
    const lesson = lessons.find(item => item.id === lessonId) || lessons[0];
    const title = lesson.code + ' · ' + lesson.title;
    const result = text('#pm-output, #poly-output, #svd-output, #sym-output');
    const example = lesson.examples[0];
    const detail = quiz ? card.querySelector('h3').textContent :
      tool ? text('.tool-tab-link.active') : text('.al-step-title');
    const context = [
      title, detail, lesson.summary, text('.lab-fact'),
      quiz ? plainText(quiz.questionHTML) : '', quiz?.hint,
      result.slice(0, 1200), text('.al-step-body').slice(0, 1200),
      'Dễ nhầm: ' + lesson.mistakes.join(' ')
    ].filter(Boolean).join('\n').slice(0, 3200);
    return {
      title, detail, context, lessonId: lesson.id,
      references: [
        ['Ý chính', lesson.summary + '\n\n' + lesson.objectives.map(line => '• ' + line).join('\n')],
        ['Ví dụ', [example.title, plainText(example.statementHTML), ...example.stepsHTML.map(plainText)].join('\n')],
        ['Lỗi dễ nhầm', lesson.mistakes.map(line => '• ' + line).join('\n')],
        ...(quiz ? [['Gợi ý', quiz.hint]] : [])
      ]
    };
  }

  async function open() {
    if (document.getElementById('account-dialog')) return;
    const dialog = document.createElement('dialog');
    dialog.id = 'account-dialog';
    dialog.className = 'modal-backdrop';
    dialog.setAttribute('aria-labelledby', 'account-dialog-title');
    dialog.innerHTML = `<section class="modal-dialog tutor">
      <div class="modal-head">
        <h2 id="account-dialog-title">Trợ lý AI</h2>
        <button type="button" class="modal-close" aria-label="Đóng">×</button>
      </div>
      <div class="tutor-context"><a></a><small></small></div>
      <div class="tutor-log" role="log" aria-label="Trao đổi và học liệu" tabindex="0"></div>
      <div class="tutor-actions" aria-label="Tra cứu học liệu"></div>
      <div class="tutor-status" role="status">Đang mở học liệu…</div>
      <form hidden>
        <div class="tutor-suggestions"></div>
        <label for="tutor-question">Hỏi Gemini</label>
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
      if (!window.MathRender) await loadScript('js/math-render.js');
      if (!window.MATHHELP_LESSONS) await loadScript('js/data-lessons.js');
      if (signal.aborted) return;
      study = studyContext();
    } catch {
      status.textContent = 'Không mở được bài học. Hãy tải lại trang.';
      return;
    }
    get('a').href = 'app.html#/lesson/' + study.lessonId;
    get('a').textContent = study.title;
    get('.tutor-context small').textContent = study.detail;
    for (const [name, content] of study.references) {
      action('.tutor-actions', name, () => append('Học liệu · ' + name, content));
    }
    const intro = study.references.at(-1)[0] === 'Gợi ý' ? study.references.at(-1) : study.references[0];
    append('Học liệu · ' + intro[0], intro[1]);

    // Static previews have no private server. Keep all reference lookups local.
    status.textContent = 'Bản tĩnh chỉ hỗ trợ tra cứu học liệu.';
    const isStaticHost = location.protocol === 'file:' ||
      location.hostname.endsWith('.github.io') ||
      location.hostname === 'html-preview.github.io';
    if (isStaticHost) return;
    const endpoint = '/api/tutor';
    try {
      const response = await fetch(endpoint, { signal: AbortSignal.any([signal, AbortSignal.timeout(4000)]) });
      if (!response.ok || !(await response.json()).configured) {
        status.textContent = 'Chưa kết nối Gemini. Bạn vẫn có thể tra cứu học liệu ở trên.';
        return;
      }
    } catch {
      status.textContent = 'Máy chủ trợ lý không phản hồi. Hãy dùng học liệu ở trên.';
      return;
    }

    const form = get('form');
    const input = get('textarea');
    const send = get('[type=submit]');
    const history = [];
    status.textContent = '';
    form.hidden = false;
    for (const [label, question] of [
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
      status.textContent = 'Gemini đang trả lời…';
      try {
        const response = await fetch(endpoint, {
          method:'POST',
          headers:{ 'Content-Type':'application/json' },
          body:JSON.stringify({ question, context:study.context, history }),
          signal:AbortSignal.any([signal, AbortSignal.timeout(35000)])
        });
        if (response.status === 429) {
          status.textContent = 'Đã đạt giới hạn yêu cầu. Hãy thử lại sau.';
          return;
        }
        if (!response.ok) throw new Error();
        const { answer } = await response.json();
        if (typeof answer !== 'string' || !answer.trim()) throw new Error();
        history.push('Sinh viên: ' + question, 'Gia sư: ' + answer.slice(0, 1380));
        if (history.length > 4) history.splice(0, 2);
        append('Bạn', question);
        append('Gemini', answer);
        if (input.value.trim() === question) input.value = '';
        status.textContent = '';
        input.focus();
      } catch {
        status.textContent = 'Không nhận được phản hồi từ Gemini. Thử gửi lại hoặc tra cứu học liệu.';
      } finally {
        send.disabled = false;
      }
    });
  }

  window.MathTutor = { open };
})();
