/* ==========================================================================
   MathHelp — Complete Course Lesson Library (Bài 1–13)
   Grounded directly in the uploaded lecture materials (Bài 1–13).
   Deep interactive coverage for Bài 9, 10, 11, 13 with verified math notes.
   ========================================================================== */
(function (global) {
  'use strict';

  const MR = global.MathRender;
  const M = (rows, opts) => MR.matrixHTML(rows, opts);
  const V = (arr, opts) => MR.vecHTML(arr, opts);
  const F = (num, den) => MR.fracHTML(num, den);
  const EQ = (html) => MR.eqBlockHTML(html);
  const SYS = (lines) => MR.systemHTML(lines);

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
        'Cộng, trừ hai véc tơ và nhân véc tơ với một số thực. Tính tích vô hướng và độ dài véc tơ trong ℝⁿ.',
        'Nhận diện ma trận vuông, tam giác trên/dưới, đường chéo, đơn vị I, không O, đối xứng và hoán vị.',
        'Thực hiện phép nhân ma trận thông thường, phép nhân Hadamard (A ⊙ B), chuyển vị Aᵀ và chuyển vị liên hợp Aᴴ.',
        'Nhận biết ma trận bậc thang và xác định đúng các phần tử trụ.'
      ],
      sections: [
        {
          id: 'b1-vec',
          title: 'I. Tọa độ và phép toán véc tơ',
          html:
            '<p>Trong ℝⁿ, có thể viết cùng một bộ tọa độ theo hàng hoặc theo cột. Khi nhân ma trận với véc tơ, ta dùng cột. Cho u = (x₁,…,xₙ)ᵀ, v = (y₁,…,yₙ)ᵀ và λ ∈ ℝ.</p>' +
            EQ('(u ± v)ᵢ = xᵢ ± yᵢ, &nbsp; (λu)ᵢ = λxᵢ') +
            EQ('u · v = x₁y₁ + … + xₙyₙ, &nbsp; ‖u‖ = √(u · u)') +
            '<p>Với u = (1, 2)ᵀ và v = (3, −1)ᵀ, ta được u + v = (4, 1)ᵀ, 2u = (2, 4)ᵀ, u · v = 1 và ‖u‖ = √5. Tích vô hướng cho một số, còn phép nhân với λ cho một véc tơ.</p>'
        },
        {
          id: 'b1-mat',
          title: 'II. Nhận diện ma trận và thực hiện phép tính',
          html:
            '<p>Ma trận A = [a<sub>ij</sub>] cỡ m × n có m hàng và n cột. Chỉ số i xác định hàng, j chỉ cột. Hai ma trận bằng nhau khi cùng cỡ và bằng nhau ở mọi vị trí.</p>' +
            '<ul><li><strong>Ma trận vuông</strong> cấp n có n hàng và n cột. Đường chéo chính gồm các phần tử a<sub>ii</sub>.</li><li><strong>Tam giác trên</strong> có các phần tử dưới đường chéo chính bằng 0. Tam giác dưới có các phần tử phía trên bằng 0. Ma trận đường chéo thỏa cả hai điều kiện.</li><li><strong>Ma trận đơn vị I</strong> là ma trận đường chéo có mọi phần tử trên đường chéo chính bằng 1. Ma trận không O có tất cả phần tử bằng 0 và có thể là ma trận chữ nhật.</li><li><strong>Đối xứng</strong> nghĩa là Aᵀ = A. Ma trận hoán vị thu được khi đổi thứ tự các hàng của I, mỗi hàng và mỗi cột có đúng một số 1.</li></ul>' +
            '<p>Cộng, trừ hai ma trận cùng cỡ hoặc nhân với một số được thực hiện theo từng phần tử. Nếu x ∈ ℝⁿ, thành phần thứ i của Ax là tích vô hướng của hàng i với x. Ví dụ, hàng (1, 0, −1, 4) nhân với (1, 2, 3, 4)ᵀ cho 1 − 3 + 16 = 14.</p>' +
            '<p><strong>Nhân ma trận.</strong> Với A cỡ m × n và B cỡ n × p, AB có cỡ m × p. Cột j của AB chính là A nhân với cột j của B.</p>' +
            EQ('(AB)<sub>ij</sub> = ∑<sub>k=1</sub><sup>n</sup> a<sub>ik</sub>b<sub>kj</sub>') +
            '<p>Khi kích thước phù hợp, (AB)C = A(BC), A(B + C) = AB + AC và IₘA = AIₙ = A. Nói chung AB ≠ BA. Tích AB = O vẫn có thể xảy ra khi cả hai thừa số đều khác O. Lũy thừa Aᵏ là tích k lần cùng một ma trận vuông với k nguyên dương.</p>' +
            '<p><strong>Nhân Hadamard.</strong> Với hai ma trận cùng cỡ, (A ⊙ B)<sub>ij</sub> = a<sub>ij</sub>b<sub>ij</sub>. Phép nhân này giao hoán, có phần tử đơn vị là ma trận toàn số 1. Nghịch đảo theo Hadamard chỉ tồn tại khi mọi phần tử khác 0 và được tính bằng cách lấy nghịch đảo từng phần tử.</p>' +
            '<p><strong>Chuyển vị.</strong> Aᵀ đổi hàng thành cột. Aᴴ còn lấy liên hợp phức nên phần tử 2 − 3i chuyển thành 2 + 3i ở vị trí đối xứng. Với ma trận thực, Aᴴ = Aᵀ.</p>' +
            EQ('(Aᵀ)ᵀ = A, &nbsp; (A + B)ᵀ = Aᵀ + Bᵀ, &nbsp; (AB)ᵀ = BᵀAᵀ')
        },
        {
          id: 'b1-echelon',
          title: 'III. Ma trận bậc thang và phần tử trụ',
          html:
            '<p>Phần tử khác 0 đầu tiên từ trái sang trên mỗi hàng khác 0 là <strong>trụ</strong>. Ở dạng bậc thang, các hàng toàn số 0 nằm dưới mọi hàng khác 0, và trụ của hàng sau phải nằm bên phải trụ của hàng trước. Vì thế mọi phần tử dưới mỗi trụ đều bằng 0.</p>' +
            EQ(M([[0,5,0,4],[0,0,1,2],[0,0,0,'−3'],[0,0,0,0]])) +
            '<p>Các trụ 5, 1, −3 nằm lần lượt ở cột 2, 3, 4. Trụ không bắt buộc bằng 1.</p>'
        }
      ],
      examples: [
        {
          title: 'Nhân từng phần tử và xét nghịch đảo Hadamard',
          statementHTML: 'Cho A có hai hàng (1, 2, 3), (4, 5, 6) và B có hai hàng (9, 4, 1), (8, 7, 0). Tính A ⊙ B.',
          stepsHTML: [
            'Nhân cùng vị trí cho hai hàng (9, 8, 3) và (32, 35, 0). Tích thông thường AB không xác định vì 3 ≠ 2.',
            'Nghịch đảo Hadamard của A có hai hàng (1, 1/2, 1/3) và (1/4, 1/5, 1/6). B không có nghịch đảo Hadamard vì b₂₃ = 0.'
          ]
        },
        {
          title: 'So sánh AB và BA',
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
          { id: 'a', text: '2 × 2', correct: false },
          { id: 'b', text: '3 × 4', correct: true },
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
      sections: [
        {
          id: 'b2-gauss',
          title: 'I. Biểu diễn hệ và khử Gauss',
          html:
            '<p>Với m phương trình, n ẩn, A là ma trận hệ số m × n, x là cột ẩn và b là cột vế phải. Ma trận mở rộng [A | b] giữ nguyên thứ tự các ẩn, kể cả hệ số bằng 0.</p>' +
            '<ul><li><strong>Dạng hàng</strong> viết một phương trình cho mỗi hàng, ∑ⱼ aᵢⱼxⱼ = bᵢ.</li><li><strong>Dạng cột</strong> viết x₁a₁ + … + xₙaₙ = b, trong đó aⱼ là cột j của A.</li><li><strong>Dạng ma trận</strong> gói cả hệ thành Ax = b.</li></ul>' +
            '<p>Đưa [A | b] về bậc thang bằng ba phép biến đổi tương đương. Có thể đổi chỗ hai hàng, nhân một hàng với số khác 0 hoặc cộng một bội của hàng khác vào một hàng. Áp dụng thao tác cho cả vế phải.</p>' +
            '<p>Nếu có hàng [0 … 0 | c] với c ≠ 0 thì hệ vô nghiệm. Nếu không, ẩn ứng với cột trụ của A là <strong>biến trụ</strong>. Đặt tham số cho các biến tự do rồi thế ngược từ hàng cuối khác 0 lên trên. Hệ tam giác có đường chéo khác 0 được giải trực tiếp bằng cách này.</p>' +
            '<p><strong>Biện luận.</strong> Với hệ x + 2y + z = m, x + y + (m − 2)z = 1, x + 2y + mz = 2, lấy phương trình cuối trừ phương trình đầu được (m − 1)z = 2 − m. Khi m = 1, hệ vô nghiệm. Khi m ≠ 1, tìm z trước, rồi y = m − 1 + (m − 3)z và x = m − 2y − z.</p>'
        },
        {
          id: 'b2-inv',
          title: 'II. Ma trận nghịch đảo và phương trình ma trận',
          html:
            '<p>Ma trận vuông A khả nghịch nếu có B sao cho AB = BA = I. Khi đó B duy nhất và được ký hiệu A⁻¹. Với A cấp 2, điều kiện là ad − bc ≠ 0.</p>' +
            EQ('A = ' + M([['a','b'],['c','d']]) + ', &nbsp; A⁻¹ = ' + F('1','ad − bc') + M([['d','−b'],['−c','a']])) +
            '<p>Với A, B khả nghịch cùng cấp và k ≠ 0, ta có (AB)⁻¹ = B⁻¹A⁻¹, (kA)⁻¹ = k⁻¹A⁻¹ và (Aᵀ)⁻¹ = (A⁻¹)ᵀ.</p>' +
            '<ul><li>Ax = b cho x = A⁻¹b. Tương tự, AX = B cho X = A⁻¹B.</li><li>XA = B cho X = BA⁻¹. Với AXB = C, nhân trái bởi A⁻¹ và nhân phải bởi B⁻¹ để được X = A⁻¹CB⁻¹.</li></ul>' +
            '<p><strong>Gauss–Jordan.</strong> Ghép [A | I] để giải đồng thời các hệ Axⱼ = eⱼ. Dùng phép biến đổi hàng đưa vế trái về I, vế phải khi đó là A⁻¹. Nếu bên trái thiếu trụ, A không khả nghịch.</p>'
        }
      ],
      examples: [
        {
          title: 'Giải hệ bậc thang có một biến tự do',
          statementHTML: 'Giải hệ x₁ − x₂ + x₃ − x₄ = 3, −x₂ − 5x₃ + x₄ = 1, −2x₄ = 2.',
          stepsHTML: [
            'Các cột trụ là 1, 2, 4. Đặt x₃ = t tùy ý.',
            'Từ dưới lên, x₄ = −1 và x₂ = −2 − 5t. Thay vào hàng đầu được x₁ = −6t.',
            'Vậy x = (−6t, −2 − 5t, t, −1)ᵀ với t ∈ ℝ. Các hệ số của t triệt tiêu trong cả ba phương trình.'
          ]
        },
        {
          title: 'Tìm nghịch đảo cấp 3 bằng Gauss–Jordan',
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
          { id: 'a', text: 'X = B⁻¹CA⁻¹', correct: false },
          { id: 'b', text: 'X = CA⁻¹B⁻¹', correct: false },
          { id: 'c', text: 'X = A⁻¹B⁻¹C', correct: false },
          { id: 'd', text: 'X = A⁻¹CB⁻¹', correct: true }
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
      sections: [
        {
          id: 'b3-def',
          title: 'I. Tính định thức và khai triển Laplace',
          html:
            '<p>Định thức gán cho mỗi ma trận vuông A một số det(A), còn viết là |A|. Ở cấp 1, det([a]) = a. Ở cấp 2, lấy tích đường chéo chính trừ tích đường chéo phụ.</p>' +
            EQ('det ' + M([['a','b'],['c','d']]) + ' = ad − bc') +
            '<p>Riêng cấp 3 có thể dùng quy tắc Sarrus. Cộng ba tích theo đường chéo xuôi rồi trừ ba tích theo chiều ngược lại. Với cấp bất kỳ, xóa hàng i, cột j để được ma trận con M<sub>ij</sub>. Phần phụ đại số là C<sub>ij</sub> = (−1)<sup>i+j</sup> det(M<sub>ij</sub>).</p>' +
            EQ('det A = ∑ⱼ aᵢⱼCᵢⱼ = ∑ₖ aₖⱼCₖⱼ') +
            '<p>Tổng đầu cố định hàng i, tổng sau cố định cột j. Chọn hàng hoặc cột nhiều số 0 để giảm số định thức con cần tính.</p>' +
            '<ul><li>Đổi chỗ hai hàng làm định thức đổi dấu. Nhân một hàng với t cho định thức mới bằng t lần định thức cũ. Định thức tuyến tính theo từng hàng khi các hàng khác cố định.</li><li>Cộng bội của một hàng vào hàng khác giữ nguyên định thức. Một hàng toàn 0 hoặc hai hàng tỉ lệ làm định thức bằng 0. Các quy tắc này cũng đúng cho cột.</li><li>Định thức ma trận tam giác là tích các phần tử trên đường chéo chính. Do đó det I = 1.</li></ul>' +
            '<p>Với A, B vuông cùng cấp n, det(Aᵀ) = det A và det(AB) = det A · det B. Suy ra det(Aᵏ) = (det A)ᵏ với k nguyên dương. Nhân toàn bộ A với t tác động lên cả n hàng nên det(tA) = tⁿ det A.</p>'
        },
        {
          id: 'b3-app',
          title: 'II. Quy tắc Cramer và nghịch đảo',
          html:
            '<p>A vuông khả nghịch khi và chỉ khi det A ≠ 0. Khi đó det(A⁻¹) = 1/det A. Hệ Ax = b có nghiệm duy nhất. Thay cột j của A bằng b để lập Bⱼ, rồi dùng quy tắc Cramer.</p>' +
            EQ('xⱼ = det(Bⱼ) / det(A)') +
            '<p>Nếu det A = 0 thì không thể chia theo công thức trên. Cần khử Gauss để phân biệt vô nghiệm và vô số nghiệm.</p>' +
            EQ('A⁻¹ = ' + F('1','det A') + ' Cᵀ, &nbsp; C = [Cᵢⱼ]') +
            '<p>Phải chuyển vị ma trận phần phụ đại số vì ACᵀ = (det A)I.</p>'
        }
      ],
      examples: [
        {
          title: 'Dùng quy tắc Cramer',
          statementHTML: 'Giải hệ 3x₁ + 2x₂ + x₃ = 5, 2x₁ + 3x₂ + x₃ = 1, 2x₁ + x₂ + 3x₃ = 11.',
          stepsHTML: [
            'Khai triển theo hàng đầu cho det A = 3(9 − 1) − 2(6 − 2) + (2 − 6) = 12.',
            'Lần lượt thay từng cột bằng (5, 1, 11)ᵀ, ta được 24, −24 và 36.',
            'Chia cho 12 được (2, −2, 3)ᵀ. Thay lại cho ba vế trái bằng 5, 1, 11.'
          ]
        },
        {
          title: 'Tính định thức cấp 4 bằng đưa về tam giác',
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
        'Phân biệt và mô tả bốn không gian con của A cỡ m × n: C(A) ⊂ ℝᵐ, N(A) ⊂ ℝⁿ, C(Aᵀ) ⊂ ℝⁿ và N(Aᵀ) ⊂ ℝᵐ.'
      ],
      sections: [
        {
          id: 'b4-subspace',
          title: 'I. Không gian véc tơ, không gian con và tập sinh',
          html:
            '<p>Một không gian véc tơ thực V là tập khác rỗng, đóng với phép cộng và nhân với số thực. Với u, v, w ∈ V và a, b ∈ ℝ, tám tính chất có thể ghi thành hai nhóm.</p>' +
            '<ul><li>Phép cộng giao hoán, kết hợp, có véc tơ không và mỗi u có véc tơ đối −u.</li><li>Phép nhân thỏa a(u + v) = au + av, (a + b)u = au + bu, (ab)u = a(bu) và 1u = u.</li></ul>' +
            '<p>Các ví dụ gồm ℝⁿ, tập đa thức thực bậc không quá n cùng với đa thức không, và tập ma trận thực cùng cỡ.</p>' +
            '<p>Để kiểm tra W ⊆ V là <strong>không gian con</strong>, kiểm tra 0 ∈ W, u + v ∈ W và au ∈ W với mọi u, v ∈ W và mọi a ∈ ℝ. Chẳng hạn, x₁ + x₃ = m xác định không gian con của ℝ³ đúng khi m = 0. Nếu m ≠ 0 thì gốc tọa độ không thuộc tập này.</p>' +
            EQ('span(v₁,…,vₖ) = {a₁v₁ + … + aₖvₖ | aᵢ ∈ ℝ}') +
            '<p>Tập các tổ hợp tuyến tính này chứa 0 và đóng với cả hai phép toán nên luôn là một không gian con.</p>'
        },
        {
          id: 'b4-four',
          title: 'II. Bốn không gian con của ma trận',
          html:
            '<p>Cho A cỡ m × n. Phép nhân x ↦ Ax đưa véc tơ có n thành phần sang véc tơ có m thành phần. Dựa vào kích thước đầu vào và đầu ra, ta ghép được hai cặp không gian.</p>' +
            '<ul><li>Trong ℝᵐ, <strong>không gian cột</strong> C(A) = {Ax </li><li> x ∈ ℝⁿ} gồm mọi tổ hợp tuyến tính của các cột. <strong>Không gian nghiệm trái</strong> N(Aᵀ) = {y ∈ ℝᵐ </li><li> Aᵀy = 0}.</li><li>Trong ℝⁿ, <strong>không gian hàng</strong> C(Aᵀ) = {Aᵀy </li><li> y ∈ ℝᵐ} sinh bởi các hàng viết thành cột. <strong>Không gian nghiệm</strong> N(A) = {x ∈ ℝⁿ </li><li> Ax = 0}.</li></ul>' +
            '<p>Hệ Ax = b có nghiệm đúng khi b ∈ C(A). Còn N(A) mô tả những thay đổi của x không làm thay đổi Ax.</p>'
        }
      ],
      examples: [
        {
          title: 'Xác định đồng thời bốn không gian con',
          statementHTML: 'A có hai hàng (1, −2, 3) và (−2, 4, −6). Hãy mô tả các không gian của A.',
          stepsHTML: [
            'Hàng thứ hai bằng −2 lần hàng đầu. Do đó C(Aᵀ) = span{(1, −2, 3)ᵀ}. Các cột là bội của cột đầu nên C(A) = span{(1, −2)ᵀ}.',
            'Từ x₁ = 2x₂ − 3x₃ suy ra N(A) = span{(2, 1, 0)ᵀ, (−3, 0, 1)ᵀ}.',
            'Aᵀy = 0 cho y₁ − 2y₂ = 0, nên N(Aᵀ) = span{(2, 1)ᵀ}.'
          ]
        },
        {
          title: 'Mô tả N(B) và C(A)',
          statementHTML: 'Với A = ' + M([[1, 2], [3, 6]]) + ' và B = ' + M([[1, -2], [-2, 4]]) + ', mô tả C(A) và N(B).',
          stepsHTML: [
            'C(A) = {x₁(1,3)ᵀ + x₂(2,6)ᵀ} = {(x₁ + 2x₂)(1,3)ᵀ}: là đường thẳng qua gốc tọa độ trong ℝ² có véc tơ chỉ phương (1, 3).',
            'Bx = 0 ⇔ x₁ − 2x₂ = 0 ⇒ N(B) = {x₂(2, 1)ᵀ | x₂ ∈ ℝ}: là đường thẳng có véc tơ chỉ phương (2, 1).'
          ]
        }
      ],
      cautions: [
        {
          title: 'Số ẩn bằng số cột của ma trận hệ số',
          body: 'Nếu C có các hàng (1, 1), (2, 2), (3, 3) thì hàng cuối cho 3x₁ + 3x₂ = 0. Ma trận có hai cột nên chỉ có hai ẩn. Cả ba phương trình đều cho x₂ = −x₁ và N(C) = span{(1, −1)ᵀ}.'
        }
      ],
      mistakes: [
        'Nhầm không gian chứa C(A) (nằm trong ℝᵐ, số thành phần bằng số hàng) với N(A) (nằm trong ℝⁿ, số thành phần bằng số cột).'
      ],
      quickCheck: {
        questionHTML: 'Cho ma trận A cỡ 3 × 5. Không gian nghiệm N(A) là không gian con của không gian nào?',
        options: [
          { id: 'a', text: 'ℝ³', correct: false },
          { id: 'b', text: 'ℝ⁸', correct: false },
          { id: 'c', text: 'ℝ⁵', correct: true },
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
      sections: [
        {
          id: 'b5-rank',
          title: 'I. Hạng và số nghiệm của hệ',
          html:
            '<p>Khử hàng đưa A cỡ m × n về dạng bậc thang U. Số trụ của U là hạng r(A). Hạng bằng 0 đúng khi A = O. Ma trận vuông cấp n có hạng n đúng khi định thức khác 0.</p>' +
            EQ('r(A) = r(Aᵀ) ≤ min(m, n)') +
            '<p>So sánh hạng của A và [A | b] sau khi khử cùng một lượt.</p>' +
            '<ul><li>Nếu r(A) &lt; r([A </li><li> b]), cột cuối tạo thêm trụ. Khi đó có phương trình 0 = c với c ≠ 0, nên hệ vô nghiệm.</li><li>Nếu hai hạng cùng bằng r, hệ có nghiệm. Khi r = n nghiệm là duy nhất, khi r &lt; n có n − r biến tự do và vô số nghiệm.</li></ul>' +
            '<p>Hệ Ax = 0 luôn có nghiệm x = 0. Đây là nghiệm duy nhất đúng khi r(A) = n.</p>'
        },
        {
          id: 'b5-sol',
          title: 'II. Nghiệm đặc biệt, nghiệm riêng và nghiệm tổng quát',
          html:
            '<p>Với k = n − r biến tự do, lần lượt cho một biến tự do bằng 1 và các biến tự do còn lại bằng 0. Giải Ax = 0 để thu được k nghiệm đặc biệt s₁,…,sₖ. Chúng sinh ra N(A).</p>' +
            '<p>Với hệ Ax = b có nghiệm, đặt các biến tự do bằng 0 rồi thế ngược để được một nghiệm riêng xₚ. Hiệu hai nghiệm bất kỳ thuộc N(A) vì A(x − xₚ) = b − b = 0.</p>' +
            EQ('x = xₚ + c₁s₁ + … + cₖsₖ, &nbsp; cᵢ ∈ ℝ') +
            '<p>Ngược lại, cộng bất kỳ véc tơ nào trong N(A) vào xₚ vẫn cho một nghiệm của hệ. Khi k = 0, chỉ còn xₚ.</p>'
        }
      ],
      examples: [
        {
          title: 'Biện luận theo vế phải',
          statementHTML: 'Xét x + 2y − z = a, 2x + 5y + 2z = b và 3x + 7y + z = c.',
          stepsHTML: [
            'Trừ hai lần hàng đầu khỏi hàng hai, ta có y + 4z = b − 2a. Hai hàng đầu độc lập.',
            'Vế trái phương trình thứ ba bằng tổng hai vế trái trước. Khử tiếp cho 0 = c − b − a.',
            'Nếu c ≠ a + b, hệ vô nghiệm. Nếu c = a + b, hạng bằng 2, đặt z = t thì y = b − 2a − 4t và x = 5a − 2b + 9t.'
          ]
        },
        {
          title: 'Cấu trúc nghiệm tổng quát',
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
          { id: 'a', text: '2', correct: false },
          { id: 'b', text: '3', correct: true },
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
      sections: [
        {
          id: 'b6-li',
          title: 'I. Độc lập tuyến tính, tập sinh và cơ sở',
          html:
            '<p>Đặt A = [v₁ … vₙ] với vᵢ ∈ ℝᵐ. Hệ véc tơ độc lập tuyến tính khi tổ hợp x₁v₁ + … + xₙvₙ chỉ bằng 0 nếu mọi hệ số bằng 0.</p>' +
            EQ('Ax = 0 chỉ có nghiệm x = 0 ⇔ r(A) = n') +
            '<p>Khi n &gt; m, các véc tơ phụ thuộc tuyến tính. Khi n = m, có thể kiểm tra độc lập bằng det A ≠ 0.</p>' +
            '<p>Hệ sinh V nếu mọi véc tơ của V là tổ hợp tuyến tính của hệ. Một <strong>cơ sở</strong> vừa sinh V vừa độc lập, nên các hệ số biểu diễn là duy nhất. Mọi cơ sở của V hữu hạn chiều có cùng số phần tử, gọi là dim V.</p>' +
            '<p>Trong ℝ², e₁ = (1, 0)ᵀ và e₂ = (0, 1)ᵀ tạo thành cơ sở chính tắc. Thêm (1, 1)ᵀ vẫn sinh ℝ², nhưng hệ mới phụ thuộc vì véc tơ thêm vào bằng e₁ + e₂.</p>'
        },
        {
          id: 'b6-fourdim',
          title: 'II. Tìm cơ sở của bốn không gian con',
          html:
            '<p>Với A cỡ m × n có hạng r, khử hàng để xác định cột trụ và biến tự do.</p>' +
            '<ul><li><strong>C(A)</strong> có chiều r. Lấy các cột của A ban đầu tại chỉ số cột trụ.</li><li><strong>C(Aᵀ)</strong> có chiều r. Lấy các hàng khác 0 của dạng bậc thang. Nếu cần chọn hàng gốc, hãy tìm các cột trụ của Aᵀ.</li><li><strong>N(A)</strong> có chiều n − r. Lấy các nghiệm đặc biệt của Ax = 0.</li><li><strong>N(Aᵀ)</strong> có chiều m − r. Lấy các nghiệm đặc biệt của Aᵀy = 0.</li></ul>' +
            '<p>Nếu W được cho bằng tập sinh, ghép các véc tơ thành cột rồi tìm cơ sở của không gian cột. Nếu W được cho bằng hệ thuần nhất, tìm cơ sở của không gian nghiệm.</p>'
        }
      ],
      examples: [
        {
          title: 'Tìm cơ sở từ một tập sinh và từ hai phương trình',
          statementHTML: 'Cho v₁ = (2, −1, 4)ᵀ, v₂ = (4, 2, 3)ᵀ và v₃ = (2, 7, −6)ᵀ. Xét W = span{v₁, v₂, v₃}.',
          stepsHTML: [
            'Ta có v₃ = −3v₁ + 2v₂. Hai véc tơ đầu không tỉ lệ nên chúng là một cơ sở và dim W = 2.',
            'Xét riêng không gian nghiệm của 2x₁ + 3x₂ − x₃ = 0 và x₁ + 5x₂ − x₃ = 0. Lấy hiệu cho x₁ = 2x₂, thế lại cho x₃ = 7x₂.',
            'Mọi nghiệm có dạng t(2, 1, 7)ᵀ. Một cơ sở là {(2, 1, 7)ᵀ}, số chiều bằng 1.'
          ]
        },
        {
          title: 'Bốn không gian con của A cỡ 3 × 4',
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
          { id: 'a', text: 'dim N(A) = 1 và dim N(Aᵀ) = 3', correct: false },
          { id: 'b', text: 'dim N(A) = 3 và dim N(Aᵀ) = 3', correct: false },
          { id: 'c', text: 'dim N(A) = 3 và dim N(Aᵀ) = 1', correct: true },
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
      title: 'Giá trị riêng, véc tơ riêng và chéo hóa ma trận',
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
      sections: [
        {
          id: 'b7-eig',
          title: 'I. Tìm giá trị riêng và véc tơ riêng',
          html:
            '<p>Với ma trận vuông A cấp n, số λ là giá trị riêng nếu có x ≠ 0 sao cho Ax = λx. Điều này tương đương với việc A − λI thiếu hạng.</p>' +
            EQ('det(A − λI) = 0') +
            '<p>Giải phương trình đặc trưng để tìm λ. Với từng nghiệm, giải (A − λI)x = 0. Toàn bộ nghiệm tạo thành không gian riêng, trong đó chỉ các véc tơ khác 0 là véc tơ riêng.</p>' +
            '<p>Tính cả bội đại số và các nghiệm phức nếu có, tổng các giá trị riêng bằng vết tr(A) = ∑ᵢaᵢᵢ, tích bằng det A. Dùng hai đẳng thức này để kiểm tra kết quả.</p>' +
            '<p>Nếu Ax = λx thì Aᵏx = λᵏx với k nguyên dương và (aA + bI)x = (aλ + b)x. Nếu A khả nghịch thì λ ≠ 0 và A⁻¹x = (1/λ)x.</p>'
        },
        {
          id: 'b7-diag',
          title: 'II. Chéo hóa và tính lũy thừa',
          html:
            '<p>A chéo hóa được trên trường đang xét khi và chỉ khi có n véc tơ riêng độc lập tuyến tính trên trường đó. Đặt S = [v₁ … vₙ], Λ = diag(λ₁,…,λₙ). Mỗi cột của AS bằng cột tương ứng của SΛ.</p>' +
            EQ('AS = SΛ ⇔ S⁻¹AS = Λ ⇒ Aᵏ = SΛᵏS⁻¹') +
            '<p>Chỉ cần nâng từng λᵢ lên lũy thừa k. Nếu một giá trị riêng lặp, phải đếm số véc tơ riêng độc lập tìm được, không đếm số lần lặp của nghiệm.</p>' +
            EQ('B = ' + M([[1,'−2'],[1,3]]) + ', &nbsp; det(B − λI) = λ² − 4λ + 5') +
            '<p>B có hai nghiệm 2 ± i nên chéo hóa được trên ℂ với các véc tơ (−1 ± i, 1)ᵀ tương ứng. Trên ℝ, B không có giá trị riêng thực.</p>'
        }
      ],
      examples: [
        {
          title: 'Chéo hóa và tính Aⁿ',
          statementHTML: 'Cho A = ' + M([[1, -2], [1, 4]]) + '. Chéo hóa A và tính Aⁿ.',
          stepsHTML: [
            '|A − λI| = (1 − λ)(4 − λ) + 2 = λ² − 5λ + 6 = 0 ⇒ λ₁ = 2, λ₂ = 3.',
            'Véc tơ riêng: v₁ = (−2, 1)ᵀ ứng với λ₁ = 2; v₂ = (−1, 1)ᵀ ứng với λ₂ = 3.',
            'Lập S = ' + M([[-2, -1], [1, 1]]) + ', S⁻¹ = ' + M([[-1, -1], [1, 2]]) + ', Λ = ' + M([[2, 0], [0, 3]]) + ' ⇒ Aⁿ = SΛⁿS⁻¹. Đặt a = 2ⁿ, b = 3ⁿ. Nhân ra, hai hàng của Aⁿ là (2a − b, 2a − 2b) và (b − a, 2b − a). Lấy n = 100 để tính A¹⁰⁰, hoặc n = 1 để kiểm tra lại A.'
          ]
        }
      ],
      mistakes: [
        'Tưởng mọi ma trận vuông đều chéo hóa được (ví dụ A = [[1, 1], [0, 1]] có nghiệm kép λ = 1 nhưng chỉ có một hướng riêng độc lập nên không chéo hóa được).',
        'Xếp sai thứ tự cột trong S so với thứ tự giá trị riêng trên đường chéo Λ.'
      ],
      quickCheck: {
        questionHTML: 'Biết ma trận vuông A cấp 2 có hai giá trị riêng là λ₁ = 2 và λ₂ = −3. Khi đó tr(A) và det(A) bằng bao nhiêu?',
        options: [
          { id: 'a', text: 'tr(A) = 5 và det(A) = 6', correct: false },
          { id: 'b', text: 'tr(A) = −6 và det(A) = −1', correct: false },
          { id: 'c', text: 'Không đủ dữ kiện xác định', correct: false },
          { id: 'd', text: 'tr(A) = −1 và det(A) = −6', correct: true }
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
      sections: [
        {
          id: 'b8-orth',
          title: 'I. Trực giao và phần bù trực giao',
          html:
            '<p>Hai véc tơ trực giao khi u · v = 0. Hai không gian con trực giao nếu mỗi véc tơ của không gian này vuông góc với mọi véc tơ của không gian kia. Với W ⊆ ℝⁿ, tập tất cả các véc tơ vuông góc với W là W<sup>⊥</sup>.</p>' +
            EQ('N(A) = C(Aᵀ)<sup>⊥</sup>, &nbsp; N(Aᵀ) = C(A)<sup>⊥</sup>') +
            '<p>Thật vậy, Ax = 0 nghĩa là x vuông góc với từng hàng của A, nên cũng vuông góc với mọi tổ hợp tuyến tính của các hàng. Lập luận đảo lại cho chiều ngược. Thay A bằng Aᵀ được đẳng thức thứ hai.</p>' +
            '<p>Ví dụ, mặt phẳng S xác định bởi x₁ + x₂ + x₃ = 0 có S<sup>⊥</sup> = span{(1, 1, 1)ᵀ}.</p>'
        },
        {
          id: 'b8-gs',
          title: 'II. Gram–Schmidt và ma trận trực giao',
          html:
            '<p>Một hệ trực giao gồm các véc tơ đôi một vuông góc. Hệ trực chuẩn còn yêu cầu từng véc tơ có độ dài 1. Với hệ độc lập v₁,…,vₖ, đặt u₁ = v₁. Ở bước j, trừ khỏi vⱼ từng hình chiếu lên các hướng đã dựng.</p>' +
            EQ('uⱼ = vⱼ − ∑<sub>i&lt;j</sub> [(vⱼ · uᵢ)/(uᵢ · uᵢ)] uᵢ, &nbsp; qⱼ = uⱼ/‖uⱼ‖') +
            '<p>Các qⱼ tạo thành cơ sở trực chuẩn của cùng không gian sinh. Nếu gặp uⱼ = 0 thì véc tơ đầu vào tương ứng phụ thuộc vào các véc tơ trước, không thể chia cho độ dài 0.</p>' +
            '<p>Ma trận vuông Q trực giao khi QᵀQ = I, tức Q⁻¹ = Qᵀ. Các hàng và các cột đều tạo hệ trực chuẩn. Do đó det Q = ±1, (Qu) · (Qv) = u · v và ‖Qu‖ = ‖u‖.</p>' +
            '<p>Để kiểm tra, tính tích vô hướng của mỗi cặp cột, kể cả cột với chính nó. Kết quả phải bằng 1 trên đường chéo và 0 ngoài đường chéo. Thuật toán trực tiếp dùng O(n³) phép toán cho ma trận cấp n.</p>'
        }
      ],
      examples: [
        {
          title: 'Tìm phần bù trực giao của một không gian sinh',
          statementHTML: 'W sinh bởi (1, 2, 3, 4) và (2, 5, 3, 1). Tìm W<sup>⊥</sup>.',
          stepsHTML: [
            'Xếp hai véc tơ thành hàng của A. Khi đó W<sup>⊥</sup> = N(A). Lấy hàng hai trừ hai lần hàng một được (0, 1, −3, −7).',
            'Suy ra x₂ = 3x₃ + 7x₄ và x₁ = −9x₃ − 18x₄.',
            'Chọn lần lượt (x₃, x₄) bằng (1, 0) và (0, 1). Một cơ sở là {(−9, 3, 1, 0)ᵀ, (−18, 7, 0, 1)ᵀ}.'
          ]
        },
        {
          title: 'Trực giao hóa Gram–Schmidt',
          statementHTML: 'Trực giao hóa v₁ = (1, −1, 0, 0), v₂ = (0, 1, −1, 0), v₃ = (0, 0, 1, −1).',
          stepsHTML: [
            'Đặt u₁ = v₁ = (1, −1, 0, 0) có u₁·u₁ = 2.',
            'u₂ = a u₁ + v₂ với a = −(u₁·v₂)/(u₁·u₁) = −(−1)/2 = 1/2 ⇒ u₂ = (1/2, 1/2, −1, 0).',
            'Tương tự tính b = −(u₁·v₃)/|u₁|² = 0, c = −(u₂·v₃)/|u₂|² = 2/3 ⇒ u₃ = (1/3, 1/3, 1/3, −1).',
            'Chuẩn hóa ba hướng vừa tìm được lần lượt cho (1, −1, 0, 0)ᵀ/√2, (1, 1, −2, 0)ᵀ/√6 và (1, 1, 1, −3)ᵀ/√12. Ba tích vô hướng đôi một đều bằng 0.'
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
      summary: 'Hình chiếu vuông góc p lên không gian cột C(A), véc tơ sai số e = b − p, phương trình chuẩn tắc AᵀAx̂ = Aᵀb, xử lý trường hợp thiếu hạng bằng ma trận cột trụ D và xấp xỉ dữ liệu bằng đa thức/parabol.',
      keywords: ['phép chiếu', 'hình chiếu vuông góc', 'véc tơ sai số', 'phương trình chuẩn tắc', 'bình phương tối thiểu', 'ma trận chiếu', 'parabol', 'cột trụ', 'khớp đường cong'],
      objectives: [
        'Hiểu định nghĩa hình chiếu vuông góc p ∈ C(A) sao cho véc tơ sai số e = b − p trực giao với toàn bộ C(A).',
        'Thiết lập và giải phương trình chuẩn tắc AᵀAx̂ = Aᵀb và phân biệt rõ trường hợp đủ hạng cột r(A) = n và thiếu hạng cột r(A) < n.',
        'Nắm vững các tính chất của ma trận chiếu P (P² = P, Pᵀ = P, I − P chiếu lên N(Aᵀ)).',
        'Vận dụng phương pháp bình phương tối thiểu để tìm nghiệm gần đúng cho hệ Ax = b vô nghiệm và tìm đường thẳng / parabol gần nhất tập điểm dữ liệu.'
      ],
      sections: [
        {
          id: 'b9-proj',
          title: '1. Hình chiếu vuông góc và Phương trình chuẩn tắc',
          html:
            '<p>Cho ma trận A cỡ m × n và véc tơ <strong>b</strong> ∈ ℝᵐ. <strong>Hình chiếu</strong> của <strong>b</strong> lên không gian cột C(A) là véc tơ <strong>p</strong> ∈ C(A) sao cho <strong>véc tơ sai số e = b − p</strong> trực giao với mọi véc tơ thuộc C(A).</p>' +
            '<p>Vì C(A) sinh bởi các cột c₁, …, cₙ của A nên điều kiện trực giao tương đương:</p>' +
            EQ('cⱼᵀ(<strong>b</strong> − <strong>p</strong>) = 0 (∀j = 1,…,n) &nbsp;⇔&nbsp; Aᵀ(<strong>b</strong> − <strong>p</strong>) = 0') +
            '<p>Do <strong>p</strong> ∈ C(A), đặt <strong>p</strong> = A<strong>x̂</strong> và thay vào phương trình trên, ta thu được <strong>phương trình chuẩn tắc (Normal Equation)</strong>:</p>' +
            EQ('Aᵀ A <strong>x̂</strong> = Aᵀ <strong>b</strong> &nbsp;&nbsp;(*)')
        },
        {
          id: 'b9-cases',
          title: '2. Tìm hình chiếu theo hạng của ma trận',
          html:
            '<p>Vì xᵀAᵀAx = ‖Ax‖₂², hai ma trận AᵀA và A có cùng không gian nghiệm, do đó cùng hạng. Ma trận AᵀA cỡ n × n khả nghịch đúng khi các cột của A độc lập.</p>' +
            '<p><strong>Đủ hạng cột.</strong> Khi r(A) = n, nghiệm x̂ duy nhất và hình chiếu là p = Pb với</p>' +
            EQ('x̂ = (AᵀA)⁻¹Aᵀb, &nbsp; P = A(AᵀA)⁻¹Aᵀ.') +
            '<p><strong>Thiếu hạng cột.</strong> Khi 0 &lt; r(A) = r &lt; n, chọn các cột trụ từ A ban đầu để lập D cỡ m × r. Vì C(D) = C(A), ta có thể giải bài toán với r hệ số.</p>' +
            EQ('z = (DᵀD)⁻¹Dᵀb, &nbsp; p = Dz, &nbsp; P = D(DᵀD)⁻¹Dᵀ') +
            '<p>Để nhận một nghiệm x̂ ∈ ℝⁿ, điền z vào các vị trí cột trụ và đặt các hệ số còn lại bằng 0. Mọi nghiệm khác sai khác một véc tơ thuộc N(A). Nếu A = O, ta có p = 0, P = O và mọi x đều cực tiểu hóa sai số.</p>' +
            '<p><strong>Chiếu lên một đường thẳng.</strong> Với một cột a ≠ 0 thì aᵀa = ‖a‖₂² là số dương.</p>' +
            EQ('p = ' + F('aᵀb', 'aᵀa') + ' a, &nbsp; P = ' + F('aaᵀ', 'aᵀa'))
        },
        {
          id: 'b9-props',
          title: '3. Các tính chất quan trọng của phép chiếu',
          html:
            '<p>Với y ∈ C(A), ta có b − y = (b − p) + (p − y). Hai số hạng này trực giao, nên ‖b − y‖₂² = ‖b − p‖₂² + ‖p − y‖₂². Dấu bằng trong bất đẳng thức khoảng cách chỉ xảy ra khi y = p.</p>' +
            '<ol>' +
            '<li><strong>Tồn tại duy nhất và tối ưu khoảng cách:</strong> Với mọi <strong>b</strong> ∈ ℝᵐ luôn tồn tại duy nhất hình chiếu <strong>p</strong> ∈ C(A), và ||<strong>b</strong> − <strong>p</strong>|| ≤ ||<strong>b</strong> − <strong>y</strong>|| với mọi <strong>y</strong> ∈ C(A). (Lưu ý: <strong>p</strong> luôn duy nhất, nhưng <strong>x̂</strong> chỉ duy nhất khi r(A) = n.)</li>' +
            '<li><strong>Tính chất ma trận chiếu P:</strong> P² = P (chiếu hai lần không đổi) và Pᵀ = P (đối xứng).</li>' +
            '<li><strong>Chiếu lên phần bù trực giao:</strong> Nếu P chiếu lên C(A) thì <strong>I − P</strong> là ma trận chiếu lên N(Aᵀ) (vì <strong>e</strong> = <strong>b</strong> − P<strong>b</strong> = (I − P)<strong>b</strong> ∈ N(Aᵀ)).</li>' +
            '<li><strong>Ánh xạ tuyến tính:</strong> P là ma trận chính tắc của phép chiếu vuông góc từ ℝᵐ → ℝᵐ biến <strong>b</strong> ↦ P<strong>b</strong>.</li>' +
            '<li><strong>Trường hợp cột trực chuẩn:</strong> Nếu A có các cột trực chuẩn (AᵀA = Iₙ; đặc biệt khi A là ma trận vuông trực giao) thì ma trận chiếu rút gọn thành <strong>P = AAᵀ</strong>.</li>' +
            '</ol>'
        },
        {
          id: 'b9-ls',
          title: '4. Phương pháp bình phương tối thiểu & Khớp đường cong dữ liệu',
          html:
            '<p>Khi hệ A<strong>x</strong> = <strong>b</strong> vô nghiệm (tức <strong>b</strong> ∉ C(A)), <strong>nghiệm bình phương tối thiểu</strong> <strong>x̂</strong> là nghiệm cực tiểu hóa độ dài sai số:</p>' +
            EQ('||<strong>b</strong> − A<strong>x̂</strong>|| = min<sub>x ∈ ℝⁿ</sub> ||<strong>b</strong> − A<strong>x</strong>||') +
            '<p>Nhận xét: nếu hệ A<strong>x</strong> = <strong>b</strong> có nghiệm thì nghiệm bình phương tối thiểu trùng với nghiệm đúng. Trong mọi trường hợp, tập các nghiệm bình phương tối thiểu chính là tập nghiệm của phương trình chuẩn tắc AᵀA<strong>x</strong> = Aᵀ<strong>b</strong>.</p>' +
            '<p><strong>Bài toán tìm đường cong đa thức gần nhất m điểm (t₁, y₁), …, (tₘ, yₘ):</strong> Muốn tìm y = f(t) = C₀ + C₁t + … + Cₙtⁿ sao cho ∑[f(tᵢ) − yᵢ]² nhỏ nhất, ta lập ma trận thiết kế A với hàng i là [1, tᵢ, …, tᵢⁿ], <strong>x</strong> = [C₀, …, Cₙ]ᵀ, <strong>b</strong> = [y₁, …, yₘ]ᵀ rồi giải phương trình chuẩn tắc AᵀA<strong>x</strong> = Aᵀ<strong>b</strong>.</p>'
        }
      ],
      examples: [
        {
          title: 'Chiếu khi A đủ hạng cột (r(A) = n = 2)',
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
          title: 'Chiếu khi A thiếu hạng cột (r(A) = 2 < 3)',
          statementHTML:
            'Cho A = ' + M([[1, 2, 1], [0, 1, 1], [-1, 0, 1]]) + ', <strong>b</strong> = ' + V([1, 11, -3]) + '. Tìm hình chiếu <strong>p</strong> của <strong>b</strong> lên C(A).',
          stepsHTML: [
            'Khử Gauss trên A: H₃ → H₃ + H₁ rồi H₃ → H₃ − 2H₂ cho bậc thang ' + M([[1, 2, 1], [0, 1, 1], [0, 0, 0]]) + '. Chỉ có hai cột trụ là cột 1 và cột 2 ⇒ r(A) = 2 &lt; 3, không tồn tại (AᵀA)⁻¹.',
            'Thay A bởi ma trận cột trụ D = ' + M([[1, 2], [0, 1], [-1, 0]]) + '. Tính DᵀD = ' + M([[2, 2], [2, 5]]) + ' và Dᵀ<strong>b</strong> = ' + V([4, 13]) + '.',
            'Giải DᵀDz = Dᵀb được z = ' + V([-1, 3]) + '.',
            'Hình chiếu duy nhất: <strong>p</strong> = Dz = ' + V([5, 3, 1]) + '. Sai số e = (−4, 8, −4)ᵀ trực giao với cả ba cột của A.',
            'Do c₃ = c₂ − c₁, mọi x̂ = (−1 + t, 3 − t, t)ᵀ với t ∈ ℝ đều cho đúng p. Chuẩn bình phương bằng 3t² − 8t + 10, nhỏ nhất khi t = 4/3.'
          ],
          toolLink: { route: '#/tools/projection', preset: 'ch9_ex2', label: 'Nạp Ví dụ 2 vào Công cụ Phép chiếu →' }
        },
        {
          title: 'Tìm parabol gần nhất 4 điểm dữ liệu',
          statementHTML: 'Tìm parabol y = C₀ + C₁t + C₂t² gần nhất 4 điểm: (0, 12), (1, 8), (2, 16), (3, 16).',
          stepsHTML: [
            'Lập hệ Ax = b với A = ' + M([[1, 0, 0], [1, 1, 1], [1, 2, 4], [1, 3, 9]]) + ', <strong>b</strong> = ' + V([12, 8, 16, 16]) + '.',
            'Tính AᵀA = ' + M([[4, 6, 14], [6, 14, 36], [14, 36, 98]]) + ' và Aᵀ<strong>b</strong> = ' + V([52, 88, 216]) + '.',
            'Giải AᵀA<strong>x</strong> = Aᵀ<strong>b</strong> thu được <strong>x</strong> = ' + V([11, -1, 1]) + ' ⇒ Parabol cần tìm là <strong>y = 11 − t + t²</strong>. Thế t = 0, 1, 2, 3 lần lượt được 11, 11, 13, 17. Sai số (1, −3, 3, −1)ᵀ có tổng bình phương 1 + 9 + 9 + 1 = 20.'
          ],
          toolLink: { route: '#/tools/projection', preset: 'ch9_parabola', label: 'Mở đồ thị Parabol trong Công cụ →' }
        }
      ],
      cautions: [
        {
          title: 'Kiểm tra mẫu số trong công thức chiếu',
          body: 'Với a khác 0, công thức P = aaᵀ/(aᵀa) cho Pa = a. Chẳng hạn a = (2, 0)ᵀ cho P = diag(1, 0). Nếu chia cho nghịch đảo của aᵀa thì Pa sẽ khác a.'
        },
        {
          title: 'Số hệ số khi dùng các cột trụ',
          body: 'D có r cột nên z có r thành phần. Hệ ban đầu có n ẩn. Gán 0 vào các biến tự do cho một nghiệm riêng, nhưng chưa chắc là nghiệm có chuẩn nhỏ nhất. Bài 13 chỉ cách tìm nghiệm ấy bằng A⁺b.'
        }
      ],
      mistakes: [
        'Tự động bấm tính (AᵀA)⁻¹ mà không kiểm tra r(A) = n trước; khi cột phụ thuộc tuyến tính thì det(AᵀA) = 0.',
        'Nhầm véc tơ nghiệm x̂ ∈ ℝⁿ (hệ số tổ hợp các cột) với hình chiếu p = Ax̂ ∈ ℝᵐ.',
        'Trong bài toán khớp đường cong, quên cột đầu tiên gồm toàn số 1 ứng với hệ số tự do C₀.'
      ],
      quickCheck: {
        questionHTML: 'Khi chiếu b = (6, 0, 0)ᵀ lên C(A) trong Ví dụ 1 và tìm được p = (5, 2, −1)ᵀ, véc tơ sai số e = b − p là gì?',
        options: [
          { id: 'a', text: '(−1, 2, −1)ᵀ', correct: false },
          { id: 'b', text: '(5, −3)ᵀ', correct: false },
          { id: 'c', text: '(1, −2, 1)ᵀ', correct: true },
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
      summary: 'Tính chất ma trận đối xứng (QΛQᵀ), định nghĩa và 4 tiêu chuẩn tương đương của ma trận xác định dương, phân tích Cholesky A = LLᵀ, dạng toàn phương, ứng dụng cực trị/elip, chuẩn véc tơ và chuẩn ma trận.',
      keywords: ['ma trận đối xứng', 'xác định dương', 'bán xác định dương', 'dạng toàn phương', 'cholesky', 'định thức con chính', 'chuẩn véc tơ', 'chuẩn ma trận', 'frobenius', 'euclid', 'manhattan'],
      objectives: [
        'Nắm các tính chất đặc trưng của ma trận thực đối xứng, đặc biệt là định lý phổ A = QΛQᵀ với Q trực giao và giá trị riêng thực.',
        'Phân biệt xác định dương, bán xác định dương, xác định âm, bán xác định âm qua dạng toàn phương xᵀAx.',
        'Kiểm tra tính xác định dương của ma trận đối xứng bằng giá trị riêng, trụ khử Gauss, định thức con chính và lập phân tích Cholesky A = LLᵀ.',
        'Tính thành thạo các chuẩn véc tơ (||x||₁, ||x||₂, ||x||∞, p-norm) và chuẩn ma trận (||A||₁, ||A||∞, ||A||₂, ||A||₂,₁, ||A||_F) cùng tính tương đương chuẩn.'
      ],
      sections: [
        {
          id: 'b10-sym',
          title: '1. Ma trận đối xứng và phân tích trực giao A = QΛQᵀ',
          html:
            '<p>Ma trận vuông A cỡ n × n là <strong>đối xứng</strong> nếu A = Aᵀ (a<sub>ij</sub> = a<sub>ji</sub> ∀i, j). Với mọi ma trận thực A bất kỳ, các tích AᵀA và AAᵀ luôn là ma trận đối xứng; ma trận kề của đa đồ thị vô hướng cũng đối xứng.</p>' +
            '<p><strong>Tính chất cốt lõi (với A, B thực đối xứng cùng cấp):</strong></p>' +
            '<ul>' +
            '<li>A ± B, Aⁿ và A⁻¹ (nếu tồn tại) đều đối xứng; tích AB đối xứng ⇔ AB = BA.</li>' +
            '<li>Mọi giá trị riêng của A đều là <strong>số thực</strong> và chọn được hệ véc tơ riêng lập thành hệ <strong>trực chuẩn</strong>.</li>' +
            '<li>Phân tích phổ trực giao: <strong>A = QΛQ⁻¹ = QΛQᵀ</strong> với Q trực giao (Q⁻¹ = Qᵀ) và Λ = diag(λ₁,…,λₙ).</li>' +
            '</ul>'
        },
        {
          id: 'b10-pd',
          title: '2. Ma trận xác định dương, Dạng toàn phương và 4 tiêu chuẩn tương đương',
          html:
            '<p>Với ma trận vuông A cấp n bất kỳ và mọi <strong>x</strong> ∈ ℝⁿ, <strong>x</strong> ≠ <strong>0</strong>:</p>' +
            '<ul>' +
            '<li><strong>Xác định dương:</strong> xᵀAx &gt; 0 &nbsp;|&nbsp; <strong>Bán xác định dương:</strong> xᵀAx ≥ 0</li>' +
            '<li><strong>Xác định âm:</strong> xᵀAx &lt; 0 &nbsp;|&nbsp; <strong>Bán xác định âm:</strong> xᵀAx ≤ 0</li>' +
            '</ul>' +
            '<p><strong>Định lý (4 mệnh đề tương đương — áp dụng khi A là ma trận ĐỐI XỨNG cấp n):</strong></p>' +
            '<ol><li>A xác định dương (xᵀAx &gt; 0 ∀x ≠ 0);</li><li>Mọi giá trị riêng của A đều dương (λᵢ &gt; 0);</li><li>Khử Gauss bằng phép cộng bội hàng, không đổi chỗ hay chuẩn hóa hàng, thu đủ n trụ dương.</li><li>Các định thức con chính dẫn đầu Δₖ, lấy k hàng và k cột đầu tiên, đều dương với k = 1,…,n (tiêu chuẩn Sylvester).</li></ol>' +
            '<p><strong>Dạng toàn phương:</strong> f(x₁,…,xₙ) = ∑∑ c<sub>ij</sub>xᵢxⱼ = <strong>x</strong>ᵀA<strong>x</strong> với ma trận đối xứng chuẩn hóa a<sub>ij</sub> = (c<sub>ij</sub> + c<sub>ji</sub>)/2 (nếu viết gom j ≥ i thì a<sub>ii</sub> = b<sub>ii</sub> và a<sub>ij</sub> = b<sub>ij</sub>/2 khi i ≠ j). Việc xét dấu A vuông bất kỳ quy về xét dấu ma trận đối xứng tương ứng A<sub>s</sub> = (A + Aᵀ)/2.</p>'
        },
        {
          id: 'b10-chol',
          title: '3. Phân tích Cholesky và Ứng dụng',
          html:
            '<p><strong>Phân tích Cholesky:</strong> Nếu A <strong>đối xứng xác định dương</strong> thì có duy nhất một ma trận tam giác dưới L với đường chéo dương thỏa mãn</p>' +
            EQ('A = L₁ D L₁ᵀ = L Lᵀ &nbsp;&nbsp;với&nbsp;&nbsp; L = L₁ D<sup>1/2</sup>') +
            '<p>trong đó D = diag(a₁,…,aₙ) chứa các trụ dương của ma trận bậc thang U = DL₁ᵀ. Cholesky được dùng rất rộng rãi trong giải số và mô phỏng Monte Carlo.</p>' +
            '<p><strong>Ứng dụng 1 (Cực tiểu hàm hai biến):</strong> Với f có đạo hàm riêng liên tục đến cấp hai quanh điểm dừng M(x₀, y₀) có f′<sub>x</sub>(M) = f′<sub>y</sub>(M) = 0, nếu ma trận Hessian A = [[f″<sub>xx</sub>, f″<sub>xy</sub>], [f″<sub>yx</sub>, f″<sub>yy</sub>]] xác định dương thì f đạt cực tiểu tại M.</p>' +
            '<p><strong>Ứng dụng 2 (Đưa elip về dạng chính tắc):</strong> Với ax² + 2bxy + cy² = 1 (a &gt; 0, ac &gt; b²), viết vᵀAv = 1 với A = [[a, b], [b, c]] đối xứng xác định dương. Thay A = QΛQᵀ và đặt [X, Y] = vᵀQ cho dạng chính tắc λ₁X² + λ₂Y² = 1; các cột của Q chính là véc tơ chỉ phương hai trục elip.</p>'
        },
        {
          id: 'b10-norms',
          title: '4. Chuẩn của véc tơ và ma trận',
          html:
            '<p>Một chuẩn nhận giá trị không âm, chỉ bằng 0 tại phần tử không, thỏa ‖au‖ = |a|‖u‖ và bất đẳng thức tam giác ‖u + v‖ ≤ ‖u‖ + ‖v‖.</p>' +
            '<p>Với 1 ≤ p &lt; ∞, chuẩn p của x ∈ ℝⁿ là (∑ᵢ |xᵢ|<sup>p</sup>)<sup>1/p</sup>. Chuẩn 1 là tổng trị tuyệt đối, chuẩn 2 là độ dài Euclid và chuẩn ∞ là trị tuyệt đối lớn nhất. Với x = (3, −4)ᵀ, ba giá trị lần lượt là 7, 5 và 4.</p>' +
            EQ('‖x‖∞ ≤ ‖x‖₂ ≤ ‖x‖₁ ≤ √n ‖x‖₂ ≤ n ‖x‖∞') +
            '<p>Hai chuẩn tương đương nếu có các hằng số C, D &gt; 0 độc lập với x sao cho C‖x‖ₐ ≤ ‖x‖ᵦ ≤ D‖x‖ₐ. Chuỗi trên cho thấy ba chuẩn này tương đương.</p>' +
            '<p>Với A cỡ m × n, chuẩn cảm sinh đo hệ số khuếch đại lớn nhất, ‖A‖ = sup<sub>x≠0</sub> ‖Ax‖/‖x‖. Gọi cⱼ là cột j và hᵢ là hàng i.</p>' +
            '<ul><li>‖A‖₁ = maxⱼ ‖cⱼ‖₁ là tổng trị tuyệt đối lớn nhất theo cột.</li><li>‖A‖∞ = maxᵢ ‖hᵢ‖₁ là tổng trị tuyệt đối lớn nhất theo hàng.</li><li>‖A‖₂ = σ<sub>max</sub>(A) = √λ<sub>max</sub>(AᵀA) là chuẩn phổ.</li><li>Chuẩn hỗn hợp ‖A‖<sub>p,q</sub> lấy chuẩn p của từng cột rồi lấy chuẩn q của dãy kết quả. Do đó ‖A‖<sub>2,1</sub> = ∑ⱼ ‖cⱼ‖₂.</li><li>Chuẩn Frobenius ‖A‖<sub>F</sub> = √(∑ᵢ ∑ⱼ aᵢⱼ²) luôn lớn hơn hoặc bằng chuẩn phổ.</li></ul>' +
            EQ('‖A‖∞/√n ≤ ‖A‖₂ ≤ √m ‖A‖∞') +
            EQ('‖A‖₁/√m ≤ ‖A‖₂ ≤ √n ‖A‖₁') +
            '<p>Với ma trận có hai hàng (1, 2) và (4, 10), tổng theo cột là 5 và 12, tổng theo hàng là 3 và 14. Vậy ‖A‖₁ = 12, ‖A‖∞ = 14 và ‖A‖<sub>F</sub> = 11.</p>'
        }
      ],
      examples: [
        {
          title: 'Xét dấu ma trận không đối xứng qua dạng toàn phương',
          statementHTML: 'Xét tính xác định dấu của A = ' + M([[1, 2], [4, 10]]) + ' và B = ' + M([[1, 2], [4, 9]]) + '.',
          stepsHTML: [
            'Với A: xᵀAx = x₁² + (2 + 4)x₁x₂ + 10x₂² = x₁² + 6x₁x₂ + 10x₂² = (x₁ + 3x₂)² + x₂² &gt; 0 ∀(x₁, x₂) ≠ (0, 0) ⇒ A <strong>xác định dương</strong>.',
            'Với B: xᵀBx = x₁² + 6x₁x₂ + 9x₂² = (x₁ + 3x₂)² ≥ 0 (bằng 0 khi x₁ = −3x₂ ≠ 0) ⇒ B <strong>bán xác định dương</strong>.',
            'Tương tự, C = −A là xác định âm và D = −B là bán xác định âm.'
          ],
          toolLink: { route: '#/tools/symmetric', preset: 'ch10_ex1', label: 'Kiểm chứng Ví dụ 1 trong Công cụ Bài 10 →' }
        },
        {
          title: 'Kiểm tra tính xác định dương và phân tích Cholesky',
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
          title: 'Xét phần đối xứng trước khi dùng tiêu chuẩn Sylvester',
          body: 'Với A có hai hàng (1, 2) và (4, 10), phần đối xứng (A + Aᵀ)/2 có các hàng (1, 3) và (3, 10). Hai dạng toàn phương bằng nhau vì phần phản đối xứng không đóng góp vào xᵀAx.'
        },
        {
          title: 'Giữ đúng thứ tự các trục của elip',
          body: 'Nếu Q = [q₁ q₂] thì X = q₁ᵀv và Y = q₂ᵀv. Hệ số của X² là λ₁, hệ số của Y² là λ₂. Độ dài hai bán trục tương ứng bằng 1/√λ₁ và 1/√λ₂.'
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
        explanation: 'A đối xứng có Δ₁ = 1 > 0 và Δ₂ = 6 − 4 = 2 > 0 nên A xác định dương và có phân tích Cholesky duy nhất A = LLᵀ với đường chéo của L dương.'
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
        'Hiểu cấu trúc phân tích SVD A = UΣVᵀ cho mọi ma trận chữ nhật A cỡ m × n (không cần vuông hay chéo hóa được!).',
        'Thực hiện được quy trình tính U, Σ, V từ AᵀA và đọc ngay 4 cơ sở trực chuẩn của C(A), N(Aᵀ), C(Aᵀ), N(A).'
      ],
      sections: [
        {
          id: 'b11-sim',
          title: '1. Ma trận đồng dạng và các bất biến',
          html:
            '<p>Hai ma trận vuông cùng cấp A, B được gọi là <strong>đồng dạng</strong> nếu tồn tại ma trận khả nghịch M sao cho:</p>' +
            EQ('B = M⁻¹ A M') +
            '<p><strong>Tính chất bảo toàn:</strong> Hai ma trận đồng dạng A và B luôn giống nhau ở cả 6 đặc trưng: <strong>(1) giá trị riêng, (2) vết tr(A) = tr(B), (3) định thức det(A) = det(B), (4) hạng r(A) = r(B), (5) số véc tơ riêng độc lập tuyến tính, và (6) dạng Jordan</strong>.</p>' +
            '<p>Chú ý về véc tơ riêng: nếu v là véc tơ riêng ứng với λ của A thì <strong>M⁻¹v</strong> (không nhất thiết là v) là véc tơ riêng ứng với λ của B. Có thể kiểm tra đồng dạng bằng cách dùng định nghĩa, so sánh dạng Jordan, tìm M khả nghịch thỏa MB = AM, hoặc kiểm tra cả hai cùng có n giá trị riêng phân biệt giống nhau.</p>'
        },
        {
          id: 'b11-jordan',
          title: '2. Dạng Jordan và kích thước các khối',
          html:
            '<p>Trên ℂ, hoặc khi đa thức đặc trưng tách thành nhân tử bậc nhất trên trường đang xét, A đồng dạng với một ma trận Jordan J. Mỗi khối Jₖ(λ) có λ trên đường chéo chính, 1 ngay phía trên đường chéo và 0 ở những vị trí còn lại.</p>' +
            EQ('J₃(λ) = ' + M([['λ',1,0],[0,'λ',1],[0,0,'λ']])) +
            '<p>Nếu J = M⁻¹AM thì Aᵐ = MJᵐM⁻¹. Ta tính lũy thừa từng khối riêng. Ma trận chéo ứng với trường hợp mọi khối đều có cỡ 1.</p>' +
            '<p>Với giá trị riêng λ có bội đại số k, đặt d = dim N(A − λI). Có đúng d khối ứng với λ, tổng kích thước bằng k. Tổng số khối của mọi λ bằng số véc tơ riêng độc lập tối đa.</p>' +
            '<p>Gọi xⱼ là số khối cỡ j. Tìm các nghiệm nguyên không âm của hệ</p>' +
            SYS(['x₁ + x₂ + … + xₖ = d','x₁ + 2x₂ + … + kxₖ = k']) +
            '<p>Chẳng hạn, k = 3 và d = 2 buộc có một khối cỡ 2 và một khối cỡ 1. Nếu còn nhiều khả năng, số mũ của nhân tử ứng với λ trong đa thức tối tiểu cho kích thước khối lớn nhất. Để phân biệt đầy đủ, đặt dⱼ = dim N((A − λI)ʲ), d₀ = 0. Hiệu dⱼ − dⱼ₋₁ là số khối có kích thước ít nhất j.</p>'
        },
        {
          id: 'b11-svd',
          title: '3. Phân tích giá trị suy biến (SVD: A = UΣVᵀ)',
          html:
            '<p><strong>Định lý tồn tại SVD:</strong> Với <strong>mọi</strong> ma trận thực A cỡ m × n, luôn tồn tại hai ma trận trực giao U (cỡ m × m), V (cỡ n × n) và ma trận Σ (cỡ m × n, có σ<sub>ij</sub> = 0 khi i ≠ j và σ<sub>ii</sub> ≥ 0) sao cho:</p>' +
            EQ('A = U Σ Vᵀ') +
            '<p>Các phần tử σ<sub>ii</sub> trên đường chéo chính của Σ được gọi là các <strong>giá trị suy biến (singular values)</strong> của A.</p>' +
            '<p><strong>Bốn không gian con khi sắp các giá trị suy biến theo thứ tự không tăng và có r giá trị dương</strong></p>' +
            '<ul>' +
            '<li>r cột đầu tiên của V là cơ sở trực chuẩn của <strong>C(Aᵀ)</strong>.</li>' +
            '<li>n − r cột cuối của V là cơ sở trực chuẩn của <strong>N(A)</strong>.</li>' +
            '<li>r cột đầu tiên của U là cơ sở trực chuẩn của <strong>C(A)</strong>.</li>' +
            '<li>m − r cột cuối của U là cơ sở trực chuẩn của <strong>N(Aᵀ)</strong>.</li>' +
            '</ul>'
        },
        {
          id: 'b11-algo',
          title: '4. Quy trình tính SVD từng bước',
          html:
            '<ol>' +
            '<li>Tính ma trận đối xứng AᵀA (cỡ n × n), tìm các giá trị riêng λ₁ ≥ λ₂ ≥ … ≥ λₙ ≥ 0 và hệ véc tơ riêng <strong>trực chuẩn</strong> tương ứng v₁, …, vₙ để lập các cột của V. <em>(Chú ý: nếu có λ bội, cần trực giao hóa Gram–Schmidt các véc tơ riêng cùng không gian riêng để đảm bảo V trực giao!)</em></li>' +
            '<li>Đặt σᵢ = √λᵢ cho i từ 1 đến min(m, n) theo thứ tự không tăng trên đường chéo Σ. Nếu n &gt; m thì các λᵢ còn lại đều bằng 0.</li>' +
            '<li>Với mỗi σᵢ &gt; 0, tính cột uᵢ = (1/σᵢ) Avᵢ. Nếu r &lt; m, bổ sung thêm m − r véc tơ đơn vị trực giao với nhau và trực giao với u₁,…,uᵣ để hoàn thiện ma trận trực giao U cỡ m × m.</li>' +
            '</ol>'
        }
      ],
      examples: [
        {
          title: 'Kiểm tra hai ma trận đồng dạng',
          statementHTML:
            'Chứng minh A = ' + M([[1, 2], [3, 4]]) + ' và B = ' + M([[-2, -4], [3, 7]]) + ' đồng dạng với M = ' + M([[1, 1], [0, 1]]) + '.',
          stepsHTML: [
            'M khả nghịch với M⁻¹ = ' + M([[1, -1], [0, 1]]) + '.',
            'Tính AM = ' + M([[1, 3], [3, 7]]) + ', rồi M⁻¹AM = ' + M([[1, -1], [0, 1]]) + M([[1, 3], [3, 7]]) + ' = ' + M([[-2, -4], [3, 7]]) + ' = B.',
            'Kiểm chứng bất biến: tr(A) = tr(B) = 5 và det(A) = det(B) = −2.'
          ]
        },
        {
          title: 'Ma trận cỡ 2 × 3 hạng 2',
          statementHTML: 'Tìm phân tích SVD của A = ' + M([[14, 10, 19], [-2, 20, 8]]) + '.',
          stepsHTML: [
            'Lập AᵀA = ' + M([[200, 100, 250], [100, 500, 350], [250, 350, 425]]) + ', tìm được giá trị riêng λ₁ = 900, λ₂ = 225, λ₃ = 0 ⇒ σ₁ = 30, σ₂ = 15.',
            'Các véc tơ riêng đơn vị tương ứng gồm v₁ = (1/3)(1, 2, 2)ᵀ, v₂ = (1/3)(−2, 2, −1)ᵀ, v₃ = (1/3)(2, 1, −2)ᵀ (đôi một trực giao).',
            'Tính u₁ = Av₁/30 = (1/5)(4, 3)ᵀ và u₂ = Av₂/15 = (1/5)(−3, 4)ᵀ.',
            'Kết quả: U = ' + F('1', '5') + M([[4, -3], [3, 4]]) + ', Σ = ' + M([[30, 0, 0], [0, 15, 0]]) + ', V = ' + F('1', '3') + M([[1, -2, 2], [2, 2, 1], [2, -1, -2]]) + '.'
          ],
          toolLink: { route: '#/tools/svd', preset: 'ch11_ex1', label: 'Chạy Ví dụ 1 trong Công cụ SVD →' }
        },
        {
          title: 'Ma trận cỡ 2 × 3 hạng 1',
          statementHTML: 'Tìm phân tích SVD của A = ' + M([[4, 8, 8], [3, 6, 6]]) + '.',
          stepsHTML: [
            'Tính AᵀA = ' + M([[25, 50, 50], [50, 100, 100], [50, 100, 100]]) + ' có λ₁ = 225, λ₂ = λ₃ = 0 ⇒ σ₁ = 15, r(A) = 1.',
            'Ứng với λ₁ = 225: v₁ = (1/3)(1, 2, 2)ᵀ, tính Av₁ = (12, 9)ᵀ ⇒ u₁ = (1/5)(4, 3)ᵀ. Bổ sung u₂ ⊥ u₁, ||u₂|| = 1 chọn u₂ = (1/5)(−3, 4)ᵀ.',
            'Với không gian riêng λ = 0 (hai chiều), chọn v₂ = (1/√5)(−2, 0, 1)ᵀ và trực giao hóa véc tơ thứ ba thành v₃⊥ = (1/(3√5))(−2, 5, −4)ᵀ để V trực giao.',
            'Đặt V = [v₁ v₂ v₃⊥], U = [u₁ u₂] và Σ cỡ 2 × 3 chỉ có σ₁₁ = 15 khác 0. Ta có VᵀV = I₃, UᵀU = I₂ và UΣVᵀ = 15u₁v₁ᵀ = A.'
          ],
          toolLink: { route: '#/tools/svd', preset: 'ch11_ex2', label: 'Kiểm chứng Ví dụ 2 trong Công cụ SVD →' }
        }
      ],
      cautions: [
        {
          title: 'Kiểm tra VᵀV trong ví dụ hạng 1',
          body: 'Hai véc tơ (−2, 0, 1)ᵀ/√5 và (−2, 1, 0)ᵀ/√5 đều thuộc N(A), nhưng tích vô hướng bằng 4/5. Trừ 4/5 lần véc tơ đầu khỏi véc tơ sau rồi chuẩn hóa, ta được (−2, 5, −4)ᵀ/(3√5). Chỉ kiểm tra UΣVᵀ = A chưa phát hiện được lỗi này vì hai cột tương ứng bị nhân với 0.'
        }
      ],
      mistakes: [
        'Quên trực giao hóa Gram–Schmidt các véc tơ riêng của cùng một giá trị riêng bội của AᵀA.',
        'Lập sai kích thước ma trận Σ (Σ phải cùng cỡ m × n với A, không phải lúc nào cũng vuông!).',
        'Tính uᵢ và vᵢ độc lập từ AAᵀ và AᵀA rồi ghép sai dấu (±): luôn nên tính uᵢ = (1/σᵢ)Avᵢ để khớp dấu chính xác.'
      ],
      quickCheck: {
        questionHTML: 'Cho A cỡ 2 × 3 có phân tích SVD A = UΣVᵀ. Kích thước của U, Σ, V lần lượt là bao nhiêu?',
        options: [
          { id: 'a', text: 'U cỡ 3×3, Σ cỡ 2×3, V cỡ 2×2', correct: false },
          { id: 'b', text: 'U cỡ 2×3, Σ cỡ 3×3, V cỡ 3×2', correct: false },
          { id: 'c', text: 'Cả ba ma trận đều cỡ 2×3', correct: false },
          { id: 'd', text: 'U cỡ 2×2, Σ cỡ 2×3, V cỡ 3×3', correct: true }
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
        'Lập ma trận chuyển cơ sở từ E sang F, xác định khi nào dùng A và khi nào dùng A⁻¹ để đổi tọa độ.'
      ],
      sections: [
        {
          id: 'b12-lt',
          title: 'I. Ánh xạ tuyến tính và ma trận chính tắc',
          html:
            '<p>Từ V sang W, một ánh xạ tuyến tính bảo toàn cả phép cộng lẫn phép nhân với số thực. Tương đương, với mọi u, v ∈ V và a, b ∈ ℝ, ta có</p>' +
            EQ('T(au + bv) = aT(u) + bT(v).') +
            '<p>Suy ra T(0) = 0 và T(−v) = −T(v). Chỉ kiểm tra ảnh của 0 chưa đủ để kết luận tuyến tính.</p>' +
            '<p>Với T từ ℝⁿ vào ℝᵐ, viết x = ∑ᵢ xᵢeᵢ. Khi đó T(x) = ∑ᵢ xᵢT(eᵢ) = Ax, nên A cỡ m × n có cột i bằng T(eᵢ).</p>' +
            EQ('T(x, y) = (x − y, 2x, x + y)ᵀ, &nbsp; A = ' + M([[1,'−1'],[2,0],[1,1]])) +
            '<p>Trong mặt phẳng, đặt c = cos θ, s = sin θ và d = (c, s)ᵀ. Phép quay quanh gốc góc θ ngược chiều kim đồng hồ có hai cột (c, s)ᵀ và (−s, c)ᵀ.</p>' +
            EQ('P = ddᵀ = ' + M([['c²','cs'],['cs','s²']]) + ', &nbsp; R = 2P − I = ' + M([['cos 2θ','sin 2θ'],['sin 2θ','−cos 2θ']])) +
            '<p>P chiếu vuông góc lên đường thẳng qua gốc theo hướng d. R phản xạ qua chính đường ấy. Với đường ax + by = 0, có thể lấy d = (b, −a)ᵀ/√(a² + b²) nếu a² + b² &gt; 0.</p>'
        },
        {
          id: 'b12-basis',
          title: 'II. Tọa độ và ma trận chuyển cơ sở',
          html:
            '<p>Trong cơ sở có thứ tự E = (u₁,…,uₙ), các hệ số duy nhất của v = ∑ᵢ xᵢuᵢ lập thành cột tọa độ [v]<sub>E</sub>. Cho thêm cơ sở F = (v₁,…,vₙ), đặt U = [u₁ … uₙ] và V = [v₁ … vₙ] trong cùng hệ tọa độ ban đầu.</p>' +
            '<p>Theo quy ước của bài giảng, ma trận chuyển cơ sở từ E sang F có cột j là tọa độ của véc tơ cơ sở mới vⱼ theo cơ sở cũ E.</p>' +
            EQ('A = U⁻¹V, &nbsp; UA = V') +
            EQ('U[v]<sub>E</sub> = V[v]<sub>F</sub> ⇒ [v]<sub>E</sub> = A[v]<sub>F</sub>') +
            '<p>Vì vậy, khi đã biết tọa độ theo E và cần tọa độ theo F, phải dùng [v]<sub>F</sub> = A⁻¹[v]<sub>E</sub>. Có thể kiểm tra bằng cách dựng lại v từ cả hai cơ sở.</p>'
        }
      ],
      examples: [
        {
          title: 'Tính ảnh khi biết ảnh của một cơ sở',
          statementHTML: 'Cho T tuyến tính, T(1, 0) = (1, 2, 3) và T(1, 2) = (−1, 2, −3). Tính T(3, 4) và tìm v sao cho T(v) = (2, −2, 6).',
          stepsHTML: [
            'Phân tích (3, 4) = (1, 0) + 2(1, 2). Suy ra T(3, 4) = (−1, 6, −3).',
            'Đặt v = a(1, 0) + b(1, 2). Từ hai tọa độ đầu của ảnh có a − b = 2 và a + b = −1, nên a = 1/2, b = −3/2.',
            'Tọa độ thứ ba bằng 3(a − b) = 6. Vậy v = (−1, −3).'
          ]
        },
        {
          title: 'Tìm tọa độ trong cơ sở mới F',
          statementHTML: 'Cho E = {(1,2), (2,3)}, F = {(1,1), (2,1)} và [v]<sub>E</sub> = (1, −1)ᵀ. Tìm [v]<sub>F</sub>.',
          stepsHTML: [
            'Ma trận chuyển từ F sang E là B = ' + M([[1, 2], [1, 1]]) + '⁻¹ ' + M([[1, 2], [2, 3]]) + ' = ' + M([[3, 4], [-1, -1]]) + '.',
            'Suy ra [v]<sub>F</sub> = B[v]<sub>E</sub> = ' + M([[3, 4], [-1, -1]]) + V([1, -1]) + ' = ' + V([-1, 0]) + '.'
          ]
        }
      ],
      mistakes: [
        'Dùng A thay cho A⁻¹ khi biết tọa độ theo E và muốn tìm tọa độ theo F. Hãy dựng lại véc tơ ban đầu bằng cả hai cơ sở.'
      ],
      quickCheck: {
        questionHTML: 'Cho T: ℝ³ → ℝ² xác định bởi T(x₁, x₂, x₃) = (x₁ + x₂, x₂ − x₃). Cột thứ 3 của ma trận chính tắc A là gì?',
        options: [
          { id: 'a', text: '(1, 0)ᵀ', correct: false },
          { id: 'b', text: '(0, −1)ᵀ', correct: true },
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
        'Hiểu cách mở rộng khái niệm chéo hóa từ ma trận vuông sang mọi ma trận chữ nhật A cỡ m × n qua SVD: U⁻¹AV = Σ.',
        'Xây dựng ma trận giả nghịch đảo Moore–Penrose A⁺ = VΣ⁺Uᵀ và kiểm tra 4 điều kiện Moore–Penrose.',
        'Nhận diện nhanh các trường hợp đặc biệt (khả nghịch, hạng 1, nghịch đảo trái khi r(A)=n, nghịch đảo phải khi r(A)=m, phép chiếu trực giao).',
        'Liên kết A⁺ với nghiệm bình phương tối thiểu x⁺ = A⁺b và hai ma trận chiếu AA⁺, A⁺A.'
      ],
      sections: [
        {
          id: 'b13-diag',
          title: '1. Chéo hóa ma trận bất kỳ qua phân tích SVD',
          html:
            '<p>Khác với chéo hóa vuông S⁻¹AS = Λ (Bài 7) vốn chỉ áp dụng được cho một số ma trận vuông có đủ n véc tơ riêng độc lập tuyến tính, phân tích SVD A = UΣVᵀ cho phép <strong>chéo hóa mọi ma trận chữ nhật A cỡ m × n</strong> bằng hai ma trận trực giao U (m×m) và V (n×n):</p>' +
            EQ('U⁻¹ A V = Uᵀ A V = Σ') +
            '<p><strong>Ý nghĩa ánh xạ tuyến tính:</strong> Nếu T: ℝⁿ → ℝᵐ có ma trận A trong cơ sở tự nhiên thì Σ chính là ma trận biểu diễn của T khi dùng cơ sở trực chuẩn F (các cột của V trong ℝⁿ) ở miền nguồn và cơ sở trực chuẩn E (các cột của U trong ℝᵐ) ở miền đích.</p>'
        },
        {
          id: 'b13-def',
          title: '2. Định nghĩa Ma trận giả nghịch đảo Moore–Penrose (A⁺)',
          html:
            '<p>Từ phân tích SVD A = UΣVᵀ (Σ cỡ m × n), lập ma trận <strong>Σ⁺</strong> cỡ <strong>n × m</strong> bằng cách lấy nghịch đảo 1/σ<sub>ii</sub> ở những vị trí đường chéo có σ<sub>ii</sub> &gt; 0 và giữ 0 ở mọi vị trí còn lại. Khi đó <strong>ma trận giả nghịch đảo Moore–Penrose</strong> (cỡ n × m) được xác định bởi:</p>' +
            EQ('A⁺ = V Σ⁺ Uᵀ') +
            '<p><strong>Định nghĩa tương đương (4 điều kiện Moore–Penrose):</strong> A⁺ là ma trận duy nhất thỏa đồng thời:</p>' +
            EQ('(1) A A⁺ A = A &nbsp;|&nbsp; (2) A⁺ A A⁺ = A⁺ &nbsp;|&nbsp; (3) (A A⁺)ᴴ = A A⁺ &nbsp;|&nbsp; (4) (A⁺ A)ᴴ = A⁺ A') +
            '<p>Với r = r(A), A⁺uᵢ = σᵢ⁻¹vᵢ cho i ≤ r. Mọi cột còn lại của U thuộc N(Aᵀ) và được A⁺ đưa về 0. Với ma trận thực, chuyển vị liên hợp H chính là chuyển vị T.</p>'
        },
        {
          id: 'b13-props',
          title: '3. Tính chất & Các trường hợp đặc biệt tính nhanh A⁺',
          html:
            '<ul>' +
            '<li><strong>Tồn tại duy nhất:</strong> Mọi ma trận A<sub>m×n</sub> đều có duy nhất một giả nghịch đảo A⁺<sub>n×m</sub>.</li>' +
            '<li><strong>Tính chất đại số:</strong> (A⁺)⁺ = A; (kA)⁺ = k⁻¹A⁺ (k ≠ 0); (Aᵀ)⁺ = (A⁺)ᵀ; (Aᴴ)⁺ = (A⁺)ᴴ; (O<sub>m×n</sub>)⁺ = O<sub>n×m</sub>.</li>' +
            '<li><strong>Liên hệ phép chiếu &amp; Bình phương tối thiểu:</strong> <strong>AA⁺</strong> là ma trận chiếu trực giao xuống C(A); <strong>A⁺A</strong> là ma trận chiếu trực giao xuống C(Aᵀ); và <strong>x⁺ = A⁺b</strong> là nghiệm bình phương tối thiểu của hệ Ax = b (cụ thể là nghiệm có chuẩn ||x||₂ nhỏ nhất trong mọi nghiệm bình phương tối thiểu).</li>' +
            '</ul>' +
            '<p><strong>Các công thức tính nhanh theo trường hợp đặc biệt:</strong></p>' +
            '<ul>' +
            '<li>A vuông khả nghịch ⇒ <strong>A⁺ = A⁻¹</strong>.</li>' +
            '<li>r(A) = 1 (A = σ u vᵀ với ||u|| = ||v|| = 1) ⇒ <strong>A⁺ = (1/σ) v uᵀ</strong>.</li>' +
            '<li>r(A) = n (đủ hạng cột, có <em>nghịch đảo trái</em> CA = Iₙ) ⇒ <strong>A⁺ = (AᵀA)⁻¹Aᵀ</strong>.</li>' +
            '<li>r(A) = m (đủ hạng hàng, có <em>nghịch đảo phải</em> AB = Iₘ) ⇒ <strong>A⁺ = Aᵀ(AAᵀ)⁻¹</strong>.</li>' +
            '<li>Đặc biệt nếu AAᵀ = Iₘ hoặc AᵀA = Iₙ ⇒ <strong>A⁺ = Aᵀ</strong>; nếu A là ma trận chiếu trực giao (A² = A, A = Aᵀ) ⇒ <strong>A⁺ = A</strong>.</li>' +
            '</ul>'
        }
      ],
      examples: [
        {
          title: 'Ma trận khả nghịch và ma trận suy biến hạng 1',
          statementHTML: 'Tìm A⁺ cho (1) A₁ = ' + M([[1, 2], [3, 8]]) + ' và (2) A₂ = ' + M([[1, 2], [4, 8]]) + '.',
          stepsHTML: [
            'Với A₁: det(A₁) = 8 − 6 = 2 ≠ 0 ⇒ khả nghịch ⇒ A₁⁺ = A₁⁻¹ = ' + F('1', '2') + M([[8, -2], [-3, 1]]) + '.',
            'Với A₂: det(A₂) = 0 (r(A₂) = 1). Phân tích SVD cho σ₁ = √85, u₁ = (1/√17)(1, 4)ᵀ, v₁ = (1/√5)(1, 2)ᵀ.',
            'Suy ra A₂⁺ = VΣ⁺Uᵀ = (1/√85) v₁ u₁ᵀ = ' + F('1', '85') + M([[1, 4], [2, 8]]) + '.'
          ],
          toolLink: { route: '#/tools/svd', preset: 'ch13_ex2', label: 'Kiểm chứng Ví dụ 2 trên Công cụ SVD/A⁺ →' }
        },
        {
          title: 'Đối chiếu 2 cách tính A⁺ cho ma trận 2 × 3',
          statementHTML: 'Tìm A⁺ của A = ' + M([[14, 10, 19], [-2, 20, 8]]) + ' bằng cả SVD và công thức nghịch đảo phải.',
          stepsHTML: [
            'Cách 1 (từ SVD ở Bài 11): Σ⁺ = ' + M([['1/30', 0], [0, '1/15'], [0, 0]]) + ' (cỡ 3×2). Tính A⁺ = VΣ⁺Uᵀ = ' + F('1', '450') + M([[16, -13], [-4, 22], [14, -2]]) + '.',
            'Cách 2 (nghịch đảo phải vì r(A) = 2 = m): AAᵀ = ' + M([[657, 324], [324, 468]]) + ', det(AAᵀ) = 450² = 202500. Suy ra A⁺ = Aᵀ(AAᵀ)⁻¹ = ' + F('1', '450') + M([[16, -13], [-4, 22], [14, -2]]) + '. Nhân lại cho AA⁺ = I₂, còn A⁺A có hạng 2 nên không thể bằng I₃.',
            'Kiểm tra bốn điều kiện. Từ AA⁺ = I₂ suy ra AA⁺A = A, A⁺AA⁺ = A⁺ và (AA⁺)ᵀ = AA⁺. Ma trận A⁺A = Aᵀ(AAᵀ)⁻¹A đối xứng vì AAᵀ đối xứng khả nghịch.'
          ],
          toolLink: { route: '#/tools/svd', preset: 'ch11_ex1', label: 'Chạy Ví dụ 3 trên Công cụ SVD/A⁺ →' }
        }
      ],
      cautions: [
        {
          title: 'Thứ tự của tích giả nghịch đảo',
          body: 'Không thể dùng (AB)⁺ = B⁺A⁺ cho mọi ma trận. Chọn A = [1 0], B = (1, 1)ᵀ. Ta được AB = [1] nên (AB)⁺ = [1], trong khi B⁺A⁺ = [1/2].'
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
          { id: 'a', text: 'Cỡ 3 × 2 và A⁺ = (AᵀA)⁻¹Aᵀ', correct: false },
          { id: 'b', text: 'Cỡ 2 × 3 và A⁺ = Aᵀ(AAᵀ)⁻¹', correct: false },
          { id: 'c', text: 'Cỡ 3 × 2 và A⁺ = Aᵀ(AAᵀ)⁻¹', correct: true },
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
