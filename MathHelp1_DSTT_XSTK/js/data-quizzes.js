/* ==========================================================================
   MathHelp — Verified Practice Quiz Bank (Bài 1–13)
   Mix of MCQ and Numeric Input with Step-by-Step Hints & Explanations
   ========================================================================== */
(function (global) {
  'use strict';

  const MR = global.MathRender;
  const M = (rows) => MR.matrixHTML(rows);
  const V = (arr) => MR.vecHTML(arr);

  const QUIZZES = [
    /* ===================== BÀI 9 (4 câu) ===================== */
    {
      id: 'q9-1',
      lessonId: 9,
      type: 'mcq',
      title: 'Phương trình chuẩn tắc của phép chiếu',
      questionHTML:
        'Để tìm hình chiếu vuông góc <strong>p</strong> = A<strong>x̂</strong> của vector <strong>b</strong> lên không gian cột C(A), hệ phương trình chuẩn tắc cần lập là gì?',
      options: [
        { id: 'a', text: 'AᵀA x̂ = Aᵀb', correct: true },
        { id: 'b', text: 'AAᵀ x̂ = Ab', correct: false },
        { id: 'c', text: 'A x̂ = Aᵀb', correct: false },
        { id: 'd', text: 'Aᵀ x̂ = b', correct: false }
      ],
      hint: 'Vector sai số e = b − Ax̂ phải trực giao với mọi cột của A, nghĩa là Aᵀ(b − Ax̂) = 0.',
      solutionHTML:
        'Điều kiện trực giao e ⊥ C(A) ⇔ Aᵀ(b − p) = 0. Thay p = Ax̂ thu được Aᵀ(b − Ax̂) = 0 ⇔ <strong>AᵀAx̂ = Aᵀb</strong>.'
    },
    {
      id: 'q9-2',
      lessonId: 9,
      type: 'numeric',
      title: 'Tính bình phương sai số phép chiếu (Ví dụ 1, Bài 9)',
      questionHTML:
        'Cho A = ' + M([[1, 0], [1, 1], [1, 2]]) + ' và b = ' + V([6, 0, 0]) + '. Biết hình chiếu của b lên C(A) là p = (5, 2, −1)ᵀ. Hãy tính bình phương độ dài vector sai số <strong>||e||₂² = ||b − p||₂²</strong>:',
      answer: 6,
      tolerance: 1e-3,
      unitHint: 'Nhập một số nguyên',
      hint: 'Bước 1: tính e = b − p = (6−5, 0−2, 0−(−1))ᵀ. Bước 2: tính tổng bình phương các thành phần của e.',
      solutionHTML:
        'Ta có e = b − p = (1, −2, 1)ᵀ. Suy ra ||e||₂² = 1² + (−2)² + 1² = 1 + 4 + 1 = <strong>6</strong>. (Kiểm tra: Aᵀe = (1−2+1, 0−2+2)ᵀ = (0, 0)ᵀ.)'
    },
    {
      id: 'q9-3',
      lessonId: 9,
      type: 'mcq',
      title: 'Xử lý trường hợp ma trận thiếu hạng cột',
      questionHTML:
        'Cho ma trận A cỡ 3 × 3 có hạng r(A) = 2 &lt; 3 và vector b ∈ ℝ³. Kết luận nào sau đây là <strong>chính xác</strong>?',
      options: [
        { id: 'a', text: 'Hình chiếu p ∈ C(A) vẫn duy nhất, nhưng (AᵀA)⁻¹ không tồn tại và nghiệm x̂ không duy nhất; cần lọc ma trận cột trụ D để tính p = D(DᵀD)⁻¹Dᵀb.', correct: true },
        { id: 'b', text: 'Không tồn tại hình chiếu p của b lên C(A) vì det(AᵀA) = 0.', correct: false },
        { id: 'c', text: 'Vẫn tính x̂ = (AᵀA)⁻¹Aᵀb như bình thường.', correct: false },
        { id: 'd', text: 'Có vô số hình chiếu p khác nhau thuộc C(A) có cùng khoảng cách nhỏ nhất tới b.', correct: false }
      ],
      hint: 'Xem Định lý T/c 1 và TH2 trong Bài 9: phân biệt tính duy nhất của hình chiếu p với tính duy nhất của hệ số x̂.',
      solutionHTML:
        'Theo Định lý Bài 9, hình chiếu vuông góc <strong>p</strong> lên không gian con C(A) luôn tồn tại <strong>duy nhất</strong>. Tuy nhiên vì r(A) = 2 &lt; 3 nên AᵀA suy biến, không tồn tại (AᵀA)⁻¹ và hệ chuẩn tắc có vô số nghiệm x̂. Ta lọc 2 cột trụ tạo ma trận D (đủ hạng cột) rồi tính p = D(DᵀD)⁻¹Dᵀb.'
    },
    {
      id: 'q9-4',
      lessonId: 9,
      type: 'mcq',
      title: 'Tính chất của ma trận chiếu P',
      questionHTML:
        'Nếu P = A(AᵀA)⁻¹Aᵀ là ma trận chiếu vuông góc lên C(A) (với r(A) = n), khẳng định nào sau đây <strong>ĐÚNG</strong>?',
      options: [
        { id: 'a', text: 'P² = P, Pᵀ = P và I − P là ma trận chiếu lên N(Aᵀ)', correct: true },
        { id: 'b', text: 'P⁻¹ = Pᵀ với mọi ma trận A chữ nhật', correct: false },
        { id: 'c', text: 'P² = I và det(P) = 1 với mọi A', correct: false },
        { id: 'd', text: 'I − P là ma trận chiếu lên N(A)', correct: false }
      ],
      hint: 'Kiểm tra P² = A(AᵀA)⁻¹(AᵀA)(AᵀA)⁻¹Aᵀ và nhớ (I − P)b = b − p = e ∈ C(A)⊥ = N(Aᵀ).',
      solutionHTML:
        'Ma trận chiếu trực giao luôn thỏa <strong>P² = P</strong> (lũy đẳng) và <strong>Pᵀ = P</strong> (đối xứng). Vì e = (I − P)b trực giao với C(A) nên e ∈ C(A)⊥ = N(Aᵀ), suy ra I − P là ma trận chiếu lên N(Aᵀ).'
    },

    /* ===================== BÀI 10 (4 câu) ===================== */
    {
      id: 'q10-1',
      lessonId: 10,
      type: 'mcq',
      title: 'Nhận diện tính xác định dấu qua dạng toàn phương (Ví dụ 1, Bài 10)',
      questionHTML:
        'Xét ma trận A = ' + M([[1, 2], [4, 10]]) + ' với dạng toàn phương xᵀAx = x₁² + 6x₁x₂ + 10x₂². Ma trận A thuộc loại nào?',
      options: [
        { id: 'a', text: 'Xác định dương', correct: true },
        { id: 'b', text: 'Bán xác định dương (nhưng không xác định dương)', correct: false },
        { id: 'c', text: 'Không xác định dấu vì A không đối xứng', correct: false },
        { id: 'd', text: 'Xác định âm', correct: false }
      ],
      hint: 'Tách bình phương: x₁² + 6x₁x₂ + 10x₂² = (x₁ + 3x₂)² + x₂².',
      solutionHTML:
        'Ta có xᵀAx = (x₁ + 3x₂)² + x₂² &gt; 0 với mọi (x₁, x₂) ≠ (0, 0). Do đó theo đúng định nghĩa ở Bài 10, A là ma trận <strong>xác định dương</strong> (lưu ý định nghĩa xᵀAx &gt; 0 không yêu cầu A phải đối xứng; phần đối xứng tương ứng là [[1, 3], [3, 10]]).'
    },
    {
      id: 'q10-2',
      lessonId: 10,
      type: 'numeric',
      title: 'Kiểm tra tiêu chuẩn định thức con chính',
      questionHTML:
        'Cho ma trận đối xứng A = ' + M([[2, 1], [1, 3]]) + '. Tính định thức con chính cấp 2 (tức <strong>Δ₂ = det(A)</strong>):',
      answer: 5,
      tolerance: 1e-3,
      unitHint: 'Nhập một số nguyên',
      hint: 'Với ma trận 2×2 [[a, b], [c, d]], định thức là ad − bc.',
      solutionHTML:
        'Định thức con chính cấp 1 là Δ₁ = 2 &gt; 0; định thức con chính cấp 2 là Δ₂ = 2·3 − 1·1 = <strong>5</strong> &gt; 0. Vì cả hai đều dương nên A đối xứng xác định dương.'
    },
    {
      id: 'q10-3',
      lessonId: 10,
      type: 'numeric',
      title: 'Tính 3 chuẩn vector cơ bản',
      questionHTML:
        'Cho vector <strong>x = (3, −4, 0) ∈ ℝ³</strong>. Tính tổng của ba chuẩn <strong>||x||₁ + ||x||₂ + ||x||∞</strong>:',
      answer: 16,
      tolerance: 1e-3,
      unitHint: 'Nhập một số nguyên',
      hint: '||x||₁ = |3| + |−4| + |0|; ||x||₂ = √(3² + (−4)² + 0²); ||x||∞ = max{|3|, |−4|, |0|}.',
      solutionHTML:
        '||x||₁ = 3 + 4 + 0 = 7; ||x||₂ = √(9 + 16) = 5; ||x||∞ = max{3, 4, 0} = 4. Tổng ba chuẩn bằng 7 + 5 + 4 = <strong>16</strong>. (Kiểm tra dây bất đẳng thức: 4 ≤ 5 ≤ 7.)'
    },
    {
      id: 'q10-4',
      lessonId: 10,
      type: 'numeric',
      title: 'Tính chuẩn hàng ||A||∞ của ma trận',
      questionHTML:
        'Cho ma trận A = ' + M([[1, -2], [3, 4]]) + '. Tính chuẩn hàng <strong>||A||∞ = maxᵢ ∑ⱼ |aᵢⱼ|</strong>:',
      answer: 7,
      tolerance: 1e-3,
      unitHint: 'Nhập một số nguyên',
      hint: 'Tính tổng trị tuyệt đối từng HÀNG rồi lấy giá trị lớn nhất (đừng nhầm sang tổng từng cột của ||A||₁).',
      solutionHTML:
        'Tổng trị tuyệt đối hàng 1: |1| + |−2| = 3. Tổng trị tuyệt đối hàng 2: |3| + |4| = 7. Do đó ||A||∞ = max{3, 7} = <strong>7</strong>. (Còn chuẩn cột ||A||₁ = max{1+3, 2+4} = 6.)'
    },

    /* ===================== BÀI 11 (4 câu) ===================== */
    {
      id: 'q11-1',
      lessonId: 11,
      type: 'mcq',
      title: 'Bất biến của hai ma trận đồng dạng',
      questionHTML:
        'Cho hai ma trận vuông A và B đồng dạng (B = M⁻¹AM). Đại lượng nào sau đây <strong>KHÔNG nhất thiết</strong> giống nhau giữa A và B?',
      options: [
        { id: 'a', text: 'Các vector riêng của A và B', correct: true },
        { id: 'b', text: 'Các giá trị riêng và dạng Jordan', correct: false },
        { id: 'c', text: 'Định thức det(A) và vết tr(A)', correct: false },
        { id: 'd', text: 'Hạng r(A) và số vector riêng độc lập tuyến tính', correct: false }
      ],
      hint: 'Xem Slide 17 của Bài 11: nếu v là vector riêng của A thì vector riêng tương ứng của B là gì?',
      solutionHTML:
        'Hai ma trận đồng dạng có cùng giá trị riêng, vết, định thức, hạng, số vector riêng đltt và dạng Jordan. Tuy nhiên <strong>vector riêng thay đổi theo M⁻¹</strong>: nếu v là vector riêng của A thì M⁻¹v mới là vector riêng của B.'
    },
    {
      id: 'q11-2',
      lessonId: 11,
      type: 'numeric',
      title: 'Xác định số khối Jordan (Slide 25, Bài 11)',
      questionHTML:
        'Ma trận vuông A cấp 4 có duy nhất một giá trị riêng λ = 2 (bội đại số k = 4) và tính được <strong>dim N(A − 2I) = 3</strong>. Hỏi dạng Jordan của A có bao nhiêu khối Jordan?',
      answer: 3,
      tolerance: 1e-3,
      unitHint: 'Nhập một số nguyên dương',
      hint: 'Số khối Jordan ứng với giá trị riêng λᵢ bằng đúng số chiều không gian riêng dim N(A − λᵢI).',
      solutionHTML:
        'Theo Slide 25 Bài 11, số khối Jordan ứng với λ = 2 đúng bằng dim N(A − 2I) = <strong>3</strong>. Giải hệ x₁ + x₂ = 3 và x₁ + 2x₂ = 4 suy ra x₂ = 1, x₁ = 2 (gồm hai khối 1×1 và một khối 2×2).'
    },
    {
      id: 'q11-3',
      lessonId: 11,
      type: 'numeric',
      title: 'Tính giá trị suy biến từ AᵀA (Ví dụ 1, Bài 11)',
      questionHTML:
        'Cho ma trận A cỡ 2 × 3 biết rằng AᵀA có các giá trị riêng là <strong>λ₁ = 900, λ₂ = 225, λ₃ = 0</strong>. Tính tổng hai giá trị suy biến dương <strong>σ₁ + σ₂</strong>:',
      answer: 45,
      tolerance: 1e-3,
      unitHint: 'Nhập một số nguyên dương',
      hint: 'Mỗi giá trị suy biến là căn bậc hai không âm của giá trị riêng của AᵀA: σᵢ = √λᵢ.',
      solutionHTML:
        'Ta có σ₁ = √900 = 30 và σ₂ = √225 = 15 (còn λ₃ = 0 ứng với chiều thừa vì cỡ Σ là 2×3). Vậy σ₁ + σ₂ = 30 + 15 = <strong>45</strong>.'
    },
    {
      id: 'q11-4',
      lessonId: 11,
      type: 'mcq',
      title: 'Cơ sở trực chuẩn của 4 không gian con từ SVD',
      questionHTML:
        'Cho A cỡ m × n có hạng r và phân tích SVD A = UΣVᵀ. Khẳng định nào sau đây <strong>ĐÚNG</strong>?',
      options: [
        { id: 'a', text: 'r cột đầu của U là cơ sở trực chuẩn của C(A), còn n − r cột cuối của V là cơ sở trực chuẩn của N(A)', correct: true },
        { id: 'b', text: 'r cột đầu của V là cơ sở trực chuẩn của C(A), còn m − r cột cuối của U là cơ sở trực chuẩn của N(A)', correct: false },
        { id: 'c', text: 'n − r cột cuối của U là cơ sở trực chuẩn của C(Aᵀ)', correct: false },
        { id: 'd', text: 'SVD chỉ tồn tại khi A là ma trận vuông đối xứng', correct: false }
      ],
      hint: 'U có các cột nằm trong ℝᵐ (chứa C(A) và N(Aᵀ)), còn V có các cột nằm trong ℝⁿ (chứa C(Aᵀ) và N(A)).',
      solutionHTML:
        'Theo Slide 30 Bài 11: r cột đầu của U sinh trực chuẩn C(A) ⊂ ℝᵐ, m − r cột cuối của U sinh N(Aᵀ); r cột đầu của V sinh trực chuẩn C(Aᵀ) ⊂ ℝⁿ, và n − r cột cuối của V sinh N(A).'
    },

    /* ===================== BÀI 13 (4 câu) ===================== */
    {
      id: 'q13-1',
      lessonId: 13,
      type: 'mcq',
      title: 'Chéo hóa ma trận chữ nhật từ SVD',
      questionHTML:
        'Từ phân tích SVD A = UΣVᵀ (với U, V là hai ma trận trực giao), đẳng thức chéo hóa ma trận A được viết đúng là gì?',
      options: [
        { id: 'a', text: 'U⁻¹ A V = Σ (tương đương Uᵀ A V = Σ)', correct: true },
        { id: 'b', text: 'V⁻¹ A U = Σ', correct: false },
        { id: 'c', text: 'U A V⁻¹ = Σ', correct: false },
        { id: 'd', text: 'U⁻¹ A U = Σ', correct: false }
      ],
      hint: 'Nhân trái A = UΣVᵀ với U⁻¹ = Uᵀ và nhân phải với V.',
      solutionHTML:
        'Từ A = UΣVᵀ, nhân trái với U⁻¹ và nhân phải với V (nhớ VᵀV = I) ta được <strong>U⁻¹AV = Σ</strong> (hay UᵀAV = Σ).'
    },
    {
      id: 'q13-2',
      lessonId: 13,
      type: 'mcq',
      title: '4 điều kiện Moore–Penrose của A⁺',
      questionHTML:
        'Khẳng định nào sau đây <strong>KHÔNG</strong> phải là một trong 4 điều kiện định nghĩa ma trận giả nghịch đảo Moore–Penrose A⁺ cho mọi ma trận A<sub>m×n</sub>?',
      options: [
        { id: 'a', text: 'AA⁺ = Iₘ và A⁺A = Iₙ', correct: true },
        { id: 'b', text: 'AA⁺A = A và A⁺AA⁺ = A⁺', correct: false },
        { id: 'c', text: '(AA⁺)ᴴ = AA⁺', correct: false },
        { id: 'd', text: '(A⁺A)ᴴ = A⁺A', correct: false }
      ],
      hint: 'Nếu A không vuông hoặc suy biến, liệu AA⁺ có luôn bằng ma trận đơn vị không?',
      solutionHTML:
        '4 tiên đề Moore–Penrose gồm AA⁺A = A, A⁺AA⁺ = A⁺, (AA⁺)ᴴ = AA⁺ và (A⁺A)ᴴ = A⁺A. Đẳng thức AA⁺ = Iₘ và A⁺A = Iₙ chỉ đúng khi A vuông khả nghịch (nói chung AA⁺ chỉ là ma trận chiếu lên C(A)).'
    },
    {
      id: 'q13-3',
      lessonId: 13,
      type: 'numeric',
      title: 'Tính giả nghịch đảo của ma trận hạng 1 (Ví dụ 2, Bài 13)',
      questionHTML:
        'Cho A = ' + M([[1, 2], [4, 8]]) + ' (hạng 1). Biết ma trận giả nghịch đảo có dạng A⁺ = (1/k) ' + M([[1, 4], [2, 8]]) + '. Tìm hằng số nguyên dương <strong>k</strong>:',
      answer: 85,
      tolerance: 1e-3,
      unitHint: 'Nhập một số nguyên dương',
      hint: 'Với ma trận hạng 1 dạng A = ũ ṽᵀ, giá trị suy biến thỏa σ₁² = ||A||_F² = 1² + 2² + 4² + 8².',
      solutionHTML:
        'Ta viết A = (1, 4)ᵀ(1, 2) với ||(1, 4)||² = 17 và ||(1, 2)||² = 5, nên σ₁ = √(17·5) = √85. Công thức hạng 1 cho A⁺ = (1/85) Aᵀ = (1/85) [[1, 4], [2, 8]], vậy <strong>k = 85</strong>.'
    },
    {
      id: 'q13-4',
      lessonId: 13,
      type: 'mcq',
      title: 'Công thức đặc biệt & Nghiệm bình phương tối thiểu bằng A⁺',
      questionHTML:
        'Cho A cỡ 2 × 3 có hạng r(A) = 2 (đủ hạng hàng). Công thức nào tính đúng A⁺ và nghiệm bình phương tối thiểu chuẩn nhỏ nhất của Ax = b?',
      options: [
        { id: 'a', text: 'A⁺ = Aᵀ(AAᵀ)⁻¹ và x⁺ = A⁺b', correct: true },
        { id: 'b', text: 'A⁺ = (AᵀA)⁻¹Aᵀ và x⁺ = A⁺b', correct: false },
        { id: 'c', text: 'A⁺ = A⁻¹ và x⁺ = A⁻¹b', correct: false },
        { id: 'd', text: 'A⁺ = Aᵀ với mọi ma trận 2 × 3 hạng 2', correct: false }
      ],
      hint: 'Khi m = 2 < n = 3 và r(A) = m, ma trận vuông cỡ 2×2 khả nghịch là AAᵀ hay AᵀA?',
      solutionHTML:
        'Vì r(A) = m = 2, ma trận AAᵀ cỡ 2×2 khả nghịch nên A có nghịch đảo phải <strong>A⁺ = Aᵀ(AAᵀ)⁻¹</strong> (cỡ 3×2), và nghiệm bình phương tối thiểu có chuẩn nhỏ nhất là <strong>x⁺ = A⁺b</strong>.'
    }
  ];

  const levels = ['Nhận biết', 'Thông hiểu', 'Vận dụng'];
  for (const q of QUIZZES) {
    const index = Number(q.id.split('-')[1]) - 1;
    q.level = levels[({9:[0,2,1,1],10:[0,1,2,2],11:[0,1,2,1],13:[0,1,2,1]})[q.lessonId][index]];
  }
  // Mỗi bộ có một câu khái niệm và hai phép tính. Vị trí đáp án được trộn ở trang luyện tập.
  function add(lessonId, ...rows) {
    rows.forEach(([title,questionHTML,value,hint,solutionHTML],i) => {
      const q = { id:'q'+lessonId+'-'+(i+1), lessonId, level:levels[i], title, questionHTML, hint, solutionHTML };
      if (Array.isArray(value)) {
        q.type='mcq';
        q.options=value.map((text,j)=>({id:'abcd'[j],text,correct:j===0}));
      } else {
        Object.assign(q,{type:'numeric',answer:value,tolerance:1e-6,unitHint:'Số hoặc phân số'});
      }
      QUIZZES.push(q);
    });
  }
  add(1,
    ['Kích thước tích ma trận','A có 2 hàng và 3 cột, B có 3 hàng và 4 cột. AB có kích thước nào?',['2 × 4','3 × 3','4 × 2','Không nhân được'],'So số cột của A với số hàng của B.','Hai kích thước trong đều bằng 3. Giữ 2 hàng của A và 4 cột của B.'],
    ['Tích vô hướng','Tính (2, −1, 3) · (1, 4, 2).',4,'Nhân các tọa độ cùng vị trí rồi cộng.','2·1 + (−1)·4 + 3·2 = 2 − 4 + 6 = 4.'],
    ['Chi phí theo ma trận','Mỗi hộp cần 2 bút, 3 vở. Giá lần lượt là 5 và 8 nghìn đồng. Dùng tích vô hướng để tính chi phí cho 4 hộp, theo nghìn đồng.',136,'Tính chi phí một hộp trước.','Một hộp có chi phí (2, 3) · (5, 8) = 34. Bốn hộp hết 4·34 = 136 nghìn đồng.']);
  add(2,
    ['Khả nghịch','Điều kiện nào tương đương với A vuông khả nghịch?',['Ax = 0 chỉ có nghiệm 0','A đối xứng','A có một hàng bằng 0','Mọi phần tử của A đều khác 0'],'Xét nghiệm của hệ thuần nhất.','A khả nghịch khi và chỉ khi các cột độc lập, tức N(A) = {0}.'],
    ['Khử ẩn','Cho x + y = 5 và 2x − y = 4. Tìm x.',3,'Cộng hai phương trình để khử y.','Cộng hai vế cho 3x = 9. Suy ra x = 3, y = 2.'],
    ['Giải hệ bằng ma trận nghịch đảo','A có hai hàng (2, 1), (1, 2). Nếu Ax = (7, 5)ᵀ, tìm tọa độ thứ hai của x.',1,'Dùng hàng thứ hai của A⁻¹.','det(A) = 3. Hàng thứ hai của A⁻¹ là (−1, 2)/3, nên x₂ = (−7 + 10)/3 = 1.']);
  add(3,
    ['Đổi hàng','Đổi chỗ hai hàng của A tạo ra B. det(B) bằng bao nhiêu?',['−det(A)','det(A)','2det(A)','0 trong mọi trường hợp'],'Xét tính phản đối xứng.','Một lần đổi hai hàng làm định thức đổi dấu.'],
    ['Định thức cấp hai','Tính định thức của ma trận có hai hàng (3, 2), (−1, 4).',14,'Dùng ad − bc.','3·4 − 2·(−1) = 12 + 2 = 14.'],
    ['Diện tích hình bình hành','Hai cạnh kề có vectơ (1, 3) và (4, 2). Tính diện tích hình bình hành.',10,'Diện tích là giá trị tuyệt đối của định thức.','Định thức bằng 1·2 − 4·3 = −10. Diện tích bằng |−10| = 10.']);
  add(4,
    ['Không gian cột','Cho A cỡ 3 × 5. Các vectơ của C(A) thuộc không gian nào?',['ℝ³','ℝ⁵','ℝ⁸','ℝ¹⁵'],'Đếm số thành phần của một cột.','Mỗi cột của A có 3 tọa độ, nên mọi tổ hợp tuyến tính của chúng thuộc ℝ³.'],
    ['Không gian nghiệm','A có hai hàng (1, 2), (2, 4). Nếu (x, 3)ᵀ thuộc N(A), tìm x.',-6,'Áp dụng điều kiện Av = 0.','Hàng đầu cho x + 6 = 0. Hàng sau là bội của hàng đầu nên x = −6 thỏa cả hai.'],
    ['Không gian vô hiệu trái','Một ma trận 6 × 4 có không gian cột sinh bởi đúng 3 cột độc lập. Tính số chiều N(Aᵀ).',3,'Áp dụng định lý hạng và số chiều hạt nhân cho Aᵀ.','Aᵀ có 6 cột, hạng 3. Do đó dim N(Aᵀ) = 6 − 3 = 3.']);
  add(5,
    ['Nhận biết hạng','Hạng của ma trận bằng đại lượng nào dưới đây?',['Số cột trụ','Tổng các phần tử đường chéo','Số hàng trong mọi trường hợp','Số ẩn tự do'],'Xét dạng bậc thang.','Mỗi cột trụ đóng góp một hướng độc lập. Số cột trụ bằng hạng.'],
    ['Ẩn tự do','Hệ tương thích có 7 ẩn và hạng ma trận hệ số bằng 4. Có bao nhiêu ẩn tự do?',3,'Tách ẩn trụ khỏi tổng số ẩn.','Có 4 ẩn trụ và 7 − 4 = 3 ẩn tự do.'],
    ['Điều kiện tương thích','Hệ x + 2y = 5 và 3x + 6y = t có vô số nghiệm khi t bằng bao nhiêu?',15,'Khử hàng thứ hai bằng ba lần hàng đầu.','Hàng hai trở thành 0 = t − 15. Khi t = 15, hệ còn một phương trình và hai ẩn.']);
  add(6,
    ['Cơ sở','Tập vectơ nào là một cơ sở của không gian V?',['Độc lập tuyến tính và sinh V','Chỉ cần sinh V','Chỉ cần độc lập tuyến tính','Chỉ cần tất cả khác 0'],'Cần cả khả năng biểu diễn và tính duy nhất.','Tính sinh cho phép biểu diễn mọi vectơ. Tính độc lập bảo đảm các hệ số là duy nhất.'],
    ['Số chiều không gian đa thức','Không gian các đa thức thực bậc không quá 3 có số chiều bằng bao nhiêu?',4,'Đừng quên đa thức hằng.','Một cơ sở là 1, x, x², x³. Có 4 phần tử.'],
    ['Tọa độ theo cơ sở','Trong cơ sở B = ((1, 1), (1, −1)), tìm tọa độ thứ hai của v = (7, 1).',3,'Đặt v = a(1, 1) + b(1, −1).','Từ a + b = 7 và a − b = 1, lấy hiệu được 2b = 6 nên b = 3.']);
  add(7,
    ['Điều kiện vectơ riêng','Với v khác 0, điều kiện để v là vectơ riêng của A ứng với λ là gì?',['Av = λv','Av = λ với λ vô hướng bất kỳ','Av = v với mọi λ','Aᵀv = 0 với mọi λ'],'Ảnh phải bằng một bội xác định của vectơ ban đầu.','Theo định nghĩa, Av = λv với v khác 0.'],
    ['Trị riêng của ma trận tam giác','A tam giác trên có đường chéo 2, −3, 5. Tính tổng các trị riêng kể cả bội.',4,'Đọc các phần tử trên đường chéo.','Các trị riêng là 2, −3 và 5. Tổng bằng 4.'],
    ['Lũy thừa ma trận','Biết Av = 2v và v = (3, 1)ᵀ. Tìm tọa độ đầu của A⁴v.',48,'Áp dụng hệ thức riêng bốn lần.','A⁴v = 2⁴v = 16v. Tọa độ đầu bằng 16·3 = 48.']);
  add(8,
    ['Trực giao','Với hai vectơ thực u và v, điều kiện trực giao là gì?',['uᵀv = 0','uᵀv = 1','u = v','Hai vectơ có cùng độ dài'],'Xét tích vô hướng chuẩn.','Hai vectơ trực giao khi tích vô hướng bằng 0.'],
    ['Chuẩn hóa vectơ','Chuẩn hóa vectơ (3, 4) theo chuẩn Euclid. Tọa độ đầu bằng bao nhiêu?',0.6,'Chia từng tọa độ cho độ dài vectơ.','Độ dài bằng √(9 + 16) = 5. Tọa độ đầu là 3/5.'],
    ['Trực giao hóa Gram–Schmidt','Cho u = (1, 1), v = (3, 1). Tìm tọa độ thứ hai của v sau khi trừ hình chiếu lên u, trước khi chuẩn hóa.',-1,'Hệ số chiếu là (v·u)/(u·u).','Hệ số bằng 4/2 = 2. Phần trực giao v − 2u = (1, −1).']);
  add(12,
    ['Ánh xạ tuyến tính','Ánh xạ nào từ ℝ² đến ℝ là tuyến tính?',['T(x, y) = 2x − y','T(x, y) = xy','T(x, y) = x + 1','T(x, y) = |x|'],'Kiểm tra tính cộng và tính thuần nhất.','2x − y là tổ hợp tuyến tính của hai tọa độ và thỏa cả hai tính chất.'],
    ['Ma trận biểu diễn','Nếu T(e₁) = (1, 3) và T(e₂) = (2, 4), tìm tọa độ đầu của T(2, −1) với T tuyến tính.',0,'Viết (2, −1) = 2e₁ − e₂.','T(2, −1) = 2(1, 3) − (2, 4) = (0, 2).'],
    ['Chuyển cơ sở','Cho B = ((1, 0), (1, 1)) và C = ((1, 1), (1, −1)). Nếu [v]ᴮ = (4, 2)ᵀ, tìm tọa độ thứ nhất của v theo C.',4,'Đổi về cơ sở chuẩn rồi giải theo hai vectơ của C.','v = 4(1, 0) + 2(1, 1) = (6, 2). Từ a + b = 6 và a − b = 2 suy ra a = 4.']);


  // Giữ nguyên số thứ tự cũ. Mỗi bài có hai câu ở mỗi mức.
  const extra = {
    1: [
      [0,"Cấp ma trận","Ma trận 3 hàng, 5 cột có bao nhiêu phần tử?",15,"Đếm theo hàng.","Mỗi hàng có 5 ô, nên có 3 × 5 = 15 ô."],
      [1,"Phần tử tích","Hàng thứ nhất của A là (2, −3), cột thứ hai của B là (4, 5). Tìm (AB)₁₂.",-7,"Nhân hàng với cột.","2 × 4 + (−3) × 5 = 8 − 15 = −7."],
      [2,"Chi phí","Hai kho có lượng hàng (3, 2) và (1, 5). Đơn giá hai loại lần lượt là 4 và 6. Tổng giá trị cả hai kho là bao nhiêu?",58,"Cộng hai véc tơ rồi nhân với giá.","Tổng lượng là (4, 7). Giá trị là 4 × 4 + 7 × 6 = 58."]
    ],
    2: [
      [0,"Nghịch đảo đường chéo","Tìm phần tử (2,2) của nghịch đảo diag(2, 8).",0.125,"Lấy nghịch đảo từng số trên đường chéo.","8x = 1 nên x = 1/8."],
      [1,"Hệ tam giác","Cho 2x + 3y = 11 và 4y = 12. Tìm x.",1,"Thế ngược từ phương trình sau.","y = 3, nên x = (11 − 9)/2 = 1."],
      [2,"Giải ngược","Phép biến đổi (x, y) ↦ (x + 2y, 3x + y) cho ảnh (8, 9). Tìm y.",3,"Khử x bằng cách nhân phương trình đầu với 3.","Lấy 3 × 8 − 9 = 5y, suy ra y = 3."]
    ],
    3: [
      [0,"Ma trận tam giác","Ma trận tam giác trên có đường chéo 3, −2, 4. Tính định thức.",-24,"Dùng các phần tử trên đường chéo.","Tích 3 × (−2) × 4 = −24."],
      [1,"Đổi hàng","Ma trận có định thức −5. Đổi chỗ hai hàng rồi nhân một hàng với 3. Định thức mới bằng bao nhiêu?",15,"Mỗi lần hoán vị hai hàng đổi dấu.","Sau hoán vị được 5, nhân hàng với 3 được 15."],
      [2,"Biến đổi diện tích","Hình tam giác diện tích 6 qua ánh xạ có ma trận [[2,1],[1,3]]. Diện tích ảnh là bao nhiêu?",30,"Diện tích nhân với trị tuyệt đối của định thức.","Định thức là 2 × 3 − 1 = 5. Diện tích ảnh là 6 × 5 = 30."]
    ],
    4: [
      [0,"Không gian cột","Mỗi cột của ma trận 7 × 4 có bao nhiêu tọa độ?",7,"Xét số hàng.","Một tọa độ ứng với mỗi hàng nên có 7."],
      [1,"Số chiều của bao tuyến tính","Tính số chiều của span{(1,2), (2,4), (−1,−2)}.",1,"So sánh các véc tơ với véc tơ đầu.","Hai véc tơ sau bằng 2 và −1 lần véc tơ đầu khác 0. Số chiều là 1."],
      [2,"Tổ hợp tuyến tính","Có (5,7) = a(1,1) + b(1,2). Hãy tìm a.",3,"Lập phương trình theo từng tọa độ.","a + b = 5, a + 2b = 7. Trừ hai vế được b = 2 nên a = 3."]
    ],
    5: [
      [0,"Hạng","Dạng bậc thang có 3 hàng khác 0 và 2 hàng 0. Tìm hạng.",3,"Đếm hàng chứa phần tử dẫn đầu.","Mỗi hàng khác 0 có một trụ nên hạng bằng 3."],
      [1,"Biến tự do","Hệ thuần nhất có 9 ẩn và 4 cột trụ. Có bao nhiêu biến tự do?",5,"Tách ẩn trụ và ẩn tự do.","Có 4 ẩn trụ nên còn 9 − 4 = 5 ẩn."],
      [2,"Phương trình phụ thuộc","Hệ x + y + z = 5, 2x + 2y + 2z = 10, x − z = 1 có bao nhiêu tham số tự do?",1,"Tìm phương trình thừa.","Phương trình hai gấp đôi phương trình đầu. Hai phương trình độc lập cho 3 ẩn nên còn 1 tham số."]
    ],
    6: [
      [0,"Cơ sở","Một cơ sở của không gian đa thức bậc không quá 4 có bao nhiêu phần tử?",5,"Kể cả đa thức hằng.","Cơ sở chuẩn gồm 1, x, x², x³, x⁴ nên có 5 phần tử."],
      [1,"Tọa độ mới","Trong cơ sở ((1,0),(1,1)), tọa độ thứ nhất của (7,3) là bao nhiêu?",4,"Viết (a+b,b) = (7,3).","b = 3 nên a = 7 − 3 = 4."],
      [2,"Bổ sung cơ sở","Trong R⁸ có 3 véc tơ độc lập và một véc tơ bằng tổng của chúng. Sau khi bỏ véc tơ phụ thuộc, cần thêm ít nhất bao nhiêu véc tơ để có cơ sở?",5,"Số phần tử cơ sở bằng số chiều.","Hạng hệ là 3. Bổ sung 8 − 3 = 5 véc tơ độc lập với hệ trước đó."]
    ],
    7: [
      [0,"Trị riêng lớn nhất","Trị riêng lớn nhất của diag(−4, 2, 3) là bao nhiêu?",3,"Đọc đường chéo, so sánh theo giá trị.","Ba trị riêng là −4, 2, 3 nên lớn nhất là 3."],
      [1,"Vết","Ma trận 2 × 2 có vết 8 và một trị riêng 3. Tìm trị riêng còn lại.",5,"Vết là tổng các trị riêng kể cả bội.","λ + 3 = 8 nên λ = 5."],
      [2,"Lặp ánh xạ","Cho Av = −2v và v có tọa độ đầu bằng 3. Tìm tọa độ đầu của A³v.",-24,"Mỗi lần nhân A lại nhân hệ số riêng.","A³v = (−2)³v. Tọa độ đầu là −8 × 3 = −24."]
    ],
    8: [
      [0,"Trực giao","Tích vô hướng của hai véc tơ trực giao bằng bao nhiêu?",0,"Dùng định nghĩa trực giao.","Theo định nghĩa, u vuông góc v khi u · v = 0."],
      [1,"Chuẩn hóa","Tọa độ thứ hai của véc tơ đơn vị cùng hướng (5,12) là bao nhiêu?",0.9230769230769231,"Chia cho độ dài.","Độ dài là √(25 + 144) = 13. Tọa độ cần tìm là 12/13."],
      [2,"Gram–Schmidt","Trừ khỏi (4,2) hình chiếu lên (1,1). Tìm tọa độ đầu của phần dư.",1,"Tính hệ số chiếu.","Hệ số là (4 + 2)/2 = 3. Phần dư (1,−1) có tọa độ đầu 1."]
    ],
    9: [
      [0,"Chiếu lên trục","Hình chiếu vuông góc của (−2,7) lên trục hoành có tung độ bao nhiêu?",0,"Điểm chiếu nằm trên trục hoành.","Điểm chiếu là (−2,0) nên tung độ là 0."],
      [2,"Khớp hằng số","Tìm c làm nhỏ nhất (2−c)² + (4−c)² + (9−c)².",5,"Chiếu lên véc tơ toàn số 1.","Phương trình chuẩn là 3c = 2 + 4 + 9 nên c = 5."]
    ],
    10: [
      [0,"Ma trận đối xứng","Nếu A đối xứng và a₁₃ = −6 thì a₃₁ bằng bao nhiêu?",-6,"So sánh hai vị trí đối xứng.","A bằng chuyển vị nên a₃₁ = a₁₃ = −6."],
      [1,"Dạng toàn phương","Với A = diag(2,3) và x = (2,−1), tính xᵀAx.",11,"Cộng bình phương có trọng số.","Ax = (4,−3), nên xᵀAx = 8 + 3 = 11."]
    ],
    11: [
      [0,"Giá trị kỳ dị","Giá trị kỳ dị lớn nhất của diag(−7,3) là bao nhiêu?",7,"Lấy căn trị riêng của AᵀA.","AᵀA có đường chéo 49 và 9. Căn lớn nhất là 7."],
      [2,"Xấp xỉ hạng một","Ma trận có đúng ba giá trị kỳ dị 9, 4, 3. Sai số Frobenius nhỏ nhất khi giữ hạng 1 là bao nhiêu?",5,"Dùng các giá trị kỳ dị bị bỏ.","Giữ 9, bỏ 4 và 3. Sai số là √(4² + 3²) = 5."]
    ],
    12: [
      [0,"Ánh xạ tuyến tính","Tuyến tính T biến véc tơ 0 thành véc tơ có chuẩn bằng bao nhiêu?",0,"Dùng T(0v).","T(0v) = 0T(v) = 0 nên chuẩn bằng 0."],
      [1,"Ảnh của cơ sở","Nếu T(e₁) = (2,3), T(e₂) = (1,−1), tìm tọa độ thứ hai của T(2,4).",2,"Tách theo cơ sở chuẩn.","T(2,4) = 2T(e₁) + 4T(e₂). Tọa độ thứ hai là 6 − 4 = 2."],
      [2,"Ghép ánh xạ","Co giãn (x,y) ↦ (2x,3y) rồi trượt (u,v) ↦ (u+v,v). Hoành độ ảnh của (−1,4) là bao nhiêu?",10,"Áp dụng theo đúng thứ tự.","Co giãn được (−2,12), sau trượt được (10,12)."]
    ],
    13: [
      [0,"Giả nghịch đảo","Phần tử (2,2) của giả nghịch đảo diag(4,0) bằng bao nhiêu?",0,"Giá trị kỳ dị bằng 0 được giữ nguyên.","A⁺ = diag(1/4,0) nên kết quả là 0."],
      [2,"Nghiệm chuẩn nhỏ nhất","Trong các nghiệm x + y = 12, tìm x khi x² + y² nhỏ nhất.",6,"Biểu diễn y theo x rồi hoàn thành bình phương.","x² + (12−x)² = 2(x−6)² + 72 đạt cực tiểu tại x = 6."]
    ],
  };
  for (const [key, rows] of Object.entries(extra)) {
    const lessonId=Number(key);
    rows.forEach(([level,title,questionHTML,answer,hint,solutionHTML],i)=>{
      const number=7-rows.length+i;
      const id='q'+lessonId+'-'+number;
      QUIZZES.push({id, lessonId, level:levels[level], type:'numeric', title, questionHTML,
        answer, hint, solutionHTML, tolerance:0.0005, unitHint:'Số hoặc phân số', supplemental:true});
    });
  }
  global.MATHHELP_QUIZZES = QUIZZES.sort((a,b) => a.lessonId - b.lessonId);
})(window);
