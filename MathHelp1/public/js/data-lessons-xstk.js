/* ==========================================================================
   MathHelp — Xác suất thống kê (14 bài, id 14–27)
   Viết lại theo bộ bài giảng Xác suất thống kê; ví dụ và số liệu được soạn, tính lại riêng.
   Cú pháp viết gọn: xem đầu tệp lesson-kit.js
   ========================================================================== */
(function (global) {
  'use strict';

  const normal = (mean, sd) => (x) => Math.exp(-((x - mean) ** 2) / (2 * sd * sd)) / (sd * Math.sqrt(2 * Math.PI));
  const circle = (cx, cy, r) => (t) => [cx + r * Math.cos(t), cy + r * Math.sin(t)];
  const TURN = 2 * Math.PI;

  global.MathHelpLessonKit.define({
    firstId: 14,
    prefix: 'XSTK',
    group: 'Xác suất thống kê',
    source: (n) => 'Bài giảng Xác suất thống kê, bài ' + n + ' (Vũ Mạnh Tới, Trường Đại học Thủy lợi). Nội dung được viết lại cho dễ đọc.'
  }, [
    /* ============================ 1 ============================ */
    {
      title: 'Phép thử, biến cố và xác suất cổ điển',
      short: 'Biến cố & Quy tắc đếm',
      summary: 'Không gian mẫu, các phép toán trên biến cố, quy tắc đếm và cách tính xác suất khi mọi kết quả đồng khả năng.',
      keywords: ['phép thử', 'không gian mẫu', 'biến cố', 'tổ hợp', 'chỉnh hợp', 'hoán vị', 'xác suất cổ điển', 'de morgan'],
      goals: [
        'Viết được không gian mẫu của một phép thử và mô tả biến cố bằng tập con.',
        'Dùng đúng hợp, giao, biến cố đối và hai công thức De Morgan.',
        'Chọn đúng công cụ đếm: quy tắc nhân, quy tắc cộng, hoán vị, chỉnh hợp hay tổ hợp.',
        'Tính xác suất bằng tỷ số “số kết quả thuận lợi chia cho tổng số kết quả”.'
      ],
      plain: `Xác suất trả lời câu hỏi: **chuyện này dễ xảy ra đến mức nào?** Ta liệt kê mọi kết quả có thể, đếm số kết quả mình quan tâm, rồi lấy tỷ số.
        Vì vậy phần khó nhất của bài thường không phải là xác suất mà là **đếm cho đúng**.`,
      formulas: [
        'P(A) = n(A) / n(Ω)     // Mọi kết quả đồng khả năng',
        '(A ∪ B)ᶜ = Aᶜ ∩ Bᶜ     // De Morgan',
        'Pₙ = n!                // Xếp thứ tự n vật',
        'A(n,k) = n!/(n−k)!     // Chọn k vật, CÓ thứ tự',
        'C(n,k) = n!/(k!(n−k)!) // Chọn k vật, KHÔNG thứ tự'
      ],
      sections: [
        ['1. Không gian mẫu và biến cố', `**Phép thử** là một hành động mà ta chưa biết trước kết quả, ví dụ gieo xúc xắc. **Không gian mẫu** Ω là tập mọi kết quả có thể. **Biến cố** là một tập con của Ω.
          Gieo một xúc xắc: Ω = {1, 2, 3, 4, 5, 6}. Biến cố “ra số chẵn” là A = {2, 4, 6}.
          - **A ∪ B**: A xảy ra **hoặc** B xảy ra (hoặc cả hai).
          - **A ∩ B** (viết tắt AB): A **và** B cùng xảy ra.
          - **Biến cố đối** A^c: A **không** xảy ra.
          - **Xung khắc**: A ∩ B = ∅, hai biến cố không thể cùng xảy ra.
          = (A ∪ B)^c = A^c ∩ B^c   và   (A ∩ B)^c = A^c ∪ B^c
          > Phủ định của “hoặc” là “và”; phủ định của “và” là “hoặc”.`],
        ['2. Quy tắc đếm', `| Tình huống | Công cụ | Số cách
          | Việc gồm nhiều **bước nối tiếp** | Quy tắc nhân | n_1 · n_2 · … · n_k
          | Việc chia thành các **trường hợp rời nhau** | Quy tắc cộng | n_1 + n_2 + … + n_k
          | Xếp n vật khác nhau thành hàng | Hoán vị | n!
          | Lấy k trong n vật, **có** kể thứ tự | Chỉnh hợp | #{n!}{(n − k)!}
          | Lấy k trong n vật, **không** kể thứ tự | Tổ hợp | #{n!}{k!(n − k)!}
          | Xếp n vật trong đó có các nhóm giống nhau | Hoán vị lặp | #{n!}{n_1! n_2! … n_k!}
          > Tự hỏi: “Đổi chỗ hai vật vừa chọn thì kết quả có khác không?” Khác thì dùng chỉnh hợp, không khác thì dùng tổ hợp.`],
        ['3. Xác suất cổ điển', `Nếu Ω có hữu hạn kết quả và **mọi kết quả có khả năng như nhau** thì:
          = P(A) = #{số kết quả thuận lợi cho A}{tổng số kết quả}
          - 0 ≤ P(A) ≤ 1, P(Ω) = 1 và P(∅) = 0.
          - P(A^c) = 1 − P(A).
          ! Công thức này chỉ dùng được khi các kết quả đồng khả năng. Gieo hai xúc xắc, tổng bằng 2 và tổng bằng 7 không đồng khả năng, nên phải đếm trên 36 cặp chứ không đếm trên 11 giá trị của tổng.`]
      ],
      examples: [
        ['Ví dụ 1: Chọn nhóm có cả nam và nữ', 'Tổ có 6 nam và 4 nữ. Chọn ngẫu nhiên 3 bạn. Tính xác suất chọn được đúng 2 nam và 1 nữ.', [
          'Không kể thứ tự nên dùng tổ hợp. Tổng số cách: C(10, 3) = 120.',
          'Chọn 2 nam: C(6, 2) = 15. Chọn 1 nữ: C(4, 1) = 4.',
          'Hai bước nối tiếp nên nhân: 15 · 4 = 60 cách thuận lợi.',
          'P = #{60}{120} = **0,5**.'
        ]],
        ['Ví dụ 2: Dùng biến cố đối cho “ít nhất một”', 'Gieo ba đồng xu cân đối. Tính xác suất có ít nhất một mặt ngửa.', [
          'Đếm trực tiếp phải chia 3 trường hợp. Biến cố đối “không có mặt ngửa nào” đơn giản hơn.',
          'Ω có 2^3 = 8 kết quả, chỉ một kết quả là sấp cả ba.',
          'P = 1 − #{1}{8} = **0,875**.'
        ]]
      ],
      mistakes: [
        'Dùng chỉnh hợp khi thứ tự không quan trọng, làm số cách tăng lên k! lần.',
        'Cộng số cách của các bước nối tiếp trong khi phải nhân.',
        'Đếm tử số có kể thứ tự nhưng mẫu số lại không kể thứ tự.'
      ],
      check: ['Có 5 quyển sách khác nhau. Chọn 2 quyển để tặng một người bạn thì có bao nhiêu cách?', ['10', '20', '25', '7'],
        'Tặng quyển A và B hay B và A có khác nhau không?', 'Không kể thứ tự nên số cách là C(5, 2) = 5·4/2 = 10.'],
      figure: {
        caption: 'Hai biến cố A, B trong không gian mẫu Ω. Phần giao là “cả hai cùng xảy ra”.',
        plot: { x: [0, 10], y: [0, 6], equal: true, axes: false,
          fills: [{ p: circle(3.9, 3, 2), from: 0, to: TURN, c: 'a' }, { p: circle(6.1, 3, 2), from: 0, to: TURN, c: 'b' }],
          params: [{ p: circle(3.9, 3, 2), from: 0, to: TURN, c: 'a' }, { p: circle(6.1, 3, 2), from: 0, to: TURN, c: 'b' }],
          segs: [[[0.3, 0.3], [9.7, 0.3]], [[9.7, 0.3], [9.7, 5.7]], [[9.7, 5.7], [0.3, 5.7]], [[0.3, 5.7], [0.3, 0.3]]],
          texts: [[2.8, 2.9, 'A'], [7, 2.9, 'B'], [4.65, 2.9, 'A∩B'], [0.6, 0.7, 'Ω']] }
      }
    },

    /* ============================ 2 ============================ */
    {
      title: 'Công thức cộng, xác suất có điều kiện và Bayes',
      short: 'Xác suất có điều kiện & Bayes',
      summary: 'Quy tắc cộng, xác suất có điều kiện, quy tắc nhân, tính độc lập, công thức xác suất đầy đủ và công thức Bayes.',
      keywords: ['quy tắc cộng', 'có điều kiện', 'quy tắc nhân', 'độc lập', 'xác suất đầy đủ', 'bayes'],
      goals: [
        'Dùng công thức cộng cho hai biến cố bất kỳ và hai biến cố xung khắc.',
        'Tính P(B|A) và hiểu đó là xác suất tính trên không gian đã thu hẹp.',
        'Phân biệt “độc lập” với “xung khắc”.',
        'Nhận ra bài toán đầy đủ và bài toán Bayes, vẽ sơ đồ cây để giải.'
      ],
      plain: `Khi có **thêm thông tin**, xác suất thay đổi. P(B|A) là xác suất của B khi **đã biết** A xảy ra.
        Bayes là phép suy luận ngược: thấy **kết quả** rồi, hỏi nó đến từ **nguyên nhân** nào. Ví dụ: đã gặp sản phẩm lỗi, hỏi khả năng nó do máy 1 làm ra.`,
      formulas: [
        'P(A∪B) = P(A)+P(B)−P(AB) // Quy tắc cộng',
        'P(B|A) = P(AB)/P(A)      // Có điều kiện, P(A) > 0',
        'P(AB) = P(A)·P(B|A)      // Quy tắc nhân',
        'P(A) = Σ P(Bᵢ)·P(A|Bᵢ)   // Xác suất đầy đủ',
        'P(Bₖ|A) = P(Bₖ)P(A|Bₖ)/P(A) // Bayes'
      ],
      sections: [
        ['1. Quy tắc cộng', `= P(A ∪ B) = P(A) + P(B) − P(A ∩ B)
          Phải trừ P(A ∩ B) vì phần chung đã bị đếm hai lần. Nếu A, B **xung khắc** thì phần chung bằng 0 nên P(A ∪ B) = P(A) + P(B).`],
        ['2. Có điều kiện, quy tắc nhân và độc lập', `= P(B|A) = #{P(A ∩ B)}{P(A)}   với P(A) > 0
          Đổi vế ta được **quy tắc nhân**: P(A ∩ B) = P(A) · P(B|A).
          A và B **độc lập** nếu biết A xảy ra không làm thay đổi xác suất của B. Khi đó:
          = P(A ∩ B) = P(A) · P(B)
          ! Độc lập khác xung khắc. Hai biến cố xung khắc có xác suất dương thì **không** độc lập, vì A đã xảy ra thì B chắc chắn không xảy ra.`],
        ['3. Xác suất đầy đủ và Bayes', `Các biến cố B_1, …, B_k là **hệ đầy đủ** nếu đôi một xung khắc và hợp lại thành Ω (lúc nào cũng có đúng một biến cố xảy ra).
          = P(A) = P(B_1)P(A|B_1) + … + P(B_k)P(A|B_k)
          = P(B_r|A) = #{P(B_r) P(A|B_r)}{P(A)}
          Cách làm:
          1. Gọi B_1, …, B_k là các **nguồn gốc** hoặc nguyên nhân; kiểm tra tổng xác suất bằng 1.
          2. Gọi A là **kết quả** quan sát được, ghi các P(A|B_i).
          3. Tính P(A) bằng công thức đầy đủ: nhân dọc từng nhánh cây rồi cộng lại.
          4. Nếu đề hỏi ngược về nguồn gốc, lấy **nhánh cần hỏi chia cho tổng**.`]
      ],
      examples: [
        ['Ví dụ 1: Hai máy sản xuất', 'Máy 1 làm 60% sản phẩm với tỷ lệ lỗi 2%. Máy 2 làm 40% với tỷ lệ lỗi 5%. Lấy ngẫu nhiên một sản phẩm. (a) Tính xác suất nó bị lỗi. (b) Biết nó bị lỗi, tính xác suất nó do máy 2 làm.', [
          'Gọi B_1, B_2 là “do máy 1”, “do máy 2”; A là “bị lỗi”.',
          'Nhánh 1: 0,6 · 0,02 = 0,012. Nhánh 2: 0,4 · 0,05 = 0,020.',
          '(a) P(A) = 0,012 + 0,020 = **0,032**.',
          '(b) P(B_2|A) = #{0,020}{0,032} = **0,625**. Máy 2 làm ít hơn nhưng gây ra phần lớn số lỗi.'
        ]],
        ['Ví dụ 2: Lấy bi không hoàn lại', 'Hộp có 5 bi đỏ, 3 bi xanh. Lấy lần lượt 2 bi, không trả lại. Tính xác suất cả hai đều đỏ.', [
          'Lần 1 lấy được đỏ: #{5}{8}.',
          'Đã mất một bi đỏ, còn 4 đỏ trong 7 bi, nên lần 2 là #{4}{7}.',
          'P = #{5}{8} · #{4}{7} = #{20}{56} ≈ **0,357**.'
        ]]
      ],
      mistakes: [
        'Quên trừ P(A ∩ B) khi hai biến cố không xung khắc.',
        'Nhầm P(A|B) với P(B|A): hai số này nói chung rất khác nhau.',
        'Tự ý nhân P(A)·P(B) khi đề không cho độc lập.'
      ],
      check: ['P(A) = 0,5; P(B) = 0,4; P(A ∩ B) = 0,2. Kết luận nào đúng?', ['A và B độc lập', 'A và B xung khắc', 'P(A ∪ B) = 0,9', 'P(B|A) = 0,5'],
        'So sánh P(A ∩ B) với tích P(A)·P(B).', 'P(A)·P(B) = 0,2 = P(A ∩ B) nên A, B độc lập. P(A ∪ B) = 0,7 và P(B|A) = 0,4.'],
      figure: {
        caption: 'Sơ đồ cây: nhân dọc theo nhánh, cộng các nhánh cùng dẫn tới “lỗi”.',
        plot: { x: [0, 10], y: [0, 6], axes: false,
          segs: [[[0.6, 3], [4, 4.7], 'a'], [[0.6, 3], [4, 1.3], 'b'], [[4.2, 4.7], [7.2, 5.5], 'a'], [[4.2, 4.7], [7.2, 4], 'ink', 1], [[4.2, 1.3], [7.2, 2.1], 'b'], [[4.2, 1.3], [7.2, 0.5], 'ink', 1]],
          points: [[0.6, 3], [4.1, 4.7], [4.1, 1.3]],
          texts: [[1.5, 4.2, '0,6'], [1.5, 1.7, '0,4'], [3.7, 5.1, 'Máy 1'], [3.7, 0.75, 'Máy 2'], [5.2, 5.4, '0,02'], [5.2, 2.05, '0,05'], [7.4, 5.4, 'Lỗi: 0,012'], [7.4, 3.9, 'Tốt: 0,588', 'muted'], [7.4, 2, 'Lỗi: 0,020'], [7.4, 0.4, 'Tốt: 0,380', 'muted']] }
      }
    },

    /* ============================ 3 ============================ */
    {
      title: 'Biến ngẫu nhiên và hàm phân phối',
      short: 'Biến ngẫu nhiên',
      summary: 'Biến ngẫu nhiên rời rạc và liên tục, bảng phân phối, hàm mật độ f(x) và hàm phân phối tích lũy F(x).',
      keywords: ['biến ngẫu nhiên', 'rời rạc', 'liên tục', 'hàm mật độ', 'hàm phân phối tích lũy', 'bảng phân phối'],
      goals: [
        'Phân biệt biến ngẫu nhiên rời rạc và liên tục.',
        'Lập bảng phân phối xác suất và kiểm tra tổng bằng 1.',
        'Tìm hằng số trong hàm mật độ và tính xác suất bằng tích phân.',
        'Chuyển qua lại giữa f(x) và F(x).'
      ],
      plain: `Biến ngẫu nhiên là cách **gắn một con số** cho kết quả của phép thử, ví dụ số sản phẩm lỗi trong một hộp.
        Rời rạc thì **đếm** được (0, 1, 2, …), xác suất nằm ở từng điểm. Liên tục thì **đo** (thời gian, chiều cao), xác suất là **diện tích dưới đường cong**.`,
      formulas: [
        'Σ f(x) = 1              // Rời rạc: tổng bảng bằng 1',
        '∫ f(x) dx = 1           // Liên tục: tổng diện tích = 1',
        'P(a<X<b) = ∫ₐᵇ f(x) dx  // Diện tích từ a đến b',
        'F(x) = P(X ≤ x)         // Hàm phân phối tích lũy',
        'f(x) = F′(x)            // Lấy lại mật độ từ F'
      ],
      sections: [
        ['1. Biến ngẫu nhiên rời rạc', `X nhận các giá trị tách rời. **Hàm phân phối xác suất** f(x) = P(X = x) thường viết thành bảng và phải thỏa:
          - f(x) ≥ 0 với mọi x;
          - tổng tất cả f(x) bằng 1.
          Các bước lập bảng:
          1. Liệt kê mọi giá trị X có thể nhận.
          2. Tính xác suất của từng giá trị.
          3. Cộng lại, nếu khác 1 là đã tính sai hoặc thiếu giá trị.`],
        ['2. Biến ngẫu nhiên liên tục', `X nhận mọi giá trị trong một khoảng. **Hàm mật độ** f(x) thỏa f(x) ≥ 0 và tổng diện tích dưới đồ thị bằng 1:
          = ∫_{−∞}^{+∞} f(x) dx = 1,    P(a < X < b) = ∫_{a}^{b} f(x) dx
          ! Với biến liên tục, P(X = c) = 0. Vì vậy P(a < X < b) = P(a ≤ X ≤ b), dấu bằng không quan trọng. Với biến rời rạc thì dấu bằng rất quan trọng.`],
        ['3. Hàm phân phối tích lũy F(x)', `= F(x) = P(X ≤ x)
          - Rời rạc: cộng dồn các f(t) với t ≤ x, đồ thị có dạng bậc thang.
          - Liên tục: F(x) = ∫_{−∞}^{x} f(t) dt, và f(x) = F′(x).
          - F luôn không giảm, đi từ 0 đến 1.
          = P(a < X ≤ b) = F(b) − F(a)`]
      ],
      examples: [
        ['Ví dụ 1: Lập bảng phân phối', 'Hộp có 4 sản phẩm tốt và 2 sản phẩm lỗi. Lấy ngẫu nhiên 2 sản phẩm. X là số sản phẩm lỗi. Lập bảng phân phối của X.', [
          'X nhận 0, 1, 2. Tổng số cách lấy: C(6, 2) = 15.',
          'P(X=0) = #{C(4,2)}{15} = #{6}{15}; P(X=1) = #{4·2}{15} = #{8}{15}; P(X=2) = #{1}{15}.',
          'Kiểm tra: #{6 + 8 + 1}{15} = 1. Bảng đúng.',
          'Từ đó P(X ≥ 1) = #{9}{15} = **0,6**.'
        ]],
        ['Ví dụ 2: Tìm hằng số và tính xác suất', 'X có mật độ f(x) = kx^2 trên [0; 3] và bằng 0 ở ngoài. Tìm k rồi tính P(1 < X < 2).', [
          '∫_{0}^{3} kx^2 dx = 9k = 1, suy ra k = #{1}{9}.',
          'P(1 < X < 2) = ∫_{1}^{2} #{x^2}{9} dx = #{8 − 1}{27}.',
          'Kết quả #{7}{27} ≈ **0,259**.'
        ]]
      ],
      mistakes: [
        'Coi f(x) của biến liên tục là xác suất. Nó là mật độ, có thể lớn hơn 1.',
        'Quên tính tích phân từng đoạn khi f(x) cho bởi nhiều công thức.',
        'Bỏ qua dấu “=” khi X rời rạc: P(X < 2) khác P(X ≤ 2).'
      ],
      check: ['X liên tục với F(x) = x² trên [0; 1]. Tính P(0,5 < X < 1).', ['0,75', '0,5', '0,25', '1'],
        'Dùng P(a < X ≤ b) = F(b) − F(a).', 'F(1) − F(0,5) = 1 − 0,25 = 0,75.'],
      figure: {
        caption: 'Mật độ f(x) = x²/9 trên [0; 3]. Phần tô là P(1 < X < 2) ≈ 0,259.',
        plot: { x: [-0.3, 3.4], y: [-0.08, 1.1], yName: 'f(x)',
          areas: [{ f: (x) => x * x / 9, from: 1, to: 2 }], curves: [{ f: (x) => x * x / 9, from: 0, to: 3 }],
          segs: [[[3, 0], [3, 1], 'ink', 1]], texts: [[0.97, -0.07, '1'], [1.97, -0.07, '2'], [2.97, -0.07, '3']] }
      }
    },

    /* ============================ 4 ============================ */
    {
      title: 'Kỳ vọng và phương sai',
      short: 'Kỳ vọng & Phương sai',
      summary: 'Kỳ vọng là giá trị trung bình, phương sai và độ lệch chuẩn đo mức phân tán; cách tính cho X và cho hàm g(X).',
      keywords: ['kỳ vọng', 'phương sai', 'độ lệch chuẩn', 'trung bình', 'e(x)', 'd(x)'],
      goals: [
        'Tính E(X) cho biến rời rạc và liên tục.',
        'Tính phương sai bằng công thức gọn E(X²) − [E(X)]².',
        'Tính kỳ vọng của hàm g(X) mà không cần tìm phân phối của g(X).',
        'Dùng tính chất với biến Y = aX + b.'
      ],
      plain: `**Kỳ vọng** là giá trị trung bình nếu lặp lại phép thử rất nhiều lần. Hãy hình dung nó là **điểm cân bằng** của bảng xác suất.
        **Phương sai** cho biết các giá trị nằm gần hay xa trung bình. Hai lớp cùng điểm trung bình 7 vẫn khác nhau nếu một lớp toàn 7 còn lớp kia nửa 4 nửa 10.`,
      formulas: [
        'E(X) = Σ x·f(x)         // Rời rạc',
        'E(X) = ∫ x·f(x) dx      // Liên tục',
        'D(X) = E(X²) − [E(X)]²  // Công thức tính nhanh',
        'σ = √D(X)               // Độ lệch chuẩn, cùng đơn vị X',
        'E(aX+b) = aE(X)+b ; D(aX+b) = a²D(X)'
      ],
      sections: [
        ['1. Kỳ vọng E(X)', `| Loại biến | Công thức
          | Rời rạc | µ = E(X) = ∑_{x}^{} x · f(x)
          | Liên tục | µ = E(X) = ∫_{−∞}^{+∞} x · f(x) dx
          Kỳ vọng không nhất thiết là một giá trị X có thể nhận. Gieo xúc xắc có E(X) = 3,5 dù không mặt nào ghi 3,5.
          Với hàm g(X), chỉ cần thay x bằng g(x), giữ nguyên f(x): E[g(X)] = ∑_{x}^{} g(x) f(x) hoặc ∫ g(x) f(x) dx.`],
        ['2. Phương sai và độ lệch chuẩn', `= D(X) = σ^2 = E[(X − µ)^2] = E(X^2) − µ^2
          Bốn bước tính:
          1. Tính µ = E(X).
          2. Tính E(X^2): bình phương giá trị x, **giữ nguyên** xác suất.
          3. Lấy E(X^2) − µ^2.
          4. Cần độ lệch chuẩn thì lấy căn: σ = √{D(X)}.
          ! Phương sai không bao giờ âm. Ra số âm là đã tính sai, thường do quên bình phương µ.`],
        ['3. Tính chất với hàm bậc nhất', `= E(aX + b) = aE(X) + b,     D(aX + b) = a^2 D(X)
          - Cộng thêm b chỉ **dời** cả bảng, không làm phân tán thay đổi, nên b biến mất trong phương sai.
          - Nhân với a làm khoảng cách tăng |a| lần nên phương sai tăng a^2 lần.`]
      ],
      examples: [
        ['Ví dụ 1: Bảng rời rạc', 'X nhận 0, 1, 2, 3 với xác suất 0,1; 0,3; 0,4; 0,2. Tính E(X), D(X), σ.', [
          'E(X) = 0·0,1 + 1·0,3 + 2·0,4 + 3·0,2 = **1,7**.',
          'E(X^2) = 0 + 0,3 + 4·0,4 + 9·0,2 = 3,7.',
          'D(X) = 3,7 − 1,7^2 = 3,7 − 2,89 = **0,81**.',
          'σ = √{0,81} = **0,9**.'
        ]],
        ['Ví dụ 2: Biến liên tục và hàm của nó', 'X có mật độ f(x) = 2x trên [0; 1]. Lợi nhuận là Y = 3X − 1 (triệu đồng). Tính E(Y) và D(Y).', [
          'E(X) = ∫_{0}^{1} 2x^2 dx = #{2}{3}; E(X^2) = ∫_{0}^{1} 2x^3 dx = #{1}{2}.',
          'D(X) = #{1}{2} − #{4}{9} = #{1}{18}.',
          'E(Y) = 3 · #{2}{3} − 1 = **1** triệu đồng.',
          'D(Y) = 9 · #{1}{18} = **0,5**.'
        ]]
      ],
      mistakes: [
        'Bình phương cả xác suất khi tính E(X²).',
        'Viết E(X²) = [E(X)]²; hai số này chỉ bằng nhau khi X là hằng số.',
        'Viết D(aX + b) = aD(X) + b.'
      ],
      check: ['Cho E(X) = 2, E(X²) = 7. Tính D(2X + 5).', ['12', '6', '17', '3'],
        'Tính D(X) trước, sau đó dùng D(aX + b) = a²D(X).', 'D(X) = 7 − 4 = 3 nên D(2X + 5) = 4·3 = 12.'],
      figure: {
        caption: 'Bảng xác suất của ví dụ 1. Đường nét đứt là kỳ vọng E(X) = 1,7: điểm cân bằng.',
        plot: { x: [-0.8, 3.9], y: [-0.05, 0.5], yName: 'f(x)', bars: [[0, 0.1], [1, 0.3], [2, 0.4], [3, 0.2]],
          segs: [[[1.7, 0], [1.7, 0.46], 'c', 1]], texts: [[1.75, 0.45, 'E(X) = 1,7'], [-0.05, -0.04, '0'], [0.95, -0.04, '1'], [1.95, -0.04, '2'], [2.95, -0.04, '3']] }
      }
    },

    /* ============================ 5 ============================ */
    {
      title: 'Biến ngẫu nhiên hai chiều',
      short: 'BNN hai chiều',
      summary: 'Phân phối đồng thời của (X, Y), phân phối biên duyên, phân phối có điều kiện và cách kiểm tra độc lập.',
      keywords: ['hai chiều', 'đồng thời', 'biên duyên', 'có điều kiện', 'độc lập', 'tích phân kép'],
      goals: [
        'Đọc bảng phân phối đồng thời và tính xác suất trên một miền.',
        'Tìm phân phối biên duyên g(x), h(y).',
        'Tính phân phối có điều kiện.',
        'Kiểm tra hai biến có độc lập hay không.'
      ],
      plain: `Nhiều bài toán cần theo dõi **hai đại lượng cùng lúc**, ví dụ chiều cao và cân nặng. Bảng đồng thời ghi xác suất của **từng cặp** giá trị.
        **Biên duyên** nghĩa là chỉ quan tâm một đại lượng: cộng hết theo đại lượng kia. Tên gọi đến từ việc ghi tổng ở **mép** bảng.`,
      formulas: [
        'Σ Σ f(x,y) = 1           // Tổng cả bảng bằng 1',
        'g(x) = Σ_y f(x,y)        // Biên duyên của X',
        'h(y) = Σ_x f(x,y)        // Biên duyên của Y',
        'f(y|x) = f(x,y)/g(x)     // Có điều kiện khi X = x',
        'f(x,y) = g(x)·h(y) ∀x,y  // ⇔ X, Y độc lập'
      ],
      sections: [
        ['1. Phân phối đồng thời', `**Rời rạc:** f(x, y) = P(X = x, Y = y), các ô không âm và tổng cả bảng bằng 1.
          **Liên tục:** f(x, y) ≥ 0 và tích phân kép trên cả mặt phẳng bằng 1. Xác suất rơi vào miền A là:
          = P[(X, Y) ∈ A] = ∬_{A}^{} f(x, y) dx dy`],
        ['2. Biên duyên và có điều kiện', `| | Rời rạc | Liên tục
          | Biên duyên của X | g(x) = tổng theo y | g(x) = ∫ f(x, y) dy
          | Biên duyên của Y | h(y) = tổng theo x | h(y) = ∫ f(x, y) dx
          = f(y|x) = #{f(x, y)}{g(x)},     f(x|y) = #{f(x, y)}{h(y)}
          > Muốn giữ biến nào thì cộng (hoặc lấy tích phân) theo biến **còn lại**.`],
        ['3. Kiểm tra độc lập', `X và Y độc lập khi và chỉ khi **mọi** cặp (x, y) đều thỏa:
          = f(x, y) = g(x) · h(y)
          - Muốn kết luận **không độc lập**: chỉ cần tìm **một ô** không thỏa.
          - Muốn kết luận **độc lập**: phải kiểm tra **tất cả** các ô.
          ! Với biến liên tục, nếu miền xác định không phải hình chữ nhật (ví dụ 0 < x < y < 1) thì hai biến không độc lập.`]
      ],
      examples: [
        ['Ví dụ 1: Bảng rời rạc', 'f(0,0) = 0,2; f(0,1) = 0,1; f(1,0) = 0,3; f(1,1) = 0,4. Tìm biên duyên, P(Y = 1|X = 1) và xét tính độc lập.', [
          'g(0) = 0,2 + 0,1 = 0,3; g(1) = 0,7. h(0) = 0,2 + 0,3 = 0,5; h(1) = 0,5.',
          'P(Y = 1|X = 1) = #{0,4}{0,7} ≈ **0,571**.',
          'Kiểm tra ô (0, 0): g(0)·h(0) = 0,15 nhưng f(0, 0) = 0,2.',
          'Khác nhau nên X, Y **không độc lập**.'
        ]],
        ['Ví dụ 2: Biến liên tục', 'f(x, y) = x + y với 0 < x < 1, 0 < y < 1. Tìm g(x) và P(X < 0,5).', [
          'g(x) = ∫_{0}^{1} (x + y) dy = x + #{1}{2}, với 0 < x < 1.',
          'P(X < 0,5) = ∫_{0}^{0,5} (x + #{1}{2}) dx = #{0,25}{2} + 0,25.',
          'Kết quả **0,375**.'
        ]]
      ],
      mistakes: [
        'Tính g(x) nhưng lại lấy tích phân theo x.',
        'Quên đổi cận khi miền không phải hình chữ nhật.',
        'Kết luận độc lập khi mới kiểm tra một ô.'
      ],
      check: ['Trong bảng đồng thời, muốn tìm P(X = 2) ta làm gì?', ['Cộng mọi ô có x = 2', 'Lấy ô lớn nhất có x = 2', 'Nhân các ô có x = 2', 'Chia f(2, y) cho h(y)'],
        'Biên duyên của X: bỏ qua Y bằng cách nào?', 'P(X = 2) = g(2) là tổng các f(2, y) theo mọi y.'],
      figure: {
        caption: 'Mặt mật độ f(x, y) = x + y trên hình vuông. Thể tích dưới mặt bằng 1. Kéo ngang để xoay.',
        surface: { x: [0, 1], y: [0, 1], n: 14, f: (x, y) => x + y, lines: [
          { p: (t) => [t, 0, 0], from: 0, to: 1, c: 'axis' }, { p: (t) => [0, t, 0], from: 0, to: 1, c: 'axis' },
          { p: (t) => [1, t, 0], from: 0, to: 1, c: 'axis' }, { p: (t) => [t, 1, 0], from: 0, to: 1, c: 'axis' }] }
      }
    },

    /* ============================ 6 ============================ */
    {
      title: 'Hiệp phương sai và hệ số tương quan',
      short: 'Hiệp phương sai & Tương quan',
      summary: 'Kỳ vọng của g(X, Y), hiệp phương sai cho biết hai biến cùng chiều hay ngược chiều, hệ số tương quan đo độ mạnh.',
      keywords: ['hiệp phương sai', 'covariance', 'hệ số tương quan', 'tương quan', 'tổ hợp tuyến tính'],
      goals: [
        'Tính E[g(X, Y)], đặc biệt là E(XY).',
        'Tính hiệp phương sai và đọc đúng dấu của nó.',
        'Tính hệ số tương quan ρ và nhận xét mức liên hệ.',
        'Tính phương sai của aX + bY.'
      ],
      plain: `Hai đại lượng có **đi cùng nhau** không? Giờ học tăng thì điểm tăng: cùng chiều. Giá tăng thì lượng mua giảm: ngược chiều.
        **Hiệp phương sai** cho biết chiều (dương, âm). **Hệ số tương quan** đưa về thang −1 đến 1 để so sánh được độ mạnh.`,
      formulas: [
        'E(XY) = Σ Σ x·y·f(x,y)      // Tích hai giá trị',
        'cov(X,Y) = E(XY) − E(X)E(Y) // Hiệp phương sai',
        'ρ = cov(X,Y)/(σ_X·σ_Y)      // −1 ≤ ρ ≤ 1',
        'E(aX+bY) = aE(X)+bE(Y)      // Luôn đúng',
        'D(aX+bY) = a²D(X)+b²D(Y)+2ab·cov(X,Y)'
      ],
      sections: [
        ['1. Kỳ vọng của hàm hai biến', `= E[g(X, Y)] = ∑_{x}^{}∑_{y}^{} g(x, y) f(x, y)   hoặc   ∬ g(x, y) f(x, y) dx dy
          Trường hợp hay dùng nhất là E(XY): nhân x · y · xác suất ở từng ô rồi cộng lại.`],
        ['2. Hiệp phương sai', `= σ_{XY} = cov(X, Y) = E(XY) − E(X)·E(Y)
          - Dương: X, Y có xu hướng **cùng tăng**.
          - Âm: X tăng thì Y có xu hướng **giảm**.
          - Bằng 0: không có liên hệ **tuyến tính**.
          ! Độc lập thì cov = 0, nhưng cov = 0 **chưa chắc** độc lập. Ví dụ X nhận −1, 0, 1 đều nhau và Y = X^2: cov = 0 mà Y hoàn toàn do X quyết định.`],
        ['3. Hệ số tương quan', `= ρ = #{cov(X, Y)}{σ_X σ_Y},     −1 ≤ ρ ≤ 1
          - |ρ| gần 1: các điểm gần như nằm trên một đường thẳng.
          - |ρ| gần 0: hầu như không có liên hệ tuyến tính.
          - Đổi đơn vị đo (m sang cm) không làm ρ thay đổi, nhưng làm hiệp phương sai thay đổi.`],
        ['4. Tổ hợp tuyến tính', `= E(aX + bY) = aE(X) + bE(Y)
          = D(aX + bY) = a^2 D(X) + b^2 D(Y) + 2ab·cov(X, Y)
          Nếu X, Y độc lập thì số hạng cuối bằng 0. Khi đó D(X − Y) = D(X) **+** D(Y): vẫn là dấu cộng.`]
      ],
      examples: [
        ['Ví dụ 1: Từ bảng đến hệ số tương quan', 'f(0,0) = 0,2; f(0,1) = 0,1; f(1,0) = 0,3; f(1,1) = 0,4. Tính cov(X, Y) và ρ.', [
          'E(X) = P(X = 1) = 0,7; E(Y) = 0,5; E(XY) = 1·1·0,4 = 0,4.',
          'cov = 0,4 − 0,7·0,5 = **0,05**.',
          'D(X) = 0,7·0,3 = 0,21; D(Y) = 0,5·0,5 = 0,25.',
          'ρ = #{0,05}{√{0,21·0,25}} ≈ **0,218**: cùng chiều nhưng yếu.'
        ]],
        ['Ví dụ 2: Phương sai của hiệu', 'X, Y độc lập, D(X) = 4, D(Y) = 9. Tính độ lệch chuẩn của Z = 2X − Y.', [
          'D(Z) = 2^2·4 + (−1)^2·9 = 16 + 9 = 25.',
          'σ_Z = **5**.'
        ]]
      ],
      mistakes: [
        'Trừ phương sai khi tính D(X − Y).',
        'Kết luận “ρ = 0 nên độc lập”.',
        'Coi tương quan là quan hệ nhân quả.'
      ],
      check: ['cov(X, Y) = −6, σ_X = 2, σ_Y = 4. Nhận xét nào đúng?', ['ρ = −0,75, ngược chiều khá mạnh', 'ρ = −6, ngược chiều rất mạnh', 'ρ = 0,75, cùng chiều', 'X và Y độc lập'],
        'Chia hiệp phương sai cho tích hai độ lệch chuẩn.', 'ρ = −6/(2·4) = −0,75.'],
      figure: {
        caption: 'Các điểm trải theo hướng đi lên: tương quan dương, ρ gần 1.',
        plot: { x: [0, 10], y: [0, 8], points: [[1, 1.4], [1.8, 1.1], [2.4, 2.5], [3.1, 2.1], [3.9, 3.5], [4.6, 2.9], [5.4, 4.4], [6.1, 4.1], [6.8, 5.6], [7.7, 5.2], [8.4, 6.6], [9, 6.3]],
          curves: [{ f: (x) => 0.7 * x + 0.35, dash: true, c: 'b' }] }
      }
    },

    /* ============================ 7 ============================ */
    {
      title: 'Một số phân phối thường gặp',
      short: 'Nhị thức, Siêu bội, Chuẩn',
      summary: 'Nhận dạng và dùng phân phối nhị thức, siêu bội, Poisson, hình học, đều, mũ và phân phối chuẩn; xấp xỉ nhị thức bằng chuẩn.',
      keywords: ['nhị thức', 'siêu bội', 'poisson', 'hình học', 'đều', 'mũ', 'phân phối chuẩn', 'chuẩn tắc', 'bảng z'],
      goals: [
        'Nhận ra đề bài thuộc phân phối nào.',
        'Tính xác suất, kỳ vọng và phương sai của phân phối nhị thức, siêu bội.',
        'Chuẩn hóa về Z rồi tra bảng hoặc bấm máy cho phân phối chuẩn.',
        'Dùng phân phối chuẩn để tính gần đúng nhị thức khi n lớn.'
      ],
      plain: `Nhiều tình huống đời thường lặp lại cùng một khuôn mẫu, nên người ta lập sẵn công thức. Việc của bạn là **nhận đúng khuôn**.
        Có hoàn lại hoặc các lần thử giống hệt nhau thì là **nhị thức**. Lấy không hoàn lại từ nhóm nhỏ thì là **siêu bội**. Đại lượng đo như chiều cao, sai số thường là **chuẩn**: đồ thị hình chuông.`,
      formulas: [
        'P(X=k) = C(n,k)pᵏ(1−p)ⁿ⁻ᵏ  // Nhị thức b(n,p)',
        'E = np ; D = np(1−p)       // Nhị thức',
        'P(X=x) = C(k,x)C(N−k,n−x)/C(N,n) // Siêu bội',
        'Z = (X − µ)/σ              // Chuẩn hóa',
        'P(X=x) = e^(−λ)·λˣ/x!      // Poisson'
      ],
      sections: [
        ['1. Phân phối nhị thức b(n, p)', `Dùng khi có đủ bốn điều kiện: n phép thử; mỗi lần chỉ “thành công” hoặc “thất bại”; xác suất thành công p **không đổi**; các lần thử **độc lập**. X là số lần thành công.
          = P(X = k) = C(n, k) p^k (1 − p)^{n − k},   k = 0, 1, …, n
          = E(X) = np,     D(X) = np(1 − p)`],
        ['2. Phân phối siêu bội', `Có N vật, trong đó k vật loại A. Lấy n vật **không hoàn lại**. X là số vật loại A lấy được.
          = P(X = x) = #{C(k, x) · C(N − k, n − x)}{C(N, n)}
          = E(X) = n · #{k}{N},     D(X) = n · #{k}{N} · (1 − #{k}{N}) · #{N − n}{N − 1}
          > Khi N rất lớn so với n, lấy hoàn lại hay không gần như giống nhau, nên siêu bội xấp xỉ nhị thức với p = k/N.`],
        ['3. Phân phối chuẩn N(µ, σ²)', `Đồ thị hình chuông, đối xứng quanh µ; σ càng lớn thì chuông càng bẹt. Xác suất không tính tay được, nên ta **chuẩn hóa** rồi tra bảng Φ(z) = P(Z < z):
          = Z = #{X − µ}{σ} ~ N(0, 1)
          - P(X < b) = Φ(#{b − µ}{σ}).
          - P(X > a) = 1 − Φ(#{a − µ}{σ}).
          - P(a < X < b) = Φ(#{b − µ}{σ}) − Φ(#{a − µ}{σ}).
          - Đối xứng: Φ(−z) = 1 − Φ(z).
          > Quy tắc 68 – 95 – 99,7: khoảng 68% giá trị nằm trong µ ± σ, 95% trong µ ± 2σ, 99,7% trong µ ± 3σ.`],
        ['4. Các phân phối khác nên biết', `| Phân phối | Dùng khi | Công thức | E(X) | D(X)
          | Poisson | Đếm số lần xảy ra trong một khoảng, trung bình λ | #{e^{−λ} λ^x}{x!} | λ | λ
          | Hình học | Số lần thử tới thành công đầu tiên | p(1 − p)^{x − 1} | #{1}{p} | #{1 − p}{p^2}
          | Nhị thức âm | Số lần thử tới thành công thứ k | C(x−1, k−1) p^k (1−p)^{x−k} | #{k}{p} | #{k(1 − p)}{p^2}
          | Đều trên [a; b] | Mọi giá trị như nhau | #{1}{b − a} | #{a + b}{2} | #{(b − a)^2}{12}
          | Mũ | Thời gian chờ, trung bình β | #{1}{β} e^{−x/β} | β | β^2`],
        ['5. Xấp xỉ nhị thức bằng chuẩn', `Khi n lớn và np, n(1 − p) đều từ 5 trở lên, b(n, p) gần với chuẩn có µ = np, σ = √{np(1 − p)}. Vì chuyển từ đếm sang đo, cần **hiệu chỉnh nửa đơn vị**:
          = P(a ≤ X ≤ b) ≈ Φ(#{b + 0,5 − µ}{σ}) − Φ(#{a − 0,5 − µ}{σ})`]
      ],
      examples: [
        ['Ví dụ 1: Nhị thức', 'Một xạ thủ bắn trúng với xác suất 0,8 mỗi phát. Bắn 5 phát độc lập. Tính xác suất trúng ít nhất 4 phát.', [
          'X ~ b(5; 0,8). Cần P(X = 4) + P(X = 5).',
          'P(X = 4) = 5 · 0,8^4 · 0,2 = 0,4096.',
          'P(X = 5) = 0,8^5 = 0,32768.',
          'Tổng ≈ **0,737**.'
        ]],
        ['Ví dụ 2: Phân phối chuẩn', 'Chiều cao nam sinh X ~ N(170; 6^2) cm. Tính tỷ lệ nam sinh cao từ 164 đến 179 cm.', [
          'Cận dưới: z_1 = #{164 − 170}{6} = −1. Cận trên: z_2 = #{179 − 170}{6} = 1,5.',
          'Tra bảng: Φ(1,5) = 0,9332; Φ(−1) = 0,1587.',
          'P = 0,9332 − 0,1587 = 0,7745, tức khoảng **77,5%**.'
        ]],
        ['Ví dụ 3: Poisson', 'Tổng đài nhận trung bình 3 cuộc gọi mỗi phút. Tính xác suất một phút không có cuộc nào.', [
          'X ~ Poisson với λ = 3.',
          'P(X = 0) = e^{−3} ≈ **0,0498**.'
        ]]
      ],
      mistakes: [
        'Dùng nhị thức khi lấy không hoàn lại từ một nhóm nhỏ.',
        'Chia cho σ² thay vì σ khi chuẩn hóa.',
        'Quên C(n, k), tức là quên số cách sắp xếp các lần thành công.'
      ],
      check: ['Lô có 20 sản phẩm, 4 lỗi. Lấy cùng lúc 5 sản phẩm, X là số sản phẩm lỗi. X có phân phối gì?', ['Siêu bội', 'Nhị thức', 'Poisson', 'Chuẩn'],
        'Lấy cùng lúc là có hoàn lại hay không?', 'Lấy cùng lúc tức là không hoàn lại từ nhóm nhỏ nên X có phân phối siêu bội.'],
      figure: {
        caption: 'Đường cong chuẩn N(0, 1). Phần tô trong khoảng ±1σ chiếm khoảng 68%.',
        plot: { x: [-3.6, 3.6], y: [-0.03, 0.45], yName: '', areas: [{ f: normal(0, 1), from: -1, to: 1 }], curves: [{ f: normal(0, 1) }],
          texts: [[-0.33, 0.16, '≈ 68%'], [-1.15, -0.028, '−1'], [0.93, -0.028, '1'], [-2.15, -0.028, '−2'], [1.93, -0.028, '2']] }
      }
    },

    /* ============================ 8 ============================ */
    {
      title: 'Mẫu ngẫu nhiên và phân phối mẫu',
      short: 'Mẫu & Phân phối mẫu',
      summary: 'Tổng thể và mẫu, trung bình mẫu, phương sai mẫu, phân phối của trung bình mẫu, định lý giới hạn trung tâm và phân phối Student.',
      keywords: ['tổng thể', 'mẫu', 'trung bình mẫu', 'phương sai mẫu', 'giới hạn trung tâm', 'student', 'casio'],
      goals: [
        'Phân biệt tham số của tổng thể (µ, σ) và đại lượng của mẫu (x̄, s).',
        'Tính x̄, s², s bằng công thức và bằng máy tính cầm tay.',
        'Dùng định lý giới hạn trung tâm để tính xác suất về trung bình mẫu.',
        'Biết khi nào cần phân phối t.'
      ],
      plain: `Ta hiếm khi hỏi được **tất cả** mọi người (tổng thể), nên chỉ hỏi một nhóm (**mẫu**) rồi suy ra cho tất cả.
        Mỗi mẫu cho một trung bình khác nhau. Điều may mắn là các trung bình đó **dao động quanh µ**, và mẫu càng lớn thì dao động càng ít.`,
      formulas: [
        'x̄ = (x₁+…+xₙ)/n           // Trung bình mẫu',
        's² = Σ(xᵢ−x̄)²/(n−1)        // Phương sai mẫu',
        'E(X̄) = µ ; σ_X̄ = σ/√n     // Trung bình của X̄',
        'Z = (X̄−µ)/(σ/√n)          // n ≥ 30 hoặc gốc chuẩn',
        'T = (X̄−µ)/(S/√n)          // Student, n−1 bậc tự do'
      ],
      sections: [
        ['1. Tổng thể và mẫu', `| | Tổng thể | Mẫu
          | Số phần tử | N (thường rất lớn) | n
          | Trung bình | µ (chưa biết) | x̄ (tính được)
          | Độ lệch chuẩn | σ | s
          = x̄ = #{x_1 + … + x_n}{n},     s^2 = #{1}{n − 1} ∑_{i=1}^{n} (x_i − x̄)^2
          ! Phương sai mẫu chia cho **n − 1**, không phải n. Chia như vậy thì s² mới không bị lệch thấp so với σ².`],
        ['2. Bấm máy tính cầm tay', `Trên các máy Casio fx-570/580 (tên phím có thể khác đôi chút giữa các đời máy):
          1. Vào chế độ thống kê một biến (STAT hoặc Statistics, chọn 1-Variable).
          2. Nhập dữ liệu; nếu có tần số thì bật cột tần số (Frequency) trong phần cài đặt.
          3. Đọc kết quả: x̄ là trung bình, **s_x** (có máy ghi xσ_{n−1}) là độ lệch chuẩn mẫu.
          ! Đừng lấy σ_x. Đó là giá trị chia cho n.`],
        ['3. Phân phối của trung bình mẫu', `Nếu tổng thể có trung bình µ, độ lệch chuẩn σ thì trung bình mẫu có:
          = E(X̄) = µ,     σ_{X̄} = #{σ}{√{n}}
          **Định lý giới hạn trung tâm:** khi n đủ lớn (thường n ≥ 30), dù tổng thể có hình dạng gì, đại lượng sau vẫn gần chuẩn tắc:
          = Z = #{X̄ − µ}{σ / √{n}}
          Nếu tổng thể đã là phân phối chuẩn thì đúng với mọi n.`],
        ['4. Phân phối Student t', `Khi **không biết σ** và phải thay bằng s, ta dùng:
          = T = #{X̄ − µ}{S / √{n}}   có n − 1 bậc tự do
          Đường cong t giống hình chuông nhưng **đuôi dày hơn**, vì dùng s thay σ làm tăng độ không chắc chắn. Khi n lớn, t gần trùng với chuẩn tắc.`]
      ],
      examples: [
        ['Ví dụ 1: Tính đặc trưng mẫu', 'Thời gian làm bài (phút) của 5 bạn: 12, 15, 11, 14, 18. Tính x̄, s², s.', [
          'x̄ = #{12 + 15 + 11 + 14 + 18}{5} = **14**.',
          'Bình phương độ lệch: 4 + 1 + 9 + 0 + 16 = 30.',
          's^2 = #{30}{5 − 1} = **7,5**.',
          's = √{7,5} ≈ **2,739**.'
        ]],
        ['Ví dụ 2: Xác suất về trung bình mẫu', 'Bóng đèn có tuổi thọ trung bình 800 giờ, σ = 40 giờ. Lấy 64 bóng. Tính xác suất trung bình mẫu dưới 790 giờ.', [
          'n = 64 ≥ 30 nên dùng định lý giới hạn trung tâm. σ/√n = #{40}{8} = 5.',
          'z = #{790 − 800}{5} = −2.',
          'P(X̄ < 790) ≈ Φ(−2) ≈ **0,0228**.'
        ]]
      ],
      mistakes: [
        'Dùng σ thay cho σ/√n khi hỏi về trung bình mẫu.',
        'Chia cho n khi tính phương sai mẫu.',
        'Nhầm phím σ_x với s_x trên máy tính.'
      ],
      check: ['Muốn độ lệch chuẩn của trung bình mẫu giảm còn một nửa, cỡ mẫu phải tăng bao nhiêu lần?', ['4 lần', '2 lần', '√2 lần', '8 lần'],
        'Độ lệch chuẩn của trung bình mẫu là σ/√n.', 'σ/√n giảm một nửa khi √n tăng gấp đôi, tức n tăng 4 lần.'],
      figure: {
        caption: 'Phân phối của trung bình mẫu: n càng lớn, đường cong càng hẹp quanh µ.',
        plot: { x: [-3.2, 3.2], y: [-0.08, 1.35], yName: '', curves: [{ f: normal(0, 1), c: 'ink' }, { f: normal(0, 0.55), c: 'b' }, { f: normal(0, 0.32), c: 'a' }],
          texts: [[0.35, 1.15, 'n lớn'], [0.68, 0.45, 'n vừa'], [1.45, 0.2, 'từng giá trị X'], [-0.06, -0.075, 'µ']] }
      }
    },

    /* ============================ 9 ============================ */
    {
      title: 'Ước lượng trung bình của tổng thể',
      short: 'Ước lượng trung bình',
      summary: 'Khoảng tin cậy cho µ trong ba trường hợp, sai số, cỡ mẫu cần thiết và khoảng tin cậy cho hiệu hai trung bình.',
      keywords: ['khoảng tin cậy', 'ước lượng', 'sai số', 'cỡ mẫu', 'độ tin cậy', 'hiệu hai trung bình'],
      goals: [
        'Chọn đúng z hay t khi lập khoảng tin cậy cho µ.',
        'Tính sai số và đọc đúng ý nghĩa của độ tin cậy.',
        'Tính cỡ mẫu tối thiểu để đạt sai số cho trước.',
        'Lập khoảng tin cậy cho µ₁ − µ₂.'
      ],
      plain: `Thay vì nói “trung bình là 14”, ta nói “trung bình nằm trong khoảng 13 đến 15, **tin cậy 95%**”. Cách nói này trung thực hơn vì mẫu luôn có sai số.
        Mọi khoảng tin cậy đều cùng một khuôn: **giá trị trung tâm ± (hệ số tra bảng) × (sai số chuẩn)**.`,
      formulas: [
        'x̄ ± z(α/2)·σ/√n           // Biết σ',
        'x̄ ± t(α/2; n−1)·s/√n      // Chưa biết σ, n < 30',
        'x̄ ± z(α/2)·s/√n           // Chưa biết σ, n ≥ 30',
        'n = [ (z·σ/ε)² ] + 1       // Cỡ mẫu tối thiểu',
        'sp² = ((n₁−1)s₁²+(n₂−1)s₂²)/(n₁+n₂−2) // Gộp'
      ],
      sections: [
        ['1. Khoảng tin cậy cho µ', `| Tình huống | Khoảng tin cậy 100(1 − α)%
          | **Biết σ** (tổng thể chuẩn hoặc n ≥ 30) | x̄ ± z_{α/2} · #{σ}{√{n}}
          | **Chưa biết σ**, n < 30, tổng thể chuẩn | x̄ ± t_{α/2} · #{s}{√{n}}, bậc tự do n − 1
          | **Chưa biết σ**, n ≥ 30 | x̄ ± z_{α/2} · #{s}{√{n}}
          Hệ số z hay dùng:
          | Độ tin cậy | 90% | 95% | 98% | 99%
          | z_{α/2} | 1,645 | 1,96 | 2,326 | 2,576
          Khoảng tin cậy **một phía** (chỉ cần chặn trên hoặc chặn dưới) thì thay α/2 bằng α.`],
        ['2. Hiểu đúng độ tin cậy', `Tin cậy 95% nghĩa là: nếu lấy mẫu rất nhiều lần và mỗi lần lập một khoảng, thì khoảng 95% số khoảng đó **chứa** µ.
          - Muốn tin cậy cao hơn thì khoảng phải **rộng** ra.
          - Muốn khoảng hẹp mà vẫn tin cậy như cũ thì phải tăng **cỡ mẫu**.`],
        ['3. Sai số và cỡ mẫu', `Sai số (nửa độ rộng của khoảng) là ε = z_{α/2} · σ/√{n}. Muốn sai số không vượt quá ε:
          = n ≥ (#{z_{α/2} · σ}{ε})^2
          Luôn **làm tròn lên**: tính ra 61,5 thì phải lấy 62.`],
        ['4. Khoảng tin cậy cho µ₁ − µ₂', `Hai mẫu độc lập:
          - **Biết σ_1, σ_2:** (x̄_1 − x̄_2) ± z_{α/2} √{#{σ_1^2}{n_1} + #{σ_2^2}{n_2}}. Nếu hai mẫu đều từ 30 trở lên mà chưa biết σ thì thay bằng s.
          - **Chưa biết nhưng σ_1 = σ_2:** (x̄_1 − x̄_2) ± t_{α/2} · s_p √{#{1}{n_1} + #{1}{n_2}}, bậc tự do n_1 + n_2 − 2.
          - **Chưa biết và σ_1 ≠ σ_2:** (x̄_1 − x̄_2) ± t_{α/2} √{#{s_1^2}{n_1} + #{s_2^2}{n_2}}, bậc tự do tính bằng công thức riêng ở dưới.
          = s_p^2 = #{(n_1 − 1)s_1^2 + (n_2 − 1)s_2^2}{n_1 + n_2 − 2}
          = v = #{(s_1^2/n_1 + s_2^2/n_2)^2}{#{(s_1^2/n_1)^2}{n_1 − 1} + #{(s_2^2/n_2)^2}{n_2 − 1}}
          > Nếu khoảng tin cậy của µ_1 − µ_2 chứa số 0 thì chưa đủ căn cứ nói hai trung bình khác nhau.`]
      ],
      examples: [
        ['Ví dụ 1: Biết σ', 'Đo 36 sản phẩm được x̄ = 50 g, biết σ = 3 g. Lập khoảng tin cậy 95% cho µ.', [
          'Độ tin cậy 95% nên z_{0,025} = 1,96.',
          'Sai số: 1,96 · #{3}{√{36}} = 1,96 · 0,5 = 0,98.',
          'Khoảng tin cậy: **(49,02; 50,98)** g.'
        ]],
        ['Ví dụ 2: Chưa biết σ, mẫu nhỏ', 'Mẫu 16 phần tử từ tổng thể chuẩn có x̄ = 20, s = 4. Lập khoảng tin cậy 95% cho µ.', [
          'n = 16 < 30 và chưa biết σ nên dùng t với 15 bậc tự do: t_{0,025} = 2,131.',
          'Sai số: 2,131 · #{4}{4} = 2,131.',
          'Khoảng tin cậy: **(17,869; 22,131)**.'
        ]],
        ['Ví dụ 3: Cỡ mẫu', 'Biết σ = 10. Cần cỡ mẫu bao nhiêu để sai số không quá 2,5 với độ tin cậy 95%?', [
          'n ≥ (#{1,96 · 10}{2,5})^2 = 7,84^2 = 61,47.',
          'Làm tròn lên: **n = 62**.'
        ]]
      ],
      mistakes: [
        'Dùng z khi mẫu nhỏ và chưa biết σ.',
        'Làm tròn cỡ mẫu xuống.',
        'Tra bảng với α thay vì α/2 cho khoảng hai phía.'
      ],
      check: ['Giữ nguyên mẫu, tăng độ tin cậy từ 90% lên 99% thì khoảng tin cậy thế nào?', ['Rộng ra', 'Hẹp lại', 'Không đổi', 'Dịch sang phải'],
        'So sánh z = 1,645 và z = 2,576.', 'Hệ số z lớn hơn nên sai số lớn hơn, khoảng tin cậy rộng ra.'],
      figure: {
        caption: 'Mỗi đoạn ngang là khoảng tin cậy của một mẫu. Hầu hết chứa µ, thỉnh thoảng có khoảng bị trượt.',
        plot: { x: [0, 10], y: [0, 10], axes: false, segs: [[[5, 0.3], [5, 9.8], 'c', 1],
          [[3.6, 9], [6, 9], 'b'], [[4.1, 8], [6.5, 8], 'b'], [[3.2, 7], [5.6, 7], 'b'], [[4.6, 6], [7, 6], 'b'], [[5.6, 5], [8, 5], 'a'], [[3.9, 4], [6.3, 4], 'b'], [[3, 3], [5.4, 3], 'b'], [[4.3, 2], [6.7, 2], 'b'], [[3.7, 1], [6.1, 1], 'b']],
          points: [[4.8, 9], [5.3, 8], [4.4, 7], [5.8, 6], [6.8, 5], [5.1, 4], [4.2, 3], [5.5, 2], [4.9, 1]], texts: [[5.1, 0.15, 'µ'], [8.2, 4.85, 'khoảng này trượt µ']] }
      }
    },

    /* ============================ 10 ============================ */
    {
      title: 'Ước lượng tỷ lệ của tổng thể',
      short: 'Ước lượng tỷ lệ',
      summary: 'Khoảng tin cậy cho một tỷ lệ, cỡ mẫu khi có hoặc chưa có thông tin về tỷ lệ, và hiệu của hai tỷ lệ.',
      keywords: ['tỷ lệ', 'khoảng tin cậy', 'cỡ mẫu', 'hiệu hai tỷ lệ', 'khảo sát'],
      goals: [
        'Tính tỷ lệ mẫu và kiểm tra điều kiện dùng xấp xỉ chuẩn.',
        'Lập khoảng tin cậy cho tỷ lệ p.',
        'Tính cỡ mẫu khi đã có và khi chưa có tỷ lệ thăm dò.',
        'Lập khoảng tin cậy cho p₁ − p₂.'
      ],
      plain: `Đây là bài toán của mọi cuộc **thăm dò ý kiến**: hỏi vài trăm người, 40% đồng ý, vậy tỷ lệ thật của cả nước nằm trong khoảng nào?
        Khuôn mẫu giống bài trước, chỉ đổi trung bình thành tỷ lệ và đổi sai số chuẩn thành √{p̂(1 − p̂)/n}.`,
      formulas: [
        'p̂ = x/n                    // Tỷ lệ trong mẫu',
        'p̂ ± z(α/2)·√(p̂(1−p̂)/n)    // Khoảng tin cậy cho p',
        'n ≥ z²·p̂(1−p̂)/ε²          // Đã có p̂ thăm dò',
        'n ≥ z²/(4ε²)               // Chưa biết gì về p',
        '(p̂₁−p̂₂) ± z√(p̂₁q̂₁/n₁ + p̂₂q̂₂/n₂)'
      ],
      sections: [
        ['1. Khoảng tin cậy cho p', `Trong n phần tử có x phần tử mang đặc điểm cần xét, tỷ lệ mẫu là p̂ = x/n. Điều kiện để dùng xấp xỉ chuẩn: np̂ ≥ 5 và n(1 − p̂) ≥ 5.
          = p̂ ± z_{α/2} √{#{p̂(1 − p̂)}{n}}`],
        ['2. Cỡ mẫu cho sai số ε', `**Đã có mẫu thăm dò** cho biết p̂:
          = n ≥ #{z_{α/2}^2 · p̂(1 − p̂)}{ε^2}
          **Chưa biết gì về p**: dùng trường hợp xấu nhất p = 0,5, khi đó p(1 − p) lớn nhất và bằng 1/4:
          = n ≥ #{z_{α/2}^2}{4ε^2}
          Kết quả luôn làm tròn **lên**. Nhớ đổi phần trăm ra số thập phân: sai số 3% là ε = 0,03.`],
        ['3. Hiệu hai tỷ lệ', `= (p̂_1 − p̂_2) ± z_{α/2} √{#{p̂_1(1 − p̂_1)}{n_1} + #{p̂_2(1 − p̂_2)}{n_2}}
          - Khoảng nằm hoàn toàn bên phải 0: tỷ lệ thứ nhất lớn hơn.
          - Khoảng nằm hoàn toàn bên trái 0: tỷ lệ thứ nhất nhỏ hơn.
          - Khoảng chứa 0: chưa đủ căn cứ kết luận khác nhau.`]
      ],
      examples: [
        ['Ví dụ 1: Khoảng tin cậy', 'Hỏi 400 sinh viên, 160 bạn đi xe buýt. Lập khoảng tin cậy 95% cho tỷ lệ sinh viên đi xe buýt.', [
          'p̂ = #{160}{400} = 0,4. Kiểm tra: 160 ≥ 5 và 240 ≥ 5.',
          'Sai số chuẩn: √{#{0,4 · 0,6}{400}} ≈ 0,0245.',
          'Sai số: 1,96 · 0,0245 ≈ 0,048.',
          'Khoảng tin cậy: **(0,352; 0,448)**, tức từ 35,2% đến 44,8%.'
        ]],
        ['Ví dụ 2: Cỡ mẫu khi chưa biết p', 'Muốn ước lượng tỷ lệ với sai số không quá 3%, độ tin cậy 95%, chưa có thông tin trước. Cần hỏi bao nhiêu người?', [
          'n ≥ #{1,96^2}{4 · 0,03^2} = #{3,8416}{0,0036} ≈ 1067,1.',
          'Làm tròn lên: **1068 người**. Đây là lý do nhiều cuộc thăm dò hỏi khoảng 1.000 người.'
        ]]
      ],
      mistakes: [
        'Thay sai số 3% bằng 3 thay vì 0,03.',
        'Quên căn bậc hai trong sai số chuẩn.',
        'Dùng công thức p = 0,5 dù đề đã cho tỷ lệ thăm dò, làm cỡ mẫu lớn không cần thiết.'
      ],
      check: ['Khoảng tin cậy 95% của p₁ − p₂ là (−0,02; 0,08). Kết luận nào hợp lý?', ['Chưa đủ căn cứ nói hai tỷ lệ khác nhau', 'p₁ chắc chắn lớn hơn p₂', 'p₁ nhỏ hơn p₂', 'Hai tỷ lệ chắc chắn bằng nhau'],
        'Khoảng này có chứa số 0 không?', 'Khoảng chứa 0 nên chưa đủ căn cứ kết luận khác nhau; điều đó cũng không chứng minh chúng bằng nhau.'],
      figure: {
        caption: 'p(1 − p) lớn nhất khi p = 0,5. Vì vậy chưa biết p thì lấy 1/4 cho an toàn.',
        plot: { x: [-0.05, 1.08], y: [-0.03, 0.31], xName: 'p', yName: 'p(1−p)', curves: [{ f: (x) => x * (1 - x), from: 0, to: 1 }],
          segs: [[[0.5, 0], [0.5, 0.25], 'ink', 1]], points: [[0.5, 0.25, '(0,5; 0,25)']], texts: [[0.97, -0.025, '1'], [0.485, -0.025, '0,5']] }
      }
    },

    /* ============================ 11 ============================ */
    {
      title: 'Kiểm định giả thuyết về trung bình',
      short: 'Kiểm định trung bình',
      summary: 'Giả thuyết H₀ và H₁, hai loại sai lầm, mức ý nghĩa, kiểm định một phía và hai phía, quy trình 5 bước cho một và hai trung bình.',
      keywords: ['kiểm định', 'giả thuyết', 'mức ý nghĩa', 'miền bác bỏ', 'sai lầm loại 1', 'sai lầm loại 2', 'p-value'],
      goals: [
        'Viết đúng H₀ và H₁ từ câu hỏi của đề.',
        'Hiểu sai lầm loại I, loại II và mức ý nghĩa α.',
        'Thực hiện kiểm định theo 5 bước cho một trung bình.',
        'Kiểm định sự khác nhau của hai trung bình.'
      ],
      plain: `Kiểm định giống như **phiên tòa**. H_0 là “vô tội”: ta giữ nó cho đến khi có bằng chứng đủ mạnh. Dữ liệu là bằng chứng.
        Nếu dữ liệu quá khó xảy ra khi H_0 đúng, ta **bác bỏ H_0**. Nếu không, ta nói “chưa đủ căn cứ bác bỏ”, chứ không nói “H_0 đúng”.`,
      formulas: [
        'H₀: µ = µ₀ ; H₁: µ ≠, >, < µ₀ // Đặt giả thuyết',
        'z = (x̄−µ₀)/(σ/√n)        // Biết σ, hoặc n ≥ 30 thay s',
        't = (x̄−µ₀)/(s/√n)        // Chưa biết σ, n < 30',
        '|z| > z(α/2) ⇒ bác bỏ H₀  // Hai phía',
        'z > z(α) hoặc z < −z(α)   // Một phía'
      ],
      sections: [
        ['1. Giả thuyết và sai lầm', `- **H_0** (giả thuyết không): luôn chứa dấu “=”.
          - **H_1** (đối thuyết): điều đề bài muốn chứng minh, chứa ≠, > hoặc <.
          | | H_0 thật ra đúng | H_0 thật ra sai
          | Bác bỏ H_0 | **Sai lầm loại I**, xác suất α | Đúng
          | Không bác bỏ H_0 | Đúng | **Sai lầm loại II**, xác suất β
          **Mức ý nghĩa α** là xác suất tối đa ta chấp nhận kết tội oan H_0, thường là 0,05 hoặc 0,01.`],
        ['2. Một phía hay hai phía', `| Từ khóa trong đề | H_1 | Bác bỏ H_0 khi
          | khác, thay đổi | µ ≠ µ_0 | |z| > z_{α/2}
          | tăng, lớn hơn, vượt quá | µ > µ_0 | z > z_α
          | giảm, nhỏ hơn, dưới mức | µ < µ_0 | z < −z_α
          Với α = 0,05: z_{α/2} = 1,96 và z_α = 1,645.`],
        ['3. Quy trình 5 bước', `1. Viết H_0 và H_1.
          2. Xác định mức ý nghĩa α.
          3. Chọn thống kê kiểm định (z hay t) và tìm miền bác bỏ.
          4. Thay số liệu mẫu để tính giá trị quan sát.
          5. So sánh và **kết luận bằng lời** theo ngữ cảnh của đề.
          = z = #{x̄ − µ_0}{σ/√{n}}     hoặc     t = #{x̄ − µ_0}{s/√{n}}
          Dùng z khi biết σ, hoặc khi n ≥ 30 (thay σ bằng s). Dùng t với n − 1 bậc tự do khi chưa biết σ và n < 30.
          > Cách khác là dùng P-giá trị: nếu P-giá trị nhỏ hơn α thì bác bỏ H_0.`],
        ['4. So sánh hai trung bình', `Kiểm định H_0: µ_1 − µ_2 = d_0 (thường d_0 = 0):
          - Biết σ_1, σ_2 hoặc hai mẫu đều từ 30 trở lên: z = #{(x̄_1 − x̄_2) − d_0}{√{σ_1^2/n_1 + σ_2^2/n_2}}.
          - Chưa biết nhưng σ_1 = σ_2, mẫu nhỏ: t = #{(x̄_1 − x̄_2) − d_0}{s_p √{1/n_1 + 1/n_2}}, bậc tự do n_1 + n_2 − 2.
          - Chưa biết và σ_1 ≠ σ_2: thay s_1, s_2 vào công thức đầu và dùng t với bậc tự do v như bài trước.`]
      ],
      examples: [
        ['Ví dụ 1: Kiểm định hai phía', 'Máy đóng gói được chỉnh ở mức 500 g, σ = 10 g. Cân 25 gói (khối lượng phân phối chuẩn) được x̄ = 504,5 g. Với α = 0,05, máy có bị lệch không?', [
          'H_0: µ = 500; H_1: µ ≠ 500.',
          'Biết σ nên dùng z; hai phía nên bác bỏ khi |z| > 1,96.',
          'z = #{504,5 − 500}{10/√{25}} = #{4,5}{2} = 2,25.',
          '2,25 > 1,96 nên **bác bỏ H_0**: máy đã bị lệch so với mức 500 g.'
        ]],
        ['Ví dụ 2: Kiểm định một phía, mẫu nhỏ', 'Hãng nói pin dùng trung bình ít nhất 20 giờ. Thử 16 viên được x̄ = 19, s = 2,5 (phân phối chuẩn). Với α = 0,05, pin có kém hơn lời hãng nói không?', [
          'H_0: µ = 20; H_1: µ < 20.',
          'Chưa biết σ, n = 16: dùng t với 15 bậc tự do. Bác bỏ khi t < −1,753.',
          't = #{19 − 20}{2,5/4} = **−1,6**.',
          '−1,6 không nhỏ hơn −1,753 nên **chưa đủ căn cứ bác bỏ H_0**.'
        ]]
      ],
      mistakes: [
        'Đưa điều muốn chứng minh vào H₀.',
        'Kết luận “H₀ đúng” khi không bác bỏ được. Chỉ nên nói “chưa đủ căn cứ”.',
        'Dùng z của kiểm định hai phía cho bài một phía.'
      ],
      check: ['Đề hỏi “phương pháp mới có làm tăng điểm trung bình (đang là 6,5) không?”. Đối thuyết H₁ là gì?', ['µ > 6,5', 'µ = 6,5', 'µ ≠ 6,5', 'µ < 6,5'],
        'H₁ là điều đề muốn chứng minh. Từ khóa là “tăng”.', '“Tăng” ứng với đối thuyết một phía µ > 6,5.'],
      figure: {
        caption: 'Kiểm định hai phía với α = 0,05: hai đuôi tô màu là miền bác bỏ, ngoài ±1,96.',
        plot: { x: [-3.6, 3.6], y: [-0.03, 0.45], xName: 'z', yName: '', areas: [{ f: normal(0, 1), from: -3.6, to: -1.96 }, { f: normal(0, 1), from: 1.96, to: 3.6 }],
          curves: [{ f: normal(0, 1), c: 'ink' }], texts: [[-0.75, 0.15, 'chưa bác bỏ H₀'], [-2.35, -0.028, '−1,96'], [1.8, -0.028, '1,96'], [2.2, 0.09, 'bác bỏ'], [-3.1, 0.09, 'bác bỏ']] }
      }
    },

    /* ============================ 12 ============================ */
    {
      title: 'Kiểm định giả thuyết về tỷ lệ',
      short: 'Kiểm định tỷ lệ',
      summary: 'Kiểm định một tỷ lệ với giá trị cho trước và so sánh hai tỷ lệ bằng tỷ lệ gộp.',
      keywords: ['kiểm định tỷ lệ', 'tỷ lệ gộp', 'so sánh hai tỷ lệ', 'mức ý nghĩa'],
      goals: [
        'Kiểm định một tỷ lệ so với giá trị p₀.',
        'Tính tỷ lệ gộp và so sánh hai tỷ lệ.',
        'Chọn đúng sai số chuẩn: dùng p₀ hoặc tỷ lệ gộp, không dùng p̂ riêng lẻ.'
      ],
      plain: `Cùng quy trình 5 bước như bài trước, chỉ đổi công thức tính z. Câu hỏi thường gặp: “tỷ lệ phế phẩm có vượt 5% không?”, “hai loại thuốc có tỷ lệ khỏi khác nhau không?”.
        Vì ta **giả sử H_0 đúng** khi tính toán, nên sai số chuẩn phải dùng giá trị của H_0.`,
      formulas: [
        'z = (p̂−p₀)/√(p₀(1−p₀)/n)  // Một tỷ lệ: dùng p₀',
        'np₀ ≥ 5 ; n(1−p₀) ≥ 5     // Điều kiện mẫu lớn',
        'p̂ = (x₁+x₂)/(n₁+n₂)       // Tỷ lệ gộp',
        'z = (p̂₁−p̂₂)/√(p̂(1−p̂)(1/n₁+1/n₂))',
        '|z| > z(α/2), z > z(α), z < −z(α) // Bác bỏ'
      ],
      sections: [
        ['1. Kiểm định một tỷ lệ', `H_0: p = p_0. Với mẫu lớn (np_0 ≥ 5 và n(1 − p_0) ≥ 5):
          = z = #{p̂ − p_0}{√{p_0(1 − p_0)/n}}
          Miền bác bỏ giống bài trước: hai phía |z| > z_{α/2}, bên phải z > z_α, bên trái z < −z_α.
          Với mẫu nhỏ, dùng trực tiếp phân phối nhị thức b(n, p_0) để tính P-giá trị.`],
        ['2. So sánh hai tỷ lệ', `H_0: p_1 = p_2. Nếu H_0 đúng thì hai nhóm có chung một tỷ lệ, nên ta **gộp hai mẫu** để ước lượng nó:
          = p̂ = #{x_1 + x_2}{n_1 + n_2}
          = z = #{p̂_1 − p̂_2}{√{p̂(1 − p̂)(#{1}{n_1} + #{1}{n_2})}}
          ! Tỷ lệ gộp không phải trung bình cộng của p̂_1 và p̂_2, trừ khi hai mẫu bằng nhau.`],
        ['3. Khoảng tin cậy khác kiểm định ở đâu', `| | Khoảng tin cậy | Kiểm định
          | Trả lời câu hỏi | Tỷ lệ nằm trong khoảng nào? | Có đủ bằng chứng bác bỏ H_0 không?
          | Sai số chuẩn dùng | p̂ từ mẫu | p_0 (một tỷ lệ) hoặc p̂ gộp (hai tỷ lệ)`]
      ],
      examples: [
        ['Ví dụ 1: Một tỷ lệ', 'Nhà máy cam kết tỷ lệ phế phẩm không quá 5%. Kiểm tra 400 sản phẩm thấy 28 phế phẩm. Với α = 0,05, có đủ căn cứ nói tỷ lệ phế phẩm vượt 5% không?', [
          'H_0: p = 0,05; H_1: p > 0,05. Bác bỏ khi z > 1,645.',
          'p̂ = #{28}{400} = 0,07; √{0,05·0,95/400} ≈ 0,0109.',
          'z = #{0,07 − 0,05}{0,0109} ≈ **1,835**.',
          '1,835 > 1,645 nên **bác bỏ H_0**: tỷ lệ phế phẩm đã vượt 5%.'
        ]],
        ['Ví dụ 2: Hai tỷ lệ', 'Quảng cáo A: 200 người xem, 60 người mua. Quảng cáo B: 300 người xem, 75 người mua. Với α = 0,05, tỷ lệ mua có khác nhau không?', [
          'H_0: p_1 = p_2; H_1: p_1 ≠ p_2. Bác bỏ khi |z| > 1,96.',
          'p̂_1 = 0,30; p̂_2 = 0,25; tỷ lệ gộp p̂ = #{135}{500} = 0,27.',
          'z = #{0,05}{√{0,27·0,73·(1/200 + 1/300)}} ≈ #{0,05}{0,0405} ≈ **1,234**.',
          '|z| < 1,96 nên **chưa đủ căn cứ** nói hai quảng cáo khác nhau.'
        ]]
      ],
      mistakes: [
        'Dùng p̂ thay cho p₀ trong mẫu số khi kiểm định một tỷ lệ.',
        'Lấy trung bình cộng p̂₁ và p̂₂ làm tỷ lệ gộp khi hai cỡ mẫu khác nhau.',
        'Quên kiểm tra điều kiện mẫu lớn.'
      ],
      check: ['Mẫu 1 có 30/100, mẫu 2 có 90/200. Tỷ lệ gộp bằng bao nhiêu?', ['0,40', '0,375', '0,30', '0,45'],
        'Cộng số thành công rồi chia cho tổng cỡ mẫu.', '(30 + 90)/(100 + 200) = 120/300 = 0,40. Số 0,375 là trung bình cộng, không đúng.'],
      figure: {
        caption: 'Kiểm định bên phải với α = 0,05: z = 1,835 rơi vào miền bác bỏ z > 1,645.',
        plot: { x: [-3.6, 3.6], y: [-0.03, 0.45], xName: 'z', yName: '', areas: [{ f: normal(0, 1), from: 1.645, to: 3.6 }], curves: [{ f: normal(0, 1), c: 'ink' }],
          points: [[1.835, 0]], segs: [[[1.645, 0], [1.645, 0.103], 'a']], texts: [[1.3, -0.028, '1,645'], [2.15, 0.11, 'miền bác bỏ'], [-0.75, 0.15, 'chưa bác bỏ H₀']] }
      }
    },

    /* ============================ 13 ============================ */
    {
      title: 'Hồi quy tuyến tính đơn',
      short: 'Hồi quy tuyến tính',
      summary: 'Tìm đường thẳng khớp nhất với dữ liệu bằng phương pháp bình phương tối thiểu và ước lượng phương sai sai số.',
      keywords: ['hồi quy', 'bình phương tối thiểu', 'đường thẳng', 'phần dư', 'sxx', 'sxy', 'dự báo'],
      goals: [
        'Hiểu ý nghĩa của đường hồi quy và phần dư.',
        'Tính Sxx, Sxy, Syy và các hệ số a, b.',
        'Dùng phương trình hồi quy để dự báo.',
        'Ước lượng phương sai s² của sai số.'
      ],
      plain: `Có một đám điểm trên giấy, ta muốn kẻ **một đường thẳng đi gần chúng nhất**. Đường đó giúp dự báo y khi biết x.
        “Gần nhất” nghĩa là tổng **bình phương khoảng lệch theo chiều dọc** nhỏ nhất. Đây cũng là bài toán bình phương tối thiểu trong phần Đại số tuyến tính (Bài 9), chỉ viết bằng ngôn ngữ thống kê.`,
      formulas: [
        'ŷ = a + b·x               // Đường hồi quy mẫu',
        'Sxy = Σxy − (Σx)(Σy)/n    // Tương tự cho Sxx, Syy',
        'b = Sxy / Sxx             // Hệ số góc',
        'a = ȳ − b·x̄               // Hệ số chặn',
        's² = (Syy − b·Sxy)/(n−2)  // Phương sai sai số'
      ],
      sections: [
        ['1. Mô hình', `Ta giả sử Y = α + βx + ε, trong đó ε là sai số ngẫu nhiên có trung bình 0, phương sai σ^2. Các hệ số α, β chưa biết; ta ước lượng bằng a, b từ dữ liệu:
          = ŷ = a + bx
          **Phần dư** e_i = y_i − ŷ_i là khoảng lệch dọc giữa điểm thật và đường thẳng. Ta chọn a, b để ∑_{i=1}^{n} e_i^2 nhỏ nhất.`],
        ['2. Công thức tính a, b', `= S_{xx} = ∑x_i^2 − #{(∑x_i)^2}{n},   S_{yy} = ∑y_i^2 − #{(∑y_i)^2}{n},   S_{xy} = ∑x_i y_i − #{(∑x_i)(∑y_i)}{n}
          = b = #{S_{xy}}{S_{xx}},     a = ȳ − b x̄
          1. Lập bảng 5 cột: x, y, x^2, y^2, xy.
          2. Cộng từng cột.
          3. Tính S_{xx}, S_{xy}, rồi b, rồi a.
          4. Viết phương trình và thay x để dự báo.
          > Đường hồi quy luôn đi qua điểm trung bình (x̄, ȳ).`],
        ['3. Ước lượng phương sai σ²', `= SSE = S_{yy} − b S_{xy},     s^2 = #{SSE}{n − 2}
          Chia cho n − 2 vì đã dùng dữ liệu để ước lượng **hai** hệ số a và b.
          ! Chỉ nên dự báo trong khoảng x đã có dữ liệu. Kéo đường thẳng ra quá xa có thể cho kết quả vô lý.`]
      ],
      examples: [
        ['Ví dụ: Giờ học và điểm', 'Số giờ tự học x: 1, 2, 3, 4, 5. Điểm y: 3, 5, 6, 8, 8. Tìm đường hồi quy, dự báo điểm khi học 3,5 giờ và tính s².', [
          'n = 5; ∑x = 15; ∑y = 30; ∑x^2 = 55; ∑y^2 = 198; ∑xy = 103.',
          'S_{xx} = 55 − #{225}{5} = 10; S_{xy} = 103 − #{15·30}{5} = 13; S_{yy} = 198 − #{900}{5} = 18.',
          'b = #{13}{10} = 1,3; a = 6 − 1,3·3 = 2,1. Đường hồi quy: **ŷ = 2,1 + 1,3x**.',
          'Học 3,5 giờ: ŷ = 2,1 + 1,3·3,5 = **6,65** điểm.',
          'SSE = 18 − 1,3·13 = 1,1; s^2 = #{1,1}{3} ≈ **0,367**.'
        ]]
      ],
      mistakes: [
        'Nhầm Σx² với (Σx)².',
        'Tính a trước khi có b.',
        'Chia SSE cho n hoặc n − 1 thay vì n − 2.'
      ],
      check: ['Đường hồi quy ŷ = 4 + 2x, biết x̄ = 3. Tính ȳ.', ['10', '7', '6', '4'],
        'Đường hồi quy luôn đi qua (x̄, ȳ).', 'ȳ = 4 + 2·3 = 10.'],
      figure: {
        caption: 'Đường ŷ = 2,1 + 1,3x. Các đoạn đứng nét đứt là phần dư.',
        plot: { x: [-0.3, 6], y: [-0.6, 10], curves: [{ f: (x) => 2.1 + 1.3 * x, from: 0, to: 5.8 }], points: [[1, 3], [2, 5], [3, 6], [4, 8], [5, 8]],
          segs: [[[1, 3], [1, 3.4], 'c'], [[2, 5], [2, 4.7], 'c'], [[4, 8], [4, 7.3], 'c'], [[5, 8], [5, 8.6], 'c']], texts: [[0.4, 9, 'ŷ = 2,1 + 1,3x']] }
      }
    },

    /* ============================ 14 ============================ */
    {
      title: 'Suy luận và dự báo trong hồi quy',
      short: 'Khoảng tin cậy hồi quy',
      summary: 'Khoảng tin cậy cho hệ số góc β, hệ số chặn α, cho trung bình µ tại x₀ và khoảng dự đoán cho một giá trị mới.',
      keywords: ['hồi quy', 'hệ số góc', 'khoảng tin cậy', 'khoảng dự đoán', 'dự báo'],
      goals: [
        'Lập khoảng tin cậy cho β và α.',
        'Lập khoảng tin cậy cho giá trị trung bình của Y khi x = x₀.',
        'Lập khoảng dự đoán cho một quan sát mới.',
        'Giải thích vì sao khoảng dự đoán rộng hơn khoảng tin cậy.'
      ],
      plain: `Bài trước cho **một con số** dự báo. Bài này trả lời thêm: **sai số cỡ nào?**
        Hãy phân biệt hai câu hỏi: “**trung bình** của mọi bạn học 3,5 giờ là bao nhiêu?” (khoảng tin cậy) và “**một bạn cụ thể** học 3,5 giờ được bao nhiêu?” (khoảng dự đoán). Đoán cho một người khó hơn nên khoảng rộng hơn.`,
      formulas: [
        'b ± t·s/√Sxx                    // Cho β',
        'a ± t·s·√(Σx²/(n·Sxx))          // Cho α',
        'ŷ₀ ± t·s·√(1/n+(x₀−x̄)²/Sxx)     // Trung bình tại x₀',
        'ŷ₀ ± t·s·√(1+1/n+(x₀−x̄)²/Sxx)   // Một giá trị mới',
        't = t(α/2) với n − 2 bậc tự do'
      ],
      sections: [
        ['1. Khoảng tin cậy cho β và α', `Tất cả công thức trong bài đều dùng t_{α/2} với **n − 2** bậc tự do và s = √{SSE/(n − 2)}.
          = β:   b ± t_{α/2} · #{s}{√{S_{xx}}}
          = α:   a ± t_{α/2} · s √{#{∑x_i^2}{n S_{xx}}}
          Nếu khoảng tin cậy của β **chứa 0** thì chưa đủ căn cứ nói y phụ thuộc tuyến tính vào x.`],
        ['2. Khoảng tin cậy cho trung bình tại x₀', `Đặt ŷ_0 = a + bx_0. Khoảng tin cậy cho **giá trị trung bình** của Y khi x = x_0:
          = ŷ_0 ± t_{α/2} · s √{#{1}{n} + #{(x_0 − x̄)^2}{S_{xx}}}`],
        ['3. Khoảng dự đoán cho một giá trị mới', `= ŷ_0 ± t_{α/2} · s √{1 + #{1}{n} + #{(x_0 − x̄)^2}{S_{xx}}}
          - Có thêm **số 1** trong căn: đó là dao động riêng của từng cá thể.
          - x_0 càng xa x̄ thì khoảng càng rộng, nên dự báo ở rìa dữ liệu kém chính xác hơn.
          > “Trung bình” thì không có số 1; “một giá trị” thì có số 1.`]
      ],
      examples: [
        ['Ví dụ: Tiếp tục bài giờ học và điểm', 'Với dữ liệu bài trước: n = 5, x̄ = 3, S_{xx} = 10, b = 1,3, a = 2,1, s^2 ≈ 0,3667. Lập khoảng tin cậy 95% cho β, cho điểm trung bình khi x_0 = 4 và khoảng dự đoán cho một bạn học 4 giờ.', [
          's = √{0,3667} ≈ 0,6055; bậc tự do 3 nên t_{0,025} = 3,182.',
          'β: 1,3 ± 3,182 · #{0,6055}{√{10}} = 1,3 ± 0,609, tức **(0,691; 1,909)**. Không chứa 0 nên số giờ học có liên hệ với điểm.',
          'ŷ_0 = 2,1 + 1,3·4 = 7,3. Căn: √{#{1}{5} + #{1}{10}} ≈ 0,5477.',
          'Trung bình: 7,3 ± 3,182·0,6055·0,5477 = 7,3 ± 1,055, tức **(6,245; 8,355)**.',
          'Một bạn: căn là √{1,3} ≈ 1,1402, nên 7,3 ± 2,197, tức **(5,103; 9,497)**.'
        ]]
      ],
      mistakes: [
        'Dùng n − 1 bậc tự do thay vì n − 2.',
        'Quên số 1 trong căn khi dự đoán một giá trị riêng lẻ.',
        'Dùng s² thay cho s trong công thức.'
      ],
      check: ['Với cùng x₀ và độ tin cậy, khoảng nào rộng hơn?', ['Khoảng dự đoán cho một giá trị mới', 'Khoảng tin cậy cho trung bình', 'Hai khoảng bằng nhau', 'Tùy dấu của b'],
        'So sánh hai biểu thức dưới dấu căn.', 'Khoảng dự đoán có thêm số 1 trong căn nên luôn rộng hơn.'],
      figure: {
        caption: 'Dải trong là khoảng tin cậy cho trung bình, dải ngoài là khoảng dự đoán. Cả hai nở ra khi xa x̄ = 3.',
        plot: (() => {
          const band = (one, sign) => (x) => 2.1 + 1.3 * x + sign * 3.182 * 0.6055 * Math.sqrt(one + 0.2 + (x - 3) ** 2 / 10);
          return { x: [0, 6], y: [-1, 13],
            areas: [{ f: band(1, 1), g: band(1, -1), from: 0.5, to: 5.6, c: 'b' }, { f: band(0, 1), g: band(0, -1), from: 0.5, to: 5.6, c: 'a' }],
            curves: [{ f: (x) => 2.1 + 1.3 * x, from: 0.5, to: 5.6 }], points: [[1, 3], [2, 5], [3, 6], [4, 8], [5, 8]] };
        })()
      }
    }
  ]);
})(window);
