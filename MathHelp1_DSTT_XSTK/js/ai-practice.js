// MathHelp — chấm bài giải và tạo câu hỏi mới bằng Gemini.
(function () {
  'use strict';

  const Tutor = window.MathTutor;
  const Courses = window.MathHelpCourses;

  function openDialog(title, body) {
    // Hộp thoại vừa đóng có thể chưa kịp gỡ khỏi trang.
    const previous = document.getElementById('account-dialog');
    if (previous?.open) return null;
    previous?.remove();
    const dialog = document.createElement('dialog');
    // Dùng chung mã với hộp thoại trợ lý để chuyển trang hoặc đăng xuất cũng đóng hộp thoại này.
    dialog.id = 'account-dialog';
    dialog.className = 'modal-backdrop';
    dialog.setAttribute('aria-labelledby', 'account-dialog-title');
    dialog.innerHTML = `<section class="modal-dialog ai-practice">
      <div class="modal-head">
        <h2 id="account-dialog-title"></h2>
        <button type="button" class="modal-close" aria-label="Đóng">×</button>
      </div>
      ${body}
    </section>`;
    const controller = new AbortController();
    const get = selector => dialog.querySelector(selector);
    get('h2').textContent = title;
    dialog.addEventListener('click', e => {
      if (e.target.closest('.modal-close')) dialog.close();
    });
    dialog.addEventListener('close', () => { controller.abort(); dialog.remove(); }, { once:true });
    document.body.append(dialog);
    dialog.showModal();
    return { dialog, get, signal:controller.signal };
  }

  function element(tag, className, text) {
    const node = document.createElement(tag);
    node.className = className;
    node.textContent = text;
    return node;
  }

  // Khóa nút trong lúc chờ. Kết quả về sau khi đóng hộp thoại sẽ bị bỏ qua.
  async function checkService(ui, offline) {
    const form = ui.get('form');
    const status = ui.get('.ai-status');
    form.inert = true;
    status.textContent = 'Đang kiểm tra kết nối…';
    const reason = await Tutor.unavailable(ui.signal);
    if (ui.signal.aborted) return;
    status.textContent = reason;
    if (reason) offline(status);
    form.inert = false;
  }

  async function run(ui, button, waiting, payload, show, fallback) {
    const status = ui.get('.ai-status');
    button.disabled = true;
    status.textContent = 'Đang kết nối ' + Tutor.displayName + '…';
    try {
      const problem = await Tutor.unavailable(ui.signal);
      if (problem) throw new Error(problem);
      status.textContent = waiting;
      const { result } = await Tutor.ask(payload, ui.signal);
      if (ui.signal.aborted) return;
      status.textContent = '';
      show(result);
    } catch (error) {
      status.textContent = error.message;
      if (!ui.signal.aborted && fallback) fallback(status);
    } finally {
      button.disabled = false;
    }
  }

  /* -------------------- Chấm bài giải -------------------- */
  async function readPhoto(file) {
    if (!file.type.startsWith('image/')) throw new Error('Hãy chọn một tệp ảnh.');
    const bitmap = await createImageBitmap(file).catch(() => null);
    if (!bitmap) throw new Error('Không đọc được ảnh. Hãy thử ảnh JPG hoặc PNG.');
    const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext('2d');
    context.fillStyle = '#fff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    return canvas.toDataURL('image/jpeg', 0.8);
  }

  function openGrade(quiz) {
    const ui = openDialog('AI chấm bài giải', `
      <div><strong class="ai-title"></strong><div class="ai-question math-scroll"></div></div>
      <form>
        <label class="field-group">Bài giải của bạn
          <textarea class="textarea" rows="5" maxlength="4000" placeholder="Viết từng bước, mỗi bước một dòng"></textarea>
        </label>
        <div class="ai-row">
          <button type="button" class="btn btn-secondary btn-sm" data-photo>Thêm ảnh bài viết tay</button>
          <button type="button" class="btn btn-danger-outline btn-sm" data-photo-remove hidden>Gỡ ảnh</button>
          <button type="submit" class="btn btn-primary btn-sm">Chấm bài</button>
          <input type="file" accept="image/*" hidden>
        </div>
        <img class="photo-thumb" alt="Ảnh bài giải đã chọn" hidden>
        <small>Khi bấm Chấm bài, Gemini nhận đề, bài giải và ảnh bạn chọn. Hãy che tên và thông tin cá nhân trên ảnh.</small>
      </form>
      <div class="ai-status" role="status"></div>
      <div class="ai-result" aria-live="polite"></div>`);
    if (!ui) return;
    const { get } = ui;
    const course = Courses.get(Courses.currentId());
    const question = Tutor.plainText(quiz.questionHTML);
    const picker = get('input[type=file]');
    const thumb = get('.photo-thumb');
    const submit = get('[type=submit]');
    let photo = '';
    get('.ai-title').textContent = course.name + ' · Bài ' + quiz.lessonId + ' · ' + quiz.title;
    get('.ai-question').innerHTML = quiz.questionHTML;

    function solution() {
      const details = element('details', 'callout', '');
      details.append(element('summary','','Xem lời giải từng bước'));
      const steps = element('div','math-scroll','');
      steps.innerHTML = quiz.solutionHTML;
      details.append(steps);
      get('.ai-result').replaceChildren(details);
    }
    checkService(ui, () => {
      get('form').hidden = true;
      get('textarea').disabled = true;
      submit.disabled = true;
      solution();
    });

    function setPhoto(value) {
      photo = value;
      thumb.hidden = !value;
      if (value) thumb.src = value;
      else thumb.removeAttribute('src');
      get('[data-photo-remove]').hidden = !value;
      get('[data-photo]').textContent = value ? 'Đổi ảnh' : 'Thêm ảnh bài viết tay';
    }
    get('[data-photo]').addEventListener('click', () => picker.click());
    get('[data-photo-remove]').addEventListener('click', () => setPhoto(''));
    picker.addEventListener('change', async () => {
      const file = picker.files[0];
      picker.value = '';
      if (!file) return;
      submit.disabled = true;
      try {
        setPhoto(await readPhoto(file));
        get('.ai-status').textContent = '';
      } catch (error) {
        get('.ai-status').textContent = error.message;
      } finally {
        submit.disabled = false;
      }
    });

    get('form').addEventListener('submit', e => {
      e.preventDefault();
      if (submit.disabled) return;
      const work = get('textarea').value.trim();
      if (!work && !photo) {
        get('.ai-status').textContent = 'Hãy viết bài giải hoặc thêm ảnh trước khi chấm.';
        return;
      }
      get('.ai-result').replaceChildren();
      const context = [
        'Đề bài: ' + question,
        quiz.options ? 'Phương án: ' + quiz.options.map(o => o.text).join(' ; ') : '',
        'Lời giải tham khảo: ' + Tutor.plainText(quiz.solutionHTML)
      ].filter(Boolean).join('\n').slice(0, 3200);
      run(ui, submit, Tutor.displayName + ' đang đọc bài giải…', { courseId:course.id, mode:'grade', context, work, image:photo.split(',')[1] || '' }, showGrade, solution);
    });

    function showGrade(result) {
      const [tone, label] = {
        correct: ['ok', 'Bài giải đúng'],
        incorrect: ['err', 'Bài giải còn lỗi'],
        unclear: ['warn', 'Chưa chấm được']
      }[result.verdict];
      const summary = element('div', 'callout callout-' + tone, '');
      summary.append(element('strong', '', label), element('div', 'ai-text', result.summary));
      const steps = element('ol', 'ai-steps', '');
      for (const step of result.steps) {
        const row = element('li', step.ok ? 'is-ok' : 'is-wrong', '');
        row.append(element('strong', 'ai-text', (step.ok ? '✓ Đúng: ' : '✗ Sai: ') + step.step), element('span', 'ai-text', step.comment));
        steps.append(row);
      }
      const box = get('.ai-result');
      box.append(summary);
      if (result.steps.length) box.append(steps);
      if (result.hint.trim()) box.append(element('div', 'hint-box', 'Gợi ý: ' + result.hint));
      box.append(element('small', '', 'AI có thể chấm nhầm. Hãy đối chiếu với lời giải của câu hỏi.'));
      box.scrollIntoView({ block:'nearest' });
    }
  }

  /* -------------------- Tạo câu hỏi mới -------------------- */
  function lessonContext(course, lesson) {
    const row = MathLearning.report(course.id).rows.find(r=>r.lesson.id===lesson.id);
    const focus = row.missed[0] || row.repeated[0];
    return [
      course.name + ' · ' + lesson.code + ' · ' + lesson.title,
      focus ? 'Soạn bài tương tự về ' + focus.title + ', thay dữ kiện và yêu cầu người học giải thích bước dễ nhầm.' : '',
      lesson.summary,
      'Mục tiêu: ' + lesson.objectives.join(' '),
      'Dễ nhầm: ' + lesson.mistakes.join(' ')
    ].join('\n').slice(0, 3200);
  }

  function shuffled(items) {
    const list = items.slice();
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
  }

  function openQuiz(lessonId) {
    const ui = openDialog('AI tạo câu hỏi mới', `
      <form class="ai-row">
        <label class="field-group">Bài học<select class="select" name="lesson"></select></label>
        <label class="field-group">Độ khó<select class="select" name="level">
          <option value="cơ bản">Cơ bản</option>
          <option value="vận dụng">Vận dụng</option>
          <option value="nâng cao">Nâng cao</option>
        </select></label>
        <button type="submit" class="btn btn-primary btn-sm">Tạo câu hỏi</button>
      </form>
      <div class="ai-status" role="status"></div>
      <div class="ai-result"></div>
      <small>Khi tạo câu, Gemini nhận nội dung bài, chủ đề ôn tập, độ khó và các đề vừa tạo. Câu thử không tính vào tiến độ. Nếu không có kết nối, bạn có thể ôn từ ngân hàng câu hỏi.</small>`);
    if (!ui) return;
    const { get } = ui;
    const course = Courses.get(Courses.currentId());
    const LESSONS = Courses.data(course.id).lessons;
    get('h2').textContent += ' · ' + course.name;
    const form = get('form');
    const submit = get('[type=submit]');
    const box = get('.ai-result');
    const asked = [];
    for (const lesson of LESSONS) {
      form.elements.lesson.add(new Option(lesson.code + ': ' + lesson.shortTitle, lesson.id));
    }
    form.elements.lesson.value = LESSONS.some(item => item.id === lessonId) ? lessonId : LESSONS[0].id;
    const rows = MathLearning.report(course.id).rows;
    const guidance = element('p','course-line','');
    form.before(guidance);
    const suggest = () => {
      const row = rows.find(r=>r.lesson.id===Number(form.elements.lesson.value));
      guidance.textContent = MathLearning.guidance(row);
      form.elements.level.value = row.weak ? 'cơ bản' : row.mastered ? 'nâng cao' : 'vận dụng';
    };
    form.elements.lesson.onchange = suggest;
    suggest();
    let revision = 0;
    let offline = '';
    checkService(ui, status => {
      offline = status.textContent;
      form.elements.level.closest('label').hidden = true;
      submit.textContent = 'Đổi câu trong ngân hàng';
      form.elements.lesson.onchange = () => { suggest(); revision = 0; form.requestSubmit(); };
      form.requestSubmit();
    });

    form.addEventListener('submit', e => {
      e.preventDefault();
      if (submit.disabled) return;
      const lesson = LESSONS.find(item => item.id === Number(form.elements.lesson.value));
      box.replaceChildren();
      if (offline) { get('.ai-status').textContent = offline; return bankQuestion(get('.ai-status')); }
      run(ui, submit, Tutor.displayName + ' đang soạn câu hỏi…', {
        courseId:course.id, mode:'quiz', level:form.elements.level.value, context:lessonContext(course, lesson), avoid:asked.slice(-5)
      }, quiz => {
        asked.push(quiz.question.slice(0, 600));
        submit.textContent = 'Tạo câu khác';
        showQuiz(quiz, lesson);
      }, bankQuestion);
      function bankQuestion(status) {
        const row = rows.find(r=>r.lesson.id===lesson.id);
        const bank = Courses.data(course.id).quizzes.filter(q=>q.lessonId===lesson.id);
        const pool = row.missed.length ? row.missed : [...new Set([...row.repeated, ...bank])];
        const q = pool[revision++ % pool.length];
        const choices = q.type==='mcq' ? q.options.map(opt=>opt.text) : [];
        status.textContent += ' Đang ôn từ ngân hàng bài ' + lesson.id + '.';
        showQuiz({question:Tutor.plainText(q.questionHTML), hint:q.hint, options:choices,
          answer:q.type==='mcq' ? q.options.findIndex(o=>o.correct) : 0,
          solution:Tutor.plainText(q.solutionHTML)},lesson,q);
      }
    });

    function showQuiz(quiz, lesson, bankItem) {
      const numeric = bankItem?.type === 'numeric';
      const correct = quiz.options[quiz.answer];
      const prompt = element('div', 'math-scroll', quiz.question);
      // Chỉ học liệu đóng gói cùng ứng dụng mới có HTML toán học. Phản hồi AI luôn là văn bản.
      if (bankItem) prompt.innerHTML = bankItem.questionHTML;
      const options = element('div', 'quiz-options', '');
      let number;
      if (numeric) {
        number = element('input', 'input', '');
        number.placeholder = bankItem.unitHint || 'Số hoặc phân số';
        number.setAttribute('aria-label','Nhập kết quả');
        options.append(number);
      } else {
        options.setAttribute('role', 'radiogroup');
        options.setAttribute('aria-label', 'Phương án');
      }
      for (const option of shuffled(quiz.options)) {
        const label = element('label', 'quiz-opt', '');
        const radio = document.createElement('input');
        radio.type = 'radio';
        radio.name = 'ai-option';
        radio.value = option;
        label.append(radio, element('span', '', option));
        options.append(label);
      }
      const hint = element('div', 'hint-box', 'Gợi ý: ' + quiz.hint);
      hint.hidden = true;
      const feedback = element('div', '', '');
      feedback.setAttribute('role', 'status');
      const row = element('div', 'ai-row', '');
      const button = (text, primary, handler) => {
        const node = element('button', 'btn btn-sm ' + (primary ? 'btn-primary' : 'btn-secondary'), text);
        node.type = 'button';
        node.addEventListener('click', handler);
        return node;
      };
      row.append(
        button('Kiểm tra đáp án', true, () => {
          const picked = options.querySelector('input:checked')?.value;
          const parsed = numeric && Courses.parseNumber(number.value);
          if (numeric ? !parsed.ok : !picked) {
            feedback.replaceChildren(element('div', 'callout callout-warn', numeric ? 'Hãy nhập một số hoặc phân số hợp lệ.' : 'Hãy chọn một phương án trước khi kiểm tra.'));
            return;
          }
          const right = numeric ? Math.abs(parsed.value-bankItem.answer) <= (bankItem.tolerance ?? 1e-3) : picked === correct;
          const note = element('div', 'callout callout-' + (right ? 'ok' : 'err'), '');
          note.append(element('strong', '', right ? 'Chính xác!' : 'Thử lại. ' + (numeric ? MathLearning.diagnose(bankItem,number.value) : quiz.hint)));
          const details=element('details','','');
          details.open=right;
          const solution=element('div','ai-text math-scroll',correct + ' · ' + quiz.solution);
          if (bankItem) solution.innerHTML=bankItem.solutionHTML;
          details.append(element('summary','','Xem lời giải'),solution);
          note.append(details);
          feedback.replaceChildren(note);
          feedback.scrollIntoView({ block:'nearest' });
        }),
        button('Xem gợi ý', false, e => {
          hint.hidden = !hint.hidden;
          e.target.textContent = hint.hidden ? 'Xem gợi ý' : 'Ẩn gợi ý';
        }),
        button('Hỏi ' + Tutor.displayName + ' về câu này', false, () => {
          const context = [course.name + ' · ' + lesson.code + ' · ' + lesson.title, 'Câu hỏi: ' + quiz.question,
            'Phương án: ' + quiz.options.join(' ; '), 'Lời giải: ' + quiz.solution].join('\n').slice(0, 3200);
          ui.dialog.addEventListener('close', () => Tutor.open({ context, courseId:course.id, lessonId:lesson.id, question:'Gợi ý bước đầu tiên của câu này và chờ mình thử.' }), { once:true });
          ui.dialog.close();
        })
      );
      box.replaceChildren(prompt, options, row, hint, feedback);
    }
  }

  window.MathPractice = { openGrade, openQuiz };
})();
