/* ==========================================================================
   MathHelp — 16 Practice Quizzes (Giải tích hàm nhiều biến)
   4 core lessons (Bài 3, 6, 8, 12) × 4 questions each (mix of MCQ & numeric)
   Grounded in TS. Nguyễn Hữu Thọ's lecture notes (2019–2020).
   ========================================================================== */
(function (global) {
  'use strict';

  const MR = global.MathRender;
  const f = MR.fracHTML;
  const p = MR.partialHTML;
  const g = MR.gradHTML;
  const i2 = MR.doubleIntHTML;
  const il = MR.lineIntHTML;

  global.MATHHELP_QUIZZES = [
    /* ------------------------- BÀI 3 (4 câu) ------------------------- */
    {
      id: 'q3-1',
      lessonId: 3,
      type: 'numeric',
      title: 'Đạo hàm theo hướng tại P(1, 2, 1)',
      questionHTML: 'Cho <i>f</i>(<i>x</i>, <i>y</i>, <i>z</i>) = <i>x</i>² − <i>y</i> + <i>z</i>². Tính đạo hàm theo hướng <i>df/ds</i> tại <i>P</i>(1, 2, 1) theo hướng véc tơ <b>v</b> = 4<b>i</b> − 2<b>j</b> + 4<b>k</b>.',
      answer: 3,
      tolerance: 0.01,
      unitHint: 'Nhập một số (VD: 3)',
      hint: 'Tính ∇f(1, 2, 1) rồi chuẩn hóa u = v/|v| trước khi lấy tích vô hướng.',
      solutionHTML: '∇<i>f</i>(1, 2, 1) = (2, −1, 2). Độ dài |<b>v</b>| = √(16 + 4 + 16) = 6 ⇒ <b>u</b> = (2/3, −1/3, 2/3). Vậy <i>df/ds</i> = ∇<i>f</i>·<b>u</b> = 4/3 + 1/3 + 4/3 = <strong>3</strong>.'
    },
    {
      id: 'q3-2',
      lessonId: 3,
      type: 'mcq',
      title: 'Hướng giảm nhiệt độ nhanh nhất',
      questionHTML: 'Nhiệt độ trong không gian là <i>T</i>(<i>x</i>, <i>y</i>, <i>z</i>) = <i>x</i>² − <i>y</i> + <i>z</i>². Một con muỗi tại <i>P</i>(1, 2, 1) muốn mát nhanh nhất thì nên bay theo hướng nào?',
      options: [
        { id: 'a', text: 'Theo hướng (2, −1, 2)', correct: false },
        { id: 'b', text: 'Theo hướng (−2, 1, −2)', correct: true },
        { id: 'c', text: 'Vuông góc với (2, −1, 2)', correct: false },
        { id: 'd', text: 'Theo trục dương Oz', correct: false }
      ],
      hint: 'Gradient chỉ hướng tăng nhanh nhất; ngược hướng với gradient là hướng giảm nhanh nhất.',
      solutionHTML: 'Ta có ∇<i>T</i>(1, 2, 1) = (2, −1, 2). Nhiệt độ giảm nhanh nhất theo hướng <strong>−∇<i>T</i> = (−2, 1, −2)</strong>.'
    },
    {
      id: 'q3-3',
      lessonId: 3,
      type: 'mcq',
      title: 'Mối quan hệ giữa đạo hàm riêng và tính khả vi',
      questionHTML: 'Khẳng định nào đúng theo bổ đề cơ bản trong Bài 3?',
      options: [
        { id: 'a', text: 'Chỉ cần tồn tại f_x và f_y tại P₀ là hàm khả vi tại P₀', correct: false },
        { id: 'b', text: 'Hàm liên tục tại P₀ thì chắc chắn có đạo hàm riêng tại P₀', correct: false },
        { id: 'c', text: 'f_x, f_y tồn tại quanh P₀ và liên tục tại P₀ thì hàm khả vi và liên tục tại P₀', correct: true },
        { id: 'd', text: 'Đạo hàm theo hướng là một véc tơ tiếp xúc với mặt mức', correct: false }
      ],
      hint: 'Nhớ phản ví dụ f(x, y) = xy/(x² + y²) có f_x(0,0) = f_y(0,0) = 0 nhưng không liên tục tại (0, 0).',
      solutionHTML: 'Bổ đề cơ bản yêu cầu các đạo hàm riêng tồn tại trong lân cận và <strong>liên tục tại <i>P</i>₀</strong> mới suy ra khả vi (từ đó kéo theo liên tục và có tiếp diện).'
    },
    {
      id: 'q3-4',
      lessonId: 3,
      type: 'mcq',
      title: 'Phương trình mặt phẳng tiếp xúc của mặt mức',
      questionHTML: 'Mặt phẳng tiếp xúc với mặt <i>xy</i>²<i>z</i>³ = 12 tại điểm <i>P</i>(3, −2, 1) có phương trình là:',
      options: [
        { id: 'a', text: 'x − 3y + 9z = 18', correct: true },
        { id: 'b', text: 'x + 3y + 9z = 6', correct: false },
        { id: 'c', text: '4x − 12y + 36z = 12', correct: false },
        { id: 'd', text: 'x − 3y − 9z = 0', correct: false }
      ],
      hint: 'Tính ∇f tại (3, −2, 1) với f = xy²z³ rồi rút gọn hệ số pháp tuyến.',
      solutionHTML: '∇<i>f</i> = (<i>y</i>²<i>z</i>³, 2<i>xyz</i>³, 3<i>xy</i>²<i>z</i>²). Tại (3, −2, 1): ∇<i>f</i> = (4, −12, 36) = 4(1, −3, 9). Tiếp diện: (<i>x</i> − 3) − 3(<i>y</i> + 2) + 9(<i>z</i> − 1) = 0 ⇔ <strong><i>x</i> − 3<i>y</i> + 9<i>z</i> = 18</strong>.'
    },

    /* ------------------------- BÀI 6 (4 câu) ------------------------- */
    {
      id: 'q6-1',
      lessonId: 6,
      type: 'numeric',
      title: 'GTLN của f(x, y) = x² + 2y² trên đường tròn đơn vị',
      questionHTML: 'Tìm giá trị lớn nhất của <i>f</i>(<i>x</i>, <i>y</i>) = <i>x</i>² + 2<i>y</i>² với ràng buộc <i>x</i>² + <i>y</i>² = 1.',
      answer: 2,
      tolerance: 0.01,
      unitHint: 'Nhập một số',
      hint: 'Giải hệ 2x = 2λx, 4y = 2λy, x² + y² = 1 để tìm 4 điểm tới hạn.',
      solutionHTML: 'Bốn điểm tới hạn là (±1, 0) cho <i>f</i> = 1 và (0, ±1) cho <i>f</i> = 2. Do đó GTLN bằng <strong>2</strong>.'
    },
    {
      id: 'q6-2',
      lessonId: 6,
      type: 'numeric',
      title: 'GTNN trên cả hình tròn đóng x² + y² ≤ 1',
      questionHTML: 'Cũng với hàm <i>f</i>(<i>x</i>, <i>y</i>) = <i>x</i>² + 2<i>y</i>² nhưng xét trên miền đóng <i>x</i>² + <i>y</i>² ≤ 1. Giá trị nhỏ nhất bằng bao nhiêu?',
      answer: 0,
      tolerance: 0.01,
      unitHint: 'Nhập một số',
      hint: 'Ngoài biên đường tròn, đừng quên xét điểm dừng bên trong miền mở x² + y² < 1.',
      solutionHTML: 'Điểm dừng bên trong là (0, 0) có <i>f</i>(0, 0) = 0. So với các giá trị trên biên (1 và 2), GTNN là <strong>0</strong>.'
    },
    {
      id: 'q6-3',
      lessonId: 6,
      type: 'mcq',
      title: 'Điều kiện hình học của nhân tử Lagrange',
      questionHTML: 'Tại điểm cực trị có điều kiện <i>P</i>₀ của <i>f</i>(<i>x</i>, <i>y</i>) với ràng buộc <i>g</i>(<i>x</i>, <i>y</i>) = 0 (và ' + g('<i>g</i>') + '(<i>P</i>₀) ≠ <b>0</b>), điều nào sau đây đúng?',
      options: [
        { id: 'a', text: '∇f(P₀) vuông góc với ∇g(P₀)', correct: false },
        { id: 'b', text: '∇f(P₀) = 0 và ∇g(P₀) = 0', correct: false },
        { id: 'c', text: 'd²L ≥ 0 luôn đảm bảo cực đại có điều kiện', correct: false },
        { id: 'd', text: '∇f(P₀) = λ∇g(P₀) — hai véc tơ cùng phương', correct: true }
      ],
      hint: 'Đường mức f = c và đường ràng buộc g = 0 tiếp xúc nhau tại P₀ nên có chung pháp tuyến.',
      solutionHTML: 'Tại điểm tiếp xúc, pháp tuyến của đường mức (' + g('<i>f</i>') + ') và đường ràng buộc (' + g('<i>g</i>') + ') cùng phương: <strong>' + g('<i>f</i>') + '(<i>P</i>₀) = <i>λ</i>' + g('<i>g</i>') + '(<i>P</i>₀)</strong>.'
    },
    {
      id: 'q6-4',
      lessonId: 6,
      type: 'mcq',
      title: 'Bình phương khoảng cách ngắn nhất từ gốc đến mặt phẳng',
      questionHTML: 'Điểm <i>P</i>₀ trên mặt phẳng <i>x</i> + 2<i>y</i> + 3<i>z</i> = 6 gần gốc tọa độ nhất (Ví dụ 4 Bài 6) có tọa độ là:',
      options: [
        { id: 'a', text: '(3/7, 6/7, 9/7)', correct: true },
        { id: 'b', text: '(1, 2, 3)', correct: false },
        { id: 'c', text: '(6/7, 3/7, 9/7)', correct: false },
        { id: 'd', text: '(1/2, 1, 3/2)', correct: false }
      ],
      hint: 'Cực tiểu hóa f = x² + y² + z² với L = f − λ(x + 2y + 3z − 6): x = λ/2, y = λ, z = 3λ/2.',
      solutionHTML: 'Thay vào <i>x</i> + 2<i>y</i> + 3<i>z</i> = 6 được 7<i>λ</i> = 6 ⇒ <i>λ</i> = 6/7 ⇒ <strong><i>P</i>₀(3/7, 6/7, 9/7)</strong> (bình phương khoảng cách 126/49 = 18/7).'
    },

    /* ------------------------- BÀI 8 (4 câu) ------------------------- */
    {
      id: 'q8-1',
      lessonId: 8,
      type: 'mcq',
      title: 'Yếu tố diện tích trong tọa độ cực',
      questionHTML: 'Khi đổi biến <i>x</i> = <i>r</i> cos <i>θ</i>, <i>y</i> = <i>r</i> sin <i>θ</i> trong tích phân bội hai, định thức Jacobi và yếu tố diện tích đúng là:',
      options: [
        { id: 'a', text: 'x = r cos θ, y = r cos θ và dA = dr dθ', correct: false },
        { id: 'b', text: 'J = r và dA = r dr dθ', correct: true },
        { id: 'c', text: 'J = r² và dA = r² dr dθ', correct: false },
        { id: 'd', text: 'J = 1/r và dA = dr dθ / r', correct: false }
      ],
      hint: 'Tính định thức 2×2 của ∂(x, y)/∂(r, θ) = cos²θ + sin²θ nhân với r.',
      solutionHTML: '<i>J</i> = cos <i>θ</i> · (<i>r</i> cos <i>θ</i>) − (−<i>r</i> sin <i>θ</i>) · sin <i>θ</i> = <i>r</i>(cos²<i>θ</i> + sin²<i>θ</i>) = <i>r</i> ⇒ <strong><i>dA</i> = <i>r dr dθ</i></strong>.'
    },
    {
      id: 'q8-2',
      lessonId: 8,
      type: 'numeric',
      title: 'Hệ số của π trong tích phân cực',
      questionHTML: 'Biết <i>I</i> = ' + i2('<i>x</i>²+<i>y</i>²≤4') + ' (16 − <i>x</i>² − <i>y</i>²) <i>dx dy</i> = <i>kπ</i>. Hãy tìm giá trị của <i>k</i>.',
      answer: 56,
      tolerance: 0.05,
      unitHint: 'Nhập giá trị k (VD: 56)',
      hint: 'Đổi sang tọa độ cực: 0 ≤ r ≤ 2, 0 ≤ θ ≤ 2π, nhớ nhân thêm r.',
      solutionHTML: '<i>I</i> = ∫₀<sup>2<i>π</i></sup> <i>dθ</i> ∫₀² (16<i>r</i> − <i>r</i>³) <i>dr</i> = 2<i>π</i> [8<i>r</i>² − <i>r</i>⁴/4]₀² = 2<i>π</i>(32 − 4) = <strong>56<i>π</i></strong> ⇒ <i>k</i> = 56.'
    },
    {
      id: 'q8-3',
      lessonId: 8,
      type: 'mcq',
      title: 'Công thức diện tích mặt cong z = f(x, y)',
      questionHTML: 'Diện tích phần mặt cong <i>z</i> = <i>f</i>(<i>x</i>, <i>y</i>) có hình chiếu là miền <i>R</i> trên mặt phẳng <i>Oxy</i> được tính bởi:',
      options: [
        { id: 'a', text: '∬_R √(f_x² + f_y²) dA', correct: false },
        { id: 'b', text: '∬_R (f_x² + f_y² + 1) dA', correct: false },
        { id: 'c', text: '∬_R √(f_x² + f_y² + 1) dA', correct: true },
        { id: 'd', text: '∬_R (1 / √(f_x² + f_y² + 1)) dA', correct: false }
      ],
      hint: 'Từ dA = dS · cos γ với cos γ = 1/√(f_x² + f_y² + 1), suy ra dS = dA / cos γ.',
      solutionHTML: 'Ta có <i>dS</i> = <i>dA</i> / cos <i>γ</i> = <strong>√(<i>f<sub>x</sub></i>² + <i>f<sub>y</sub></i>² + 1) <i>dA</i></strong> nên <i>S</i> = ∬<sub><i>R</i></sub> √(<i>f<sub>x</sub></i>² + <i>f<sub>y</sub></i>² + 1) <i>dA</i>.'
    },
    {
      id: 'q8-4',
      lessonId: 8,
      type: 'numeric',
      title: 'Jacobian của phép đổi biến tuyến tính (Ví dụ 12 Bài 8)',
      questionHTML: 'Đặt <i>u</i> = <i>x</i> − 3<i>y</i> và <i>v</i> = 2<i>x</i> + <i>y</i>. Tính giá trị tuyệt đối nghịch đảo định thức Jacobian |∂(<i>u</i>, <i>v</i>)/∂(<i>x</i>, <i>y</i>)|.',
      answer: 7,
      tolerance: 0.01,
      unitHint: 'Nhập một số',
      hint: 'Tính định thức của ma trận hệ số [[1, −3], [2, 1]]. (Khi tính tích phân ta nhân |J| = 1/7.)',
      solutionHTML: '∂(<i>u</i>, <i>v</i>)/∂(<i>x</i>, <i>y</i>) = 1·1 − (−3)·2 = 1 + 6 = <strong>7</strong>. Do đó |∂(<i>x</i>, <i>y</i>)/∂(<i>u</i>, <i>v</i>)| = 1/7.'
    },

    /* ------------------------- BÀI 12 (4 câu) ------------------------- */
    {
      id: 'q12-1',
      lessonId: 12,
      type: 'numeric',
      title: 'Áp dụng Định lý Green trên hình tròn bán kính 2',
      questionHTML: 'Biết <i>I</i> = ' + il('<i>C</i>', true) + ' (2<i>y</i> + √(1 + <i>x</i>⁶)) <i>dx</i> + (5<i>x</i> − <i>e</i><sup><i>y</i>²</sup>) <i>dy</i> = <i>kπ</i> trên đường tròn <i>x</i>² + <i>y</i>² = 4 (ngược chiều kim đồng hồ). Tìm <i>k</i>.',
      answer: 12,
      tolerance: 0.05,
      unitHint: 'Nhập giá trị k',
      hint: 'Tính ∂N/∂x − ∂M/∂y rồi nhân với diện tích đĩa tròn πR².',
      solutionHTML: '∂<i>N</i>/∂<i>x</i> − ∂<i>M</i>/∂<i>y</i> = 5 − 2 = 3. Theo định lý Green: <i>I</i> = 3 · <i>π</i> · 2² = <strong>12<i>π</i></strong> ⇒ <i>k</i> = 12.'
    },
    {
      id: 'q12-2',
      lessonId: 12,
      type: 'mcq',
      title: 'Điều kiện đủ để trường véc tơ phẳng bảo toàn',
      questionHTML: 'Để kết luận ∂<i>M</i>/∂<i>y</i> = ∂<i>N</i>/∂<i>x</i> (liên tục) kéo theo <b>F</b> = (<i>M</i>, <i>N</i>) là trường bảo toàn, miền xác định <i>D</i> bắt buộc phải có tính chất gì?',
      options: [
        { id: 'a', text: 'Bị chặn', correct: false },
        { id: 'b', text: 'Đơn liên (không có lỗ thủng)', correct: true },
        { id: 'c', text: 'Đối xứng qua trục Ox', correct: false },
        { id: 'd', text: 'Chứa gốc tọa độ (0, 0)', correct: false }
      ],
      hint: 'Nghĩ đến trường xoáy không xác định tại gốc tọa độ (miền có lỗ thủng).',
      solutionHTML: 'Điều kiện cần và đủ đòi hỏi miền xác định <i>D</i> phải <strong>đơn liên</strong> để định lý Green áp dụng được cho mọi đường cong kín trong <i>D</i>.'
    },
    {
      id: 'q12-3',
      lessonId: 12,
      type: 'mcq',
      title: 'Tìm hàm thế vị của trường bảo toàn',
      questionHTML: 'Hàm thế vị <i>f</i>(<i>x</i>, <i>y</i>) của trường bảo toàn <b>F</b> = (<i>y</i>² + 1)<b>i</b> + 2<i>xy</i><b>j</b> là:',
      options: [
        { id: 'a', text: 'xy² + x + C', correct: true },
        { id: 'b', text: 'x²y + y + C', correct: false },
        { id: 'c', text: '2xy + y² + C', correct: false },
        { id: 'd', text: 'xy² + 2y + C', correct: false }
      ],
      hint: 'Lấy tích phân M = y² + 1 theo x, rồi so sánh đạo hàm theo y với N = 2xy.',
      solutionHTML: '<i>f</i> = ∫(<i>y</i>² + 1)<i>dx</i> = <i>xy</i>² + <i>x</i> + <i>g</i>(<i>y</i>). Cho <i>f<sub>y</sub></i> = 2<i>xy</i> + <i>g</i>′(<i>y</i>) = 2<i>xy</i> ⇒ <i>g</i>(<i>y</i>) = <i>C</i>. Vậy <strong><i>f</i>(<i>x</i>, <i>y</i>) = <i>xy</i>² + <i>x</i> + <i>C</i></strong>.'
    },
    {
      id: 'q12-4',
      lessonId: 12,
      type: 'numeric',
      title: 'Định lý cơ bản cho tích phân đường',
      questionHTML: 'Cho trường bảo toàn <b>F</b> = <i>y</i><b>i</b> + (<i>x</i> + 2<i>y</i>)<b>j</b> có hàm thế vị <i>f</i>(<i>x</i>, <i>y</i>) = <i>xy</i> + <i>y</i>². Tính <i>I</i> = ' + il('<i>C</i>') + ' <b>F</b>·<i>d</i><b>R</b> từ <i>A</i>(1, 0) đến <i>B</i>(0, 1) theo một đường cong trơn bất kỳ.',
      answer: 1,
      tolerance: 0.01,
      unitHint: 'Nhập một số',
      hint: 'Dùng định lý cơ bản: ∫_C ∇f·dR = f(B) − f(A).',
      solutionHTML: '<i>I</i> = <i>f</i>(0, 1) − <i>f</i>(1, 0) = (0 + 1) − (0 + 0) = <strong>1</strong>.'
    }
  ];
})(window);
