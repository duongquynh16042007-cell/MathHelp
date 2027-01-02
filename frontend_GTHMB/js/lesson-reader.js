/* MathHelp — one ordered list for both lesson views. */
(function (global) {
  'use strict';
  const MR = global.MathRender;

  // Theory section IDs keep the formula references independent of the order
  // of steps and of the optional notes. A rule may support several activities.
  const EXAMPLES = 'sec-examples', NOTES = 'sec-cautions';
  const MISTAKES = 'sec-mistakes', CHECK = 'sec-quickcheck';
  function buildSteps(lesson, showNotes) {
    const examplesHTML = lesson.examples
      .map((ex) => {
        const linkHref = ex.toolLink
          ? ex.toolLink.route + (ex.toolLink.preset ? '?preset=' + encodeURIComponent(ex.toolLink.preset) : '')
          : '';
        return (
          '<div class="example-card">' +
          '<div class="example-head">' +
          '<h3 style="margin:0; font-size:0.98rem;">' + MR.escapeHTML(ex.title) + '</h3>' +
          (ex.toolLink
            ? '<a class="btn btn-primary btn-sm" href="' + linkHref + '">' + MR.escapeHTML(ex.toolLink.label) + '</a>'
            : '') +
          '</div>' +
          '<div class="math-scroll" style="font-weight:600; margin-bottom:0.4rem;">' + ex.statementHTML + '</div>' +
          '<ol class="step-list">' +
          ex.stepsHTML.map((st) => '<li class="math-scroll">' + st + '</li>').join('') +
          '</ol>' +
          '</div>'
        );
      })
      .join('');

    const qc = lesson.quickCheck;
    const quickCheckInnerHTML = qc
      ? '<div class="mini-check-box">' +
        '<p style="font-weight:650; margin-bottom:0.75rem;">' + qc.questionHTML + '</p>' +
        '<div class="quiz-options" role="radiogroup" aria-label="Phương án tự kiểm tra">' +
        qc.options
          .map(
            (opt) =>
              '<label class="quiz-opt">' +
              '<input type="radio" name="lesson-qc" value="' + opt.id + '">' +
              '<span>' + MR.escapeHTML(opt.text) + '</span>' +
              '</label>'
          )
          .join('') +
        '</div>' +
        '<div class="quiz-actions-row">' +
        '<button type="button" id="btn-qc-check" class="btn btn-primary btn-sm">Kiểm tra</button>' +
        '<button type="button" id="btn-qc-hint" aria-controls="qc-hint-box" class="btn btn-secondary btn-sm">Xem gợi ý</button>' +
        '</div>' +
        '<div id="qc-hint-box" class="hint-box" hidden><strong>Gợi ý:</strong> ' + MR.escapeHTML(qc.hint) + '</div>' +
        '<div id="qc-feedback" role="status" aria-live="polite" style="margin-top:0.75rem;"></div>' +
        '</div>'
      : '';

    const list = (items) => '<ul class="step-list">' +
      items.map(item => '<li>' + MR.escapeHTML(item) + '</li>').join('') + '</ul>';
    const steps = [
      { id: 'sec-objectives', title: 'Mục tiêu học tập', html: list(lesson.objectives) },
      ...lesson.sections,
      { id: EXAMPLES, title: 'Ví dụ từng bước', html: examplesHTML }
    ];
    if (showNotes && lesson.cautions?.length) {
      steps.push({
        id: NOTES,
        title: 'Lưu ý khi đọc tài liệu',
        html: lesson.cautions.map(c =>
          '<div class="callout callout-warn">' +
          '<div class="callout-title">⚠ ' + MR.escapeHTML(c.title) + '</div>' +
          '<div>' + MR.escapeHTML(c.body) + '</div></div>'
        ).join('')
      });
    }
    steps.push({ id: MISTAKES, title: 'Lỗi thường gặp cần tránh', html: list(lesson.mistakes) });
    if (qc) steps.push({ id: CHECK, title: 'Tự kiểm tra nhanh cuối bài', html: quickCheckInnerHTML });
    return steps;
  }

  function formulas(lesson) {
    return lesson.sections.map(s=>({text:s.formula,targets:[s.id,EXAMPLES,NOTES,MISTAKES,CHECK]}));
  }
  // In navigation, show the step number only. Keep the original article headings.
  function navigationTitle(step) {
    return step.title.replace(/^(?:[IVX]+|\d+)\.\s+/, '');
  }

  function sectionHTML(step, full) {
    const notes = step.id === NOTES ? ' slide-note-callout' : '';
    const title = MR.escapeHTML(step.title);
    const id = MR.escapeHTML(step.id);
    if (full) {
      return '<section id="' + id + '" class="lesson-section' + notes + '">' +
        '<h2>' + title + '</h2>' + step.html + '</section>';
    }
    return '<h2 class="al-step-title">' + title + '</h2>' +
      '<div id="' + id + '" class="al-step-body' + notes + '">' + step.html + '</div>';
  }

  global.MathLessonReader = { buildSteps, formulas, sectionHTML, navigationTitle };
})(window);

