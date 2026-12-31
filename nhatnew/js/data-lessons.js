/* ==========================================================================
   MathHelp — 13 Multivariable Calculus Lessons (Giải tích hàm nhiều biến)
   Source: Bài giảng môn Giải tích hàm nhiều biến, TS. Nguyễn Hữu Thọ
   (Bộ môn Toán – Trường Đại học Thủy Lợi, 2019–2020, 121 trang PDF;
   số trang in = số trang PDF − 1).
   Preserves exact frontend_MathDSTT lesson schema.
   ========================================================================== */
(function (global) {
  'use strict';

  const MR = global.MathRender;
  const f = MR.fracHTML;
  const p = MR.partialHTML;
  const mp = MR.mixedPartialHTML;
  const g = MR.gradHTML;
  const lm = MR.limHTML;
  const it = MR.intHTML;
  const i2 = MR.doubleIntHTML;
  const i3 = MR.tripleIntHTML;
  const il = MR.lineIntHTML;
  const is = MR.surfIntHTML;
  const nm = MR.normHTML;
  const eq = MR.eqBlockHTML;
  const sys = MR.systemHTML;
  const det = (rows) => MR.matrixHTML(rows, { isDet: true });

  global.MATHHELP_LESSONS = [
    /* ============================== BÀI 1 ============================== */
    {
      id: 1,
      code: 'Bài 1',
      title: 'Hệ tọa độ trong ℝ³. Hàm véc tơ & Mặt cong bậc hai',
      shortTitle: 'Hàm véc tơ & Mặt cong',
      isCore: false,
      group: 'Nền tảng',
      sourceNote: 'PDF tr. 6–15 (trang in 5–14); đường thẳng và mặt phẳng trong ℝ³ là phần tự đọc (mục 18.1–18.4).',
      summary: 'Biểu diễn đường cong chuyển động bằng hàm véc tơ R(t), tính vận tốc, gia tốc, véc tơ tiếp tuyến/pháp tuyến đơn vị, độ cong k và nhận dạng mặt trụ, mặt tròn xoay, 6 mặt bậc hai không suy biến trong ℝ³.',
      keywords: ['hàm véc tơ', 'độ cong', 'tiếp tuyến đơn vị', 'mặt trụ', 'mặt tròn xoay', 'mặt bậc hai', 'ellipsoid', 'paraboloid', 'hyperboloid', 'yên ngựa'],
      objectives: [
        'Lập phương trình tham số và hàm véc tơ R(t) = x(t)i + y(t)j; tính đạo hàm R′(t), vận tốc v và gia tốc a.',
        'Xác định véc tơ tiếp tuyến đơn vị T, pháp tuyến đơn vị N và độ cong k của đường cong.',
        'Nhận dạng mặt trụ (khuyết một biến), mặt tròn xoay quanh trục Oz và 6 loại mặt bậc hai không suy biến.'
      ],
      sections: [
        {
          id: 'b1-vec-func',
          title: '1. Hàm véc tơ một biến, vận tốc & gia tốc',
          html:
            '<p>Đường cong phẳng có phương trình tham số <i>x</i> = <i>x</i>(<i>t</i>), <i>y</i> = <i>y</i>(<i>t</i>) được mô tả bởi <strong>hàm véc tơ</strong> định vị:</p>' +
            eq('<b>R</b>(<i>t</i>) = <i>x</i>(<i>t</i>)<b>i</b> + <i>y</i>(<i>t</i>)<b>j</b>') +
            '<p>Hàm véc tơ khả vi tại <i>t</i> khi cả hai thành phần <i>x</i>(<i>t</i>) và <i>y</i>(<i>t</i>) khả vi:</p>' +
            eq('<b>v</b> = ' + f('<i>d</i><b>R</b>', '<i>dt</i>') + ' = ' + f('<i>dx</i>', '<i>dt</i>') + '<b>i</b> + ' + f('<i>dy</i>', '<i>dt</i>') + '<b>j</b> &nbsp;,&nbsp; <b>a</b> = ' + f('<i>d</i><b>v</b>', '<i>dt</i>') + ' = ' + f('<i>d</i>²<b>R</b>', '<i>dt</i>²')) +
            '<p>Độ dài của vận tốc chính là tốc độ chuyển động <i>v</i> = |<b>v</b>| = √[(<i>dx/dt</i>)² + (<i>dy/dt</i>)²] = <i>ds/dt</i>. Theo Định luật II Newton <b>F</b> = <i>m</i><b>a</b>, véc tơ gia tốc và lực cùng hướng về phía bề lõm quỹ đạo.</p>'
        },
        {
          id: 'b1-tnk',
          title: '2. Tiếp tuyến đơn vị, pháp tuyến đơn vị & Độ cong',
          html:
            '<p>Với tham số tự nhiên <i>s</i> (độ dài cung), véc tơ tiếp tuyến đơn vị là <b>T</b> = <i>d</i><b>R</b>/<i>ds</i> (có |<b>T</b>| = 1). Nếu <i>φ</i> là góc giữa tiếp tuyến và tia <i>Ox</i> thì <b>T</b> = cos <i>φ</i> <b>i</b> + sin <i>φ</i> <b>j</b>, còn véc tơ pháp tuyến đơn vị là <b>N</b> = <i>d</i><b>T</b>/<i>dφ</i>.</p>' +
            '<p><strong>Độ cong</strong> đo tốc độ đổi hướng của tiếp tuyến theo độ dài cung:</p>' +
            eq('<i>k</i> = ' + f('<i>dφ</i>', '<i>ds</i>') + ' = ' + f('<i>y</i>″', '[1 + (<i>y</i>′)²]<sup>3/2</sup>') + ' = ' + f('<i>x</i>′<i>y</i>″ − <i>y</i>′<i>x</i>″', '[(<i>x</i>′)² + (<i>y</i>′)²]<sup>3/2</sup>')) +
            '<p>Đường thẳng có độ cong <i>k</i> = 0; đường tròn bán kính <i>a</i> có độ cong không đổi <i>k</i> = 1/<i>a</i>.</p>'
        },
        {
          id: 'b1-surfaces',
          title: '3. Mặt trụ, mặt tròn xoay & 6 mặt bậc hai không suy biến',
          html:
            '<ul class="step-list">' +
            '<li><strong>Mặt trụ:</strong> Bất kỳ phương trình nào trong <i>Oxyz</i> <em>khuyết một biến</em> đều biểu diễn một mặt trụ có đường sinh song song với trục tương ứng biến bị khuyết (VD: <i>x</i>²/9 + <i>y</i>²/4 = 1 là mặt trụ eliptic song song <i>Oz</i>; <i>z</i> = <i>x</i>² là mặt trụ parabolic song song <i>Oy</i>).</li>' +
            '<li><strong>Mặt tròn xoay quanh <i>Oz</i>:</strong> Quay đường cong <i>f</i>(<i>y</i>, <i>z</i>) = 0 quanh trục <i>Oz</i> cho phương trình <i>f</i>(±√(<i>x</i>² + <i>y</i>²), <i>z</i>) = 0.</li>' +
            '<li><strong>6 mặt bậc hai không suy biến:</strong> Ellipsoid (<i>x</i>²/<i>a</i>² + <i>y</i>²/<i>b</i>² + <i>z</i>²/<i>c</i>² = 1), Hyperboloid một tầng (<i>x</i>²/<i>a</i>² + <i>y</i>²/<i>b</i>² − <i>z</i>²/<i>c</i>² = 1), Hyperboloid hai tầng (−<i>x</i>²/<i>a</i>² − <i>y</i>²/<i>b</i>² + <i>z</i>²/<i>c</i>² = 1), Mặt nón eliptic (<i>x</i>²/<i>a</i>² + <i>y</i>²/<i>b</i>² = <i>z</i>²/<i>c</i>²), Paraboloid eliptic (<i>z</i> = <i>ax</i>² + <i>by</i>², cùng dấu) và Paraboloid hyperbolic / mặt yên ngựa (<i>z</i> = <i>by</i>² − <i>ax</i>², cùng dấu).</li>' +
            '</ul>'
        }
      ],
      examples: [
        {
          id: 'b1-ex1',
          title: 'Ví dụ 1 — Chuyển động trên đường elip (trang in 7–8)',
          statementHTML: 'Cho <b>R</b>(<i>t</i>) = (4 cos 2<i>t</i>)<b>i</b> + (3 sin 2<i>t</i>)<b>j</b>. Tìm quỹ đạo, tốc độ, các điểm có tốc độ lớn nhất/nhỏ nhất và gia tốc.',
          stepsHTML: [
            'Khử tham số <i>t</i>: <i>x</i>²/16 + <i>y</i>²/9 = 1 — quỹ đạo là elip quay ngược chiều kim đồng hồ.',
            'Vận tốc: <b>v</b> = (−8 sin 2<i>t</i>)<b>i</b> + (6 cos 2<i>t</i>)<b>j</b>.',
            'Tốc độ: <i>v</i> = √(64 sin² 2<i>t</i> + 36 cos² 2<i>t</i>) = √(36 + 28 sin² 2<i>t</i>).',
            'Nhỏ nhất <i>v</i><sub>min</sub> = 6 khi sin 2<i>t</i> = 0 tại (±4, 0) (đầu trục lớn); lớn nhất <i>v</i><sub>max</sub> = 8 khi sin² 2<i>t</i> = 1 tại (0, ±3) (đầu trục nhỏ).',
            'Gia tốc: <b>a</b> = (−16 cos 2<i>t</i>)<b>i</b> − (12 sin 2<i>t</i>)<b>j</b> = −4<b>R</b>, luôn hướng về tâm elip.'
          ]
        },
        {
          id: 'b1-ex2',
          title: 'Ví dụ 2 — Độ cong của parabol tại đỉnh (trang in 10)',
          statementHTML: 'Chứng minh độ cong của parabol <i>y</i> = <i>x</i>² lớn nhất tại đỉnh <i>O</i>(0, 0).',
          stepsHTML: [
            'Tính đạo hàm: <i>y</i>′ = 2<i>x</i> và <i>y</i>″ = 2.',
            'Áp dụng công thức: <i>k</i> = 2 / (1 + 4<i>x</i>²)<sup>3/2</sup>.',
            'Vì mẫu số (1 + 4<i>x</i>²)<sup>3/2</sup> ≥ 1 và đạt cực tiểu bằng 1 khi <i>x</i> = 0 nên <i>k</i> lớn nhất bằng 2 tại đỉnh (0, 0).'
          ]
        }
      ],
      mistakes: [
        'Nhầm lẫn vị trí tốc độ cực tiểu/cực đại trên elip do nhìn nhầm cos 2t = 0 với sin 2t = 0.',
        'Cho rằng phương trình z = x² trong ℝ³ chỉ là một parabol trên mặt phẳng — thực chất khuyết y nên là mặt trụ parabolic có đường sinh song song Oy.',
        'Quên dấu ± khi thay y = ±√(x² + y²) để lập phương trình mặt tròn xoay quanh Oz.'
      ],
      cautions: [
        {
          title: 'Đính chính lỗi in trong Ví dụ 1 (trang in 8 / PDF tr. 9)',
          body: 'Tài liệu in “nhỏ nhất là 6 ở hai đầu trục phụ, lớn nhất là 8 ở hai đầu trục chính”. Thực tế sin 2t = 0 cho cos 2t = ±1 ứng với (±4, 0) là hai đầu trục LỚN (v_min = 6), còn sin 2t = ±1 ứng với (0, ±3) là hai đầu trục NHỎ (v_max = 8).'
        }
      ],
      quickCheck: {
        questionHTML: 'Trong không gian <i>Oxyz</i>, phương trình <i>z</i> = <i>y</i>² − <i>x</i>² biểu diễn mặt cong nào?',
        options: [
          { id: 'a', text: 'Paraboloid eliptic', correct: false },
          { id: 'b', text: 'Paraboloid hyperbolic (mặt yên ngựa)', correct: true },
          { id: 'c', text: 'Mặt trụ parabolic', correct: false },
          { id: 'd', text: 'Hyperboloid một tầng', correct: false }
        ],
        hint: 'Xét hai lát cắt bởi mặt phẳng x = 0 và y = 0: một parabol quay lên, một parabol quay xuống.',
        explanation: 'Khi x = 0 ta được z = y² (mở lên), khi y = 0 ta được z = −x² (mở xuống) — đúng định nghĩa paraboloid hyperbolic (mặt yên ngựa).'
      },
      relatedTools: [
        { label: 'Mở mô hình mặt cong & tiếp diện', route: '#/tools/projection?preset=saddle' }
      ]
    },

    /* ============================== BÀI 2 ============================== */
    {
      id: 2,
      code: 'Bài 2',
      title: 'Hàm nhiều biến. Đạo hàm riêng. Mặt phẳng tiếp xúc',
      shortTitle: 'Đạo hàm riêng & Tiếp diện',
      isCore: false,
      group: 'Nền tảng',
      sourceNote: 'PDF tr. 16–23 (trang in 15–22).',
      summary: 'Định nghĩa hàm nhiều biến, miền xác định, giới hạn, liên tục, đường/mặt mức; đạo hàm riêng cấp 1, cấp 2, định lý bằng nhau của đạo hàm riêng hỗn hợp và phương trình mặt phẳng tiếp xúc.',
      keywords: ['miền xác định', 'giới hạn', 'liên tục', 'đường mức', 'mặt mức', 'đạo hàm riêng', 'hỗn hợp', 'mặt phẳng tiếp xúc'],
      objectives: [
        'Tìm miền xác định và chứng minh một hàm hai biến không có giới hạn bằng đường tiếp cận y = mx.',
        'Mô tả đường mức f(x, y) = c và mặt mức f(x, y, z) = c.',
        'Tính đạo hàm riêng cấp 1, cấp 2, kiểm tra điều kiện liên tục để có f_xy = f_yx và viết phương trình mặt phẳng tiếp xúc.'
      ],
      sections: [
        {
          id: 'b2-domain-limit',
          title: '1. Miền xác định, giới hạn, liên tục & Đường/mặt mức',
          html:
            '<p>Hàm hai biến <i>z</i> = <i>f</i>(<i>x</i>, <i>y</i>) gán mỗi cặp (<i>x</i>, <i>y</i>) ∈ <i>D</i> ⊂ ℝ² với một số thực <i>z</i> duy nhất. <strong>Giới hạn</strong> ' + lm('(<i>x</i>,<i>y</i>)→(<i>x</i>₀,<i>y</i>₀)') + ' <i>f</i>(<i>x</i>, <i>y</i>) = <i>L</i> đòi hỏi <i>f</i>(<i>x</i>, <i>y</i>) gần <i>L</i> theo <em>mọi</em> hướng tiếp cận. Nếu hai đường cong khác nhau cho hai giới hạn khác nhau thì giới hạn không tồn tại.</p>' +
            '<p><strong>Đường mức</strong> (2 biến) là đường cong <i>f</i>(<i>x</i>, <i>y</i>) = <i>c</i>; <strong>mặt mức</strong> (3 biến) là mặt cong <i>f</i>(<i>x</i>, <i>y</i>, <i>z</i>) = <i>c</i>.</p>'
        },
        {
          id: 'b2-partials',
          title: '2. Đạo hàm riêng cấp 1, cấp 2 & Ý nghĩa hình học',
          html:
            '<p>Giữ <i>y</i> cố định và lấy đạo hàm theo <i>x</i> để được đạo hàm riêng theo <i>x</i>:</p>' +
            eq(p('<i>z</i>', '<i>x</i>') + ' = ' + lm('Δ<i>x</i>→0') + ' ' + f('<i>f</i>(<i>x</i> + Δ<i>x</i>, <i>y</i>) − <i>f</i>(<i>x</i>, <i>y</i>)', 'Δ<i>x</i>')) +
            '<p>Về hình học, <i>f<sub>x</sub></i>(<i>x</i>₀, <i>y</i>₀) là độ dốc tiếp tuyến của giao tuyến mặt cong với mặt phẳng <i>y</i> = <i>y</i>₀; tương tự <i>f<sub>y</sub></i>(<i>x</i>₀, <i>y</i>₀) với mặt phẳng <i>x</i> = <i>x</i>₀.</p>' +
            '<p><strong>Cảnh báo (trang in 18):</strong> Khác hàm một biến, đạo hàm riêng <em>không</em> thể coi là phân số để rút gọn! VD khí lý tưởng <i>pV = nRT</i> cho (∂<i>p</i>/∂<i>V</i>)(∂<i>V</i>/∂<i>T</i>)(∂<i>T</i>/∂<i>p</i>) = −1 (chứ không phải +1).</p>' +
            '<p><strong>Đạo hàm hỗn hợp:</strong> Nếu ' + mp('<i>f</i>', '<i>x</i>', '<i>y</i>') + ' và ' + mp('<i>f</i>', '<i>y</i>', '<i>x</i>') + ' cùng tồn tại quanh (<i>x</i>₀, <i>y</i>₀) và liên tục tại điểm đó thì <i>f<sub>xy</sub></i>(<i>x</i>₀, <i>y</i>₀) = <i>f<sub>yx</sub></i>(<i>x</i>₀, <i>y</i>₀).</p>'
        },
        {
          id: 'b2-tangent-plane',
          title: '3. Mặt phẳng tiếp xúc với mặt cong z = f(x, y)',
          html:
            '<p>Nếu mặt cong <i>z</i> = <i>f</i>(<i>x</i>, <i>y</i>) đủ trơn quanh <i>P</i>₀(<i>x</i>₀, <i>y</i>₀, <i>z</i>₀), hai véc tơ tiếp tuyến <b>V</b>₁ = (1, 0, <i>f<sub>x</sub></i>) và <b>V</b>₂ = (0, 1, <i>f<sub>y</sub></i>) xác định pháp tuyến <b>N</b> = <b>V</b>₂ × <b>V</b>₁ = (<i>f<sub>x</sub></i>, <i>f<sub>y</sub></i>, −1). Phương trình mặt phẳng tiếp xúc là:</p>' +
            eq('<i>z</i> − <i>z</i>₀ = <i>f<sub>x</sub></i>(<i>x</i>₀, <i>y</i>₀)(<i>x</i> − <i>x</i>₀) + <i>f<sub>y</sub></i>(<i>x</i>₀, <i>y</i>₀)(<i>y</i> − <i>y</i>₀)') +
            '<p>Lưu ý mặt nón <i>z</i> = √(<i>x</i>² + <i>y</i>²) không có mặt phẳng tiếp xúc tại gốc (0, 0, 0).</p>'
        }
      ],
      examples: [
        {
          id: 'b2-ex1',
          title: 'Ví dụ 1 — Hàm không liên tục tại (0, 0) (trang in 16)',
          statementHTML: 'Xét <i>f</i>(<i>x</i>, <i>y</i>) = <i>xy</i>/(<i>x</i>² + <i>y</i>²) khi (<i>x</i>, <i>y</i>) ≠ (0, 0) và <i>f</i>(0, 0) = 0.',
          stepsHTML: [
            'Tiến về (0, 0) dọc theo đường thẳng <i>y</i> = <i>mx</i> (<i>m</i> ≠ 0).',
            'Ta có <i>f</i>(<i>x</i>, <i>mx</i>) = <i>mx</i>² / (<i>x</i>² + <i>m</i>²<i>x</i>²) = <i>m</i> / (1 + <i>m</i>²) phụ thuộc vào <i>m</i>.',
            'Vì giới hạn thay đổi theo đường tiếp cận nên hàm không có giới hạn tại (0, 0) và không liên tục tại (0, 0).'
          ]
        },
        {
          id: 'b2-ex2',
          title: 'Ví dụ 2 — Mặt phẳng tiếp xúc mặt cầu (trang in 22)',
          statementHTML: 'Tìm phương trình mặt phẳng tiếp xúc với mặt cầu <i>x</i>² + <i>y</i>² + <i>z</i>² = 14 tại điểm <i>P</i>₀(1, 2, 3).',
          stepsHTML: [
            'Đạo hàm ẩn theo <i>x</i>: 2<i>x</i> + 2<i>z</i>(∂<i>z</i>/∂<i>x</i>) = 0 ⇒ ∂<i>z</i>/∂<i>x</i> = −<i>x/z</i> = −1/3 tại (1, 2, 3).',
            'Tương tự: ∂<i>z</i>/∂<i>y</i> = −<i>y/z</i> = −2/3 tại (1, 2, 3).',
            'Phương trình tiếp diện: <i>z</i> − 3 = −(1/3)(<i>x</i> − 1) − (2/3)(<i>y</i> − 2) ⇔ <i>x</i> + 2<i>y</i> + 3<i>z</i> = 14.'
          ],
          toolLink: { label: 'Thử trên mô hình 3D', route: '#/tools/projection?preset=paraboloid' }
        }
      ],
      mistakes: [
        'Rút gọn đạo hàm riêng như phân số thông thường (bỏ sót dấu âm trong quy tắc dây chuyền hàm ẩn).',
        'Chỉ kiểm tra theo hai trục tọa độ rồi kết luận hàm có giới hạn tại (0, 0).',
        'Quên điều kiện liên tục của f_xy và f_yx khi khẳng định thứ tự lấy đạo hàm không quan trọng.'
      ],
      cautions: [
        {
          title: 'Đính chính từ ngữ Ví dụ 3 (trang in 17 / PDF tr. 18)',
          body: 'Bài giảng viết mặt mức của w = √(x² + y² + z²) là “khối cầu đồng tâm x² + y² + z² = c”. Chính xác phải là các MẶT CẦU đồng tâm có phương trình x² + y² + z² = c² (với c > 0).'
        }
      ],
      quickCheck: {
        questionHTML: 'Với hàm <i>f</i>(<i>x</i>, <i>y</i>) = <i>xy</i>/(<i>x</i>² + <i>y</i>²) (<i>f</i>(0,0)=0), khẳng định nào đúng tại (0, 0)?',
        options: [
          { id: 'a', text: 'Tồn tại f_x(0,0) = f_y(0,0) = 0 nhưng hàm không liên tục tại (0,0)', correct: true },
          { id: 'b', text: 'Hàm liên tục tại (0,0) vì có đạo hàm riêng bằng 0', correct: false },
          { id: 'c', text: 'Không tồn tại đạo hàm riêng theo x và y tại (0,0)', correct: false },
          { id: 'd', text: 'Giới hạn dọc y = mx luôn bằng 0 với mọi m', correct: false }
        ],
        hint: 'Thay y = 0 trước rồi lấy đạo hàm theo x để tính f_x(0, 0); sau đó xét đường y = x.',
        explanation: 'Dọc các trục tọa độ, f(x,0) = f(0,y) = 0 nên f_x(0,0) = f_y(0,0) = 0, nhưng dọc y = x thì f(x,x) = 1/2 ≠ 0 nên hàm không liên tục tại (0,0).'
      },
      relatedTools: [
        { label: 'Mở công cụ Gradient & Tiếp diện', route: '#/tools/projection?preset=paraboloid' }
      ]
    },

    /* ============================== BÀI 3 ============================== */
    {
      id: 3,
      code: 'Bài 3',
      title: 'Vi phân. Đạo hàm theo hướng. Gradient',
      shortTitle: 'Vi phân & Gradient',
      isCore: true,
      group: 'Trọng tâm',
      sourceNote: 'PDF tr. 24–31 (trang in 23–30).',
      summary: 'Nắm vững khái niệm khả vi và vi phân toàn phần qua bổ đề cơ bản, công thức đạo hàm theo hướng df/ds = ∇f · u, 4 tính chất hình học của véc tơ gradient và phương trình tiếp diện/pháp tuyến của mặt mức.',
      keywords: ['vi phân', 'khả vi', 'bổ đề cơ bản', 'đạo hàm theo hướng', 'gradient', 'toán tử del', 'tiếp diện', 'pháp tuyến', 'tốc độ tăng lớn nhất'],
      objectives: [
        'Phân biệt rõ sự tồn tại đạo hàm riêng với tính khả vi (bổ đề cơ bản) và viết vi phân dz = f_x dx + f_y dy.',
        'Tính gradient ∇f và đạo hàm theo hướng df/ds = ∇f · u (nhớ chuẩn hóa u thành véc tơ đơn vị).',
        'Xác định hướng tăng/giảm nhanh nhất của hàm và lập phương trình tiếp diện, pháp tuyến của mặt mức f(x, y, z) = c.'
      ],
      sections: [
        {
          id: 'b3-diff',
          title: '1. Số gia, khả vi & Vi phân toàn phần',
          html:
            '<p><strong>Bổ đề cơ bản:</strong> Nếu <i>z</i> = <i>f</i>(<i>x</i>, <i>y</i>) có các đạo hàm riêng <i>f<sub>x</sub></i>, <i>f<sub>y</sub></i> tồn tại trong lân cận (<i>x</i>₀, <i>y</i>₀) và <em>liên tục</em> tại (<i>x</i>₀, <i>y</i>₀) thì số gia tách được:</p>' +
            eq('Δ<i>z</i> = <i>f<sub>x</sub></i>(<i>x</i>₀, <i>y</i>₀)Δ<i>x</i> + <i>f<sub>y</sub></i>(<i>x</i>₀, <i>y</i>₀)Δ<i>y</i> + <i>ε</i>₁Δ<i>x</i> + <i>ε</i>₂Δ<i>y</i> &nbsp;(<i>ε</i>₁, <i>ε</i>₂ → 0)') +
            '<p>Khi đó <i>f</i> <strong>khả vi</strong> tại (<i>x</i>₀, <i>y</i>₀) và <strong>vi phân toàn phần</strong> là <i>dz</i> = <i>f<sub>x</sub></i> <i>dx</i> + <i>f<sub>y</sub></i> <i>dy</i>. Hàm khả vi thì liên tục và có tiếp diện tại điểm đó.</p>'
        },
        {
          id: 'b3-grad-dir',
          title: '2. Gradient & Đạo hàm theo hướng',
          html:
            '<p><strong>Gradient</strong> của trường vô hướng <i>f</i>(<i>x</i>, <i>y</i>, <i>z</i>) là véc tơ:</p>' +
            eq(g('<i>f</i>') + ' = ' + p('<i>f</i>', '<i>x</i>') + '<b>i</b> + ' + p('<i>f</i>', '<i>y</i>') + '<b>j</b> + ' + p('<i>f</i>', '<i>z</i>') + '<b>k</b>') +
            '<p>Với véc tơ <em>đơn vị</em> <b>u</b> = <b>v</b>/|<b>v</b>|, <strong>đạo hàm theo hướng <b>u</b></strong> là đại lượng vô hướng:</p>' +
            eq(f('<i>df</i>', '<i>ds</i>') + ' = ' + g('<i>f</i>') + ' · <b>u</b> = |' + g('<i>f</i>') + '| cos <i>θ</i>') +
            '<ul class="step-list">' +
            '<li><strong>Hướng tăng nhanh nhất</strong> của <i>f</i> là hướng của ' + g('<i>f</i>') + '; tốc độ tăng cực đại bằng |' + g('<i>f</i>') + '|.</li>' +
            '<li><strong>Hướng giảm nhanh nhất</strong> là hướng ngược lại −' + g('<i>f</i>') + '.</li>' +
            '<li><strong>Tính chất pháp tuyến:</strong> ' + g('<i>f</i>') + ' tại <i>P</i>₀ vuông góc với mặt mức (hoặc đường mức trong 2D) đi qua <i>P</i>₀.</li>' +
            '</ul>'
        },
        {
          id: 'b3-level-tangent',
          title: '3. Tiếp diện & Pháp tuyến của mặt mức f(x, y, z) = c',
          html:
            '<p>Nếu <b>N</b> = ' + g('<i>f</i>') + '|<sub><i>P</i>₀</sub> = (<i>f<sub>x</sub></i>₀, <i>f<sub>y</sub></i>₀, <i>f<sub>z</sub></i>₀) ≠ <b>0</b> thì:</p>' +
            '<p><strong>Tiếp diện:</strong> <i>f<sub>x</sub></i>₀(<i>x</i> − <i>x</i>₀) + <i>f<sub>y</sub></i>₀(<i>y</i> − <i>y</i>₀) + <i>f<sub>z</sub></i>₀(<i>z</i> − <i>z</i>₀) = 0.</p>' +
            '<p><strong>Pháp tuyến:</strong> ' + f('<i>x</i> − <i>x</i>₀', '<i>f<sub>x</sub></i>₀') + ' = ' + f('<i>y</i> − <i>y</i>₀', '<i>f<sub>y</sub></i>₀') + ' = ' + f('<i>z</i> − <i>z</i>₀', '<i>f<sub>z</sub></i>₀') + '.</p>'
        }
      ],
      examples: [
        {
          id: 'b3-ex1',
          title: 'Ví dụ 1 — Đạo hàm theo hướng (trang in 27)',
          statementHTML: 'Cho <i>f</i>(<i>x</i>, <i>y</i>, <i>z</i>) = <i>x</i>² − <i>y</i> + <i>z</i>². Tìm <i>df/ds</i> tại <i>P</i>(1, 2, 1) theo hướng <b>v</b> = 4<b>i</b> − 2<b>j</b> + 4<b>k</b>.',
          stepsHTML: [
            'Tính gradient: ∇<i>f</i> = (2<i>x</i>, −1, 2<i>z</i>) ⇒ ∇<i>f</i>(1, 2, 1) = (2, −1, 2).',
            'Chuẩn hóa véc tơ chỉ hướng: |<b>v</b>| = √(16 + 4 + 16) = 6 ⇒ <b>u</b> = (2/3, −1/3, 2/3).',
            'Tính tích vô hướng: <i>df/ds</i> = (2)(2/3) + (−1)(−1/3) + (2)(2/3) = 9/3 = 3.'
          ],
          toolLink: { label: 'Khám phá Gradient 3D', route: '#/tools/projection?preset=paraboloid' }
        },
        {
          id: 'b3-ex2',
          title: 'Ví dụ 2 — Tiếp diện & pháp tuyến mặt mức (trang in 29)',
          statementHTML: 'Tìm tiếp diện và pháp tuyến của mặt <i>xy</i>²<i>z</i>³ = 12 tại điểm <i>P</i>(3, −2, 1).',
          stepsHTML: [
            'Đặt <i>f</i>(<i>x</i>, <i>y</i>, <i>z</i>) = <i>xy</i>²<i>z</i>³; ta có ∇<i>f</i> = (<i>y</i>²<i>z</i>³, 2<i>xyz</i>³, 3<i>xy</i>²<i>z</i>²).',
            'Tại <i>P</i>(3, −2, 1): ∇<i>f</i>(<i>P</i>) = (4, −12, 36) = 4(1, −3, 9).',
            'Tiếp diện: 1(<i>x</i> − 3) − 3(<i>y</i> + 2) + 9(<i>z</i> − 1) = 0 ⇔ <i>x</i> − 3<i>y</i> + 9<i>z</i> = 18.',
            'Pháp tuyến: (<i>x</i> − 3)/1 = (<i>y</i> + 2)/(−3) = (<i>z</i> − 1)/9.'
          ]
        }
      ],
      mistakes: [
        'Quên chuẩn hóa véc tơ hướng v thành véc tơ đơn vị u = v/|v| trước khi nhân vô hướng với ∇f.',
        'Cho rằng chỉ cần tồn tại f_x và f_y là hàm đã khả vi (sai — cần thêm điều kiện liên tục của f_x, f_y theo bổ đề cơ bản).',
        'Nhầm đạo hàm theo hướng là một véc tơ (thực tế là một số vô hướng).'
      ],
      cautions: [
        {
          title: 'Đính chính ký hiệu Ví dụ 4 (trang in 30 / PDF tr. 31)',
          body: 'Trong Ví dụ 4, tài liệu gõ nhầm toán tử Laplace Δf thay cho toán tử del/gradient ∇f. Công thức đúng là ∇f = (4x + 3y)i + (3x + z)j + (y + 3z²)k.'
        }
      ],
      quickCheck: {
        questionHTML: 'Cho <i>f</i>(<i>x</i>, <i>y</i>) = <i>x</i>² + 2<i>y</i>² tại điểm <i>P</i>(1, 1). Tốc độ tăng lớn nhất của <i>f</i> tại <i>P</i> bằng bao nhiêu?',
        options: [
          { id: 'a', text: '2', correct: false },
          { id: 'b', text: '6', correct: false },
          { id: 'c', text: '2√5', correct: true },
          { id: 'd', text: '4√2', correct: false }
        ],
        hint: 'Tính ∇f(1, 1) rồi lấy độ dài |∇f(1, 1)|.',
        explanation: '∇f = (2x, 4y) ⇒ ∇f(1, 1) = (2, 4). Tốc độ tăng lớn nhất là |∇f| = √(4 + 16) = √20 = 2√5.'
      },
      relatedTools: [
        { label: 'Mở công cụ Đạo hàm riêng & Gradient', route: '#/tools/projection?preset=hill' }
      ]
    },

    /* ============================== BÀI 4 ============================== */
    {
      id: 4,
      code: 'Bài 4',
      title: 'Đạo hàm hàm hợp. Đạo hàm hàm ẩn',
      shortTitle: 'Hàm hợp & Hàm ẩn',
      isCore: false,
      group: 'Nền tảng',
      sourceNote: 'PDF tr. 31–36 (trang in 30–35). Đề cương PDF tr. 3 nhắc phương trình sóng, nhiệt, Laplace, Poisson (mục 19.9) như bài luyện đạo hàm riêng.',
      summary: 'Vận dụng quy tắc dây chuyền cho hàm hợp một và nhiều biến độc lập, quy tắc đạo hàm dưới dấu tích phân (Leibniz) và định lý hàm ẩn cho cả phương trình F(x, y) = c lẫn F(x, y, z) = c.',
      keywords: ['quy tắc dây chuyền', 'hàm hợp', 'đạo hàm dưới dấu tích phân', 'hàm ẩn', 'định lý hàm ẩn', 'hàm ngược'],
      objectives: [
        'Tính dw/dt và ∂w/∂t, ∂w/∂u bằng quy tắc dây chuyền nhiều biến.',
        'Áp dụng công thức đạo hàm dưới dấu tích phân khi hàm liên tục và có ĐHR liên tục trên hình chữ nhật đóng.',
        'Kiểm tra điều kiện F_y ≠ 0 (hoặc F_z ≠ 0) và tính đạo hàm hàm ẩn bằng dy/dx = −F_x/F_y, ∂z/∂x = −F_x/F_z.'
      ],
      sections: [
        {
          id: 'b4-chain',
          title: '1. Quy tắc dây chuyền cho hàm hợp',
          html:
            '<p><strong>Trường hợp 1:</strong> <i>w</i> = <i>f</i>(<i>x</i>, <i>y</i>) với <i>x</i> = <i>g</i>(<i>t</i>), <i>y</i> = <i>h</i>(<i>t</i>):</p>' +
            eq(f('<i>dw</i>', '<i>dt</i>') + ' = ' + p('<i>w</i>', '<i>x</i>') + f('<i>dx</i>', '<i>dt</i>') + ' + ' + p('<i>w</i>', '<i>y</i>') + f('<i>dy</i>', '<i>dt</i>')) +
            '<p><strong>Trường hợp 2:</strong> <i>w</i> = <i>f</i>(<i>x</i>, <i>y</i>) với <i>x</i> = <i>x</i>(<i>t</i>, <i>u</i>), <i>y</i> = <i>y</i>(<i>t</i>, <i>u</i>):</p>' +
            eq(p('<i>w</i>', '<i>t</i>') + ' = ' + p('<i>w</i>', '<i>x</i>') + p('<i>x</i>', '<i>t</i>') + ' + ' + p('<i>w</i>', '<i>y</i>') + p('<i>y</i>', '<i>t</i>') + ' &nbsp;,&nbsp; ' + p('<i>w</i>', '<i>u</i>') + ' = ' + p('<i>w</i>', '<i>x</i>') + p('<i>x</i>', '<i>u</i>') + ' + ' + p('<i>w</i>', '<i>y</i>') + p('<i>y</i>', '<i>u</i>'))
        },
        {
          id: 'b4-leibniz',
          title: '2. Đạo hàm dưới dấu tích phân',
          html:
            '<p>Nếu <i>f</i>(<i>x</i>, <i>y</i>) liên tục và có các đạo hàm riêng cấp 1 liên tục trên hình chữ nhật đóng [<i>a</i>, <i>b</i>] × [<i>c</i>, <i>d</i>] thì:</p>' +
            eq(f('<i>d</i>', '<i>dx</i>') + it('<i>c</i>', '<i>d</i>') + ' <i>f</i>(<i>x</i>, <i>y</i>) <i>dy</i> = ' + it('<i>c</i>', '<i>d</i>') + ' ' + p('', '<i>x</i>') + '<i>f</i>(<i>x</i>, <i>y</i>) <i>dy</i>')
        },
        {
          id: 'b4-implicit',
          title: '3. Định lý hàm ẩn',
          html:
            '<p>Cho <i>F</i>(<i>x</i>, <i>y</i>) = <i>c</i> có các ĐHR liên tục quanh (<i>x</i>₀, <i>y</i>₀). Nếu <i>F</i>(<i>x</i>₀, <i>y</i>₀) = <i>c</i> và <strong><i>F<sub>y</sub></i>(<i>x</i>₀, <i>y</i>₀) ≠ 0</strong> thì quanh <i>x</i>₀ tồn tại duy nhất hàm ẩn khả vi <i>y</i> = <i>f</i>(<i>x</i>) thỏa <i>y</i>₀ = <i>f</i>(<i>x</i>₀) và:</p>' +
            eq(f('<i>dy</i>', '<i>dx</i>') + ' = −' + f('<i>F<sub>x</sub></i>', '<i>F<sub>y</sub></i>')) +
            '<p>Tương tự, với <i>F</i>(<i>x</i>, <i>y</i>, <i>z</i>) = <i>c</i> và <strong><i>F<sub>z</sub></i>(<i>x</i>₀, <i>y</i>₀, <i>z</i>₀) ≠ 0</strong>:</p>' +
            eq(p('<i>z</i>', '<i>x</i>') + ' = −' + f('<i>F<sub>x</sub></i>', '<i>F<sub>z</sub></i>') + ' &nbsp;,&nbsp; ' + p('<i>z</i>', '<i>y</i>') + ' = −' + f('<i>F<sub>y</sub></i>', '<i>F<sub>z</sub></i>'))
        }
      ],
      examples: [
        {
          id: 'b4-ex1',
          title: 'Ví dụ 1 — Quy tắc dây chuyền (trang in 31)',
          statementHTML: 'Cho <i>w</i> = 3<i>x</i>² + 2<i>xy</i> − <i>y</i>² với <i>x</i> = cos <i>t</i>, <i>y</i> = sin <i>t</i>. Tìm <i>dw/dt</i>.',
          stepsHTML: [
            '∂<i>w</i>/∂<i>x</i> = 6<i>x</i> + 2<i>y</i>; ∂<i>w</i>/∂<i>y</i> = 2<i>x</i> − 2<i>y</i>.',
            '<i>dx/dt</i> = −sin <i>t</i>; <i>dy/dt</i> = cos <i>t</i>.',
            '<i>dw/dt</i> = (6 cos <i>t</i> + 2 sin <i>t</i>)(−sin <i>t</i>) + (2 cos <i>t</i> − 2 sin <i>t</i>) cos <i>t</i> = 2 cos 2<i>t</i> − 4 sin 2<i>t</i>.'
          ]
        },
        {
          id: 'b4-ex2',
          title: 'Ví dụ 2 — Đạo hàm hàm ẩn 3 biến (trang in 34–35)',
          statementHTML: 'Cho <i>x</i>²<i>z</i> + <i>yz</i>⁵ + 2<i>xy</i>³ = 13 qua (1, 2, −1). Chứng minh tồn tại <i>z</i> = <i>f</i>(<i>x</i>, <i>y</i>) và tính ∂<i>z</i>/∂<i>x</i>.',
          stepsHTML: [
            'Đặt <i>F</i>(<i>x</i>, <i>y</i>, <i>z</i>) = <i>x</i>²<i>z</i> + <i>yz</i>⁵ + 2<i>xy</i>³ − 13. Tại (1, 2, −1): <i>F</i> = −1 − 2 + 16 − 13 = 0.',
            'Tính <i>F<sub>z</sub></i> = <i>x</i>² + 5<i>yz</i>⁴ ⇒ <i>F<sub>z</sub></i>(1, 2, −1) = 1 + 10 = 11 ≠ 0 ⇒ định lý đảm bảo tồn tại duy nhất hàm ẩn <i>z</i> = <i>f</i>(<i>x</i>, <i>y</i>).',
            'Tính <i>F<sub>x</sub></i> = 2<i>xz</i> + 2<i>y</i>³ ⇒ ∂<i>z</i>/∂<i>x</i> = −(2<i>xz</i> + 2<i>y</i>³) / (<i>x</i>² + 5<i>yz</i>⁴).'
          ]
        }
      ],
      mistakes: [
        'Quên dấu trừ (−) trước phân số −F_x / F_y hoặc −F_x / F_z khi dùng định lý hàm ẩn.',
        'Nhầm ký hiệu đạo hàm toàn phần dw/dt với đạo hàm riêng ∂w/∂x khi có nhiều biến trung gian.',
        'Áp dụng công thức hàm ẩn tại điểm mà mẫu số F_y = 0 hoặc F_z = 0.'
      ],
      cautions: [
        {
          title: 'Ghi chú phạm vi tài liệu',
          body: 'Đề cương (trang in 2) có nêu phương trình sóng, nhiệt, Laplace và Poisson (mục 19.9) nhưng phần thân Bài 4 tập trung vào quy tắc dây chuyền, đạo hàm dưới dấu tích phân và định lý hàm ẩn; các phương trình ĐHR này là bài tập tự luyện bổ sung.'
        }
      ],
      quickCheck: {
        questionHTML: 'Cho phương trình hàm ẩn <i>x</i>² + <i>y</i>² + <i>z</i>² = 1 xác định <i>z</i> = <i>f</i>(<i>x</i>, <i>y</i>) tại vùng <i>z</i> &gt; 0. Tính ∂<i>z</i>/∂<i>x</i>.',
        options: [
          { id: 'a', text: 'x / z', correct: false },
          { id: 'b', text: '−z / x', correct: false },
          { id: 'c', text: '−x / z', correct: true },
          { id: 'd', text: '−2x / z', correct: false }
        ],
        hint: 'Dùng công thức ∂z/∂x = −F_x / F_z với F = x² + y² + z² − 1.',
        explanation: 'F_x = 2x và F_z = 2z ≠ 0 nên ∂z/∂x = −(2x)/(2z) = −x/z.'
      },
      relatedTools: [
        { label: 'Mở công cụ Đạo hàm riêng', route: '#/tools/projection' }
      ]
    },

    /* ============================== BÀI 5 ============================== */
    {
      id: 5,
      code: 'Bài 5',
      title: 'Bài toán cực trị tự do của hàm hai biến',
      shortTitle: 'Cực trị tự do',
      isCore: false,
      group: 'Nền tảng',
      sourceNote: 'PDF tr. 37–43 (trang in 36–42).',
      summary: 'Định nghĩa cực đại/cực tiểu địa phương và GTLN/GTNN toàn cục; tìm điểm tới hạn, phân loại bằng biệt số D = AC − B², xử lý trường hợp D = 0 và tìm GTLN/GTNN trên miền đóng bị chặn.',
      keywords: ['cực trị tự do', 'điểm dừng', 'điểm tới hạn', 'điểm yên ngựa', 'biệt số D', 'Hessian', 'GTLN', 'GTNN', 'miền đóng bị chặn'],
      objectives: [
        'Giải hệ f_x = 0, f_y = 0 để tìm tất cả điểm dừng (tới hạn) trong miền mở.',
        'Phân loại điểm dừng bằng biệt số D = AC − B² (với A = f_xx, B = f_xy, C = f_yy).',
        'Xử lý trường hợp D = 0 bằng định nghĩa dấu của Δz và tìm GTLN/GTNN trên miền đóng bị chặn bằng 3 bước.'
      ],
      sections: [
        {
          id: 'b5-necessary',
          title: '1. Điều kiện cần & Điểm dừng',
          html:
            '<p>Nếu hàm <i>z</i> = <i>f</i>(<i>x</i>, <i>y</i>) đạt cực trị tại điểm trong (<i>x</i>₀, <i>y</i>₀) và có các ĐHR cấp 1 tại đó thì:</p>' +
            eq(sys(['<i>f<sub>x</sub></i>(<i>x</i>₀, <i>y</i>₀) = 0', '<i>f<sub>y</sub></i>(<i>x</i>₀, <i>y</i>₀) = 0'])) +
            '<p>Nghiệm của hệ gọi là <strong>điểm dừng</strong> (một dạng điểm tới hạn). Chú ý điều ngược lại không đúng — điển hình là điểm yên ngựa (0, 0) của <i>z</i> = <i>y</i>² − <i>x</i>².</p>'
        },
        {
          id: 'b5-sufficient',
          title: '2. Điều kiện đủ (tiêu chuẩn đạo hàm cấp 2)',
          html:
            '<p>Đặt <i>A</i> = <i>f<sub>xx</sub></i>(<i>x</i>₀, <i>y</i>₀), <i>B</i> = <i>f<sub>xy</sub></i>(<i>x</i>₀, <i>y</i>₀), <i>C</i> = <i>f<sub>yy</sub></i>(<i>x</i>₀, <i>y</i>₀) và biệt số <strong><i>D</i> = <i>AC</i> − <i>B</i>²</strong>:</p>' +
            '<ul class="step-list">' +
            '<li><strong><i>D</i> &gt; 0 và <i>A</i> &gt; 0:</strong> Điểm cực tiểu địa phương.</li>' +
            '<li><strong><i>D</i> &gt; 0 và <i>A</i> &lt; 0:</strong> Điểm cực đại địa phương.</li>' +
            '<li><strong><i>D</i> &lt; 0:</strong> Điểm yên ngựa (không cực trị).</li>' +
            '<li><strong><i>D</i> = 0:</strong> Chưa kết luận được — phải xét trực tiếp dấu của Δ<i>z</i> = <i>f</i>(<i>x</i>₀ + Δ<i>x</i>, <i>y</i>₀ + Δ<i>y</i>) − <i>f</i>(<i>x</i>₀, <i>y</i>₀).</li>' +
            '</ul>'
        },
        {
          id: 'b5-global',
          title: '3. Tìm GTLN & GTNN trên miền đóng bị chặn D',
          html:
            '<p>Hàm liên tục trên miền đóng bị chặn <i>D</i> ⊂ ℝ² luôn đạt GTLN và GTNN theo 3 bước:</p>' +
            '<ol class="step-list">' +
            '<li>Tìm các điểm tới hạn nằm <em>trong</em> miền mở của <i>D</i> và tính giá trị hàm tại đó.</li>' +
            '<li>Tìm GTLN, GTNN của hàm dọc theo từng đoạn/cung <em>biên</em> của <i>D</i>.</li>' +
            '<li>So sánh tất cả các giá trị thu được ở bước 1 và bước 2 để chọn lớn nhất và nhỏ nhất.</li>' +
            '</ol>'
        }
      ],
      examples: [
        {
          id: 'b5-ex1',
          title: 'Ví dụ 1 — Phân loại điểm dừng (trang in 39)',
          statementHTML: 'Tìm cực trị của <i>z</i> = <i>x</i>³ + <i>y</i>³ − 3<i>xy</i>.',
          stepsHTML: [
            'Giải hệ <i>z<sub>x</sub></i> = 3<i>x</i>² − 3<i>y</i> = 0 và <i>z<sub>y</sub></i> = 3<i>y</i>² − 3<i>x</i> = 0 được hai điểm dừng <i>M</i>₁(0, 0) và <i>M</i>₂(1, 1).',
            'Đạo hàm cấp 2: <i>z<sub>xx</sub></i> = 6<i>x</i>, <i>z<sub>xy</sub></i> = −3, <i>z<sub>yy</sub></i> = 6<i>y</i>.',
            'Tại <i>M</i>₁(0, 0): <i>A</i> = 0, <i>B</i> = −3, <i>C</i> = 0 ⇒ <i>D</i> = −9 &lt; 0 ⇒ điểm yên ngựa.',
            'Tại <i>M</i>₂(1, 1): <i>A</i> = 6, <i>B</i> = −3, <i>C</i> = 6 ⇒ <i>D</i> = 36 − 9 = 27 &gt; 0 và <i>A</i> &gt; 0 ⇒ cực tiểu địa phương <i>z</i><sub>CT</sub> = −1.'
          ],
          toolLink: { label: 'Thử nghiệm cực trị tự do', route: '#/tools/symmetric?preset=free_saddle' }
        },
        {
          id: 'b5-ex2',
          title: 'Ví dụ 2 — GTLN/GTNN trên hình chữ nhật đóng (trang in 40–41)',
          statementHTML: 'Tìm GTLN, GTNN của <i>f</i>(<i>x</i>, <i>y</i>) = <i>x</i>² − 2<i>xy</i> + 2<i>y</i> trên <i>D</i> = [0, 3] × [0, 2].',
          stepsHTML: [
            'Bên trong <i>D</i>: <i>f<sub>x</sub></i> = 2<i>x</i> − 2<i>y</i> = 0, <i>f<sub>y</sub></i> = −2<i>x</i> + 2 = 0 ⇒ điểm dừng (1, 1), <i>f</i>(1, 1) = 0.',
            'Trên 4 cạnh biên: <i>y</i> = 0 cho max <i>f</i>(3, 0) = 9, min <i>f</i>(0, 0) = 0; <i>x</i> = 3 cho max 9, min <i>f</i>(3, 2) = 1; <i>y</i> = 2 cho max <i>f</i>(0, 2) = 4, min <i>f</i>(2, 2) = 0; <i>x</i> = 0 cho max 4, min 0.',
            'Kết luận: GTLN = 9 tại (3, 0); GTNN = 0 tại (1, 1), (0, 0) và (2, 2).'
          ]
        }
      ],
      mistakes: [
        'Kết luận D = 0 là điểm yên ngựa (sai — D = 0 có thể là cực đại, cực tiểu hoặc yên ngựa, ví dụ x⁴ + y⁴ đạt cực tiểu).',
        'Nhầm dấu biệt số thành B² − AC (khi đó điều kiện cực trị bị đảo ngược).',
        'Quên kiểm tra giá trị trên biên và các đỉnh góc khi tìm GTLN/GTNN trên miền đóng bị chặn.'
      ],
      cautions: [
        {
          title: 'Hai lỗi in nhỏ đã được đính chính (trang in 39 và 42)',
          body: 'Trong Ví dụ 4 (trang in 39 / PDF tr. 40), tại M₂(1,1) bài giảng gõ B = 3 thay vì B = −3 (giá trị D = 27 không đổi). Trong Ví dụ 7 (trang in 42 / PDF tr. 43), dọc y = −x tài liệu in “−x⁶ > 0”, đúng phải là −x⁶ < 0 với mọi x ≠ 0.'
        }
      ],
      quickCheck: {
        questionHTML: 'Cho điểm dừng (<i>x</i>₀, <i>y</i>₀) có <i>f<sub>xx</sub></i> = −4, <i>f<sub>xy</sub></i> = 2, <i>f<sub>yy</sub></i> = −3. Điểm đó là loại nào?',
        options: [
          { id: 'a', text: 'Điểm cực tiểu địa phương', correct: false },
          { id: 'b', text: 'Điểm yên ngựa', correct: false },
          { id: 'c', text: 'Chưa kết luận được', correct: false },
          { id: 'd', text: 'Điểm cực đại địa phương', correct: true }
        ],
        hint: 'Tính D = AC − B² rồi kiểm tra dấu của A = f_xx.',
        explanation: 'D = (−4)(−3) − 2² = 12 − 4 = 8 > 0 và A = −4 < 0 nên đây là điểm cực đại địa phương.'
      },
      relatedTools: [
        { label: 'Mở công cụ Phân loại cực trị', route: '#/tools/symmetric?preset=free_min' }
      ]
    },

    /* ============================== BÀI 6 ============================== */
    {
      id: 6,
      code: 'Bài 6',
      title: 'Cực trị có điều kiện. Phương pháp nhân tử Lagrange',
      shortTitle: 'Nhân tử Lagrange',
      isCore: true,
      group: 'Trọng tâm',
      sourceNote: 'PDF tr. 43–51 (trang in 42–50).',
      summary: 'Giải bài toán tối ưu hàm nhiều biến dưới một hoặc hai ràng buộc đẳng thức bằng ý nghĩa hình học ∇f = λ∇g, hàm Lagrange L = f − λg (hoặc f − λg − μh) và kiểm tra điều kiện đủ bằng vi phân cấp hai d²L trên không gian tiếp xúc.',
      keywords: ['cực trị có điều kiện', 'nhân tử Lagrange', 'hàm Lagrange', '∇f = λ∇g', 'ràng buộc', 'vi phân cấp hai d²L', 'hai ràng buộc'],
      objectives: [
        'Giải thích ý nghĩa hình học: tại điểm cực trị có điều kiện, đường mức f = c tiếp xúc với đường ràng buộc g = 0 nên ∇f ∥ ∇g.',
        'Lập hàm Lagrange và giải hệ ∂L/∂x = ∂L/∂y = ∂L/∂λ = 0 (và mở rộng 3 biến, 1 hoặc 2 ràng buộc).',
        'Kiểm tra điều kiện chính quy ∇g ≠ 0 và dùng dấu của d²L trên g_x dx + g_y dy = 0 để kết luận cực đại/cực tiểu.'
      ],
      sections: [
        {
          id: 'b6-geom',
          title: '1. Ý nghĩa hình học & Điều kiện cần ∇f = λ∇g',
          html:
            '<p>Để tìm cực trị của <i>z</i> = <i>f</i>(<i>x</i>, <i>y</i>) với ràng buộc <i>g</i>(<i>x</i>, <i>y</i>) = 0, ta trượt đường mức <i>f</i>(<i>x</i>, <i>y</i>) = <i>c</i> cho tới khi vừa tiếp xúc với đường cong <i>g</i>(<i>x</i>, <i>y</i>) = 0 tại <i>P</i>₀. Khi đó hai đường có chung tiếp tuyến và chung pháp tuyến:</p>' +
            eq(g('<i>f</i>') + '(<i>P</i>₀) = <i>λ</i> ' + g('<i>g</i>') + '(<i>P</i>₀) &nbsp;(với điều kiện ' + g('<i>g</i>') + '(<i>P</i>₀) ≠ <b>0</b>)')
        },
        {
          id: 'b6-lagrange',
          title: '2. Hàm Lagrange & Điều kiện đủ d²L',
          html:
            '<p>Lập hàm Lagrange <strong><i>L</i>(<i>x</i>, <i>y</i>, <i>λ</i>) = <i>f</i>(<i>x</i>, <i>y</i>) − <i>λg</i>(<i>x</i>, <i>y</i>)</strong> và giải hệ:</p>' +
            eq(sys([p('<i>L</i>', '<i>x</i>') + ' = 0', p('<i>L</i>', '<i>y</i>') + ' = 0', p('<i>L</i>', '<i>λ</i>') + ' = 0'])) +
            '<p><strong>Điều kiện đủ (trang in 45):</strong> Xét <i>d</i>²<i>L</i> = <i>L<sub>xx</sub>dx</i>² + 2<i>L<sub>xy</sub>dxdy</i> + <i>L<sub>yy</sub>dy</i>² với mọi (<i>dx</i>, <i>dy</i>) ≠ (0, 0) thỏa ràng buộc vi phân <strong><i>g<sub>x</sub>dx</i> + <i>g<sub>y</sub>dy</i> = 0</strong>:</p>' +
            '<ul class="step-list">' +
            '<li>Nếu <i>d</i>²<i>L</i> &gt; 0 ⇒ cực tiểu có điều kiện tại (<i>x</i>₀, <i>y</i>₀).</li>' +
            '<li>Nếu <i>d</i>²<i>L</i> &lt; 0 ⇒ cực đại có điều kiện tại (<i>x</i>₀, <i>y</i>₀).</li>' +
            '</ul>'
        },
        {
          id: 'b6-3vars',
          title: '3. Mở rộng cho 3 biến (1 hoặc 2 ràng buộc)',
          html:
            '<p>Với 1 ràng buộc <i>g</i>(<i>x</i>, <i>y</i>, <i>z</i>) = 0: lập <i>L</i> = <i>f</i> − <i>λg</i> và giải 4 phương trình (∂<i>L</i>/∂<i>x</i> = ∂<i>L</i>/∂<i>y</i> = ∂<i>L</i>/∂<i>z</i> = ∂<i>L</i>/∂<i>λ</i> = 0).</p>' +
            '<p>Với 2 ràng buộc <i>g</i>(<i>x</i>, <i>y</i>, <i>z</i>) = 0 và <i>h</i>(<i>x</i>, <i>y</i>, <i>z</i>) = 0: lập <strong><i>L</i> = <i>f</i> − <i>λg</i> − <i>μh</i></strong> và giải hệ 5 phương trình 5 ẩn (<i>x</i>, <i>y</i>, <i>z</i>, <i>λ</i>, <i>μ</i>).</p>'
        }
      ],
      examples: [
        {
          id: 'b6-ex1',
          title: 'Ví dụ 1 — Cực trị f = x² + 2y² trên đường tròn x² + y² = 1 (trang in 46–47)',
          statementHTML: 'Tìm GTLN và GTNN của <i>f</i>(<i>x</i>, <i>y</i>) = <i>x</i>² + 2<i>y</i>² với điều kiện <i>x</i>² + <i>y</i>² = 1 (và mở rộng trên hình tròn <i>x</i>² + <i>y</i>² ≤ 1).',
          stepsHTML: [
            'Lập <i>L</i> = <i>x</i>² + 2<i>y</i>² − <i>λ</i>(<i>x</i>² + <i>y</i>² − 1).',
            'Hệ: 2<i>x</i> = 2<i>λx</i>, 4<i>y</i> = 2<i>λy</i>, <i>x</i>² + <i>y</i>² = 1.',
            'Nếu <i>x</i> = 0 ⇒ <i>y</i> = ±1 ⇒ <i>M</i>₁(0, 1), <i>M</i>₂(0, −1) cho <i>f</i> = 2.',
            'Nếu <i>y</i> = 0 ⇒ <i>x</i> = ±1 ⇒ <i>M</i>₃(1, 0), <i>M</i>₄(−1, 0) cho <i>f</i> = 1. (Trường hợp <i>x, y</i> ≠ 0 mâu thuẫn vì <i>λ</i> = 1 và <i>λ</i> = 2.)',
            'Trên đường tròn: GTLN = 2, GTNN = 1. Trên cả hình tròn đóng <i>x</i>² + <i>y</i>² ≤ 1, xét thêm điểm dừng trong (0, 0) có <i>f</i>(0, 0) = 0 ⇒ GTNN = 0.'
          ],
          toolLink: { label: 'Mô phỏng Lagrange 3D', route: '#/tools/symmetric?preset=lagrange_circle' }
        },
        {
          id: 'b6-ex2',
          title: 'Ví dụ 2 — Điểm gần gốc nhất trên giao tuyến hai mặt phẳng (trang in 49–50)',
          statementHTML: 'Tìm điểm trên giao tuyến <i>x</i> + <i>y</i> + <i>z</i> = 1 và 3<i>x</i> + 2<i>y</i> + <i>z</i> = 6 gần gốc tọa độ nhất.',
          stepsHTML: [
            'Cực tiểu hóa <i>f</i> = <i>x</i>² + <i>y</i>² + <i>z</i>² với <i>L</i> = <i>f</i> − <i>λ</i>(<i>x</i> + <i>y</i> + <i>z</i> − 1) − <i>μ</i>(3<i>x</i> + 2<i>y</i> + <i>z</i> − 6).',
            'Giải 3 PT đầu: 2<i>x</i> = <i>λ</i> + 3<i>μ</i>, 2<i>y</i> = <i>λ</i> + 2<i>μ</i>, 2<i>z</i> = <i>λ</i> + <i>μ</i>.',
            'Thay vào 2 ràng buộc: 3<i>λ</i> + 6<i>μ</i> = 2 và 3<i>λ</i> + 7<i>μ</i> = 6 ⇒ <i>μ</i> = 4, <i>λ</i> = −22/3.',
            'Suy ra điểm gần gốc nhất là <i>P</i>(7/3, 1/3, −5/3).'
          ]
        }
      ],
      mistakes: [
        'Quên kiểm tra giả thiết ∇g ≠ 0 tại điểm tìm được (có thể sót điểm kỳ dị của đường ràng buộc).',
        'Áp dụng công thức D = AC − B² của cực trị tự do cho hàm L(x, y, λ) thay vì xét dấu d²L trên điều kiện g_x dx + g_y dy = 0.',
        'Trong bài toán bất đẳng thức g(x, y) ≤ 0 lại quên xét điểm dừng bên trong miền mở g(x, y) < 0.'
      ],
      cautions: [
        {
          title: 'Hai lỗi in quan trọng trong Bài 6 (trang in 46 và 49)',
          body: 'VD1 (trang in 46 / PDF tr. 47): S(x₀, y₀) = 2xy in thiếu nhân tử y nên ra √2a thay vì a². Đúng là S_max = 2·(√2/2 a)·(√2/2 a) = a². VD5 (trang in 49 / PDF tr. 50): dòng ∂L/∂z in nhầm “2y − λ − μ = 0”, đúng phải là 2z − λ − μ = 0 (đáp số (7/3, 1/3, −5/3) vẫn chính xác).'
        }
      ],
      quickCheck: {
        questionHTML: 'Khi cực trị hóa <i>f</i>(<i>x</i>, <i>y</i>) = <i>x</i> + <i>y</i> trên đường tròn <i>x</i>² + <i>y</i>² = 2 bằng nhân tử Lagrange, GTLN của <i>f</i> bằng bao nhiêu?',
        options: [
          { id: 'a', text: '√2', correct: false },
          { id: 'b', text: '2', correct: true },
          { id: 'c', text: '4', correct: false },
          { id: 'd', text: '2√2', correct: false }
        ],
        hint: '∇f = (1, 1) cùng phương với ∇g = (2x, 2y) suy ra x = y.',
        explanation: '1 = 2λx và 1 = 2λy ⇒ x = y. Thay vào x² + y² = 2 được (1, 1) và (−1, −1). Giá trị lớn nhất f(1, 1) = 2.'
      },
      relatedTools: [
        { label: 'Mở công cụ Lagrange', route: '#/tools/symmetric?preset=lagrange_circle' }
      ]
    },

    /* ============================== BÀI 7 ============================== */
    {
      id: 7,
      code: 'Bài 7',
      title: 'Tích phân bội hai và tích phân lặp',
      shortTitle: 'Tích phân bội hai',
      isCore: false,
      group: 'Nền tảng',
      sourceNote: 'PDF tr. 52–59 (trang in 51–58); ứng dụng vật lý PDF tr. 70–72 (trang in 69–71).',
      summary: 'Chuyển tích phân bội hai trên miền thẳng đứng đơn giản hoặc nằm ngang đơn giản về tích phân lặp, kỹ thuật vẽ miền để đổi thứ tự lấy tích phân và ứng dụng tính diện tích, thể tích, khối lượng, mô men, trọng tâm, mô men quán tính.',
      keywords: ['tích phân bội hai', 'tích phân lặp', 'miền thẳng đứng', 'miền nằm ngang', 'đổi thứ tự lấy tích phân', 'trọng tâm', 'mô men quán tính'],
      objectives: [
        'Mô tả miền R dưới dạng thẳng đứng đơn giản hoặc nằm ngang đơn giản và viết đúng cận tích phân lặp.',
        'Đổi thứ tự lấy tích phân khi tích phân trong không có nguyên hàm sơ cấp (ví dụ e^(x²)).',
        'Áp dụng tích phân bội hai tính diện tích, thể tích khối trụ cong, khối lượng M, trọng tâm và mô men quán tính.'
      ],
      sections: [
        {
          id: 'b7-iterated',
          title: '1. Định nghĩa & Hai dạng miền đơn giản',
          html:
            '<p>Tích phân bội hai là giới hạn tổng Riemann: ' + i2('<i>R</i>') + ' <i>f</i>(<i>x</i>, <i>y</i>) <i>dA</i> = ' + lm('<i>n</i>→∞') + ' ∑ <i>f</i>(<i>x<sub>k</sub></i>, <i>y<sub>k</sub></i>) Δ<i>A<sub>k</sub></i>. Tính từ <strong>trong ra ngoài</strong>:</p>' +
            '<ul class="step-list">' +
            '<li><strong>Miền thẳng đứng đơn giản</strong> (<i>a</i> ≤ <i>x</i> ≤ <i>b</i>, <i>y</i>₁(<i>x</i>) ≤ <i>y</i> ≤ <i>y</i>₂(<i>x</i>)): ' + it('<i>a</i>', '<i>b</i>') + it('<i>y</i>₁(<i>x</i>)', '<i>y</i>₂(<i>x</i>)') + ' <i>f</i>(<i>x</i>, <i>y</i>) <i>dy dx</i>.</li>' +
            '<li><strong>Miền nằm ngang đơn giản</strong> (<i>c</i> ≤ <i>y</i> ≤ <i>d</i>, <i>x</i>₁(<i>y</i>) ≤ <i>x</i> ≤ <i>x</i>₂(<i>y</i>)): ' + it('<i>c</i>', '<i>d</i>') + it('<i>x</i>₁(<i>y</i>)', '<i>x</i>₂(<i>y</i>)') + ' <i>f</i>(<i>x</i>, <i>y</i>) <i>dx dy</i>.</li>' +
            '</ul>'
        },
        {
          id: 'b7-apps',
          title: '2. Ứng dụng hình học & vật lý (bản mỏng tỉ trọng δ)',
          html:
            '<ul class="step-list">' +
            '<li><strong>Diện tích:</strong> <i>A</i> = ' + i2('<i>R</i>') + ' <i>dA</i>. <strong>Thể tích:</strong> <i>V</i> = ' + i2('<i>R</i>') + ' <i>f</i>(<i>x</i>, <i>y</i>) <i>dA</i> (khi <i>f</i> ≥ 0).</li>' +
            '<li><strong>Khối lượng:</strong> <i>M</i> = ' + i2('<i>R</i>') + ' <i>δ</i>(<i>x</i>, <i>y</i>) <i>dA</i>.</li>' +
            '<li><strong>Trọng tâm:</strong> <i>x̄</i> = <i>M<sub>y</sub></i>/<i>M</i> = (1/<i>M</i>)∬ <i>xδ dA</i>; <i>ȳ</i> = <i>M<sub>x</sub></i>/<i>M</i> = (1/<i>M</i>)∬ <i>yδ dA</i>.</li>' +
            '<li><strong>Mô men quán tính:</strong> <i>I<sub>x</sub></i> = ∬ <i>y</i>²<i>δ dA</i>; <i>I<sub>y</sub></i> = ∬ <i>x</i>²<i>δ dA</i>; <i>I<sub>z</sub></i> = ∬ (<i>x</i>² + <i>y</i>²)<i>δ dA</i>.</li>' +
            '</ul>'
        }
      ],
      examples: [
        {
          id: 'b7-ex1',
          title: 'Ví dụ 1 — Đổi thứ tự để tính tích phân chứa e^(x²) (trang in 57)',
          statementHTML: 'Tính <i>I</i> = ' + it('0', '1') + it('2<i>y</i>', '2') + ' 4<i>e</i><sup><i>x</i>²</sup> <i>dx dy</i>.',
          stepsHTML: [
            'Nguyên hàm của <i>e</i><sup><i>x</i>²</sup> không sơ cấp nên ta đổi thứ tự lấy tích phân.',
            'Miền <i>R</i>: 0 ≤ <i>y</i> ≤ 1, 2<i>y</i> ≤ <i>x</i> ≤ 2 (tam giác đỉnh (0,0), (2,0), (2,1)).',
            'Viết lại dạng thẳng đứng đơn giản: 0 ≤ <i>x</i> ≤ 2, 0 ≤ <i>y</i> ≤ <i>x</i>/2.',
            'Tính: <i>I</i> = ∫₀² [4<i>ye</i><sup><i>x</i>²</sup>]₀<sup><i>x</i>/2</sup> <i>dx</i> = ∫₀² 2<i>xe</i><sup><i>x</i>²</sup> <i>dx</i> = [<i>e</i><sup><i>x</i>²</sup>]₀² = <i>e</i>⁴ − 1.'
          ],
          toolLink: { label: 'Thử công cụ Tích phân bội', route: '#/tools/svd?preset=cart_rect' }
        },
        {
          id: 'b7-ex2',
          title: 'Ví dụ 2 — Khối lượng, trọng tâm & mô men quán tính (trang in 71)',
          statementHTML: 'Bản vuông [0, <i>a</i>] × [0, <i>a</i>] có tỉ trọng <i>δ</i>(<i>x</i>, <i>y</i>) = <i>xy</i>. Tìm <i>M</i>, trọng tâm và <i>I<sub>x</sub></i>.',
          stepsHTML: [
            'Khối lượng: <i>M</i> = ∫₀<sup><i>a</i></sup>∫₀<sup><i>a</i></sup> <i>xy dy dx</i> = (<i>a</i>²/2)·(<i>a</i>²/2) = <i>a</i>⁴/4.',
            'Hoành độ trọng tâm: <i>x̄</i> = (4/<i>a</i>⁴) ∫₀<sup><i>a</i></sup>∫₀<sup><i>a</i></sup> <i>x</i>²<i>y dy dx</i> = (2/3)<i>a</i>. Do đối xứng, <i>ȳ</i> = (2/3)<i>a</i>.',
            'Mô men quán tính đối với <i>Ox</i>: <i>I<sub>x</sub></i> = ∫₀<sup><i>a</i></sup>∫₀<sup><i>a</i></sup> <i>xy</i>³ <i>dy dx</i> = <i>a</i>⁶/8.'
          ]
        }
      ],
      mistakes: [
        'Đổi thứ tự lấy tích phân bằng cách tráo trực tiếp dấu tích phân mà không vẽ miền R.',
        'Nhầm M_x (dùng khoảng cách y đến trục Ox) với M_y (dùng khoảng cách x đến trục Oy).',
        'Trong mô men quán tính I_x lại nhân với x² thay vì y² (khoảng cách bình phương tới trục Ox là y²).'
      ],
      quickCheck: {
        questionHTML: 'Khi đổi thứ tự lấy tích phân của ' + it('0', '1') + it('<i>x</i>²', '<i>x</i>') + ' <i>f</i>(<i>x</i>, <i>y</i>) <i>dy dx</i>, cận mới nào đúng?',
        options: [
          { id: 'a', text: '0 ≤ y ≤ 1, √y ≤ x ≤ y', correct: false },
          { id: 'b', text: '0 ≤ y ≤ 1, y ≤ x ≤ √y', correct: true },
          { id: 'c', text: '0 ≤ y ≤ 1, y² ≤ x ≤ y', correct: false },
          { id: 'd', text: '0 ≤ y ≤ 1, 0 ≤ x ≤ √y', correct: false }
        ],
        hint: 'Với x ∈ (0, 1) ta có x² < x; giải x theo y cho mỗi đường biên.',
        explanation: 'Hai đường y = x² (⇔ x = √y) và y = x (⇔ x = y). Với y ∈ (0, 1) thì y < √y nên cận là y ≤ x ≤ √y.'
      },
      relatedTools: [
        { label: 'Mở công cụ Tích phân bội', route: '#/tools/svd?preset=cart_rect' }
      ]
    },

    /* ============================== BÀI 8 ============================== */
    {
      id: 8,
      code: 'Bài 8',
      title: 'Tích phân bội hai trong tọa độ cực & Đổi biến Jacobi',
      shortTitle: 'Tọa độ cực & Jacobi',
      isCore: true,
      group: 'Trọng tâm',
      sourceNote: 'PDF tr. 60–70 (trang in 59–69).',
      summary: 'Chuyển tích phân bội hai sang tọa độ cực với yếu tố diện tích dA = r dr dθ, công thức đổi biến tổng quát qua định thức Jacobi |J| và công thức diện tích mặt cong S = ∬ √(f_x² + f_y² + 1) dA.',
      keywords: ['tọa độ cực', 'r dr dθ', 'Jacobi', 'định thức Jacobian', 'đổi biến', 'tích phân Gauss', 'diện tích mặt cong', 'cardioid'],
      objectives: [
        'Biểu diễn đúng miền hình tròn, hình vành khăn, đường tim (cardioid) trong tọa độ cực.',
        'Luôn nhân thêm nhân tử Jacobian |J| (bằng r trong tọa độ cực) khi đổi biến tích phân bội hai.',
        'Tính diện tích mặt cong z = f(x, y) bằng công thức S = ∬_R √(f_x² + f_y² + 1) dA.'
      ],
      sections: [
        {
          id: 'b8-polar',
          title: '1. Tích phân bội hai trong tọa độ cực',
          html:
            '<p>Với phép đổi biến <strong><i>x</i> = <i>r</i> cos <i>θ</i>, <i>y</i> = <i>r</i> sin <i>θ</i></strong> (<i>r</i> ≥ 0), yếu tố diện tích hình chữ nhật cực là <strong><i>dA</i> = <i>r dr dθ</i></strong>. Nếu <i>R</i> = {<i>α</i> ≤ <i>θ</i> ≤ <i>β</i>, <i>r</i>₁(<i>θ</i>) ≤ <i>r</i> ≤ <i>r</i>₂(<i>θ</i>)}:</p>' +
            eq(i2('<i>R</i>') + ' <i>f</i>(<i>x</i>, <i>y</i>) <i>dA</i> = ' + it('<i>α</i>', '<i>β</i>') + it('<i>r</i>₁(<i>θ</i>)', '<i>r</i>₂(<i>θ</i>)') + ' <i>f</i>(<i>r</i> cos <i>θ</i>, <i>r</i> sin <i>θ</i>) <b><i>r</i></b> <i>dr dθ</i>')
        },
        {
          id: 'b8-jacobian',
          title: '2. Đổi biến tổng quát & Định thức Jacobi',
          html:
            '<p>Với phép đổi biến song ánh <i>x</i> = <i>x</i>(<i>u</i>, <i>v</i>), <i>y</i> = <i>y</i>(<i>u</i>, <i>v</i>), định thức Jacobi là:</p>' +
            eq('<i>J</i> = ' + f('∂(<i>x</i>, <i>y</i>)', '∂(<i>u</i>, <i>v</i>)') + ' = ' + det([[p('<i>x</i>', '<i>u</i>'), p('<i>x</i>', '<i>v</i>')], [p('<i>y</i>', '<i>u</i>'), p('<i>y</i>', '<i>v</i>')]]) + ' &nbsp;,&nbsp; <i>J</i><sup>−1</sup> = ' + f('∂(<i>u</i>, <i>v</i>)', '∂(<i>x</i>, <i>y</i>)')) +
            '<p>Khi đó ' + i2('<i>R</i>') + ' <i>f</i>(<i>x</i>, <i>y</i>) <i>dx dy</i> = ' + i2('<i>S</i>') + ' <i>f</i>(<i>x</i>(<i>u</i>, <i>v</i>), <i>y</i>(<i>u</i>, <i>v</i>)) |<i>J</i>| <i>du dv</i>. (Chú ý phải lấy <strong>giá trị tuyệt đối |<i>J</i>|</strong>!)</p>'
        },
        {
          id: 'b8-surface-area',
          title: '3. Diện tích mặt cong z = f(x, y)',
          html:
            '<p>Chiếu mặt cong trơn <i>S</i>: <i>z</i> = <i>f</i>(<i>x</i>, <i>y</i>) lên <i>Oxy</i> được miền <i>R</i>. Do cos <i>γ</i> = 1 / √(<i>f<sub>x</sub></i>² + <i>f<sub>y</sub></i>² + 1), ta có:</p>' +
            eq('<i>S</i> = ' + i2('<i>R</i>') + ' √(<i>f<sub>x</sub></i>² + <i>f<sub>y</sub></i>² + 1) <i>dA</i>')
        }
      ],
      examples: [
        {
          id: 'b8-ex1',
          title: 'Ví dụ 1 — Tích phân cực & hình bình hành (trang in 65–66)',
          statementHTML: 'Tính <i>I</i> = ' + i2('<i>R</i>') + ' (16 − <i>x</i>² − <i>y</i>²) <i>dx dy</i> với <i>R</i>: <i>x</i>² + <i>y</i>² ≤ 4.',
          stepsHTML: [
            'Đổi sang tọa độ cực: 0 ≤ <i>r</i> ≤ 2, 0 ≤ <i>θ</i> ≤ 2<i>π</i>; nhớ nhân thêm <i>r</i>.',
            '<i>I</i> = ∫₀<sup>2<i>π</i></sup> ∫₀² (16 − <i>r</i>²)<i>r dr dθ</i> = 2<i>π</i> [8<i>r</i>² − <i>r</i>⁴/4]₀² = 2<i>π</i>(32 − 4) = 56<i>π</i>.'
          ],
          toolLink: { label: 'Mô phỏng tích phân cực', route: '#/tools/svd?preset=polar_paraboloid' }
        },
        {
          id: 'b8-ex2',
          title: 'Ví dụ 2 — Diện tích mặt paraboloid trong mặt cầu (trang in 68–69)',
          statementHTML: 'Tìm diện tích phần mặt <i>z</i> = <i>x</i>² + <i>y</i>² nằm trong mặt cầu <i>x</i>² + <i>y</i>² + <i>z</i>² = 6.',
          stepsHTML: [
            'Giao tuyến thỏa <i>r</i>² + <i>r</i>⁴ = 6 ⇒ <i>r</i>² = 2 (hình chiếu <i>R</i>: <i>x</i>² + <i>y</i>² ≤ 2).',
            '<i>f<sub>x</sub></i> = 2<i>x</i>, <i>f<sub>y</sub></i> = 2<i>y</i> ⇒ √(<i>f<sub>x</sub></i>² + <i>f<sub>y</sub></i>² + 1) = √(4<i>r</i>² + 1).',
            '<i>S</i> = ∫₀<sup>2<i>π</i></sup> ∫₀<sup>√2</sup> √(4<i>r</i>² + 1) <i>r dr dθ</i> = 2<i>π</i> · (1/12)(27 − 1) = 13<i>π</i>/3.'
          ]
        }
      ],
      mistakes: [
        'Quên nhân thêm r (trong tọa độ cực) hoặc |J| (trong đổi biến tổng quát).',
        'Lấy trực tiếp J âm thay vì trị tuyệt đối |J|.',
        'Nhầm ∂(u,v)/∂(x,y) với ∂(x,y)/∂(u,v) khi đặt u, v theo x, y (cần lấy nghịch đảo định thức).'
      ],
      cautions: [
        {
          title: 'Đính chính lỗi in công thức đổi biến cực (trang in 60, 65, 66)',
          body: 'Tài liệu ba lần gõ nhầm “y = r cos θ” trong ngoặc đổi biến tọa độ cực (PDF tr. 61, 66, 67). Công thức đúng luôn là x = r cos θ, y = r sin θ.'
        }
      ],
      quickCheck: {
        questionHTML: 'Tính giá trị tích phân ' + i2('<i>x</i>²+<i>y</i>²≤1') + ' <i>e</i><sup>−(<i>x</i>²+<i>y</i>²)</sup> <i>dx dy</i>.',
        options: [
          { id: 'a', text: 'π(1 − e⁻¹)', correct: true },
          { id: 'b', text: '2π(1 − e⁻¹)', correct: false },
          { id: 'c', text: 'π(1 − e)', correct: false },
          { id: 'd', text: 'πe⁻¹', correct: false }
        ],
        hint: 'Chuyển sang tọa độ cực: x² + y² = r² và dA = r dr dθ.',
        explanation: 'I = ∫₀^(2π) dθ ∫₀¹ e^(−r²) r dr = 2π · [−½ e^(−r²)]₀¹ = π(1 − e⁻¹).'
      },
      relatedTools: [
        { label: 'Mở công cụ Đổi biến cực / trụ / cầu', route: '#/tools/svd?preset=polar_paraboloid' }
      ]
    },

    /* ============================== BÀI 9 ============================== */
    {
      id: 9,
      code: 'Bài 9',
      title: 'Tích phân bội ba',
      shortTitle: 'Tích phân bội ba',
      isCore: false,
      group: 'Nền tảng',
      sourceNote: 'PDF tr. 73–75 (trang in 72–74).',
      summary: 'Định nghĩa tích phân bội ba qua giới hạn tổng Riemann trên miền bị chặn trong ℝ³, điều kiện tồn tại, các tính chất cơ bản và phương pháp chiếu miền lên Oxy để lập cận tích phân lặp ba lớp.',
      keywords: ['tích phân bội ba', 'chiếu miền', 'tích phân lặp', 'thể tích', 'tứ diện', 'góc phần tám thứ nhất'],
      objectives: [
        'Phát biểu định nghĩa, điều kiện tồn tại và tính chất của tích phân bội ba.',
        'Tìm mặt chặn dưới z₁(x, y) và mặt chặn trên z₂(x, y), sau đó chiếu miền R lên Oxy để lập cận x, y.',
        'Tính chính xác tích phân bội ba lặp cho khối tứ diện và vật thể giới hạn bởi mặt trụ/mặt phẳng.'
      ],
      sections: [
        {
          id: 'b9-def',
          title: '1. Định nghĩa, điều kiện tồn tại & Tính chất',
          html:
            '<p>Với hàm <i>f</i>(<i>x</i>, <i>y</i>, <i>z</i>) xác định trên miền bị chặn <i>R</i> ⊂ ℝ³, chia <i>R</i> thành các hình hộp nhỏ có thể tích Δ<i>V<sub>k</sub></i>:</p>' +
            eq(i3('<i>R</i>') + ' <i>f</i>(<i>x</i>, <i>y</i>, <i>z</i>) <i>dV</i> = ' + lm('<i>n</i>→∞') + ' ∑ <i>f</i>(<i>x<sub>k</sub></i>, <i>y<sub>k</sub></i>, <i>z<sub>k</sub></i>) Δ<i>V<sub>k</sub></i>') +
            '<p>Tích phân tồn tại nếu <i>f</i> liên tục và bị chặn trên <i>R</i>; có đầy đủ tính chất tuyến tính, cộng tính theo miền, bảo toàn thứ tự và định lý giá trị trung bình.</p>'
        },
        {
          id: 'b9-eval',
          title: '2. Chọn cận bằng hình chiếu lên mặt phẳng Oxy',
          html:
            '<p>Nếu <i>R</i> = {(<i>x</i>, <i>y</i>) ∈ <i>D</i>, <i>z</i>₁(<i>x</i>, <i>y</i>) ≤ <i>z</i> ≤ <i>z</i>₂(<i>x</i>, <i>y</i>)} với <i>D</i> là hình chiếu của <i>R</i> lên <i>Oxy</i>:</p>' +
            eq(i3('<i>R</i>') + ' <i>f dV</i> = ' + i2('<i>D</i>') + ' [' + it('<i>z</i>₁(<i>x</i>,<i>y</i>)', '<i>z</i>₂(<i>x</i>,<i>y</i>)') + ' <i>f</i>(<i>x</i>, <i>y</i>, <i>z</i>) <i>dz</i>] <i>dA</i>') +
            '<p>Tùy miền <i>D</i> thẳng đứng hay nằm ngang đơn giản mà viết tiếp thứ tự <i>dy dx</i> hoặc <i>dx dy</i>. Tương tự có thể chiếu lên <i>Oyz</i> hoặc <i>Oxz</i> nếu thuận tiện hơn.</p>'
        }
      ],
      examples: [
        {
          id: 'b9-ex1',
          title: 'Ví dụ 1 — Tích phân trên tứ diện x + y + z = 1 (trang in 73–74)',
          statementHTML: 'Tính <i>I</i> = ' + i3('<i>R</i>') + ' (2<i>x</i> + 1) <i>dV</i> với <i>R</i> là tứ diện trong góc phần tám thứ nhất giới hạn bởi <i>x</i> + <i>y</i> + <i>z</i> = 1.',
          stepsHTML: [
            'Hình chiếu lên <i>Oxy</i> là tam giác <i>D</i>: 0 ≤ <i>x</i> ≤ 1, 0 ≤ <i>y</i> ≤ 1 − <i>x</i>; mặt trên <i>z</i> = 1 − <i>x</i> − <i>y</i>.',
            'Lấy theo <i>z</i>: ∫₀<sup>1−<i>x</i>−<i>y</i></sup> (2<i>x</i> + 1) <i>dz</i> = (2<i>x</i> + 1)(1 − <i>x</i> − <i>y</i>).',
            'Lấy theo <i>y</i>: ∫₀<sup>1−<i>x</i></sup> (2<i>x</i> + 1)(1 − <i>x</i> − <i>y</i>) <i>dy</i> = ½(2<i>x</i> + 1)(1 − <i>x</i>)².',
            'Lấy theo <i>x</i>: ½ ∫₀¹ (2<i>x</i>³ − 3<i>x</i>² + 1) <i>dx</i> = ½(½ − 1 + 1) = 1/4.'
          ]
        },
        {
          id: 'b9-ex2',
          title: 'Ví dụ 2 — Thể tích khối bị chặn bởi mặt trụ x = 4 − y² (trang in 74)',
          statementHTML: 'Tính thể tích miền góc phần tám thứ nhất chặn bởi <i>x</i> = 4 − <i>y</i>², <i>y</i> = <i>z</i>, <i>x</i> = 0, <i>z</i> = 0.',
          stepsHTML: [
            'Chiếu lên <i>Oxy</i>: 0 ≤ <i>x</i> ≤ 4, 0 ≤ <i>y</i> ≤ √(4 − <i>x</i>); chiều cao 0 ≤ <i>z</i> ≤ <i>y</i>.',
            '<i>V</i> = ∫₀⁴ ∫₀<sup>√(4−<i>x</i>)</sup> <i>y dy dx</i> = ∫₀⁴ [½ <i>y</i>²]₀<sup>√(4−<i>x</i>)</sup> <i>dx</i> = ½ ∫₀⁴ (4 − <i>x</i>) <i>dx</i> = 4.'
          ]
        }
      ],
      mistakes: [
        'Nhầm cận trong cùng phụ thuộc vào biến đang lấy tích phân (cận của z chỉ được phụ thuộc x và y).',
        'Quên nhân hệ số ½ khi lấy nguyên hàm ∫ y dy = y²/2.',
        'Đưa nhầm mặt bên của hình chiếu vào làm cận trên/dưới của z.'
      ],
      cautions: [
        {
          title: 'Đính chính bước trung gian Ví dụ 7 (trang in 74 / PDF tr. 75)',
          body: 'Tài liệu viết thiếu hệ số ½ ở bước ∫ y dy = [y²] (viết đúng phải là [½y²]). Kết quả cuối cùng V = 4 (đvtt) vẫn chính xác.'
        }
      ],
      quickCheck: {
        questionHTML: 'Thể tích tứ diện tạo bởi các mặt phẳng tọa độ và <i>x</i> + <i>y</i> + <i>z</i> = 2 bằng bao nhiêu?',
        options: [
          { id: 'a', text: '2/3', correct: false },
          { id: 'b', text: '4/3', correct: true },
          { id: 'c', text: '8/3', correct: false },
          { id: 'd', text: '2', correct: false }
        ],
        hint: 'Tính ∭ dV = ∫₀² ∫₀^(2−x) ∫₀^(2−x−y) dz dy dx (hoặc dùng 1/6 · 2 · 2 · 2).',
        explanation: 'V = (1/6)·2·2·2 = 8/6 = 4/3 (kiểm chứng lại bằng tích phân lặp cũng cho 4/3).'
      },
      relatedTools: [
        { label: 'Mở mô hình Tích phân bội 3D', route: '#/tools/svd?preset=cart_rect' }
      ]
    },

    /* ============================== BÀI 10 ============================== */
    {
      id: 10,
      code: 'Bài 10',
      title: 'Đổi biến tích phân bội ba: Tọa độ trụ & Tọa độ cầu',
      shortTitle: 'Tọa độ trụ & cầu',
      isCore: false,
      group: 'Nền tảng',
      sourceNote: 'PDF tr. 76–84 (trang in 75–83).',
      summary: 'Thiết lập công thức đổi biến tổng quát trong ℝ³ với định thức Jacobi 3×3; thành thạo tọa độ trụ (dV = r dr dθ dz) và tọa độ cầu (dV = ρ² sin φ dρ dφ dθ) để tính thể tích, khối lượng và trọng tâm vật thể.',
      keywords: ['tọa độ trụ', 'tọa độ cầu', 'r dr dθ dz', 'ρ² sin φ', 'Jacobian 3D', 'hình cầu', 'mặt nón', 'trọng tâm'],
      objectives: [
        'Chọn đúng hệ tọa độ (trụ khi đối xứng quanh Oz; cầu khi đối xứng quanh gốc O).',
        'Tính chính xác định thức Jacobi J = r (trụ) và J = ρ² sin φ (cầu).',
        'Áp dụng tính thể tích khối cầu, khối nón, khối trụ và trọng tâm tứ diện đồng chất.'
      ],
      sections: [
        {
          id: 'b10-cyl',
          title: '1. Hệ tọa độ trụ (r, θ, z)',
          html:
            '<p>Đổi biến <strong><i>x</i> = <i>r</i> cos <i>θ</i>, <i>y</i> = <i>r</i> sin <i>θ</i>, <i>z</i> = <i>z</i></strong> (<i>r</i> ≥ 0, 0 ≤ <i>θ</i> ≤ 2<i>π</i>). Phương trình <i>r</i> = <i>a</i> là mặt trụ tròn xoay quanh <i>Oz</i>. Định thức Jacobi bằng <strong><i>r</i></strong>:</p>' +
            eq('<i>dV</i> = <b><i>r</i></b> <i>dr dθ dz</i> &nbsp;,&nbsp; ' + i3('<i>R</i>') + ' <i>f dV</i> = ' + i3('<i>S</i>') + ' <i>f</i>(<i>r</i> cos <i>θ</i>, <i>r</i> sin <i>θ</i>, <i>z</i>) <b><i>r</i></b> <i>dr dθ dz</i>')
        },
        {
          id: 'b10-sph',
          title: '2. Hệ tọa độ cầu (ρ, φ, θ)',
          html:
            '<p>Với <i>ρ</i> là khoảng cách tới gốc <i>O</i>, <i>φ</i> là góc với tia dương <i>Oz</i> (0 ≤ <i>φ</i> ≤ <i>π</i>), <i>θ</i> là góc chiếu trên <i>Oxy</i>:</p>' +
            eq(sys(['<i>x</i> = <i>ρ</i> sin <i>φ</i> cos <i>θ</i>', '<i>y</i> = <i>ρ</i> sin <i>φ</i> sin <i>θ</i>', '<i>z</i> = <i>ρ</i> cos <i>φ</i>']) + ' &nbsp;⇒&nbsp; <i>dV</i> = <b><i>ρ</i>² sin <i>φ</i></b> <i>dρ dφ dθ</i>') +
            '<p>Lưu ý: <i>x</i>² + <i>y</i>² + <i>z</i>² = <i>ρ</i>². Mặt cầu <i>x</i>² + <i>y</i>² + <i>z</i>² − 2<i>az</i> = 0 trở thành <i>ρ</i> = 2<i>a</i> cos <i>φ</i> (với 0 ≤ <i>φ</i> ≤ <i>π</i>/2).</p>'
        },
        {
          id: 'b10-apps',
          title: '3. Đổi biến tổng quát & Ứng dụng vật lý',
          html:
            '<p>Với đổi biến 3 biến tổng quát, <i>J</i> = ∂(<i>x</i>, <i>y</i>, <i>z</i>)/∂(<i>u</i>, <i>v</i>, <i>w</i>) là định thức 3×3 và <i>dV</i> = |<i>J</i>| <i>du dv dw</i>. Khi biết mật độ <i>δ</i>(<i>x</i>, <i>y</i>, <i>z</i>):</p>' +
            '<p><i>M</i> = ∭ <i>δ dV</i>; trọng tâm (<i>x̄</i>, <i>ȳ</i>, <i>z̄</i>) với <i>z̄</i> = (1/<i>M</i>)∭ <i>zδ dV</i> (tương tự <i>x̄</i>, <i>ȳ</i>).</p>'
        }
      ],
      examples: [
        {
          id: 'b10-ex1',
          title: 'Ví dụ 1 — Tọa độ trụ trong hình trụ (trang in 80)',
          statementHTML: 'Tính <i>I</i> = ' + i3('<i>V</i>') + ' (<i>x</i>² + <i>y</i>²)<i>z dx dy dz</i> với <i>V</i>: <i>x</i>² + <i>y</i>² ≤ 1, 0 ≤ <i>z</i> ≤ 2.',
          stepsHTML: [
            'Miền trụ: 0 ≤ <i>r</i> ≤ 1, 0 ≤ <i>θ</i> ≤ 2<i>π</i>, 0 ≤ <i>z</i> ≤ 2; hàm <i>x</i>² + <i>y</i>² = <i>r</i>².',
            'Nhớ nhân <i>dV</i> = <i>r dr dθ dz</i> ⇒ <i>I</i> = ∫₀<sup>2<i>π</i></sup><i>dθ</i> · ∫₀¹ <i>r</i>³<i>dr</i> · ∫₀² <i>z dz</i> = 2<i>π</i> · (1/4) · 2 = <i>π</i>.'
          ],
          toolLink: { label: 'Mô phỏng tọa độ trụ', route: '#/tools/svd?preset=cyl_cone' }
        },
        {
          id: 'b10-ex2',
          title: 'Ví dụ 2 — Trọng tâm tứ diện đồng chất (trang in 83)',
          statementHTML: 'Tìm trọng tâm tứ diện đồng chất (<i>δ</i> = 1) giới hạn bởi các mặt tọa độ và <i>x</i> + <i>y</i> + <i>z</i> = 1.',
          stepsHTML: [
            'Thể tích <i>V</i> = 1/6.',
            '<i>z̄</i> = 6 ∫₀¹ ∫₀<sup>1−<i>x</i></sup> ∫₀<sup>1−<i>x</i>−<i>y</i></sup> <i>z dz dy dx</i> = 3 ∫₀¹ ∫₀<sup>1−<i>x</i></sup> (1 − <i>x</i> − <i>y</i>)² <i>dy dx</i> = ∫₀¹ (1 − <i>x</i>)³ <i>dx</i> = 1/4.',
            'Do đối xứng vai trò <i>x, y, z</i>, trọng tâm là (1/4, 1/4, 1/4).'
          ],
          toolLink: { label: 'Mô phỏng chỏm cầu', route: '#/tools/svd?preset=sph_ball' }
        }
      ],
      mistakes: [
        'Quên bình phương ρ hoặc thiếu sin φ trong yếu tố thể tích cầu ρ² sin φ dρ dφ dθ.',
        'Nhầm góc φ (đo từ tia +Oz, ∈ [0, π]) với góc vĩ độ đo từ mặt phẳng Oxy.',
        'Trong tọa độ trụ chỉ viết r² thay vì r³ khi tích phân của (x² + y²) dV.'
      ],
      cautions: [
        {
          title: 'Hai lỗi in trong Bài 10 (trang in 78 và 82)',
          body: 'VD1 (trang in 78 / PDF tr. 79): từ v = y + z + 1 và w = z/2 rút x đúng phải là x = u − v + 2w + 1 (tài liệu thiếu +1, không làm đổi định thức J = 2). VD7 cách 2 (trang in 82 / PDF tr. 83): in nhầm chữ “tọa độ trụ” và thiếu ρ² trong biểu thức tích phân, dù kết quả đúng 4πa³/3.'
        }
      ],
      quickCheck: {
        questionHTML: 'Yếu tố thể tích <i>dV</i> trong hệ tọa độ cầu (<i>ρ</i>, <i>φ</i>, <i>θ</i>) là biểu thức nào?',
        options: [
          { id: 'a', text: 'ρ sin φ dρ dφ dθ', correct: false },
          { id: 'b', text: 'ρ² cos φ dρ dφ dθ', correct: false },
          { id: 'c', text: 'r dr dθ dz', correct: false },
          { id: 'd', text: 'ρ² sin φ dρ dφ dθ', correct: true }
        ],
        hint: 'Thể tích "hộp cầu" là tích 3 cạnh: dρ, ρ dφ và ρ sin φ dθ.',
        explanation: 'Tích ba cạnh trực giao dρ · (ρ dφ) · (ρ sin φ dθ) = ρ² sin φ dρ dφ dθ.'
      },
      relatedTools: [
        { label: 'Mở công cụ Trụ & Cầu 3D', route: '#/tools/svd?preset=sph_ball' }
      ]
    },

    /* ============================== BÀI 11 ============================== */
    {
      id: 11,
      code: 'Bài 11',
      title: 'Trường véc tơ. Tích phân đường trong mặt phẳng',
      shortTitle: 'Tích phân đường',
      isCore: false,
      group: 'Nền tảng',
      sourceNote: 'PDF tr. 85–91 (trang in 84–90); grad/div/curl có thêm tóm tắt tại PDF tr. 26, 100, 107.',
      summary: 'Khái niệm trường véc tơ F = Mi + Nj, bài toán tính công của lực biến đổi, định nghĩa tích phân đường ∫_C F·dR = ∫_C M dx + N dy và 3 cách đưa về tích phân xác định một biến.',
      keywords: ['trường véc tơ', 'công của lực', 'tích phân đường', 'tham số hóa', 'định hướng đường cong', 'trơn từng khúc'],
      objectives: [
        'Hiểu ý nghĩa vật lý của ∫_C F·dR là công sinh ra khi chất điểm đi dọc đường cong định hướng C.',
        'Nắm tính chất tuyến tính, cộng tính và đổi dấu khi đảo hướng đường cong C*.',
        'Tính tích phân đường bằng cả 3 cách: y = f(x), x = g(y) và tham số hóa (x(t), y(t)).'
      ],
      sections: [
        {
          id: 'b11-def',
          title: '1. Trường véc tơ, công & Định nghĩa tích phân đường',
          html:
            '<p>Trường véc tơ phẳng gán mỗi điểm (<i>x</i>, <i>y</i>) với véc tơ <b>F</b>(<i>x</i>, <i>y</i>) = <i>M</i>(<i>x</i>, <i>y</i>)<b>i</b> + <i>N</i>(<i>x</i>, <i>y</i>)<b>j</b>. Công của trường lực <b>F</b> dọc đường cong định hướng <i>C</i> từ <i>A</i> đến <i>B</i> là:</p>' +
            eq(il('<i>C</i>') + ' <b>F</b> · <i>d</i><b>R</b> = ' + il('<i>C</i>') + ' <i>M</i>(<i>x</i>, <i>y</i>) <i>dx</i> + <i>N</i>(<i>x</i>, <i>y</i>) <i>dy</i> = ' + il('<i>C</i>') + ' <b>F</b> · <b>T</b> <i>ds</i>') +
            '<p>Nếu đảo ngược hướng đường cong (ký hiệu <i>C</i>*) thì tích phân <strong>đổi dấu</strong>: ∫<sub><i>C</i>*</sub> = −∫<sub><i>C</i></sub>. Nếu <i>C</i> kín định hướng ngược chiều kim đồng hồ ta ký hiệu ∮<sub><i>C</i></sub>.</p>'
        },
        {
          id: 'b11-methods',
          title: '2. Ba cách tính tích phân đường',
          html:
            '<ul class="step-list">' +
            '<li><strong>Cách 1 (<i>y</i> = <i>f</i>(<i>x</i>), <i>x</i> từ <i>a</i> đến <i>b</i>):</strong> ' + it('<i>a</i>', '<i>b</i>') + ' [<i>M</i>(<i>x</i>, <i>f</i>(<i>x</i>)) + <i>N</i>(<i>x</i>, <i>f</i>(<i>x</i>)) <i>f</i>′(<i>x</i>)] <i>dx</i>.</li>' +
            '<li><strong>Cách 2 (<i>x</i> = <i>g</i>(<i>y</i>), <i>y</i> từ <i>c</i> đến <i>d</i>):</strong> ' + it('<i>c</i>', '<i>d</i>') + ' [<i>M</i>(<i>g</i>(<i>y</i>), <i>y</i>) <i>g</i>′(<i>y</i>) + <i>N</i>(<i>g</i>(<i>y</i>), <i>y</i>)] <i>dy</i>.</li>' +
            '<li><strong>Cách 3 (tham số <i>x</i>(<i>t</i>), <i>y</i>(<i>t</i>), <i>t</i> từ <i>t</i>₁ đến <i>t</i>₂):</strong> ' + it('<i>t</i>₁', '<i>t</i>₂') + ' [<i>M</i>·<i>x</i>′(<i>t</i>) + <i>N</i>·<i>y</i>′(<i>t</i>)] <i>dt</i>.</li>' +
            '</ul>' +
            '<p><em>Lưu ý:</em> Cận dưới luôn là điểm <strong>đầu</strong>, cận trên là điểm <strong>cuối</strong> (không bắt buộc cận dưới nhỏ hơn cận trên).</p>'
        }
      ],
      examples: [
        {
          id: 'b11-ex1',
          title: 'Ví dụ 1 — Đường phụ thuộc quỹ đạo (trang in 87)',
          statementHTML: 'Tính <i>I</i> = ' + il('<i>C</i>') + ' <i>x</i>²<i>y dx</i> + (<i>x</i> − 2<i>y</i>) <i>dy</i> từ (0, 0) đến (1, 1) theo (a) <i>y</i> = <i>x</i> và (b) <i>y</i> = <i>x</i>².',
          stepsHTML: [
            '(a) Với <i>y</i> = <i>x</i>, <i>dy</i> = <i>dx</i>, <i>x</i>: 0 → 1: <i>I</i> = ∫₀¹ (<i>x</i>³ + <i>x</i> − 2<i>x</i>) <i>dx</i> = ∫₀¹ (<i>x</i>³ − <i>x</i>) <i>dx</i> = 1/4 − 1/2 = −1/4.',
            '(b) Với <i>y</i> = <i>x</i>², <i>dy</i> = 2<i>x dx</i>, <i>x</i>: 0 → 1: <i>I</i> = ∫₀¹ (<i>x</i>⁴ + 2<i>x</i>² − 4<i>x</i>³) <i>dx</i> = 1/5 + 2/3 − 1 = −2/15.',
            'Hai đường khác nhau cho hai giá trị khác nhau — chuẩn bị cho câu hỏi về trường bảo toàn ở Bài 12.'
          ]
        },
        {
          id: 'b11-ex2',
          title: 'Ví dụ 2 — Đường tròn kín (trang in 89–90)',
          statementHTML: 'Tính ∮<sub><i>C</i></sub> <i>y dx</i> + 2<i>x dy</i> trên đường tròn <i>x</i>² + <i>y</i>² = 1 ngược chiều kim đồng hồ.',
          stepsHTML: [
            'Tham số hóa: <i>x</i> = cos <i>t</i>, <i>y</i> = sin <i>t</i>, <i>t</i> ∈ [0, 2<i>π</i>]; <i>dx</i> = −sin <i>t dt</i>, <i>dy</i> = cos <i>t dt</i>.',
            '<b>F</b>·<i>d</i><b>R</b> = (−sin²<i>t</i> + 2 cos²<i>t</i>) <i>dt</i> = (½ + (3/2) cos 2<i>t</i>) <i>dt</i>.',
            'Tích phân từ 0 đến 2<i>π</i> bằng <i>π</i>.'
          ]
        }
      ],
      mistakes: [
        'Tự ý sắp xếp cận tích phân từ nhỏ đến lớn làm ngược hướng đi của đường cong và sai dấu.',
        'Quên thay cả vi phân dx = x′(t)dt và dy = y′(t)dt khi tham số hóa.',
        'Nhầm rằng tích phân đường kín luôn bằng 0 (chỉ đúng khi trường là bảo toàn trong miền chứa đường kín).'
      ],
      quickCheck: {
        questionHTML: 'Tính <i>I</i> = ∫<sub><i>C</i></sub> <i>x dy</i> dọc đoạn thẳng từ (1, 0) đến (0, 2).',
        options: [
          { id: 'a', text: '1', correct: true },
          { id: 'b', text: '−1', correct: false },
          { id: 'c', text: '2', correct: false },
          { id: 'd', text: '0', correct: false }
        ],
        hint: 'Tham số hóa x = 1 − t, y = 2t với t từ 0 đến 1.',
        explanation: 'Với x = 1 − t, y = 2t, dy = 2 dt: I = ∫₀¹ (1 − t)·2 dt = [2t − t²]₀¹ = 1.'
      },
      relatedTools: [
        { label: 'Xem trường véc tơ 2D trên trang chủ', route: '#/home' }
      ]
    },

    /* ============================== BÀI 12 ============================== */
    {
      id: 12,
      code: 'Bài 12',
      title: 'Trường bảo toàn & Định lý Green',
      shortTitle: 'Định lý Green',
      isCore: true,
      group: 'Trọng tâm',
      sourceNote: 'PDF tr. 92–99 (trang in 91–98).',
      summary: 'Định nghĩa trường bảo toàn F = ∇f và hàm thế vị, định lý cơ bản cho tích phân đường, các mệnh đề tương đương, định lý Green ∮(Mdx + Ndy) = ∬(∂N/∂x − ∂M/∂y) dA, điều kiện đơn liên và quy trình 4 bước tìm hàm thế vị.',
      keywords: ['trường bảo toàn', 'hàm thế vị', 'định lý Green', 'đơn liên', 'không phụ thuộc đường', 'curl', 'diện tích bằng Green'],
      objectives: [
        'Kiểm tra tính bảo toàn (∂N/∂x = ∂M/∂y kèm điều kiện miền đơn liên) và tìm hàm thế vị f(x, y) bằng 4 bước.',
        'Dùng định lý cơ bản ∫_C ∇f·dR = f(B) − f(A) để tính nhanh tích phân của trường bảo toàn.',
        'Áp dụng định lý Green đổi tích phân đường kín định hướng dương sang tích phân bội hai và tính diện tích A = ½∮(−y dx + x dy).'
      ],
      sections: [
        {
          id: 'b12-conservative',
          title: '1. Trường bảo toàn & Định lý cơ bản',
          html:
            '<p>Trường <b>F</b> gọi là <strong>bảo toàn</strong> nếu tồn tại hàm thế vị vô hướng <i>f</i> sao cho <strong><b>F</b> = ∇<i>f</i></strong> (tức <i>f<sub>x</sub></i> = <i>M</i>, <i>f<sub>y</sub></i> = <i>N</i>). Khi đó:</p>' +
            eq(il('<i>C</i>') + ' <b>F</b> · <i>d</i><b>R</b> = ' + il('<i>C</i>') + ' ' + g('<i>f</i>') + ' · <i>d</i><b>R</b> = <i>f</i>(<i>B</i>) − <i>f</i>(<i>A</i>)') +
            '<p><strong>Các mệnh đề tương đương trên miền <em>đơn liên</em> <i>D</i>:</strong> (1) <b>F</b> bảo toàn (<b>F</b> = ∇<i>f</i>); (2) ∫<sub><i>C</i></sub> <b>F</b>·<i>d</i><b>R</b> không phụ thuộc đường đi; (3) ∮<sub><i>C</i></sub> <b>F</b>·<i>d</i><b>R</b> = 0 với mọi đường cong kín <i>C</i> ⊂ <i>D</i>; (4) <strong>∂<i>M</i>/∂<i>y</i> = ∂<i>N</i>/∂<i>x</i></strong>.</p>'
        },
        {
          id: 'b12-green',
          title: '2. Định lý Green & Công thức diện tích',
          html:
            '<p>Nếu <i>C</i> là đường cong đóng, đơn, trơn từng khúc, định hướng dương (đi dọc <i>C</i> thì miền trong <i>R</i> nằm bên <strong>trái</strong>), và <i>M, N</i> có các ĐHR liên tục trên <i>R</i> ∪ <i>C</i>:</p>' +
            eq(il('<i>C</i>', true) + ' (<i>M dx</i> + <i>N dy</i>) = ' + i2('<i>R</i>') + ' (' + p('<i>N</i>', '<i>x</i>') + ' − ' + p('<i>M</i>', '<i>y</i>') + ') <i>dA</i>') +
            '<p>Chọn <i>M</i> = −<i>y</i>, <i>N</i> = <i>x</i> cho <strong>công thức tính diện tích</strong> miền <i>R</i>: <i>A</i> = ½ ∮<sub><i>C</i></sub> (−<i>y dx</i> + <i>x dy</i>).</p>'
        },
        {
          id: 'b12-potential',
          title: '3. Quy trình 4 bước tìm hàm thế vị f(x, y)',
          html:
            '<ol class="step-list">' +
            '<li>Tích phân <i>f<sub>x</sub></i> = <i>M</i> theo <i>x</i>: <i>f</i>(<i>x</i>, <i>y</i>) = ∫ <i>M dx</i> + <i>g</i>(<i>y</i>).</li>' +
            '<li>Lấy đạo hàm kết quả vừa tìm theo <i>y</i>.</li>' +
            '<li>Cho bằng <i>N</i>(<i>x</i>, <i>y</i>) để tìm <i>g</i>′(<i>y</i>) rồi suy ra <i>g</i>(<i>y</i>).</li>' +
            '<li>Kết luận <i>f</i>(<i>x</i>, <i>y</i>) = … + <i>C</i> (kiểm tra lại ∇<i>f</i> = <b>F</b>).</li>' +
            '</ol>'
        }
      ],
      examples: [
        {
          id: 'b12-ex1',
          title: 'Ví dụ 1 — Áp dụng Định lý Green (trang in 95)',
          statementHTML: 'Tính <i>I</i> = ∮<sub><i>C</i></sub> (2<i>y</i> + √(1 + <i>x</i>⁶)) <i>dx</i> + (5<i>x</i> − <i>e</i><sup><i>y</i>²</sup>) <i>dy</i> trên đường tròn <i>C</i>: <i>x</i>² + <i>y</i>² = 4 (ngược chiều kim đồng hồ).',
          stepsHTML: [
            'Các thành phần <i>M</i>, <i>N</i> liên tục cùng ĐHR trên toàn đĩa <i>R</i>: <i>x</i>² + <i>y</i>² ≤ 4.',
            'Tính ∂<i>M</i>/∂<i>y</i> = 2 và ∂<i>N</i>/∂<i>x</i> = 5 ⇒ ∂<i>N</i>/∂<i>x</i> − ∂<i>M</i>/∂<i>y</i> = 3.',
            'Áp dụng Green: <i>I</i> = ∬<sub><i>R</i></sub> 3 <i>dA</i> = 3 · <i>π</i> · 2² = 12<i>π</i>.'
          ]
        },
        {
          id: 'b12-ex2',
          title: 'Ví dụ 2 — Tìm hàm thế vị (trang in 97–98)',
          statementHTML: 'Tìm hàm thế vị của trường <b>F</b> = (<i>y</i>² + 1)<b>i</b> + 2<i>xy</i><b>j</b>.',
          stepsHTML: [
            'MXĐ là ℝ² (đơn liên), ∂<i>M</i>/∂<i>y</i> = 2<i>y</i> = ∂<i>N</i>/∂<i>x</i> ⇒ trường bảo toàn.',
            'Bước 1: <i>f</i>(<i>x</i>, <i>y</i>) = ∫ (<i>y</i>² + 1) <i>dx</i> = <i>xy</i>² + <i>x</i> + <i>g</i>(<i>y</i>).',
            'Bước 2–3: <i>f<sub>y</sub></i> = 2<i>xy</i> + <i>g</i>′(<i>y</i>) = 2<i>xy</i> ⇒ <i>g</i>′(<i>y</i>) = 0 ⇒ <i>g</i>(<i>y</i>) = <i>C</i>.',
            'Bước 4: <i>f</i>(<i>x</i>, <i>y</i>) = <i>xy</i>² + <i>x</i> + <i>C</i>.'
          ]
        }
      ],
      mistakes: [
        'Quên điều kiện đơn liên của miền xác định khi khẳng định ∂N/∂x = ∂M/∂y ⇒ bảo toàn (điển hình F = (−y, x)/(x² + y²) có lỗ thủng tại (0, 0)!).',
        'Quên đổi dấu khi đường cong kín C định hướng CÙNG chiều kim đồng hồ.',
        'Viết nhầm thứ tự ∂M/∂y − ∂N/∂x trong định lý Green (đúng phải là ∂N/∂x − ∂M/∂y).'
      ],
      cautions: [
        {
          title: 'Đính chính ký hiệu (trang in 97 / PDF tr. 98)',
          body: 'Trong hộp câu hỏi tìm hàm thế vị, tài liệu in nhầm “F = Δf”. Ký hiệu đúng là F = ∇f (gradient của f).'
        }
      ],
      quickCheck: {
        questionHTML: 'Dùng định lý Green, tính ∮<sub><i>C</i></sub> (3<i>x</i> − <i>y</i>) <i>dx</i> + (<i>x</i> + 5<i>y</i>) <i>dy</i> trên đường tròn đơn vị <i>x</i>² + <i>y</i>² = 1 (ngược chiều kim đồng hồ).',
        options: [
          { id: 'a', text: '0', correct: false },
          { id: 'b', text: 'π', correct: false },
          { id: 'c', text: '2π', correct: true },
          { id: 'd', text: '−2π', correct: false }
        ],
        hint: 'Tính ∂N/∂x − ∂M/∂y rồi nhân với diện tích hình tròn đơn vị π.',
        explanation: '∂N/∂x = 1, ∂M/∂y = −1 ⇒ ∂N/∂x − ∂M/∂y = 2. Theo Green: ∬_R 2 dA = 2π.'
      },
      relatedTools: [
        { label: 'Mở mô phỏng trường & Green', route: '#/tools/projection' }
      ]
    },

    /* ============================== BÀI 13 ============================== */
    {
      id: 13,
      code: 'Bài 13',
      title: 'Tích phân mặt và Định lý phân nhánh (Gauss)',
      shortTitle: 'Tích phân mặt & Gauss',
      isCore: false,
      group: 'Nền tảng',
      sourceNote: 'PDF tr. 100–106 (trang in 99–105). Bài 14 (Định lý Stokes, PDF tr. 106–111) là phần tự đọc ngoài 13 bài chính.',
      summary: 'Toán tử div F và ý nghĩa nguồn/độ phân nhánh, xác định hướng dương cho mặt không kín/mặt kín, tính tích phân mặt loại II (thông lượng) bằng cách chiếu lên các mặt tọa độ và định lý phân nhánh Gauss ∯ F·n dS = ∭ div F dV.',
      keywords: ['divergence', 'div F', 'thông lượng', 'mặt định hướng', 'tích phân mặt loại II', 'định lý phân nhánh', 'định lý Gauss', 'điểm nguồn', 'điểm dò'],
      objectives: [
        'Tính div F = ∂L/∂x + ∂M/∂y + ∂N/∂z và phân biệt điểm nguồn (div > 0), điểm dò (div < 0), trường bảo toàn thông lượng (div = 0).',
        'Xác định đúng hướng dương (véc tơ pháp tuyến ngoài cho mặt kín, tạo góc nhọn với +Oz cho mặt hở).',
        'Tính thông lượng trực tiếp bằng tích phân mặt loại II và rút gọn nhanh bằng định lý phân nhánh (Gauss).'
      ],
      sections: [
        {
          id: 'b13-div',
          title: '1. Toán tử div F & Định hướng mặt cong',
          html:
            '<p>Với trường <b>F</b> = <i>L</i><b>i</b> + <i>M</i><b>j</b> + <i>N</i><b>k</b> trong ℝ³, <strong>độ phân nhánh</strong> (divergence) là đại lượng vô hướng:</p>' +
            eq('div <b>F</b> = ∇ · <b>F</b> = ' + p('<i>L</i>', '<i>x</i>') + ' + ' + p('<i>M</i>', '<i>y</i>') + ' + ' + p('<i>N</i>', '<i>z</i>')) +
            '<p>Tại <i>M</i>₀: nếu div <b>F</b> &gt; 0 là <em>điểm nguồn</em>; div <b>F</b> &lt; 0 là <em>điểm dò</em>; div <b>F</b> ≡ 0 là trường có thông lượng bảo toàn.</p>' +
            '<p><strong>Quy ước hướng dương:</strong> Mặt không kín hướng theo chiều dương <i>Oz</i> (<b>n</b>·<b>k</b> &gt; 0); mặt kín hướng ra <em>phía ngoài</em>.</p>'
        },
        {
          id: 'b13-flux',
          title: '2. Tích phân mặt loại II (Thông lượng)',
          html:
            eq('<i>I</i> = ' + is('<i>S</i>') + ' <b>F</b> · <b>n</b> <i>dS</i> = ' + is('<i>S</i>') + ' (<i>L dy dz</i> + <i>M dz dx</i> + <i>N dx dy</i>)') +
            '<p>Để tính ∬<sub><i>S</i></sub> <i>N</i>(<i>x</i>, <i>y</i>, <i>z</i>) <i>dx dy</i>, chiếu <i>S</i> lên <i>Oxy</i> được miền <i>D</i>₁: lấy dấu <strong>+</strong> nếu pháp tuyến <b>n</b> tạo góc nhọn với +<i>Oz</i>, lấy dấu <strong>−</strong> nếu góc tù. Nếu đổi hướng mặt <i>S</i> thì tích phân đổi dấu.</p>'
        },
        {
          id: 'b13-gauss',
          title: '3. Định lý phân nhánh (Định lý Gauss)',
          html:
            '<p>Nếu <i>S</i> là <strong>mặt kín</strong> định hướng ra ngoài, bao quanh miền giới nội <i>R</i> ⊂ ℝ³ và <b>F</b> khả vi liên tục trên <i>R</i>:</p>' +
            eq(is('<i>S</i>', true) + ' <b>F</b> · <b>n</b> <i>dS</i> = ' + i3('<i>R</i>') + ' div <b>F</b> <i>dV</i>') +
            '<p><strong>Hệ quả tính thể tích:</strong> <i>V</i>(<i>R</i>) = (1/3) ∯<sub><i>S</i></sub> (<i>x dy dz</i> + <i>y dz dx</i> + <i>z dx dy</i>).</p>'
        }
      ],
      examples: [
        {
          id: 'b13-ex1',
          title: 'Ví dụ 1 — Thông lượng qua hình trụ bằng Gauss (trang in 104–105)',
          statementHTML: 'Tính thông lượng của <b>F</b> = <i>x</i><b>i</b> + <i>y</i><b>j</b> + <i>z</i><b>k</b> ra ngoài mặt trụ <i>x</i>² + <i>y</i>² = <i>a</i>², 0 ≤ <i>z</i> ≤ <i>b</i>.',
          stepsHTML: [
            'Mặt trụ (gồm mặt bên + 2 đáy) là mặt kín định hướng ra ngoài.',
            'div <b>F</b> = ∂<i>x</i>/∂<i>x</i> + ∂<i>y</i>/∂<i>y</i> + ∂<i>z</i>/∂<i>z</i> = 1 + 1 + 1 = 3.',
            'Theo định lý Gauss: ∯<sub><i>S</i></sub> <b>F</b>·<b>n</b> <i>dS</i> = ∭<sub><i>R</i></sub> 3 <i>dV</i> = 3 · (<i>πa</i>²<i>b</i>) = 3<i>πa</i>²<i>b</i>. (Trùng khớp cách tính trực tiếp 2<i>πa</i>²<i>b</i> + <i>πa</i>²<i>b</i> + 0.)'
          ]
        },
        {
          id: 'b13-ex2',
          title: 'Ví dụ 2 — Thông lượng qua hình hộp (trang in 105)',
          statementHTML: 'Tìm thông lượng hướng ra ngoài của <b>F</b> = <i>x</i>²<b>i</b> + <i>y</i>²<b>j</b> + <i>z</i>²<b>k</b> qua mặt hình hộp [0, 3] × [0, 2] × [0, 1].',
          stepsHTML: [
            'div <b>F</b> = 2<i>x</i> + 2<i>y</i> + 2<i>z</i> = 2(<i>x</i> + <i>y</i> + <i>z</i>).',
            'Áp dụng định lý Gauss: <i>W</i> = 2 ∫₀³ ∫₀² ∫₀¹ (<i>x</i> + <i>y</i> + <i>z</i>) <i>dz dy dx</i>.',
            'Kết quả: <i>W</i> = 2 · (3·2·1) · (3/2 + 2/2 + 1/2) = 12 · 3 = 36.'
          ]
        }
      ],
      mistakes: [
        'Áp dụng định lý phân nhánh Gauss cho mặt KHÔNG kín mà quên đóng nắp mặt để tạo biên kín.',
        'Nhầm dấu khi pháp tuyến hướng vào trong thay vì hướng ra ngoài (phải đổi dấu kết quả).',
        'Quên thay biến z = f(x, y) vào biểu thức N(x, y, z) trước khi lấy tích phân bội hai trên miền chiếu Oxy.'
      ],
      cautions: [
        {
          title: 'Phạm vi phần Stokes',
          body: 'Bài 14 (Định lý Stokes, PDF tr. 106–111) được ghi chú “(tự đọc)” trong giáo trình gốc nên nằm ngoài 13 bài chính của MathHelp.'
        }
      ],
      quickCheck: {
        questionHTML: 'Dùng định lý Gauss, thông lượng hướng ra ngoài của <b>F</b> = 2<i>x</i><b>i</b> + 3<i>y</i><b>j</b> − <i>z</i><b>k</b> qua mặt cầu đơn vị <i>x</i>² + <i>y</i>² + <i>z</i>² = 1 là:',
        options: [
          { id: 'a', text: '16π/3', correct: true },
          { id: 'b', text: '4π/3', correct: false },
          { id: 'c', text: '4π', correct: false },
          { id: 'd', text: '8π', correct: false }
        ],
        hint: 'Tính div F rồi nhân với thể tích khối cầu đơn vị V = 4π/3.',
        explanation: 'div F = 2 + 3 + (−1) = 4. Theo Gauss: ∭_R 4 dV = 4 · (4π/3) = 16π/3.'
      },
      relatedTools: [
        { label: 'Mở mô hình khối cầu 3D', route: '#/tools/svd?preset=sph_ball' }
      ]
    }
  ];
})(window);
