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
    const preset = Number(document.querySelector('#calc-lesson')?.hash.split('/').pop());
    const lessonId = quiz?.lessonId || (tool && preset) || { tangent:3, integral:7, series:13 }[tool] ||
      Number(location.hash.match(/^#\/lesson\/(\d+)/)?.[1]) || window.MathHelpStorage.getState().lastLessonId;
    const lessons = window.MATHHELP_LESSONS;
    const lesson = lessons.find(item => item.id === lessonId) || lessons[0];
    const title = lesson.code + ' · ' + lesson.title;
    const result = text('#calc-result');
    const example = lesson.examples[0];
    const detail = quiz ? card.querySelector('h3').textContent :
      tool ? text('#calc-select option:checked') : text('.al-step-title');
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
        <h2 id="account-dialog-title">Trợ lý học tập</h2>
        <button type="button" class="modal-close" aria-label="Đóng">×</button>
      </div>
      <div class="tutor-context"><a></a><small></small></div>
      <div class="tutor-log" role="log" aria-label="Trao đổi và học liệu" tabindex="0"></div>
      <div class="tutor-actions" aria-label="Tra cứu học liệu"></div>
      <div class="tutor-status" role="status">Đang mở học liệu…</div>
      <form>
        <div class="tutor-suggestions"></div>
        <label for="tutor-question">Tra cứu trong bài giảng</label>
        <div class="tutor-send">
          <textarea class="textarea" rows="2" id="tutor-question" maxlength="1200" required
            placeholder="Ví dụ: Đạo hàm, chuỗi Taylor, Bài 7…"></textarea>
          <button type="submit" class="btn btn-primary btn-sm">Gửi</button>
        </div>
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


    status.textContent = 'Tra cứu trong 13 bài của giaitichmotbien.pdf';
    const fold = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d');
    const words = s => fold(s).match(/[a-z0-9]+/g) || [];
    const all = window.MATHHELP_LESSONS;
    const sections = all.flatMap(lesson=>lesson.sections.map(section=>{
      const body = section.html.replace(/<\/(?:p|div)>/g,'$& ');
      return {lesson,section,heading:words(section.title),text:plainText(body),tokens:new Set(words(section.title+' '+plainText(body)))};
    }));
    get('form').addEventListener('submit', e=>{
      e.preventDefault();
      const box=get('textarea'), query=box.value.trim();
      if(!query) return;
      append('Bạn',query);
      box.value='';
      const num = fold(query).match(/\bbai\s*(\d+)/);
      const keys = [...new Set(words(query.replace(/bài\s*\d+/gi,'')).filter(w=>!['hoc','gi','hay','toi','giai','cua','la','nao','cho','ve','xin','hoi','cach','the','thich','duoc','co','trong','bai','nhu','khong','mot','va'].includes(w) && w.length>1))];
      const lesson=all.find(l=>l.id===Number(num?.[1]));
      if (lesson && !keys.length) {
        append(lesson.code+' · '+lesson.title,lesson.summary+'\n'+lesson.objectives.join('\n'));
        return;
      }
      let best, score=0;
      for(const s of sections){
        if(num && s.lesson!==lesson) continue;
        const hits=keys.filter(w=>s.tokens.has(w));
        if(!hits.length || hits.length<keys.length*.6) continue;
        const points=hits.length+hits.filter(w=>s.heading.includes(w)).length*2+(s.lesson.id===study.lessonId ? .1:0);
        if(points>score){best=s;score=points}
      }
      if(!best) append('MathHelp','Không tìm thấy mục phù hợp trong bài giảng. Bạn có thể nhập số bài hoặc một thuật ngữ như “tiếp tuyến”.');
      else append(best.lesson.code+' · '+best.section.title+' · tr. '+best.lesson.pages,best.text);
    });
  }
  window.MathTutor={open};
})();
