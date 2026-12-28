/* ==========================================================================
   MathHelp — Đại số tuyến tính (13 bài, id 1–13)
   Soạn từ bộ bài giảng Bài 1–13. Ba môn còn lại ở data-lessons-xstk.js, -gt1.js, -gt2.js.
   Deep interactive coverage for Bài 9, 10, 11, 13 with verified math notes.
   ========================================================================== */
(function (global) {
  'use strict';

  const MR = global.MathRender;
  const M = (rows, opts) => MR.matrixHTML(rows, opts);
  const V = (arr, opts) => MR.vecHTML(arr, opts);
  const F = (num, den) => MR.fracHTML(num, den);
  const SYS = (lines) => MR.systemHTML(lines);
  const H = global.MathHelpLessonKit.html; // cú pháp viết gọn, xem đầu tệp lesson-kit.js

  const LESSONS = [
    /* ============================ BÀI 1 ============================ */
    {
      id: 1,
      code: 'Bài 1',
      title: 'Véc tơ và Ma trận',
      shortTitle: 'Véc tơ – Ma trận',
      isCore: false,
      group: 'Nền tảng (Bài 1–8, 12)',
      sourceNote: 'Tài liệu Bài 1 (29 slide)',
      summary: 'Biểu diễn tọa độ véc tơ, phép toán véc tơ, phân loại ma trận đặc biệt, phép nhân ma trận, tích Hadamard, chuyển vị/liên hợp và ma trận bậc thang.',
      keywords: ['véc tơ', 'ma trận', 'tích vô hướng', 'hadamard', 'chuyển vị', 'bậc thang', 'trụ'],
      objectives: [
        'Thực hiện thành thạo phép cộng, trừ, nhân vô hướng, tích vô hướng và tính độ dài véc tơ trong ℝⁿ.',
        'Nhận diện ma trận vuông, tam giác trên/dưới, đường chéo, đơn vị I, không O, đối xứng và hoán vị.',
        'Thực hiện phép nhân ma trận thông thường, phép nhân Hadamard (A ⊙ B), chuyển vị Aᵀ và chuyển vị liên hợp Aᴴ.',
        'Nhận biết ma trận bậc thang và xác định đúng các phần tử trụ.'
      ],
      plainHTML: H(`Véc tơ là một **danh sách số có thứ tự**; ma trận là một **bảng số**. Gần như mọi thứ trong môn học đều là thao tác trên hai loại đối tượng này.
        Hãy nhớ một quy tắc: khi nhân ma trận, ta lấy **hàng của ma trận trước** nhân với **cột của ma trận sau**.`),
      formulas: [
        'u·v = x₁y₁ + … + xₙyₙ    // Tích vô hướng',
        '|u| = √(x₁² + … + xₙ²)   // Độ dài véc tơ',
        'c_ij = hàng i(A) · cột j(B) // Phần tử của AB',
        '(AB)ᵀ = BᵀAᵀ              // Chuyển vị đảo thứ tự',
        'AB ≠ BA                  // Nói chung không giao hoán'
      ],
      sections: [
        {
          id: 'b1-vec',
          title: 'I. Véc tơ và các phép toán cơ bản',
          html: H(`Mỗi véc tơ trong ℝⁿ là một bộ n số, viết theo hàng (x₁, x₂, …, xₙ) hoặc theo cột. Với u = (x₁, …, xₙ), v = (y₁, …, yₙ):
            - **Cộng, trừ, nhân với số:** làm riêng ở từng vị trí.
            - **Tích vô hướng:** nhân từng cặp rồi cộng lại, kết quả là **một số**.
            - **Độ dài:** căn của tổng bình phương.
            = u · v = x₁y₁ + … + xₙyₙ,     |u| = √{x₁² + … + xₙ²}
            > u · v = 0 nghĩa là hai véc tơ vuông góc với nhau.`)
        },
        {
          id: 'b1-mat',
          title: 'II. Ma trận, phép nhân và chuyển vị',
          html: H(`Ma trận cỡ m × n có m hàng, n cột. Muốn nhân A với B thì **số cột của A phải bằng số hàng của B**:
            = A_{m×n} · B_{n×p} = C_{m×p},     c_{ij} = (hàng i của A) · (cột j của B)
            | Phép toán | Cách làm | Điều cần nhớ
            | Nhân thường AB | Hàng nhân cột | Nói chung AB ≠ BA
            | Nhân Hadamard A ⊙ B | Nhân từng ô cùng vị trí | Hai ma trận phải cùng cỡ
            | Chuyển vị Aᵀ | Đổi hàng thành cột | (AB)ᵀ = BᵀAᵀ, (Aᵀ)ᵀ = A
            | Chuyển vị liên hợp Aᴴ | Chuyển vị rồi lấy số phức liên hợp | Với ma trận thực thì Aᴴ = Aᵀ
            ! AB = O **không** suy ra A = O hoặc B = O. Ma trận khác với số ở điểm này.
            Với phép nhân Hadamard, A khả nghịch khi và chỉ khi mọi a_{ij} ≠ 0.`)
        },
        {
          id: 'b1-echelon',
          title: 'III. Ma trận bậc thang và phần tử trụ',
          html: H(`Ma trận **bậc thang** có các số khác 0 xếp thành hình cầu thang đi xuống từ trái sang phải. Nó phải thỏa hai điều kiện:
            - Dưới phần tử khác 0 đầu tiên của mỗi hàng đều là số 0.
            - Các hàng toàn số 0 (nếu có) nằm dưới cùng.
            Phần tử khác 0 đầu tiên của mỗi hàng gọi là **trụ (pivot)**. Đếm số trụ là cách tìm hạng của ma trận ở Bài 5.`)
        }
      ],
      examples: [
        {
          title: 'Ví dụ từ Bài 1: So sánh AB và BA',
          statementHTML:
            'Cho A = ' + M([[1, 0], [2, 4], [2, 1]]) + ' (cỡ 3×2) và B = ' + M([[3, 3, 0], [1, 2, 1]]) + ' (cỡ 2×3). Tính AB và BA.',
          stepsHTML: [
            'AB có cỡ 3×3: ' + M([[3, 3, 0], [10, 14, 4], [7, 8, 1]]) + '.',
            'BA có cỡ 2×2: ' + M([[9, 12], [7, 9]]) + '. Rõ ràng kích thước và kết quả khác nhau.'
          ]
        }
      ],
      mistakes: [
        'Nhầm phép nhân ma trận thông thường AB với nhân từng phần tử cùng vị trí (Hadamard A ⊙ B).',
        'Quên đảo thứ tự khi lấy chuyển vị của tích: (AB)ᵀ = BᵀAᵀ, không phải AᵀBᵀ.'
      ],
      quickCheck: {
        questionHTML: 'Cho ma trận A cỡ 3×2 và B cỡ 2×4. Kích thước của tích AB là bao nhiêu?',
        options: [
          { id: 'a', text: '3 × 4', correct: true },
          { id: 'b', text: '2 × 2', correct: false },
          { id: 'c', text: '4 × 3', correct: false },
          { id: 'd', text: 'Không nhân được', correct: false }
        ],
        hint: 'Số cột của ma trận đứng trước (A) phải bằng số hàng của ma trận đứng sau (B).',
        explanation: 'Vì A cỡ 3×2 và B cỡ 2×4 có chiều trong trùng nhau (= 2), tích AB xác định và có cỡ 3×4.'
      },
      relatedTools: [{ route: '#/tools/symmetric', label: 'Khám phá tính chất & chuẩn ma trận' }]
    },

    /* ============================ BÀI 2 ============================ */
    {
      id: 2,
      code: 'Bài 2',
      title: 'Hệ phương trình tuyến tính và Ma trận nghịch đảo',
      shortTitle: 'Hệ PTTT & Nghịch đảo',
      isCore: false,
      group: 'Nền tảng (Bài 1–8, 12)',
      sourceNote: 'Tài liệu Bài 2 (20 slide)',
      summary: 'Ba cách biểu diễn hệ Ax = b, biến trụ và biến tự do, phương pháp khử Gauss và thuật toán Gauss–Jordan tìm A⁻¹.',
      keywords: ['hệ phương trình', 'khử gauss', 'biến trụ', 'biến tự do', 'nghịch đảo', 'gauss-jordan'],
      objectives: [
        'Biểu diễn hệ tuyến tính theo dạng hàng, dạng cột và phương trình ma trận Ax = b cùng ma trận mở rộng [A|b].',
        'Phân biệt biến trụ, biến tự do và giải hệ bằng phương pháp khử Gauss.',
        'Tính ma trận nghịch đảo cấp 2 bằng công thức và cấp n bằng phương pháp Gauss–Jordan [A|I] → [I|A⁻¹].'
      ],
      plainHTML: H(`Giải hệ phương trình tuyến tính là **khử dần từng ẩn** cho đến khi chỉ còn việc thế ngược từ dưới lên. Phương pháp Gauss viết gọn việc đó bằng ma trận.
        **Ma trận nghịch đảo** A⁻¹ đóng vai trò như phép chia: Ax = b thì x = A⁻¹b.`),
      formulas: [
        'A·x = b                  // Hệ viết dạng ma trận',
        '[A | b] → bậc thang      // Khử Gauss',
        'A⁻¹ = 1/(ad−bc)·[[d,−b],[−c,a]] // Cấp 2',
        '[A | I] → [I | A⁻¹]      // Gauss–Jordan',
        '(AB)⁻¹ = B⁻¹A⁻¹          // Đảo thứ tự'
      ],
      sections: [
        {
          id: 'b2-gauss',
          title: 'I. Phương pháp khử Gauss',
          html: H(`Có ba phép biến đổi hàng **không làm thay đổi nghiệm**: đổi chỗ hai hàng; nhân một hàng với số khác 0; cộng vào một hàng bội của hàng khác.
            1. Viết ma trận mở rộng [A | b].
            2. Dùng ba phép trên đưa về dạng bậc thang.
            3. Có hàng dạng 0 = b với b ≠ 0 thì hệ **vô nghiệm**, dừng lại.
            4. Cột có trụ ứng với **biến trụ**, cột không có trụ ứng với **biến tự do**.
            5. Coi biến tự do là tham số, giải ngược từ dưới lên để tìm biến trụ.
            > Không có biến tự do thì nghiệm duy nhất. Có ít nhất một biến tự do thì có vô số nghiệm.`)
        },
        {
          id: 'b2-inv',
          title: 'II. Ma trận nghịch đảo và Gauss–Jordan',
          html: H(`Ma trận vuông A **khả nghịch** nếu có B sao cho AB = BA = I. Khi đó B = A⁻¹. Với ma trận cấp 2:
            = A = @m{a,b;c,d} khả nghịch ⇔ ad − bc ≠ 0,     A⁻¹ = #{1}{ad − bc} @m{d,−b;−c,a}
            > Cấp 2: đổi chỗ hai số trên đường chéo chính, đổi dấu hai số còn lại, chia cho định thức.
            Với cấp lớn hơn, dùng **Gauss–Jordan**: ghép [A | I], biến đổi hàng cho đến khi nửa trái thành I, nửa phải chính là A⁻¹.
            Tính chất: (AB)⁻¹ = B⁻¹A⁻¹ và (A⁻¹)ᵀ = (Aᵀ)⁻¹.`)
        }
      ],
      examples: [
        {
          title: 'Ví dụ từ Bài 2: Tìm nghịch đảo cấp 3 bằng Gauss–Jordan',
          statementHTML: 'Cho A = ' + M([[1, 1, 2], [1, 0, 1], [2, 1, 4]]) + '. Tìm A⁻¹.',
          stepsHTML: [
            'Lập [A|I], thực hiện H₂ → H₂ − H₁, H₃ → H₃ − 2H₁ rồi H₃ → H₃ − H₂ để tạo dạng tam giác trên.',
            'Khử ngược lên trên và đổi dấu hàng 2 (H₂ → −H₂) thu được A⁻¹ = ' + M([[1, 2, -1], [2, 0, -1], [-1, -1, 1]]) + '.'
          ]
        }
      ],
      mistakes: [
        'Nhầm thứ tự nhân khi giải phương trình ma trận XA = B (phải nhân phải với A⁻¹ thành X = BA⁻¹, không phải A⁻¹B).',
        'Áp dụng biến đổi cột lẫn lộn với biến đổi hàng trong Gauss–Jordan.'
      ],
      quickCheck: {
        questionHTML: 'Nếu A và B đều khả nghịch cùng cấp, nghiệm của phương trình AXB = C là gì?',
        options: [
          { id: 'a', text: 'X = A⁻¹CB⁻¹', correct: true },
          { id: 'b', text: 'X = B⁻¹CA⁻¹', correct: false },
          { id: 'c', text: 'X = CA⁻¹B⁻¹', correct: false },
          { id: 'd', text: 'X = A⁻¹B⁻¹C', correct: false }
        ],
        hint: 'Nhân bên trái hai vế với A⁻¹ và nhân bên phải hai vế với B⁻¹.',
        explanation: 'A⁻¹(AXB)B⁻¹ = A⁻¹CB⁻¹ ⇔ IXI = A⁻¹CB⁻¹ ⇔ X = A⁻¹CB⁻¹.'
      },
      relatedTools: [{ route: '#/tools/projection', label: 'Giải hệ & Phép chiếu trong Công cụ' }]
    },

    /* ============================ BÀI 3 ============================ */
    {
      id: 3,
      code: 'Bài 3',
      title: 'Định thức và Ứng dụng',
      shortTitle: 'Định thức',
      isCore: false,
      group: 'Nền tảng (Bài 1–8, 12)',
      sourceNote: 'Tài liệu Bài 3 (16 slide)',
      summary: 'Định thức cấp 2, cấp 3, khai triển Laplace, các tính chất theo hàng/cột, quy tắc Cramer và công thức nghịch đảo qua phần phụ đại số.',
      keywords: ['định thức', 'laplace', 'phần phụ đại số', 'cramer', 'khả nghịch'],
      objectives: [
        'Tính định thức bằng khai triển Laplace và biến đổi sơ cấp đưa về dạng tam giác.',
        'Vận dụng det(tA) = tⁿ det(A), det(AB) = det(A)·det(B), det(Aᵀ) = det(A), det(A⁻¹) = 1/det(A).',
        'Áp dụng quy tắc Cramer và công thức A⁻¹ = (1/det A)·Cᵀ khi det(A) ≠ 0.'
      ],
      plainHTML: H(`**Định thức** là một con số tính từ ma trận vuông. Nó cho biết phép biến đổi phóng to diện tích (thể tích) lên bao nhiêu lần.
        Điều dùng nhiều nhất: **định thức bằng 0 thì ma trận không khả nghịch**, vì mọi thứ đã bị ép dẹp.`),
      formulas: [
        'det = ad − bc             // Cấp 2',
        'det A = Σⱼ (−1)ⁱ⁺ʲ aᵢⱼ Mᵢⱼ // Khai triển Laplace',
        'det(AB) = det A · det B   // Tích',
        'xⱼ = det(Aⱼ)/det(A)       // Cramer',
        'A⁻¹ = (1/det A)·Cᵀ        // Phần phụ đại số'
      ],
      sections: [
        {
          id: 'b3-def',
          title: 'I. Khai triển Laplace và tính chất',
          html: H(`Cấp 2: @d{a,b;c,d} = ad − bc. Cấp cao hơn thì **khai triển theo một hàng hoặc một cột**:
            = det A = a_{i1}c_{i1} + … + a_{in}c_{in},     c_{ij} = (−1)^{i+j} det(M_{ij})
            M_{ij} là ma trận còn lại sau khi xóa hàng i, cột j; c_{ij} gọi là **phần phụ đại số**.
            > Chọn hàng hoặc cột có **nhiều số 0 nhất** để đỡ phải tính.
            | Thao tác | Định thức thay đổi thế nào
            | Đổi chỗ hai hàng | Đổi dấu
            | Nhân một hàng với t | Nhân với t
            | Cộng bội của hàng này vào hàng khác | Không đổi
            | Ma trận tam giác | Bằng tích đường chéo chính
            Với ma trận lớn, cách nhanh nhất là khử về dạng tam giác rồi nhân đường chéo. Điều quan trọng nhất: **A khả nghịch ⇔ det A ≠ 0**.`)
        },
        {
          id: 'b3-app',
          title: 'II. Quy tắc Cramer và công thức A⁻¹',
          html: H(`Hệ vuông Ax = b có det A ≠ 0 thì nghiệm duy nhất là:
            = x_j = #{det(B_j)}{det A}
            trong đó B_j là A sau khi **thay cột j bằng b**.
            Công thức nghịch đảo qua phần phụ đại số:
            = A⁻¹ = #{1}{det A} · Cᵀ
            ! C là ma trận các phần phụ đại số, và phải **chuyển vị** nó trước khi chia.`)
        }
      ],
      examples: [
        {
          title: 'Ví dụ từ Bài 3: Tính định thức cấp 4 bằng đưa về tam giác',
          statementHTML: 'Tính det(A) với A = ' + M([[1, 2, 3, 4], [-1, 0, 1, 2], [2, 1, 3, 4], [5, 2, 1, 7]]) + '.',
          stepsHTML: [
            'Dùng hàng 1 khử cột 1: H₂ → H₂ + H₁, H₃ → H₃ − 2H₁, H₄ → H₄ − 5H₁.',
            'Tiếp tục khử cột 2 và cột 3 thu được đường chéo chính (1, 2, 3, 23/3).',
            'Vậy det(A) = 1 · 2 · 3 · (23/3) = 46.'
          ]
        }
      ],
      mistakes: [
        'Quên lũy thừa cấp n trong công thức det(tA) = tⁿ det(A) (thường nhầm thành t·det A).',
        'Quên chuyển vị ma trận phần phụ đại số C thành Cᵀ trong A⁻¹ = (1/det A)Cᵀ.'
      ],
      quickCheck: {
        questionHTML: 'Cho ma trận vuông A cấp 3 có det(A) = 5. Giá trị của det(2A) bằng bao nhiêu?',
        options: [
          { id: 'a', text: '40', correct: true },
          { id: 'b', text: '10', correct: false },
          { id: 'c', text: '20', correct: false },
          { id: 'd', text: '125', correct: false }
        ],
        hint: 'Dùng tính chất det(tA) = tⁿ det(A) với n = 3.',
        explanation: 'det(2A) = 2³ · det(A) = 8 × 5 = 40.'
      },
      relatedTools: [{ route: '#/tools/symmetric', label: 'Kiểm tra định thức con chính trong Công cụ Bài 10' }]
    },

    /* ============================ BÀI 4 ============================ */
    {
      id: 4,
      code: 'Bài 4',
      title: 'Không gian véc tơ và Bốn không gian con của ma trận',
      shortTitle: 'Không gian véc tơ & 4 KGC',
      isCore: false,
      group: 'Nền tảng (Bài 1–8, 12)',
      sourceNote: 'Tài liệu Bài 4 (18 slide)',
      summary: '8 tiên đề không gian véc tơ, điều kiện không gian con, tập span và bốn không gian con cơ bản C(A), N(A), C(Aᵀ), N(Aᵀ).',
      keywords: ['không gian véc tơ', 'không gian con', 'span', 'không gian cột', 'không gian nghiệm', 'C(A)', 'N(A)'],
      objectives: [
        'Kiểm tra một tập con W ⊂ V có phải là không gian con (chứa 0, đóng với phép cộng và nhân vô hướng).',
        'Hiểu khái niệm không gian sinh span(v₁,…,vₙ).',
        'Phân biệt và mô tả bốn không gian con của Aₘₓₙ: C(A) ⊂ ℝᵐ, N(A) ⊂ ℝⁿ, C(Aᵀ) ⊂ ℝⁿ và N(Aᵀ) ⊂ ℝᵐ.'
      ],
      plainHTML: H(`**Không gian véc tơ** là một “thế giới khép kín”: cộng hai véc tơ hoặc nhân với số thì vẫn ở trong đó.
        Mỗi ma trận sinh ra **bốn không gian con**. Hiểu bốn không gian này là hiểu hệ Ax = b: vế phải nào có nghiệm và nghiệm nào bị “triệt tiêu”.`),
      formulas: [
        '0 ∈ W ; u+v ∈ W ; λu ∈ W // Điều kiện không gian con',
        'C(A) = {Ax}  ⊂ ℝᵐ        // Không gian cột',
        'N(A) = {x : Ax = 0} ⊂ ℝⁿ // Không gian nghiệm',
        'C(Aᵀ) ⊂ ℝⁿ               // Không gian hàng',
        'N(Aᵀ) ⊂ ℝᵐ               // Không gian nghiệm trái'
      ],
      sections: [
        {
          id: 'b4-subspace',
          title: 'I. Không gian con và tập sinh span',
          html: H(`Tập W ⊂ V là **không gian con** khi thỏa cả ba điều kiện:
            1. Véc tơ 0 thuộc W.
            2. u, v ∈ W thì u + v ∈ W.
            3. u ∈ W, λ ∈ ℝ thì λu ∈ W.
            Ví dụ trong ℝ²: đường thẳng **đi qua gốc O** là không gian con; đường thẳng không qua O thì không phải.
            **span(v₁, …, vₙ)** là tập mọi tổ hợp tuyến tính c₁v₁ + … + cₙvₙ. Nó luôn là một không gian con.
            > Kiểm tra nhanh: nếu W không chứa véc tơ 0 thì loại ngay.`)
        },
        {
          id: 'b4-four',
          title: 'II. Bốn không gian con của ma trận Aₘₓₙ',
          html: H(`| Không gian | Nằm trong | Nghĩa là gì
            | Không gian cột **C(A)** | ℝᵐ | Mọi véc tơ dạng Ax: những vế phải b làm hệ Ax = b có nghiệm
            | Không gian nghiệm **N(A)** | ℝⁿ | Mọi x thỏa Ax = 0
            | Không gian hàng **C(Aᵀ)** | ℝⁿ | Mọi tổ hợp của các hàng
            | Không gian nghiệm trái **N(Aᵀ)** | ℝᵐ | Mọi y thỏa Aᵀy = 0`)
        }
      ],
      examples: [
        {
          title: 'Ví dụ từ Bài 4: Mô tả N(B) và C(A)',
          statementHTML: 'Với A = ' + M([[1, 2], [3, 6]]) + ' và B = ' + M([[1, -2], [-2, 4]]) + ', mô tả C(A) và N(B).',
          stepsHTML: [
            'C(A) = {x₁(1,3)ᵀ + x₂(2,6)ᵀ} = {(x₁ + 2x₂)(1,3)ᵀ}: là đường thẳng qua gốc tọa độ trong ℝ² có vtcp (1, 3).',
            'Bx = 0 ⇔ x₁ − 2x₂ = 0 ⇒ N(B) = {x₂(2, 1)ᵀ | x₂ ∈ ℝ}: là đường thẳng có vtcp (2, 1).'
          ]
        }
      ],
      cautions: [
        {
          title: 'Lưu ý chuẩn hóa lỗi in ấn ở Slide 16 Bài 4',
          body: 'Trong ví dụ tìm N(C) với C cỡ 3×2, dòng phương trình thứ 3 trên slide ghi 3x₁ + 3x₃ = 0; vì x = (x₁, x₂)ᵀ ∈ ℝ², phương trình đúng là 3x₁ + 3x₂ = 0 (kết quả N(C) = span((1, −1)ᵀ) vẫn giữ nguyên).'
        }
      ],
      mistakes: [
        'Nhầm không gian chứa C(A) (nằm trong ℝᵐ, số thành phần bằng số hàng) với N(A) (nằm trong ℝⁿ, số thành phần bằng số cột).'
      ],
      quickCheck: {
        questionHTML: 'Cho ma trận A cỡ 3 × 5. Không gian nghiệm N(A) là không gian con của không gian nào?',
        options: [
          { id: 'a', text: 'ℝ⁵', correct: true },
          { id: 'b', text: 'ℝ³', correct: false },
          { id: 'c', text: 'ℝ⁸', correct: false },
          { id: 'd', text: 'ℝ²', correct: false }
        ],
        hint: 'Để tích Ax xác định với A cỡ 3×5, véc tơ x phải có bao nhiêu thành phần?',
        explanation: 'A cỡ 3×5 nhân với x ∈ ℝ⁵ cho kết quả trong ℝ³. Do đó N(A) ⊂ ℝ⁵ và C(A) ⊂ ℝ³.'
      },
      relatedTools: [{ route: '#/tools/svd', label: 'Xem 4 không gian con trực chuẩn qua SVD' }]
    },

    /* ============================ BÀI 5 ============================ */
    {
      id: 5,
      code: 'Bài 5',
      title: 'Hạng của ma trận và Nghiệm đầy đủ của hệ Ax = b',
      shortTitle: 'Hạng & Nghiệm đầy đủ',
      isCore: false,
      group: 'Nền tảng (Bài 1–8, 12)',
      sourceNote: 'Tài liệu Bài 5 (20 slide)',
      summary: 'Định nghĩa hạng r(A), định lý Kronecker–Capelli về số nghiệm, nghiệm đặc biệt của Ax = O và cấu trúc nghiệm đầy đủ x = xₚ + xₙ.',
      keywords: ['hạng ma trận', 'r(A)', 'nghiệm đặc biệt', 'nghiệm riêng', 'nghiệm đầy đủ', 'Ax=b'],
      objectives: [
        'Tính hạng r(A) qua số trụ của ma trận bậc thang U và vận dụng r(A) = r(Aᵀ) ≤ min{m, n}.',
        'Biện luận số nghiệm hệ Ax = b bằng so sánh r(A) và r(A|b).',
        'Tìm nghiệm riêng xₚ, các nghiệm đặc biệt s₁,…,sₖ và viết nghiệm đầy đủ x = xₚ + c₁s₁ + … + cₖsₖ.'
      ],
      plainHTML: H(`**Hạng** là số phương trình **thật sự khác nhau** trong hệ, sau khi bỏ những phương trình thừa.
        So sánh hạng với số ẩn sẽ biết ngay hệ vô nghiệm, có một nghiệm hay vô số nghiệm mà chưa cần giải.`),
      formulas: [
        'r(A) = số trụ             // Hạng của ma trận',
        'r(A) < r(A|b)             // Vô nghiệm',
        'r(A) = r(A|b) = n         // Nghiệm duy nhất',
        'r(A) = r(A|b) < n         // Vô số nghiệm',
        'x = xₚ + xₙ               // Nghiệm riêng + thuần nhất'
      ],
      sections: [
        {
          id: 'b5-rank',
          title: 'I. Hạng ma trận và điều kiện có nghiệm',
          html: H(`**Hạng r(A)** là số trụ của ma trận bậc thang thu được khi khử A. Với hệ Ax = b có n ẩn:
            | So sánh hạng | Kết luận
            | r(A) < r(A|b) | Vô nghiệm
            | r(A) = r(A|b) = n | Nghiệm duy nhất
            | r(A) = r(A|b) < n | Vô số nghiệm, có n − r biến tự do`)
        },
        {
          id: 'b5-sol',
          title: 'II. Nghiệm đặc biệt và cấu trúc nghiệm x = xₚ + xₙ',
          html: H(`Mọi nghiệm của Ax = b đều có dạng:
            = x = xₚ (một nghiệm riêng) + xₙ (nghiệm của Ax = 0)
            **Tìm xₙ:**
            1. Cho **một** biến tự do bằng 1, các biến tự do khác bằng 0, giải Ax = 0 để được một nghiệm đặc biệt.
            2. Lặp lại cho từng biến tự do, được s₁, …, sₖ với k = n − r.
            3. xₙ = c₁s₁ + … + cₖsₖ.
            **Tìm xₚ:** cho **mọi** biến tự do bằng 0 rồi giải Ax = b.`)
        }
      ],
      examples: [
        {
          title: 'Ví dụ từ Bài 5: Cấu trúc nghiệm tổng quát',
          statementHTML: 'Giải hệ ' + SYS(['x₁ + x₂ − 2x₃ + x₄ = 4', 'x₁ + 2x₂ + x₃ − 3x₄ = −3', '2x₁ + 3x₂ − x₃ − 2x₄ = 1']) + '.',
          stepsHTML: [
            'Khử Gauss thu được biến trụ x₁, x₂ và biến tự do x₃, x₄ (r(A) = r(A|b) = 2).',
            'Cho x₃ = x₄ = 0 ⇒ nghiệm riêng xₚ = (11, −7, 0, 0).',
            'Giải hệ thuần nhất Ax = O cho hai nghiệm đặc biệt s₁ = (5, −3, 1, 0) và s₂ = (−5, 4, 0, 1).',
            'Nghiệm tổng quát: x = xₚ + c₁s₁ + c₂s₂ (c₁, c₂ ∈ ℝ).'
          ]
        }
      ],
      mistakes: [
        'Quên rằng nghiệm đặc biệt s₁,…,sₖ phải giải từ hệ thuần nhất Ax = O (vế phải bằng 0), không phải Ax = b.'
      ],
      quickCheck: {
        questionHTML: 'Cho A cỡ 3 × 5 có r(A) = r(A|b) = 2. Hệ thuần nhất Ax = O có bao nhiêu nghiệm đặc biệt?',
        options: [
          { id: 'a', text: '3', correct: true },
          { id: 'b', text: '2', correct: false },
          { id: 'c', text: '1', correct: false },
          { id: 'd', text: '5', correct: false }
        ],
        hint: 'Số nghiệm đặc biệt bằng số biến tự do = n − r(A).',
        explanation: 'Số ẩn n = 5, số trụ r = 2 nên số biến tự do là 5 − 2 = 3, ứng với 3 nghiệm đặc biệt.'
      },
      relatedTools: [{ route: '#/tools/projection', label: 'Kiểm tra hạng & cột trụ trong Công cụ Bài 9' }]
    },

    /* ============================ BÀI 6 ============================ */
    {
      id: 6,
      code: 'Bài 6',
      title: 'Cơ sở và Số chiều của không gian véc tơ',
      shortTitle: 'Cơ sở – Số chiều',
      isCore: false,
      group: 'Nền tảng (Bài 1–8, 12)',
      sourceNote: 'Tài liệu Bài 6 (21 slide)',
      summary: 'Độc lập/phụ thuộc tuyến tính, tập sinh, định nghĩa cơ sở và số chiều, cùng cơ sở và số chiều của 4 không gian con cơ bản.',
      keywords: ['độc lập tuyến tính', 'phụ thuộc tuyến tính', 'cơ sở', 'số chiều', 'dim', 'bốn không gian con'],
      objectives: [
        'Kiểm tra hệ véc tơ độc lập hay phụ thuộc tuyến tính qua r(A) hoặc det(A).',
        'Tìm một cơ sở và số chiều dim W của không gian con cho dưới dạng span hoặc hệ phương trình thuần nhất.',
        'Xác định cơ sở và số chiều của cả 4 không gian con C(A), C(Aᵀ), N(A), N(Aᵀ).'
      ],
      plainHTML: H(`Một nhóm véc tơ **độc lập** khi không véc tơ nào thừa, tức là không ai viết được qua những người còn lại.
        **Cơ sở** là bộ véc tơ vừa đủ: đủ để tạo ra cả không gian, không thừa cái nào. Số véc tơ trong cơ sở là **số chiều**.`),
      formulas: [
        'Ax = 0 chỉ có x = 0       // Các cột độc lập',
        'r(A) = n                  // Cách kiểm tra nhanh',
        'dim C(A) = dim C(Aᵀ) = r  // Cột và hàng',
        'dim N(A) = n − r          // Không gian nghiệm',
        'dim N(Aᵀ) = m − r         // Nghiệm trái'
      ],
      sections: [
        {
          id: 'b6-li',
          title: 'I. Độc lập tuyến tính, cơ sở và số chiều',
          html: H(`Để kiểm tra v₁, …, vₙ trong ℝᵐ, xếp chúng thành **các cột** của ma trận A rồi khử:
            - r(A) = n: **độc lập** (hệ Ax = 0 chỉ có nghiệm x = 0).
            - r(A) < n: **phụ thuộc**.
            - n > m: chắc chắn phụ thuộc, khỏi cần tính.
            **Cơ sở** của V là tập thỏa đồng thời hai điều: sinh ra V và độc lập tuyến tính. Số véc tơ của một cơ sở là **số chiều** dim V, và mọi cơ sở của V đều có cùng số véc tơ.`)
        },
        {
          id: 'b6-fourdim',
          title: 'II. Cơ sở và số chiều 4 không gian con (hạng r)',
          html: H(`| Không gian | Số chiều | Lấy cơ sở ở đâu
            | C(A) | r | Các **cột trụ của ma trận A ban đầu**
            | C(Aᵀ) | r | Các **hàng khác 0 của dạng bậc thang**
            | N(A) | n − r | Các nghiệm đặc biệt của Ax = 0
            | N(Aᵀ) | m − r | Các nghiệm đặc biệt của Aᵀy = 0
            ! Với C(A), phải quay lại lấy cột của **A ban đầu**, không lấy cột của ma trận bậc thang.`)
        }
      ],
      examples: [
        {
          title: 'Ví dụ từ Bài 6: Bốn không gian con của A cỡ 3 × 4',
          statementHTML: 'Cho A = ' + M([[1, 2, 1, 0], [3, 1, -2, 5], [5, 5, 0, 5]]) + '. Tìm cơ sở và số chiều 4 không gian con.',
          stepsHTML: [
            'Khử Gauss đưa A về bậc thang có 2 trụ ở cột 1, cột 2 ⇒ r(A) = 2.',
            'Cơ sở C(A): {(1,3,5)ᵀ, (2,1,5)ᵀ}, dim C(A) = 2; Cơ sở C(Aᵀ): {(1,2,1,0), (3,1,−2,5)}, dim C(Aᵀ) = 2.',
            'Cơ sở N(A): {(1,−1,1,0)ᵀ, (−2,1,0,1)ᵀ}, dim N(A) = 2; Cơ sở N(Aᵀ): {(−2,−1,1)ᵀ}, dim N(Aᵀ) = 1.'
          ]
        }
      ],
      mistakes: [
        'Lấy các cột của ma trận bậc thang U làm cơ sở cho C(A) (sai! Biến đổi hàng làm thay đổi không gian cột; phải lấy các cột tương ứng từ ma trận A ban đầu).'
      ],
      quickCheck: {
        questionHTML: 'Cho A cỡ 4 × 6 có hạng r(A) = 3. Số chiều của N(A) và N(Aᵀ) lần lượt là bao nhiêu?',
        options: [
          { id: 'a', text: 'dim N(A) = 3 và dim N(Aᵀ) = 1', correct: true },
          { id: 'b', text: 'dim N(A) = 1 và dim N(Aᵀ) = 3', correct: false },
          { id: 'c', text: 'dim N(A) = 3 và dim N(Aᵀ) = 3', correct: false },
          { id: 'd', text: 'dim N(A) = 2 và dim N(Aᵀ) = 2', correct: false }
        ],
        hint: 'Áp dụng dim N(A) = n − r và dim N(Aᵀ) = m − r.',
        explanation: 'Với m = 4, n = 6, r = 3: dim N(A) = 6 − 3 = 3 và dim N(Aᵀ) = 4 − 3 = 1.'
      },
      relatedTools: [{ route: '#/tools/svd', label: 'Tìm cơ sở trực chuẩn 4 không gian con bằng SVD' }]
    },

    /* ============================ BÀI 7 ============================ */
    {
      id: 7,
      code: 'Bài 7',
      title: 'Giá trị riêng – Véc tơ riêng và Chéo hóa vuông',
      shortTitle: 'GTR – VTR & Chéo hóa',
      isCore: false,
      group: 'Nền tảng (Bài 1–8, 12)',
      sourceNote: 'Tài liệu Bài 7 (13 slide)',
      summary: 'Phương trình đặc trưng det(A − λI) = 0, liên hệ vết và định thức, điều kiện chéo hóa S⁻¹AS = Λ và tính lũy thừa Aᵏ.',
      keywords: ['giá trị riêng', 'véc tơ riêng', 'đa thức đặc trưng', 'chéo hóa', 'vết', 'trace'],
      objectives: [
        'Giải phương trình đặc trưng |A − λI| = 0 và tìm véc tơ riêng ứng với mỗi giá trị riêng.',
        'Sử dụng liên hệ tr(A) = ∑λᵢ và det(A) = ∏λᵢ để kiểm tra kết quả.',
        'Kiểm tra điều kiện chéo hóa S⁻¹AS = Λ và áp dụng tính lũy thừa Aᵏ = SΛᵏS⁻¹.'
      ],
      plainHTML: H(`Hầu hết véc tơ khi nhân với A sẽ đổi hướng. **Véc tơ riêng** là những véc tơ đặc biệt chỉ bị kéo dài hoặc co lại, giữ nguyên phương; tỷ lệ kéo dài là **giá trị riêng** λ.
        Nếu có đủ véc tơ riêng, ta **chéo hóa** được A và tính A¹⁰⁰ dễ như tính lũy thừa của từng con số.`),
      formulas: [
        'A·x = λ·x, x ≠ 0          // Định nghĩa',
        'det(A − λI) = 0           // Tìm giá trị riêng',
        'Σλᵢ = tr(A) ; Πλᵢ = det(A) // Kiểm tra kết quả',
        'S⁻¹AS = Λ                 // Chéo hóa',
        'Aᵏ = S Λᵏ S⁻¹             // Tính lũy thừa'
      ],
      sections: [
        {
          id: 'b7-eig',
          title: 'I. Giá trị riêng, véc tơ riêng và tính chất',
          html: H(`= Ax = λx với x ≠ 0   ⇔   det(A − λI) = 0
            1. Giải phương trình det(A − λI) = 0 để tìm các λ.
            2. Với mỗi λ, giải (A − λI)x = 0 để tìm véc tơ riêng.
            3. Kiểm tra lại: tổng các λ bằng **vết** tr(A), tích các λ bằng **định thức** det(A).
            Nếu A có giá trị riêng λ ứng với véc tơ riêng x thì, với **cùng véc tơ x**:
            - Aᵏ có giá trị riêng λᵏ.
            - aA + bI có giá trị riêng aλ + b.`)
        },
        {
          id: 'b7-diag',
          title: 'II. Chéo hóa S⁻¹AS = Λ và ứng dụng tính Aᵏ',
          html: H(`A cấp n chéo hóa được khi và chỉ khi có **đủ n véc tơ riêng độc lập tuyến tính**. Đặt S = [v₁ … vₙ] và Λ = diag(λ₁, …, λₙ), xếp theo đúng thứ tự tương ứng:
            = S⁻¹AS = Λ   ⇔   A = SΛS⁻¹   ⇒   Aᵏ = SΛᵏS⁻¹
            > n giá trị riêng **khác nhau** thì chắc chắn chéo hóa được. Có giá trị riêng trùng nhau thì phải kiểm tra số véc tơ riêng.`)
        }
      ],
      examples: [
        {
          title: 'Ví dụ từ Bài 7: Chéo hóa và tính Aⁿ',
          statementHTML: 'Cho A = ' + M([[1, -2], [1, 4]]) + '. Chéo hóa A và tính Aⁿ.',
          stepsHTML: [
            '|A − λI| = (1 − λ)(4 − λ) + 2 = λ² − 5λ + 6 = 0 ⇒ λ₁ = 2, λ₂ = 3.',
            'Véc tơ riêng: v₁ = (−2, 1)ᵀ ứng với λ₁ = 2; v₂ = (−1, 1)ᵀ ứng với λ₂ = 3.',
            'Lập S = ' + M([[-2, -1], [1, 1]]) + ', S⁻¹ = ' + M([[-1, -1], [1, 2]]) + ', Λ = ' + M([[2, 0], [0, 3]]) + ' ⇒ Aⁿ = SΛⁿS⁻¹.'
          ]
        }
      ],
      mistakes: [
        'Tưởng mọi ma trận vuông đều chéo hóa được (ví dụ A = [[1, 1], [0, 1]] có nghiệm kép λ = 1 nhưng chỉ có 1 véc tơ riêng đltt nên không chéo hóa được!).',
        'Xếp sai thứ tự cột trong S so với thứ tự giá trị riêng trên đường chéo Λ.'
      ],
      quickCheck: {
        questionHTML: 'Biết ma trận vuông A cấp 2 có hai giá trị riêng là λ₁ = 2 và λ₂ = −3. Khi đó tr(A) và det(A) bằng bao nhiêu?',
        options: [
          { id: 'a', text: 'tr(A) = −1 và det(A) = −6', correct: true },
          { id: 'b', text: 'tr(A) = 5 và det(A) = 6', correct: false },
          { id: 'c', text: 'tr(A) = −6 và det(A) = −1', correct: false },
          { id: 'd', text: 'Không đủ dữ kiện xác định', correct: false }
        ],
        hint: 'Tổng các giá trị riêng bằng vết tr(A), tích các giá trị riêng bằng định thức det(A).',
        explanation: 'tr(A) = 2 + (−3) = −1; det(A) = 2 × (−3) = −6.'
      },
      relatedTools: [{ route: '#/tools/symmetric', label: 'Tính giá trị riêng ma trận đối xứng' }]
    },

    /* ============================ BÀI 8 ============================ */
    {
      id: 8,
      code: 'Bài 8',
      title: 'Tính trực giao, Gram–Schmidt và Ma trận trực giao',
      shortTitle: 'Tính trực giao & Gram–Schmidt',
      isCore: false,
      group: 'Nền tảng (Bài 1–8, 12)',
      sourceNote: 'Tài liệu Bài 8 (11 slide)',
      summary: 'Không gian con trực giao, phần bù trực giao N(A) = C(Aᵀ)⊥, trực giao hóa Gram–Schmidt và tính chất ma trận trực giao QᵀQ = I.',
      keywords: ['trực giao', 'phần bù trực giao', 'gram-schmidt', 'trực chuẩn', 'ma trận trực giao'],
      objectives: [
        'Nắm định lý trực giao của 4 không gian con: N(A) = C(Aᵀ)⊥ và N(Aᵀ) = C(A)⊥.',
        'Thực hiện thuật toán trực giao hóa Gram–Schmidt để dựng cơ sở trực giao / trực chuẩn.',
        'Kiểm tra và áp dụng các tính chất của ma trận trực giao Q (Qᵀ = Q⁻¹, |Q| = ±1, bảo toàn tích vô hướng).'
      ],
      plainHTML: H(`**Trực giao** là cách nói tổng quát của “vuông góc”. Làm việc với các véc tơ vuông góc và dài 1 thì mọi phép tính đều nhẹ hẳn.
        **Gram–Schmidt** là quy trình “nắn” một bộ véc tơ bất kỳ thành bộ vuông góc: mỗi bước trừ đi phần bóng đổ lên các véc tơ đã có.`),
      formulas: [
        'u·v = 0                   // Hai véc tơ trực giao',
        'N(A) = C(Aᵀ)⊥             // Phần bù trực giao',
        'u₂ = v₂ − (v₂·u₁/u₁·u₁)u₁ // Bước Gram–Schmidt',
        'q = u/|u|                 // Đưa về độ dài 1',
        'QᵀQ = I ⇔ Q⁻¹ = Qᵀ        // Ma trận trực giao'
      ],
      sections: [
        {
          id: 'b8-orth',
          title: 'I. Phần bù trực giao của 4 không gian con',
          html: H(`Hai véc tơ trực giao khi u · v = 0. **Phần bù trực giao** W⊥ gồm mọi véc tơ vuông góc với **tất cả** véc tơ của W.
            = N(A) = C(Aᵀ)⊥     và     N(Aᵀ) = C(A)⊥
            Lý do rất đơn giản: Ax = 0 nghĩa là x vuông góc với **từng hàng** của A.`)
        },
        {
          id: 'b8-gs',
          title: 'II. Gram–Schmidt và Ma trận trực giao Q',
          html: H(`Từ hệ độc lập v₁, …, vₙ:
            1. u₁ = v₁.
            2. u₂ = v₂ − #{v₂ · u₁}{u₁ · u₁} u₁: trừ đi hình chiếu lên u₁.
            3. u₃ = v₃ trừ hình chiếu lên u₁ **và** trừ hình chiếu lên u₂. Tiếp tục như vậy.
            4. Chia mỗi uₖ cho độ dài của nó để được hệ **trực chuẩn**.
            **Ma trận trực giao** Q là ma trận vuông có các cột trực chuẩn:
            = QᵀQ = QQᵀ = I   ⇔   Qᵀ = Q⁻¹
            Khi đó det Q = ±1 và (Qu) · (Qv) = u · v: nhân với Q **giữ nguyên độ dài và góc**.`)
        }
      ],
      examples: [
        {
          title: 'Ví dụ từ Bài 8: Trực giao hóa Gram–Schmidt',
          statementHTML: 'Trực giao hóa v₁ = (1, −1, 0, 0), v₂ = (0, 1, −1, 0), v₃ = (0, 0, 1, −1).',
          stepsHTML: [
            'Đặt u₁ = v₁ = (1, −1, 0, 0) có u₁·u₁ = 2.',
            'u₂ = a u₁ + v₂ với a = −(u₁·v₂)/(u₁·u₁) = −(−1)/2 = 1/2 ⇒ u₂ = (1/2, 1/2, −1, 0).',
            'Tương tự tính b = −(u₁·v₃)/|u₁|² = 0, c = −(u₂·v₃)/|u₂|² = 2/3 ⇒ u₃ = (1/3, 1/3, 1/3, −1).'
          ]
        }
      ],
      mistakes: [
        'Quên bước chuẩn hóa (chia cho độ dài |uᵢ|) khi đề yêu cầu hệ trực chuẩn thay vì chỉ trực giao.'
      ],
      quickCheck: {
        questionHTML: 'Cho Q là ma trận trực giao cấp n (QᵀQ = I). Định thức det(Q) có thể nhận những giá trị nào?',
        options: [
          { id: 'a', text: 'Chỉ có thể là 1 hoặc −1', correct: true },
          { id: 'b', text: 'Chỉ có thể là 1', correct: false },
          { id: 'c', text: 'Mọi số thực khác 0', correct: false },
          { id: 'd', text: 'Bằng 0', correct: false }
        ],
        hint: 'Lấy định thức hai vế đẳng thức QᵀQ = I và dùng det(Qᵀ) = det(Q).',
        explanation: 'det(QᵀQ) = det(Qᵀ)·det(Q) = (det Q)² = det(I) = 1 ⇒ det(Q) = ±1.'
      },
      relatedTools: [{ route: '#/tools/svd', label: 'Kiểm chứng trực giao UᵀU = I, VᵀV = I trong Công cụ SVD' }]
    },

    /* ============================ BÀI 9 (CORE) ============================ */
    {
      id: 9,
      code: 'Bài 9',
      title: 'Phép chiếu và Phương pháp bình phương tối thiểu',
      shortTitle: 'Phép chiếu & Bình phương tối thiểu',
      isCore: true,
      group: 'Trọng tâm chuyên sâu (Bài 9, 10, 11, 13)',
      sourceNote: 'Tài liệu 9.pdf (26 trang, biên soạn Vũ Nam Phong)',
      summary: 'Hình chiếu vuông góc p lên không gian cột C(A), vector sai số e = b − p, phương trình chuẩn tắc AᵀAx̂ = Aᵀb, xử lý trường hợp thiếu hạng bằng ma trận cột trụ D và xấp xỉ dữ liệu bằng đa thức/parabol.',
      keywords: ['phép chiếu', 'hình chiếu vuông góc', 'vector sai số', 'phương trình chuẩn tắc', 'bình phương tối thiểu', 'ma trận chiếu', 'parabol', 'cột trụ', 'khớp đường cong'],
      objectives: [
        'Hiểu định nghĩa hình chiếu vuông góc p ∈ C(A) sao cho vector sai số e = b − p trực giao với toàn bộ C(A).',
        'Thiết lập và giải phương trình chuẩn tắc AᵀAx̂ = Aᵀb; phân biệt rõ trường hợp đủ hạng cột r(A) = n và thiếu hạng cột r(A) < n.',
        'Nắm vững các tính chất của ma trận chiếu P (P² = P, Pᵀ = P, I − P chiếu lên N(Aᵀ)).',
        'Vận dụng phương pháp bình phương tối thiểu để tìm nghiệm gần đúng cho hệ Ax = b vô nghiệm và tìm đường thẳng / parabol gần nhất tập điểm dữ liệu.'
      ],
      plainHTML: H(`Hệ Ax = b vô nghiệm thì sao? Ta tìm x làm cho Ax **gần b nhất**. Hình ảnh cần nhớ: bóng của cây gậy b in xuống mặt sàn C(A). Bóng đó là **p**, còn phần thẳng đứng nối từ bóng lên đầu gậy là sai số **e**.
        Đây là nền tảng của việc khớp đường thẳng, đường cong với dữ liệu.`),
      formulas: [
        'Aᵀ A x̂ = Aᵀ b          // Hệ phương trình chuẩn tắc',
        'p = A x̂ = P b          // Hình chiếu vuông góc ∈ C(A)',
        'P = A (Aᵀ A)⁻¹ Aᵀ      // Khi A đủ hạng cột r(A) = n',
        'e = b − p  ⊥  C(A)      // Aᵀ e = 0, sai số cực tiểu',
        'D = cột trụ(A)          // TH2 thiếu hạng: x̂_D = (DᵀD)⁻¹Dᵀb'
      ],
      sections: [
        {
          id: 'b9-proj',
          title: '1. Hình chiếu vuông góc và Phương trình chuẩn tắc',
          html: H(`Cho A cỡ m × n và véc tơ **b** ∈ ℝᵐ. **Hình chiếu p** của b lên C(A) là véc tơ trong C(A) sao cho **sai số e = b − p vuông góc với mọi véc tơ của C(A)**.
            Từ đó suy ra cách tính:
            1. e vuông góc với mọi cột của A, tức là Aᵀ(b − p) = 0.
            2. p nằm trong C(A) nên p = Ax̂.
            3. Thay vào ta được **phương trình chuẩn tắc**:
            = AᵀA **x̂** = Aᵀ**b**
            > Lấy Ax = b rồi nhân Aᵀ vào bên trái cả hai vế.`)
        },
        {
          id: 'b9-cases',
          title: '2. Hai trường hợp giải và Ma trận chiếu P',
          html: H(`Vì r(AᵀA) = r(A) nên chỉ cần xem **hạng của A** so với số cột n:
            | Trường hợp | Cách làm
            | **Đủ hạng cột** r(A) = n | x̂ = (AᵀA)⁻¹Aᵀb duy nhất, p = Pb với P = A(AᵀA)⁻¹Aᵀ
            | **Thiếu hạng cột** r(A) < n | Thay A bằng D gồm các **cột trụ** của A, p = D(DᵀD)⁻¹Dᵀb
            | **A là một cột** a ≠ 0 | P = #{aaᵀ}{aᵀa}
            P gọi là **ma trận chiếu** lên C(A).
            ! Khi thiếu hạng cột, (AᵀA)⁻¹ **không tồn tại**. Tuyệt đối không dùng công thức của trường hợp 1. Thay A bằng D được vì C(D) = C(A).`)
        },
        {
          id: 'b9-props',
          title: '3. Các tính chất quan trọng của phép chiếu',
          html: H(`- **Gần nhất:** với mọi b luôn có duy nhất một p, và p là điểm của C(A) gần b nhất: ||b − p|| ≤ ||b − y|| với mọi y ∈ C(A).
            - **p luôn duy nhất**, nhưng x̂ chỉ duy nhất khi r(A) = n.
            - **P² = P**: chiếu lần nữa không thay đổi gì. **Pᵀ = P**: P đối xứng.
            - **I − P** chiếu lên N(Aᵀ), vì e = b − Pb = (I − P)b.
            - P là ma trận chính tắc của phép chiếu vuông góc b ↦ Pb.
            - Các cột của A đã trực chuẩn (AᵀA = I) thì công thức gọn lại: **P = AAᵀ**.`)
        },
        {
          id: 'b9-ls',
          title: '4. Bình phương tối thiểu và khớp đường cong',
          html: H(`Khi Ax = b vô nghiệm, **nghiệm bình phương tối thiểu** x̂ là nghiệm làm sai số nhỏ nhất:
            = ||b − Ax̂|| = min ||b − Ax||
            Tập các nghiệm này chính là tập nghiệm của phương trình chuẩn tắc. Nếu Ax = b có nghiệm thật thì hai loại nghiệm trùng nhau.
            **Khớp đa thức với dữ liệu.** Có m điểm (t₁, y₁), …, (tₘ, yₘ), tìm y = C₀ + C₁t + … + Cₙtⁿ gần các điểm nhất:
            1. Lập A: hàng thứ i là [1, tᵢ, tᵢ², …, tᵢⁿ].
            2. Lập b = [y₁, …, yₘ]ᵀ và ẩn x = [C₀, …, Cₙ]ᵀ.
            3. Giải AᵀAx = Aᵀb.
            Kết quả làm cho tổng bình phương các khoảng lệch dọc nhỏ nhất.`)
        }
      ],
      examples: [
        {
          title: 'Ví dụ 1 (9.pdf, trang 10): Chiếu khi A đủ hạng cột (r(A) = n = 2)',
          statementHTML:
            'Cho A = ' + M([[1, 0], [1, 1], [1, 2]]) + ', <strong>b</strong> = ' + V([6, 0, 0]) + '. Tìm hình chiếu <strong>p</strong> của <strong>b</strong> lên C(A).',
          stepsHTML: [
            'Kiểm tra nhanh: hai cột của A không tỉ lệ ⇒ r(A) = 2 = n ⇒ tồn tại (AᵀA)⁻¹.',
            'Tính AᵀA = ' + M([[3, 3], [3, 5]]) + ' và Aᵀ<strong>b</strong> = ' + V([6, 0]) + '.',
            'Giải AᵀA<strong>x̂</strong> = Aᵀ<strong>b</strong>: ' + SYS(['3x₁ + 3x₂ = 6', '3x₁ + 5x₂ = 0']) + ' ⇒ <strong>x̂</strong> = ' + V([5, -3]) + '.',
            'Suy ra hình chiếu <strong>p</strong> = A<strong>x̂</strong> = ' + V([5, 2, -1]) + '. Kiểm tra sai số <strong>e</strong> = <strong>b</strong> − <strong>p</strong> = (1, −2, 1)ᵀ thỏa Aᵀ<strong>e</strong> = (0, 0)ᵀ.'
          ],
          toolLink: { route: '#/tools/projection', preset: 'ch9_ex1', label: 'Nạp Ví dụ 1 vào Công cụ Phép chiếu →' }
        },
        {
          title: 'Ví dụ 2 (9.pdf, trang 12): Chiếu khi A thiếu hạng cột (r(A) = 2 < 3)',
          statementHTML:
            'Cho A = ' + M([[1, 2, 1], [0, 1, 1], [-1, 0, 1]]) + ', <strong>b</strong> = ' + V([1, 11, -3]) + '. Tìm hình chiếu <strong>p</strong> của <strong>b</strong> lên C(A).',
          stepsHTML: [
            'Khử Gauss trên A: H₃ → H₃ + H₁ rồi H₃ → H₃ − 2H₂ cho bậc thang ' + M([[1, 2, 1], [0, 1, 1], [0, 0, 0]]) + '. Chỉ có 2 cột trụ là cột 1 và cột 2 ⇒ r(A) = 2 &lt; 3, không tồn tại (AᵀA)⁻¹.',
            'Thay A bởi ma trận cột trụ D = ' + M([[1, 2], [0, 1], [-1, 0]]) + '. Tính DᵀD = ' + M([[2, 2], [2, 5]]) + ' và Dᵀ<strong>b</strong> = ' + V([4, 13]) + '.',
            'Giải DᵀD<strong>x̂</strong><sub>D</sub> = Dᵀ<strong>b</strong> được <strong>x̂</strong><sub>D</sub> = ' + V([-1, 3]) + '.',
            'Hình chiếu duy nhất: <strong>p</strong> = D<strong>x̂</strong><sub>D</sub> = ' + V([5, 3, 1]) + '. (Kiểm tra: <strong>e</strong> = (−4, 8, −4)ᵀ trực giao với cả 3 cột của A!)'
          ],
          toolLink: { route: '#/tools/projection', preset: 'ch9_ex2', label: 'Nạp Ví dụ 2 vào Công cụ Phép chiếu →' }
        },
        {
          title: 'Ví dụ 3 (9.pdf, trang 26): Tìm parabol gần nhất 4 điểm dữ liệu',
          statementHTML: 'Tìm parabol y = C₀ + C₁t + C₂t² gần nhất 4 điểm: (0, 12), (1, 8), (2, 16), (3, 16).',
          stepsHTML: [
            'Lập hệ Ax = b với A = ' + M([[1, 0, 0], [1, 1, 1], [1, 2, 4], [1, 3, 9]]) + ', <strong>b</strong> = ' + V([12, 8, 16, 16]) + '.',
            'Tính AᵀA = ' + M([[4, 6, 14], [6, 14, 36], [14, 36, 98]]) + ' và Aᵀ<strong>b</strong> = ' + V([52, 88, 216]) + '.',
            'Giải AᵀA<strong>x</strong> = Aᵀ<strong>b</strong> thu được <strong>x</strong> = ' + V([11, -1, 1]) + ' ⇒ Parabol cần tìm là <strong>y = 11 − t + t²</strong> (tổng bình phương sai số ∑eᵢ² = 20).'
          ],
          toolLink: { route: '#/tools/projection', preset: 'ch9_parabola', label: 'Mở đồ thị Parabol trong Công cụ →' }
        }
      ],
      cautions: [
        {
          title: 'Điểm cần đối chiếu tài liệu (Slide 8, 9.pdf — Cần giảng viên kiểm tra)',
          body: 'Tại mục Chú ý cuối trang 8 của 9.pdf có in P = AAᵀ / (AᵀA)⁻¹. Về mặt toán học, vì AᵀA là một số thực dương với A cỡ m × 1 (A ≠ 0), ma trận chiếu đúng phải là P = AAᵀ / (AᵀA) = (AᵀA)⁻¹AAᵀ (không đặt số mũ −1 ở mẫu số).'
        },
        {
          title: 'Lưu ý kích thước nghiệm ở TH2 (Slide 21, 9.pdf)',
          body: 'Khi r(A) < n, việc thay A bằng ma trận cột trụ D (cỡ m × r) cho nghiệm x̂_D ∈ ℝʳ (tương ứng một nghiệm riêng của hệ chuẩn tắc trong ℝⁿ khi gán các biến tự do bằng 0) và luôn cho đúng hình chiếu duy nhất p = Dx̂_D. Trong khi đó, hệ AᵀAx = Aᵀb thực chất có vô số nghiệm bình phương tối thiểu trong ℝⁿ (xem thêm nghiệm chuẩn nhỏ nhất x⁺ = A⁺b ở Bài 13).'
        }
      ],
      mistakes: [
        'Tự động bấm tính (AᵀA)⁻¹ mà không kiểm tra r(A) = n trước; khi cột phụ thuộc tuyến tính thì det(AᵀA) = 0.',
        'Nhầm vector nghiệm x̂ ∈ ℝⁿ (hệ số tổ hợp các cột) với hình chiếu p = Ax̂ ∈ ℝᵐ.',
        'Trong bài toán khớp đường cong, quên cột đầu tiên gồm toàn số 1 ứng với hệ số tự do C₀.'
      ],
      quickCheck: {
        questionHTML: 'Khi chiếu b = (6, 0, 0)ᵀ lên C(A) trong Ví dụ 1 và tìm được p = (5, 2, −1)ᵀ, vector sai số e = b − p là gì?',
        options: [
          { id: 'a', text: '(1, −2, 1)ᵀ', correct: true },
          { id: 'b', text: '(−1, 2, −1)ᵀ', correct: false },
          { id: 'c', text: '(5, −3)ᵀ', correct: false },
          { id: 'd', text: '(11, 2, −1)ᵀ', correct: false }
        ],
        hint: 'Tính từng thành phần của e = b − p = (6−5, 0−2, 0−(−1))ᵀ.',
        explanation: 'e = b − p = (6 − 5, 0 − 2, 0 − (−1))ᵀ = (1, −2, 1)ᵀ. Dễ kiểm tra Aᵀe = (0, 0)ᵀ.'
      },
      relatedTools: [
        { route: '#/tools/projection', label: 'Công cụ Phép chiếu & Bình phương tối thiểu' },
        { route: '#/tools/svd', label: 'Liên hệ nghiệm chuẩn nhỏ nhất x⁺ = A⁺b (Bài 13)' }
      ]
    },

    /* ============================ BÀI 10 (CORE) ============================ */
    {
      id: 10,
      code: 'Bài 10',
      title: 'Ma trận đối xứng, Ma trận xác định dương và Chuẩn',
      shortTitle: 'Đối xứng, Xác định dương & Chuẩn',
      isCore: true,
      group: 'Trọng tâm chuyên sâu (Bài 9, 10, 11, 13)',
      sourceNote: 'Tài liệu 10.pdf (66 trang, biên soạn Vũ Nam Phong)',
      summary: 'Tính chất ma trận đối xứng (QΛQᵀ), định nghĩa và 4 tiêu chuẩn tương đương của ma trận xác định dương, phân tích Cholesky A = LLᵀ, dạng toàn phương, ứng dụng cực trị/elip, chuẩn vector và chuẩn ma trận.',
      keywords: ['ma trận đối xứng', 'xác định dương', 'bán xác định dương', 'dạng toàn phương', 'cholesky', 'định thức con chính', 'chuẩn vector', 'chuẩn ma trận', 'frobenius', 'euclid', 'manhattan'],
      objectives: [
        'Nắm các tính chất đặc trưng của ma trận thực đối xứng, đặc biệt là định lý phổ A = QΛQᵀ với Q trực giao và giá trị riêng thực.',
        'Phân biệt xác định dương, bán xác định dương, xác định âm, bán xác định âm qua dạng toàn phương xᵀAx.',
        'Kiểm tra tính xác định dương của ma trận đối xứng bằng giá trị riêng, trụ khử Gauss, định thức con chính và lập phân tích Cholesky A = LLᵀ.',
        'Tính thành thạo các chuẩn vector (||x||₁, ||x||₂, ||x||∞, p-norm) và chuẩn ma trận (||A||₁, ||A||∞, ||A||₂, ||A||₂,₁, ||A||_F) cùng tính tương đương chuẩn.'
      ],
      plainHTML: H(`Ma trận **đối xứng** là loại “ngoan” nhất: giá trị riêng luôn là số thực và các véc tơ riêng chọn được vuông góc với nhau.
        **Xác định dương** giống như số dương trong thế giới ma trận: đồ thị của xᵀAx là một **cái bát** có đáy ở gốc tọa độ. **Chuẩn** là cách đo “độ lớn” của véc tơ và ma trận.`),
      formulas: [
        'A = Aᵀ = Q Λ Qᵀ        // Phân tích phổ trực giao',
        'f(x) = xᵀ A x > 0      // Ma trận xác định dương (SPD)',
        'λᵢ > 0  ⇔  Δₖ > 0       // Trị riêng & định thức con chính',
        'A = L Lᵀ = L₁ D L₁ᵀ    // Phân tích Cholesky (khi SPD)',
        '||A||₂ = √λ_max(AᵀA)    // Chuẩn phổ & chuẩn Frobenius ||A||_F'
      ],
      sections: [
        {
          id: 'b10-sym',
          title: '1. Ma trận đối xứng và phân tích A = QΛQᵀ',
          html: H(`A **đối xứng** khi A = Aᵀ, tức a_{ij} = a_{ji}. Với ma trận A bất kỳ, AᵀA và AAᵀ luôn đối xứng.
            Tính chất cốt lõi (A, B thực, đối xứng, cùng cấp):
            - A ± B, Aⁿ và A⁻¹ (nếu có) đều đối xứng. Riêng AB đối xứng **khi và chỉ khi** AB = BA.
            - Mọi giá trị riêng đều là **số thực**.
            - Chọn được bộ véc tơ riêng **trực chuẩn**.
            Nhờ vậy luôn có phân tích:
            = A = QΛQ⁻¹ = QΛQᵀ,   Q trực giao, Λ = diag(λ₁, …, λₙ)`)
        },
        {
          id: 'b10-pd',
          title: '2. Ma trận xác định dương và dạng toàn phương',
          html: H(`Xét dấu của xᵀAx với mọi x ≠ 0:
            | Tên gọi | Điều kiện | Tên gọi | Điều kiện
            | Xác định dương | xᵀAx > 0 | Xác định âm | xᵀAx < 0
            | Bán xác định dương | xᵀAx ≥ 0 | Bán xác định âm | xᵀAx ≤ 0
            **Bốn cách kiểm tra tương đương** (chỉ khi A **đối xứng**):
            1. xᵀAx > 0 với mọi x ≠ 0.
            2. Mọi giá trị riêng đều dương.
            3. Mọi trụ khi khử Gauss (không đổi chỗ hàng) đều dương.
            4. Mọi định thức con chính góc trên bên trái đều dương (tiêu chuẩn Sylvester).
            > Làm tay với cấp 2, cấp 3 thì cách 4 thường nhanh nhất.
            **Dạng toàn phương** là đa thức chỉ gồm các số hạng bậc hai, viết được thành xᵀAx với A đối xứng: hệ số của xᵢ² đặt ở ô (i, i), hệ số của xᵢxⱼ **chia đôi** cho hai ô (i, j) và (j, i).
            Nếu A vuông nhưng không đối xứng, hãy xét ma trận đối xứng #{A + Aᵀ}{2}; hai ma trận cho cùng giá trị xᵀAx.`)
        },
        {
          id: 'b10-chol',
          title: '3. Phân tích Cholesky và Ứng dụng',
          html: H(`Nếu A **đối xứng, xác định dương** thì viết được A thành tích của một ma trận tam giác dưới với chuyển vị của nó:
            = A = L₁DL₁ᵀ = LLᵀ,     L = L₁D^{1/2}
            D chứa các trụ dương trên đường chéo. Cholesky giống như “căn bậc hai” của ma trận, dùng nhiều trong giải số và mô phỏng.
            **Ứng dụng 1: cực tiểu hàm hai biến.** Tại điểm dừng M (hai đạo hàm riêng bằng 0), nếu ma trận Hessian @m{f_{xx},f_{xy};f_{yx},f_{yy}} xác định dương thì f đạt cực tiểu tại M.
            **Ứng dụng 2: đưa elip về dạng chính tắc.** Với ax² + 2bxy + cy² = 1 (a > 0, ac > b²):
            1. Lập A = @m{a,b;b,c}.
            2. Phân tích A = QΛQᵀ.
            3. Dạng chính tắc là λ₁X² + λ₂Y² = 1; các cột của Q chỉ hướng hai trục của elip.`)
        },
        {
          id: 'b10-norms',
          title: '4. Chuẩn của véc tơ và của ma trận',
          html: H(`**Chuẩn** là cách đo độ lớn, phải thỏa ba điều: p(u + v) ≤ p(u) + p(v); p(au) = |a|p(u); p(u) = 0 chỉ khi u = 0.
            | Chuẩn véc tơ | Công thức | Hiểu đơn giản
            | ||x||₂ (Euclid) | (x₁² + … + xₙ²)^{1/2} | Độ dài đường chim bay
            | ||x||₁ (Manhattan) | |x₁| + … + |xₙ| | Đi theo các ô phố
            | ||x||_∞ (maximum) | max |xᵢ| | Thành phần lớn nhất
            = ||x||_∞ ≤ ||x||₂ ≤ ||x||₁ ≤ √{n} ||x||₂ ≤ n ||x||_∞
            | Chuẩn ma trận | Cách tính
            | ||A||₁ | Tổng trị tuyệt đối mỗi **cột**, lấy số lớn nhất
            | ||A||_∞ | Tổng trị tuyệt đối mỗi **hàng**, lấy số lớn nhất
            | ||A||₂ (chuẩn phổ) | σ_{max}(A), căn của giá trị riêng lớn nhất của AᵀA
            | ||A||_{2,1} | Tổng độ dài các cột
            | ||A||_F (Frobenius) | Căn của tổng bình phương mọi phần tử
            Luôn có ||A||₂ ≤ ||A||_F.`)
        }
      ],
      examples: [
        {
          title: 'Ví dụ 1 & 2 (10.pdf, trang 20–25): Xét dấu ma trận không đối xứng qua dạng toàn phương',
          statementHTML: 'Xét tính xác định dấu của A = ' + M([[1, 2], [4, 10]]) + ' và B = ' + M([[1, 2], [4, 9]]) + '.',
          stepsHTML: [
            'Với A: xᵀAx = x₁² + (2 + 4)x₁x₂ + 10x₂² = x₁² + 6x₁x₂ + 10x₂² = (x₁ + 3x₂)² + x₂² &gt; 0 ∀(x₁, x₂) ≠ (0, 0) ⇒ A <strong>xác định dương</strong>.',
            'Với B: xᵀBx = x₁² + 6x₁x₂ + 9x₂² = (x₁ + 3x₂)² ≥ 0 (bằng 0 khi x₁ = −3x₂ ≠ 0) ⇒ B <strong>bán xác định dương</strong>.',
            'Tương tự, C = −A là xác định âm và D = −B là bán xác định âm.'
          ],
          toolLink: { route: '#/tools/symmetric', preset: 'ch10_ex1', label: 'Kiểm chứng Ví dụ 1 trong Công cụ Bài 10 →' }
        },
        {
          title: 'Ví dụ 3 (10.pdf, trang 32): Kiểm tra XĐD bằng cả 3 tiêu chuẩn & Cholesky',
          statementHTML: 'Cho ma trận đối xứng A = ' + M([[1, 2], [2, 6]]) + '. Kiểm tra xác định dương và tìm phân tích Cholesky.',
          stepsHTML: [
            'Tiêu chuẩn (3) — Khử Gauss: H₂ → H₂ − 2H₁ cho U = ' + M([[1, 2], [0, 2]]) + ', hai trụ 1 &gt; 0, 2 &gt; 0 ⇒ XĐD.',
            'Tiêu chuẩn (4) — Định thức con chính: Δ₁ = 1 &gt; 0, Δ₂ = |A| = 1·6 − 2·2 = 2 &gt; 0 ⇒ XĐD.',
            'Tiêu chuẩn (2) — Giá trị riêng: (1−λ)(6−λ) − 4 = 0 ⇒ λ = (7 ± √41)/2 ≈ 6.702 và 0.298 (đều dương).',
            'Phân tích Cholesky: L₁ = ' + M([[1, 0], [2, 1]]) + ', D = diag(1, 2) ⇒ L = L₁D<sup>1/2</sup> = ' + M([[1, 0], [2, '√2']]) + ', kiểm tra LLᵀ = A.'
          ],
          toolLink: { route: '#/tools/symmetric', preset: 'ch10_spd', label: 'Chạy phân tích Cholesky trên Công cụ →' }
        }
      ],
      cautions: [
        {
          title: 'Điều kiện đối xứng khi áp dụng 4 tiêu chuẩn (Slide 27, 10.pdf)',
          body: 'Các tiêu chuẩn (2) giá trị riêng dương, (3) trụ Gauss dương và (4) định thức con chính dương chỉ tương đương với tính xác định dương khi A ĐỐI XỨNG (A = Aᵀ). Với ma trận không đối xứng như A = [[1, 2], [4, 10]], cần đưa về phần đối xứng A_s = (A + Aᵀ)/2 = [[1, 3], [3, 10]] trước khi áp dụng các tiêu chuẩn trên.'
        },
        {
          title: 'Chuẩn hóa ký hiệu ở Ứng dụng 2 (Slide 43, 10.pdf)',
          body: 'Trong dòng biến đổi phương trình elip trên slide 43 có viết vᵀQΛQᵀv = AX² + BY² trong khi đề bài và dòng giải thích dùng hệ số α = λ₁, β = λ₂ (αX² + βY² = 1). Trang web đã chuẩn hóa thống nhất theo αX² + βY² = 1.'
        }
      ],
      mistakes: [
        'Nhầm chuẩn cột ||A||₁ (tổng trị tuyệt đối theo từng CỘT rồi lấy max) với chuẩn hàng ||A||∞ (tổng trị tuyệt đối theo từng HÀNG rồi lấy max).',
        'Áp dụng phân tích Cholesky cho ma trận không đối xứng hoặc chỉ bán xác định dương (có trụ bằng 0).'
      ],
      quickCheck: {
        questionHTML: 'Cho ma trận đối xứng A = [[1, 2], [2, 6]]. Khẳng định nào sau đây ĐÚNG?',
        options: [
          { id: 'a', text: 'A xác định dương vì Δ₁ = 1 > 0 và Δ₂ = det(A) = 2 > 0', correct: true },
          { id: 'b', text: 'A bán xác định dương vì có định thức bằng 0', correct: false },
          { id: 'c', text: 'A không xác định dấu vì có giá trị riêng âm', correct: false },
          { id: 'd', text: 'Không thể áp dụng phân tích Cholesky cho A', correct: false }
        ],
        hint: 'Tính Δ₁ = a₁₁ và Δ₂ = a₁₁a₂₂ − a₁₂².',
        explanation: 'A đối xứng có Δ₁ = 1 > 0 và Δ₂ = 6 − 4 = 2 > 0 nên A xác định dương và có phân tích Cholesky duy nhất A = LLᵀ.'
      },
      relatedTools: [{ route: '#/tools/symmetric', label: 'Công cụ Ma trận đối xứng, XĐD, Cholesky & Chuẩn' }]
    },

    /* ============================ BÀI 11 (CORE) ============================ */
    {
      id: 11,
      code: 'Bài 11',
      title: 'Ma trận đồng dạng và Phân tích giá trị suy biến (SVD)',
      shortTitle: 'Ma trận đồng dạng & SVD',
      isCore: true,
      group: 'Trọng tâm chuyên sâu (Bài 9, 10, 11, 13)',
      sourceNote: 'Tài liệu 11.pdf (34 trang, biên soạn Vũ Nam Phong)',
      summary: 'Định nghĩa ma trận đồng dạng B = M⁻¹AM và 6 bất biến, khối Jordan và cách xác định số khối Jordan, định nghĩa và quy trình tìm phân tích SVD (A = UΣVᵀ) cùng 4 cơ sở trực chuẩn.',
      keywords: ['ma trận đồng dạng', 'bất biến', 'dạng jordan', 'khối jordan', 'svd', 'giá trị suy biến', 'singular value decomposition', 'trực giao'],
      objectives: [
        'Hiểu quan hệ đồng dạng B = M⁻¹AM và ghi nhớ 6 đại lượng bất biến giữa hai ma trận đồng dạng.',
        'Nhận diện khối Jordan, ma trận Jordan và biết cách lập hệ đếm số khối Jordan từ bội đại số kᵢ và dim N(A − λᵢI).',
        'Hiểu cấu trúc phân tích SVD A = UΣVᵀ cho mọi ma trận chữ nhật Aₘₓₙ (không cần vuông hay chéo hóa được!).',
        'Thực hiện được quy trình tính U, Σ, V từ AᵀA và đọc ngay 4 cơ sở trực chuẩn của C(A), N(Aᵀ), C(Aᵀ), N(A).'
      ],
      plainHTML: H(`Hai ma trận **đồng dạng** là cùng một phép biến đổi nhưng được mô tả bằng hai hệ tọa độ khác nhau, nên những đặc trưng quan trọng vẫn giống nhau.
        **SVD** tách mọi ma trận thành ba bước dễ hiểu: **xoay, kéo giãn, rồi xoay**. Nó áp dụng cho mọi ma trận, kể cả không vuông, và là nền của nén ảnh, hệ gợi ý.`),
      formulas: [
        'B = M⁻¹ A M            // Hai ma trận đồng dạng',
        'tr, det, rank, λᵢ      // 6 bất biến qua phép đồng dạng',
        'A = U Σ Vᵀ             // Phân tích giá trị kỳ dị (SVD)',
        'A vᵢ = σᵢ uᵢ           // σ₁ ≥ σ₂ ≥ … ≥ σᵣ > 0',
        'C(A), N(Aᵀ), C(Aᵀ), N(A) // 4 cơ sở trực chuẩn từ U và V'
      ],
      sections: [
        {
          id: 'b11-sim',
          title: '1. Ma trận đồng dạng và các bất biến',
          html: H(`A và B vuông cùng cấp, **đồng dạng** nếu có ma trận khả nghịch M sao cho:
            = B = M⁻¹AM
            Hai ma trận đồng dạng có **sáu điều giống nhau**:
            - Các giá trị riêng.
            - Vết tr(A) = tr(B).
            - Định thức det(A) = det(B).
            - Hạng r(A) = r(B).
            - Số véc tơ riêng độc lập tuyến tính.
            - Dạng Jordan.
            ! Véc tơ riêng thì **không** giữ nguyên: v là véc tơ riêng của A thì M⁻¹v mới là véc tơ riêng của B.
            Bốn cách kiểm tra đồng dạng: dùng định nghĩa; so sánh dạng Jordan; tìm M khả nghịch thỏa MB = AM; hoặc chỉ ra cả hai có cùng n giá trị riêng **phân biệt**.
            > Muốn chứng minh **không** đồng dạng, chỉ cần một trong sáu điều trên khác nhau.`)
        },
        {
          id: 'b11-jordan',
          title: '2. Dạng chuẩn Jordan',
          html: H(`Không phải ma trận nào cũng chéo hóa được. **Dạng Jordan** là dạng gần chéo nhất có thể.
            **Khối Jordan** cỡ k ứng với λ: đường chéo chính toàn λ, đường chéo sát phía trên toàn số 1, còn lại là 0. Ví dụ cỡ 3: @m{λ,1,0;0,λ,1;0,0,λ}.
            Nếu A có s véc tơ riêng độc lập tuyến tính thì dạng Jordan của A gồm đúng **s khối**. Khi A = MJM⁻¹ thì Aᵐ = MJᵐM⁻¹, và Jᵐ tính riêng từng khối.
            **Tìm cỡ các khối** của giá trị riêng λ có bội k:
            1. Tính d = dim N(A − λI). Đây là **số khối**.
            2. Gọi x_l là số khối cỡ l. Giải hệ số nguyên không âm:
            = x₁ + x₂ + … + x_k = d     và     x₁ + 2x₂ + … + kx_k = k
            Hệ có một nghiệm duy nhất thì xong. Nếu có nhiều nghiệm thì cần thêm thông tin, chẳng hạn đa thức cực tiểu.`)
        },
        {
          id: 'b11-svd',
          title: '3. Phân tích giá trị suy biến (SVD)',
          html: H(`**Mọi** ma trận thực A cỡ m × n đều viết được thành:
            = A = UΣVᵀ
            - U (m × m) và V (n × n) là ma trận **trực giao**.
            - Σ (m × n) chỉ có các số σ₁ ≥ σ₂ ≥ … ≥ 0 trên đường chéo, gọi là **giá trị suy biến**.
            Gọi r = r(A), cũng là số giá trị suy biến dương. SVD cho ngay cơ sở trực chuẩn của cả bốn không gian con:
            | Lấy ở đâu | Là cơ sở trực chuẩn của
            | r cột đầu của V | C(Aᵀ)
            | n − r cột cuối của V | N(A)
            | r cột đầu của U | C(A)
            | m − r cột cuối của U | N(Aᵀ)`)
        },
        {
          id: 'b11-algo',
          title: '4. Quy trình tính SVD từng bước',
          html: H(`1. Tính AᵀA, tìm giá trị riêng λ₁ ≥ λ₂ ≥ … ≥ 0 và các véc tơ riêng **trực chuẩn** v₁, …, vₙ. Ghép thành V.
            2. Giá trị suy biến là σᵢ = √{λᵢ}. Đặt vào đường chéo của Σ (cỡ m × n) theo thứ tự giảm dần.
            3. Với mỗi σᵢ > 0, tính uᵢ = #{1}{σᵢ}Avᵢ.
            4. Nếu chưa đủ m cột cho U, bổ sung các véc tơ đơn vị vuông góc với những cột đã có.
            ! Nếu có giá trị riêng bội, phải dùng Gram–Schmidt cho các véc tơ riêng cùng λ thì V mới trực giao.`)
        }
      ],
      examples: [
        {
          title: 'Ví dụ mở đầu (11.pdf, trang 5): Kiểm tra hai ma trận đồng dạng',
          statementHTML:
            'Chứng minh A = ' + M([[1, 2], [3, 4]]) + ' và B = ' + M([[-2, -4], [3, 7]]) + ' đồng dạng với M = ' + M([[1, 1], [0, 1]]) + '.',
          stepsHTML: [
            'M khả nghịch với M⁻¹ = ' + M([[1, -1], [0, 1]]) + '.',
            'Tính AM = ' + M([[1, 3], [3, 7]]) + ', rồi M⁻¹AM = ' + M([[1, -1], [0, 1]]) + M([[1, 3], [3, 7]]) + ' = ' + M([[-2, -4], [3, 7]]) + ' = B.',
            'Kiểm chứng bất biến: tr(A) = tr(B) = 5 và det(A) = det(B) = −2.'
          ]
        },
        {
          title: 'Ví dụ 1 SVD (11.pdf, trang 28 & 33): Ma trận cỡ 2 × 3 hạng 2',
          statementHTML: 'Tìm phân tích SVD của A = ' + M([[14, 10, 19], [-2, 20, 8]]) + '.',
          stepsHTML: [
            'Lập AᵀA = ' + M([[200, 100, 250], [100, 500, 350], [250, 350, 425]]) + ', tìm được GTR λ₁ = 900, λ₂ = 225, λ₃ = 0 ⇒ σ₁ = 30, σ₂ = 15.',
            'Các vector riêng đơn vị tương ứng: v₁ = (1/3)(1, 2, 2)ᵀ, v₂ = (1/3)(−2, 2, −1)ᵀ, v₃ = (1/3)(2, 1, −2)ᵀ (đôi một trực giao).',
            'Tính u₁ = Av₁/30 = (1/5)(4, 3)ᵀ và u₂ = Av₂/15 = (1/5)(−3, 4)ᵀ.',
            'Kết quả: U = ' + F('1', '5') + M([[4, -3], [3, 4]]) + ', Σ = ' + M([[30, 0, 0], [0, 15, 0]]) + ', V = ' + F('1', '3') + M([[1, -2, 2], [2, 2, 1], [2, -1, -2]]) + '.'
          ],
          toolLink: { route: '#/tools/svd', preset: 'ch11_ex1', label: 'Chạy Ví dụ 1 trong Công cụ SVD →' }
        },
        {
          title: 'Ví dụ 2 SVD (11.pdf, trang 34): Ma trận cỡ 2 × 3 hạng 1',
          statementHTML: 'Tìm phân tích SVD của A = ' + M([[4, 8, 8], [3, 6, 6]]) + '.',
          stepsHTML: [
            'Tính AᵀA = ' + M([[25, 50, 50], [50, 100, 100], [50, 100, 100]]) + ' có λ₁ = 225, λ₂ = λ₃ = 0 ⇒ σ₁ = 15, r(A) = 1.',
            'Ứng với λ₁ = 225: v₁ = (1/3)(1, 2, 2)ᵀ, tính Av₁ = (12, 9)ᵀ ⇒ u₁ = (1/5)(4, 3)ᵀ. Bổ sung u₂ ⊥ u₁, ||u₂|| = 1 chọn u₂ = (1/5)(−3, 4)ᵀ.',
            'Với không gian riêng λ = 0 (hai chiều), chọn v₂ = (1/√5)(−2, 0, 1)ᵀ và trực giao hóa vector thứ ba thành v₃⊥ = (1/(3√5))(−2, 5, −4)ᵀ để V thực sự trực giao (xem lưu ý đối chiếu bên dưới).'
          ],
          toolLink: { route: '#/tools/svd', preset: 'ch11_ex2', label: 'Kiểm chứng Ví dụ 2 trong Công cụ SVD →' }
        }
      ],
      cautions: [
        {
          title: 'Lưu ý quan trọng về tính trực giao của V ở Ví dụ 2 (Slide 34, 11.pdf — Cần giảng viên kiểm tra)',
          body: 'Trên slide 34 của 11.pdf, hai vector riêng ứng với nghiệm kép λ₂ = λ₃ = 0 được chọn là v₂ = (1/√5)(−2, 0, 1)ᵀ và v₃ = (1/√5)(−2, 1, 0)ᵀ. Tuy tích UΣVᵀ vẫn bằng A (vì σ₂ = σ₃ = 0 triệt tiêu đóng góp của v₂, v₃), nhưng v₂ · v₃ = 4/5 ≠ 0 nên ma trận V trên slide chưa trực giao (VᵀV ≠ I₃). Để thỏa đúng định nghĩa SVD (V trực giao), cần trực giao hóa Gram–Schmidt v₃ theo v₂ để được v₃⊥ = (1/(3√5))(−2, 5, −4)ᵀ.'
        }
      ],
      mistakes: [
        'Quên trực giao hóa Gram–Schmidt các vector riêng của cùng một giá trị riêng bội của AᵀA.',
        'Lập sai kích thước ma trận Σ (Σ phải cùng cỡ m × n với A, không phải lúc nào cũng vuông!).',
        'Tính uᵢ và vᵢ độc lập từ AAᵀ và AᵀA rồi ghép sai dấu (±): luôn nên tính uᵢ = (1/σᵢ)Avᵢ để khớp dấu chính xác.'
      ],
      quickCheck: {
        questionHTML: 'Cho A cỡ 2 × 3 có phân tích SVD A = UΣVᵀ. Kích thước của U, Σ, V lần lượt là bao nhiêu?',
        options: [
          { id: 'a', text: 'U cỡ 2×2, Σ cỡ 2×3, V cỡ 3×3', correct: true },
          { id: 'b', text: 'U cỡ 3×3, Σ cỡ 2×3, V cỡ 2×2', correct: false },
          { id: 'c', text: 'U cỡ 2×3, Σ cỡ 3×3, V cỡ 3×2', correct: false },
          { id: 'd', text: 'Cả ba ma trận đều cỡ 2×3', correct: false }
        ],
        hint: 'U vuông cỡ m×m, Σ cỡ m×n, V vuông cỡ n×n để tích U·Σ·Vᵀ có cỡ m×n.',
        explanation: 'Với m = 2, n = 3: U (2×2) · Σ (2×3) · Vᵀ (3×3) tạo ra ma trận cỡ 2×3.'
      },
      relatedTools: [{ route: '#/tools/svd', label: 'Công cụ Khám phá SVD & Giả nghịch đảo' }]
    },

    /* ============================ BÀI 12 ============================ */
    {
      id: 12,
      code: 'Bài 12',
      title: 'Phép biến đổi tuyến tính và Chuyển cơ sở',
      shortTitle: 'Ánh xạ tuyến tính & Cơ sở',
      isCore: false,
      group: 'Nền tảng (Bài 1–8, 12)',
      sourceNote: 'Tài liệu Bài 12 (21 slide)',
      summary: 'Định nghĩa ánh xạ tuyến tính, các phép biến hình 2D (quay, đối xứng trục, chiếu vuông góc), ma trận chính tắc và ma trận chuyển cơ sở.',
      keywords: ['phép biến đổi tuyến tính', 'ánh xạ tuyến tính', 'ma trận chính tắc', 'chuyển cơ sở', 'tọa độ', 'phép quay'],
      objectives: [
        'Kiểm tra một ánh xạ T: V → W có phải tuyến tính: T(u+v) = T(u)+T(v) và T(λu) = λT(u).',
        'Tìm ma trận chính tắc A = [T(e₁) … T(eₙ)] của ánh xạ tuyến tính và viết được ma trận quay, phản xạ, chiếu 2D.',
        'Lập ma trận chuyển cơ sở từ E sang F và đổi tọa độ véc tơ theo công thức [v]_E = A[v]_F.'
      ],
      plainHTML: H(`**Ánh xạ tuyến tính** là phép biến đổi biến đường thẳng thành đường thẳng và giữ nguyên gốc tọa độ, ví dụ quay, lật, chiếu.
        Muốn biết ma trận của nó, chỉ cần xem **các véc tơ cơ sở bị biến thành gì**. **Chuyển cơ sở** là đổi “ngôn ngữ” mô tả cùng một véc tơ.`),
      formulas: [
        'T(u+v)=T(u)+T(v) ; T(λu)=λT(u) // Định nghĩa',
        'A = [T(e₁) … T(eₙ)]       // Ma trận chính tắc',
        'T(v) = A·v                // Áp dụng',
        '[[cos α,−sin α],[sin α,cos α]] // Quay góc α',
        '[v]_E = A·[v]_F           // Chuyển cơ sở E → F'
      ],
      sections: [
        {
          id: 'b12-lt',
          title: 'I. Ánh xạ tuyến tính và ma trận chính tắc',
          html: H(`T: ℝⁿ → ℝᵐ là **tuyến tính** khi T(u + v) = T(u) + T(v) và T(λu) = λT(u). Suy ra T(0) = 0.
            > Nếu T(0) ≠ 0 thì chắc chắn không tuyến tính.
            **Ma trận chính tắc** của T có các cột là ảnh của các véc tơ cơ sở:
            = A = [T(e₁)  T(e₂)  …  T(eₙ)],     T(v) = Av
            Ba phép biến hình phẳng hay gặp:
            | Phép biến hình | Ma trận
            | Quay góc α quanh O | @m{cos α,−sin α;sin α,cos α}
            | Đối xứng qua đường tạo góc θ với Ox | @m{cos 2θ,sin 2θ;sin 2θ,−cos 2θ}
            | Chiếu vuông góc lên đường tạo góc θ với Ox | @m{cos²θ,½ sin 2θ;½ sin 2θ,sin²θ}`)
        },
        {
          id: 'b12-basis',
          title: 'II. Ma trận chuyển cơ sở',
          html: H(`Cho hai cơ sở E = {u₁, …, uₙ} và F = {v₁, …, vₙ}. Ma trận chuyển cơ sở từ E sang F:
            = A = [u₁ … uₙ]⁻¹[v₁ … vₙ]
            Cách đổi tọa độ:
            - Biết tọa độ theo F, tìm tọa độ theo E: [v]_E = A[v]_F.
            - Biết tọa độ theo E, tìm tọa độ theo F: [v]_F = A⁻¹[v]_E.
            ! Ma trận tên là “từ E sang F” nhưng khi nhân lại đổi tọa độ **từ F về E**. Đây là chỗ rất dễ nhầm.`)
        }
      ],
      examples: [
        {
          title: 'Ví dụ từ Bài 12: Tìm tọa độ trong cơ sở mới F',
          statementHTML: 'Cho E = {(1,2), (2,3)}, F = {(1,1), (2,1)} và [v]_E = (1, −1)ᵀ. Tìm [v]_F.',
          stepsHTML: [
            'Ma trận chuyển từ F sang E là B = ' + M([[1, 2], [1, 1]]) + '⁻¹ ' + M([[1, 2], [2, 3]]) + ' = ' + M([[3, 4], [-1, -1]]) + '.',
            'Suy ra [v]_F = B[v]_E = ' + M([[3, 4], [-1, -1]]) + V([1, -1]) + ' = ' + V([-1, 0]) + '.'
          ]
        }
      ],
      mistakes: [
        'Nhầm chiều công thức đổi tọa độ: nếu A chuyển từ E sang F thì [v]_E = A[v]_F (tọa độ cũ theo tọa độ mới), không phải ngược lại!'
      ],
      quickCheck: {
        questionHTML: 'Cho T: ℝ³ → ℝ² xác định bởi T(x₁, x₂, x₃) = (x₁ + x₂, x₂ − x₃). Cột thứ 3 của ma trận chính tắc A là gì?',
        options: [
          { id: 'a', text: '(0, −1)ᵀ', correct: true },
          { id: 'b', text: '(1, 0)ᵀ', correct: false },
          { id: 'c', text: '(1, 1)ᵀ', correct: false },
          { id: 'd', text: '(0, 1)ᵀ', correct: false }
        ],
        hint: 'Cột thứ 3 là ảnh T(e₃) = T(0, 0, 1).',
        explanation: 'T(0, 0, 1) = (0 + 0, 0 − 1) = (0, −1), nên cột 3 là (0, −1)ᵀ.'
      },
      relatedTools: [{ route: '#/tools/svd', label: 'Xem biến đổi hình học 2D của ma trận' }]
    },

    /* ============================ BÀI 13 (CORE) ============================ */
    {
      id: 13,
      code: 'Bài 13',
      title: 'Chéo hóa theo SVD và Ma trận giả nghịch đảo Moore–Penrose',
      shortTitle: 'Chéo hóa & Giả nghịch đảo A⁺',
      isCore: true,
      group: 'Trọng tâm chuyên sâu (Bài 9, 10, 11, 13)',
      sourceNote: 'Tài liệu 13.pdf (38 trang, biên soạn Vũ Nam Phong)',
      summary: 'Chéo hóa ma trận chữ nhật bất kỳ qua SVD (U⁻¹AV = Σ), định nghĩa ma trận giả nghịch đảo Moore–Penrose A⁺ = VΣ⁺Uᵀ, 4 tiên đề tương đương, các trường hợp đặc biệt và nghiệm bình phương tối thiểu x⁺ = A⁺b.',
      keywords: ['chéo hóa', 'svd', 'giả nghịch đảo', 'moore-penrose', 'A+', 'nghịch đảo trái', 'nghịch đảo phải', 'bình phương tối thiểu'],
      objectives: [
        'Hiểu cách mở rộng khái niệm chéo hóa từ ma trận vuông sang mọi ma trận chữ nhật Aₘₓₙ qua SVD: U⁻¹AV = Σ.',
        'Xây dựng ma trận giả nghịch đảo Moore–Penrose A⁺ = VΣ⁺Uᵀ và kiểm tra 4 điều kiện Moore–Penrose.',
        'Nhận diện nhanh các trường hợp đặc biệt (khả nghịch, hạng 1, nghịch đảo trái khi r(A)=n, nghịch đảo phải khi r(A)=m, phép chiếu trực giao).',
        'Liên kết A⁺ với nghiệm bình phương tối thiểu x⁺ = A⁺b và hai ma trận chiếu AA⁺, A⁺A.'
      ],
      plainHTML: H(`Ma trận không vuông hoặc suy biến thì không có A⁻¹. **Giả nghịch đảo A⁺** là thứ thay thế tốt nhất: luôn tồn tại và duy nhất.
        Ý tưởng: đi ngược ba bước của SVD, chỗ nào bị kéo giãn σ lần thì chia lại cho σ, chỗ nào đã bị ép về 0 thì để yên bằng 0.`),
      formulas: [
        'A = U Σ Vᵀ  (m × n)    // Chéo hóa tổng quát U⁻¹ A V = Σ',
        'A⁺ = V Σ⁺ Uᵀ           // Giả nghịch đảo Moore–Penrose',
        'A A⁺ A = A, A⁺ A A⁺ = A⁺ // Tiên đề (1) & (2)',
        '(A A⁺)ᵀ = A A⁺         // Tiên đề (3) & (4) đối xứng',
        'x⁺ = A⁺ b              // Nghiệm bình phương TT chuẩn min'
      ],
      sections: [
        {
          id: 'b13-diag',
          title: '1. Chéo hóa ma trận bất kỳ qua SVD',
          html: H(`Chéo hóa S⁻¹AS = Λ (Bài 7) chỉ dùng được cho một số ma trận vuông. Từ SVD A = UΣVᵀ, ta chéo hóa được **mọi** ma trận chữ nhật, với hai ma trận trực giao:
            = U⁻¹AV = UᵀAV = Σ
            **Ý nghĩa:** nếu dùng các cột của V làm cơ sở ở nơi xuất phát (ℝⁿ) và các cột của U làm cơ sở ở nơi đến (ℝᵐ), thì phép biến đổi A chỉ còn là **kéo giãn theo từng trục**, với ma trận Σ.`)
        },
        {
          id: 'b13-def',
          title: '2. Định nghĩa giả nghịch đảo A⁺',
          html: H(`1. Tìm SVD: A = UΣVᵀ.
            2. Lập Σ⁺ cỡ **n × m** (đổi chiều so với Σ): thay mỗi σᵢ > 0 bằng #{1}{σᵢ}, các số 0 giữ nguyên.
            3. Tính:
            = A⁺ = VΣ⁺Uᵀ
            **Cách định nghĩa khác:** A⁺ là ma trận duy nhất thỏa bốn điều kiện Moore–Penrose:
            | Số | Điều kiện | Số | Điều kiện
            | (1) | AA⁺A = A | (3) | (AA⁺)ᴴ = AA⁺
            | (2) | A⁺AA⁺ = A⁺ | (4) | (A⁺A)ᴴ = A⁺A
            Tác động lên cột của U: A⁺uᵢ = #{1}{σᵢ}vᵢ nếu σᵢ > 0, và A⁺uᵢ = 0 với các cột còn lại.`)
        },
        {
          id: 'b13-props',
          title: '3. Tính chất và các công thức tính nhanh A⁺',
          html: H(`**Chọn công thức nhanh** theo loại ma trận:
            | Nếu A… | thì A⁺ =
            | Vuông, khả nghịch | A⁻¹
            | Đủ hạng cột, r(A) = n | (AᵀA)⁻¹Aᵀ (nghịch đảo trái)
            | Đủ hạng hàng, r(A) = m | Aᵀ(AAᵀ)⁻¹ (nghịch đảo phải)
            | Hạng 1, A = σuvᵀ với ||u|| = ||v|| = 1 | #{1}{σ}vuᵀ
            | Có AAᵀ = I hoặc AᵀA = I | Aᵀ
            | Là ma trận chiếu trực giao (A² = A = Aᵀ) | A
            **Liên hệ với phép chiếu và bình phương tối thiểu:**
            - AA⁺ là ma trận chiếu lên C(A); A⁺A là ma trận chiếu lên C(Aᵀ).
            - **x⁺ = A⁺b** là nghiệm bình phương tối thiểu của Ax = b, và là nghiệm **ngắn nhất** trong số đó.
            **Tính chất đại số:** (A⁺)⁺ = A; (kA)⁺ = #{1}{k}A⁺ (k ≠ 0); (Aᵀ)⁺ = (A⁺)ᵀ; (Aᴴ)⁺ = (A⁺)ᴴ; O⁺ là ma trận 0 cỡ n × m.
            ! Nói chung (AB)⁺ ≠ B⁺A⁺ và AA⁺ ≠ I.`)
        }
      ],
      examples: [
        {
          title: 'Ví dụ 1 & 2 (13.pdf, trang 34): Ma trận khả nghịch và ma trận suy biến hạng 1',
          statementHTML: 'Tìm A⁺ cho (1) A₁ = ' + M([[1, 2], [3, 8]]) + ' và (2) A₂ = ' + M([[1, 2], [4, 8]]) + '.',
          stepsHTML: [
            'Với A₁: det(A₁) = 8 − 6 = 2 ≠ 0 ⇒ khả nghịch ⇒ A₁⁺ = A₁⁻¹ = ' + F('1', '2') + M([[8, -2], [-3, 1]]) + '.',
            'Với A₂: det(A₂) = 0 (r(A₂) = 1). Phân tích SVD cho σ₁ = √85, u₁ = (1/√17)(1, 4)ᵀ, v₁ = (1/√5)(1, 2)ᵀ.',
            'Suy ra A₂⁺ = VΣ⁺Uᵀ = (1/√85) v₁ u₁ᵀ = ' + F('1', '85') + M([[1, 4], [2, 8]]) + '.'
          ],
          toolLink: { route: '#/tools/svd', preset: 'ch13_ex2', label: 'Kiểm chứng Ví dụ 2 trên Công cụ SVD/A⁺ →' }
        },
        {
          title: 'Ví dụ 3 (13.pdf, trang 38): Đối chiếu 2 cách tính A⁺ cho ma trận 2 × 3',
          statementHTML: 'Tìm A⁺ của A = ' + M([[14, 10, 19], [-2, 20, 8]]) + ' bằng cả SVD và công thức nghịch đảo phải.',
          stepsHTML: [
            'Cách 1 (từ SVD ở Bài 11): Σ⁺ = ' + M([['1/30', 0], [0, '1/15'], [0, 0]]) + ' (cỡ 3×2). Tính A⁺ = VΣ⁺Uᵀ = ' + F('1', '450') + M([[16, -13], [-4, 22], [14, -2]]) + '.',
            'Cách 2 (nghịch đảo phải vì r(A) = 2 = m): AAᵀ = ' + M([[657, 324], [324, 468]]) + ', det(AAᵀ) = 450² = 202500. Suy ra A⁺ = Aᵀ(AAᵀ)⁻¹ = ' + F('1', '450') + M([[16, -13], [-4, 22], [14, -2]]) + ' (khớp hoàn toàn!).'
          ],
          toolLink: { route: '#/tools/svd', preset: 'ch11_ex1', label: 'Chạy Ví dụ 3 trên Công cụ SVD/A⁺ →' }
        }
      ],
      cautions: [
        {
          title: 'Cẩn trọng với kích thước và điều kiện của (AB)⁺',
          body: 'Khác với ma trận nghịch đảo thông thường (AB)⁻¹ = B⁻¹A⁻¹, đẳng thức (AB)⁺ = B⁺A⁺ nói chung KHÔNG đúng với mọi ma trận chữ nhật; và phải luôn nhớ Σ⁺ có cỡ n × m (chuyển vị kích thước so với Σ cỡ m × n).'
        }
      ],
      mistakes: [
        'Viết sai thứ tự thành UΣ⁺Vᵀ thay vì đúng là A⁺ = VΣ⁺Uᵀ.',
        'Lấy nghịch đảo các phần tử 0 trên đường chéo Σ (quy tắc đúng: giữ nguyên 0, chỉ nghịch đảo σᵢ > 0).',
        'Dùng nhầm công thức nghịch đảo trái (AᵀA)⁻¹Aᵀ cho ma trận nằm ngang (m < n, thiếu hạng cột).'
      ],
      quickCheck: {
        questionHTML: 'Cho ma trận A cỡ 2 × 3 có hạng r(A) = 2. Kích thước của ma trận giả nghịch đảo A⁺ là bao nhiêu và công thức nhanh nào áp dụng được?',
        options: [
          { id: 'a', text: 'Cỡ 3 × 2 và A⁺ = Aᵀ(AAᵀ)⁻¹', correct: true },
          { id: 'b', text: 'Cỡ 3 × 2 và A⁺ = (AᵀA)⁻¹Aᵀ', correct: false },
          { id: 'c', text: 'Cỡ 2 × 3 và A⁺ = Aᵀ(AAᵀ)⁻¹', correct: false },
          { id: 'd', text: 'Không tồn tại A⁺ vì A không vuông', correct: false }
        ],
        hint: 'A⁺ luôn có cỡ n × m; khi r(A) = m thì AAᵀ cỡ m × m khả nghịch.',
        explanation: 'A cỡ 2×3 ⇒ A⁺ cỡ 3×2. Vì r(A) = 2 = m (đủ hạng hàng), A có nghịch đảo phải A⁺ = Aᵀ(AAᵀ)⁻¹.'
      },
      relatedTools: [
        { route: '#/tools/svd', label: 'Công cụ SVD & Ma trận giả nghịch đảo A⁺' },
        { route: '#/tools/projection', label: 'Xem ứng dụng x⁺ = A⁺b trong Công cụ Bình phương tối thiểu' }
      ]
    }
  ];

  global.MATHHELP_LESSONS = LESSONS;
})(window);
