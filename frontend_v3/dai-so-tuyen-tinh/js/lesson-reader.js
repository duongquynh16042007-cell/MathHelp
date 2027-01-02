/* MathHelp — one ordered list for both lesson views. */
(function (global) {
  'use strict';
  const MR = global.MathRender;

  // Theory section IDs keep the formula references independent of the order
  // of steps and of the optional notes. A rule may support several activities.
  const EXAMPLES = 'sec-examples', NOTES = 'sec-cautions';
  const MISTAKES = 'sec-mistakes', CHECK = 'sec-quickcheck';
  const rule = (text, ...also) => ({ text, also });
  const FORMULAS_BY_SECTION = {
    'b1-vec': [
      rule('(u + v)ᵢ = uᵢ + vᵢ, (λu)ᵢ = λuᵢ'),
      rule('u · v = ∑ᵢ uᵢvᵢ, ‖u‖ = √(u · u)')
    ],
    'b1-mat': [
      rule('A cỡ m × n, B cỡ n × p ⇒ AB cỡ m × p', EXAMPLES, CHECK),
      rule('(AB)ᵢⱼ = ∑ₖ aᵢₖbₖⱼ. Với A và B cùng cỡ, (A ⊙ B)ᵢⱼ = aᵢⱼbᵢⱼ.', EXAMPLES, MISTAKES),
      rule('(AB)ᵀ = BᵀAᵀ', MISTAKES)
    ],
    'b1-echelon': [
      rule('Trụ của hàng sau nằm bên phải trụ của hàng trước. Các hàng 0 nằm cuối.')
    ],
    'b2-gauss': [
      rule('Ax = b ⇔ x₁a₁ + … + xₙaₙ = b với aⱼ là cột j của A.'),
      rule('[A | b] → [U | c]. Nếu có hàng 0 = d với d ≠ 0, hệ vô nghiệm. Nếu không, đặt tham số cho biến tự do và giải ngược.', EXAMPLES, MISTAKES)
    ],
    'b2-inv': [
      rule('A khả nghịch ⇒ [A | I] → [I | A⁻¹] bằng phép biến đổi hàng.', EXAMPLES, MISTAKES),
      rule('A, B khả nghịch và AXB = C ⇒ X = A⁻¹CB⁻¹', MISTAKES, CHECK)
    ],
    'b3-def': [
      rule('Khai triển theo hàng i với phần phụ đại số Cᵢⱼ cho det A = ∑ⱼ aᵢⱼCᵢⱼ.'),
      rule('Đổi chỗ hai hàng đổi dấu det A. Cộng bội của hàng khác giữ nguyên det A.', EXAMPLES),
      rule('A vuông cấp n ⇒ det(tA) = tⁿ det A', MISTAKES, CHECK)
    ],
    'b3-app': [
      rule('det A ≠ 0 ⇒ xⱼ = det Bⱼ / det A, thay cột j của A bằng b để có Bⱼ.', EXAMPLES),
      rule('det A ≠ 0 ⇒ A⁻¹ = Cᵀ / det A với C là ma trận phần phụ đại số.', MISTAKES)
    ],
    'b4-subspace': [
      rule('W là không gian con khi W ≠ ∅ và au + bv ∈ W với mọi u, v ∈ W và a, b ∈ ℝ.')
    ],
    'b4-four': [
      rule('A cỡ m × n ⇒ C(A) và N(Aᵀ) nằm trong ℝᵐ.', EXAMPLES, MISTAKES, CHECK),
      rule('C(Aᵀ) và N(A) nằm trong ℝⁿ. N(A) = {x ∈ ℝⁿ | Ax = 0}.', EXAMPLES, NOTES, MISTAKES, CHECK)
    ],
    'b5-rank': [
      rule('r(A) = số trụ. Số biến tự do của hệ tương thích là n − r(A).', CHECK),
      rule('Ax = b có nghiệm ⇔ r(A) = r([A | b])', EXAMPLES)
    ],
    'b5-sol': [
      rule('Axₚ = b, Asᵢ = 0 với các sᵢ là một cơ sở của N(A).', MISTAKES, EXAMPLES),
      rule('Mọi nghiệm có dạng x = xₚ + ∑ᵢ tᵢsᵢ.', EXAMPLES, MISTAKES)
    ],
    'b6-li': [
      rule('Các cột độc lập ⇔ Ax = 0 chỉ có nghiệm x = 0.'),
      rule('Các cột của A vuông cấp n lập thành cơ sở của ℝⁿ ⇔ det A ≠ 0.')
    ],
    'b6-fourdim': [
      rule('dim C(A) = dim C(Aᵀ) = r. Lấy cột trụ từ A gốc để lập cơ sở C(A).', EXAMPLES, MISTAKES),
      rule('A cỡ m × n, hạng r ⇒ dim N(A) = n − r, dim N(Aᵀ) = m − r.', EXAMPLES, CHECK)
    ],
    'b7-eig': [
      rule('Av = λv, v ≠ 0 ⇒ det(A − λI) = 0', EXAMPLES),
      rule('Tính đủ bội trên ℂ, tr(A) = ∑ᵢ λᵢ và det A = ∏ᵢ λᵢ.', CHECK)
    ],
    'b7-diag': [
      rule('S gồm n véc tơ riêng độc lập theo đúng thứ tự của Λ ⇒ AS = SΛ.', EXAMPLES, MISTAKES),
      rule('A = SΛS⁻¹ ⇒ Aᵏ = SΛᵏS⁻¹ với k nguyên không âm.', EXAMPLES)
    ],
    'b8-orth': [
      rule('u ⊥ v ⇔ u · v = 0'),
      rule('N(A) là phần bù trực giao của C(Aᵀ). N(Aᵀ) là phần bù trực giao của C(A).', EXAMPLES)
    ],
    'b8-gs': [
      rule('Để tìm uⱼ, trừ khỏi vⱼ từng hình chiếu [(vⱼ · uᵢ)/(uᵢ · uᵢ)]uᵢ với i < j, uᵢ ≠ 0.', EXAMPLES),
      rule('uⱼ ≠ 0 ⇒ qⱼ = uⱼ / ‖uⱼ‖', EXAMPLES, MISTAKES),
      rule('Q vuông trực giao ⇒ QᵀQ = I và (det Q)² = 1.', CHECK)
    ],
    'b9-proj': [
      rule('p = Ax̂, e = b − p, Aᵀe = 0 ⇔ AᵀAx̂ = Aᵀb', EXAMPLES, MISTAKES, CHECK)
    ],
    'b9-cases': [
      rule('Chiếu lên đường thẳng sinh bởi a ≠ 0 dùng P = aaᵀ / (aᵀa).', NOTES),
      rule('r(A) = n ⇒ P = A(AᵀA)⁻¹Aᵀ', EXAMPLES, MISTAKES),
      rule('Khi 0 < r < n, lấy D gồm r cột trụ của A và tính z = (DᵀD)⁻¹Dᵀb ∈ ℝʳ. Khi đó p = Dz. Nếu r = 0 thì p = 0.', NOTES, EXAMPLES)
    ],
    'b9-props': [
      rule('Phép chiếu trực giao thỏa Pᵀ = P, P² = P.')
    ],
    'b9-ls': [
      rule('Khớp parabol y = c₀ + c₁t + c₂t² dùng các hàng (1, tᵢ, tᵢ²) của A và cực tiểu hóa ‖b − Ax‖₂.', EXAMPLES, MISTAKES)
    ],
    'b10-sym': [
      rule('A thực đối xứng ⇒ A = QΛQᵀ với QᵀQ = I.', NOTES)
    ],
    'b10-pd': [
      rule('Xác định dương đòi hỏi xᵀAx > 0 với mọi x ≠ 0.', EXAMPLES),
      rule('Với A thực vuông, xᵀAx = xᵀ[(A + Aᵀ)/2]x.', EXAMPLES, NOTES),
      rule('Với A thực đối xứng, A xác định dương ⇔ mọi định thức con chính góc trên trái Δₖ > 0.', EXAMPLES, NOTES, CHECK)
    ],
    'b10-chol': [
      rule('A đối xứng xác định dương ⇒ A = LLᵀ duy nhất với L tam giác dưới có đường chéo dương.', EXAMPLES, MISTAKES, CHECK)
    ],
    'b10-norms': [
      rule('‖A‖₁ lấy tổng trị tuyệt đối lớn nhất theo cột, ‖A‖∞ theo hàng.', MISTAKES),
      rule('‖A‖₂ là căn bậc hai của giá trị riêng lớn nhất của AᵀA. Chuẩn Frobenius bằng √(∑ᵢ ∑ⱼ |aᵢⱼ|²).')
    ],
    'b11-sim': [
      rule('Với M khả nghịch, B = M⁻¹AM ⇔ AM = MB.', EXAMPLES)
    ],
    'b11-jordan': [
      rule('Trong dạng Jordan, số khối ứng với λ là dim N(A − λI). Tổng cỡ các khối đó bằng bội đại số của λ.')
    ],
    'b11-svd': [
      rule('SVD đầy đủ của A cỡ m × n gồm U cỡ m × m, Σ cỡ m × n và V cỡ n × n.', EXAMPLES, MISTAKES, CHECK),
      rule('A = UΣVᵀ, UᵀU = Iₘ, VᵀV = Iₙ', EXAMPLES, NOTES, MISTAKES)
    ],
    'b11-algo': [
      rule('Với vᵢ đơn vị và AᵀAvᵢ = σᵢ²vᵢ, nếu σᵢ > 0 thì uᵢ = Avᵢ / σᵢ.', EXAMPLES, MISTAKES),
      rule('Chọn các vᵢ ứng với σᵢ = 0 từ một cơ sở trực chuẩn của N(A).', NOTES, MISTAKES)
    ],
    'b12-lt': [
      rule('T(au + bv) = aT(u) + bT(v)', EXAMPLES),
      rule('Ma trận chính tắc của T có cột j là T(eⱼ).', CHECK)
    ],
    'b12-basis': [
      rule('U và V lần lượt gồm các véc tơ cơ sở E và F. Tọa độ x theo E và y theo F thỏa Ux = Vy = v.', EXAMPLES),
      rule('A = U⁻¹V ⇒ x = Ay (tọa độ F sang E), y = A⁻¹x (tọa độ E sang F).', EXAMPLES, MISTAKES)
    ],
    'b13-diag': [
      rule('A = UΣVᵀ ⇒ UᵀAV = Σ với U, V trực giao.')
    ],
    'b13-def': [
      rule('A cỡ m × n ⇒ A⁺ = VΣ⁺Uᵀ cỡ n × m. Chỉ đảo σᵢ > 0.', EXAMPLES, MISTAKES, CHECK),
      rule('AA⁺A = A, A⁺AA⁺ = A⁺'),
      rule('(AA⁺)ᴴ = AA⁺, (A⁺A)ᴴ = A⁺A')
    ],
    'b13-props': [
      rule('Đủ hạng cột ⇒ A⁺ = (AᵀA)⁻¹Aᵀ', MISTAKES),
      rule('Đủ hạng hàng ⇒ A⁺ = Aᵀ(AAᵀ)⁻¹', EXAMPLES, MISTAKES, CHECK),
      rule('x⁺ = A⁺b có chuẩn nhỏ nhất trong các nghiệm bình phương tối thiểu.'),
      rule('Đẳng thức (AB)⁺ = B⁺A⁺ không đúng với mọi cặp ma trận.', NOTES)
    ]
  };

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
    return lesson.sections.flatMap(({id}) =>
      (FORMULAS_BY_SECTION[id] || []).map(({text, also}) => ({text, targets: [id, ...also]}))
    );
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
