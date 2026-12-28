/* ==========================================================================
   MathHelp — Giải tích một biến (13 bài, id 28–40)
   Viết lại theo bài giảng Giải tích một biến; ví dụ được soạn và tính lại riêng.
   Cú pháp viết gọn: xem đầu tệp lesson-kit.js
   ========================================================================== */
(function (global) {
  'use strict';

  const TURN = 2 * Math.PI;

  global.MathHelpLessonKit.define({
    firstId: 28,
    prefix: 'GT1',
    group: 'Giải tích một biến',
    source: (n) => 'Bài giảng Giải tích một biến, bài ' + n + ' (Nguyễn Hữu Thọ). Nội dung được viết lại cho dễ đọc.'
  }, [
    /* ============================ 1 ============================ */
    {
      title: 'Hàm số và giới hạn',
      short: 'Hàm số & Giới hạn',
      summary: 'Ôn tập hàm số, khái niệm giới hạn, giới hạn một phía, các quy tắc tính, định lý kẹp và giới hạn lượng giác cơ bản.',
      keywords: ['hàm số', 'giới hạn', 'giới hạn một phía', 'định lý kẹp', 'sin x trên x', 'miền xác định'],
      goals: [
        'Tìm miền xác định, xét tính chẵn, lẻ và tuần hoàn của hàm số.',
        'Hiểu giới hạn là giá trị mà f(x) tiến gần đến.',
        'Dùng giới hạn một phía để kiểm tra giới hạn có tồn tại không.',
        'Tính giới hạn bằng quy tắc, định lý kẹp và giới hạn sin x / x.'
      ],
      plain: `Giới hạn trả lời câu hỏi: khi x **tiến sát** đến a thì f(x) tiến sát đến số nào? Ta không quan tâm giá trị **tại** a, thậm chí f(a) có thể không tồn tại.
        Hình dung bạn đi bộ dọc theo đồ thị từ hai phía về phía x = a. Nếu hai phía cùng dẫn tới một độ cao thì độ cao đó là giới hạn.`,
      formulas: [
        'lim f(x) = L khi x → a    // f(x) gần L tùy ý',
        'lim trái = lim phải = L   // Điều kiện tồn tại',
        'g ≤ f ≤ h, cùng giới hạn L // Định lý kẹp ⇒ f → L',
        'lim sin x / x = 1, x → 0  // Giới hạn cơ bản',
        'lim (1−cos x)/x² = 1/2    // Hệ quả hay dùng'
      ],
      sections: [
        ['1. Ôn tập hàm số', `Hàm số gán cho mỗi x trong miền xác định **đúng một** giá trị f(x).
          - Miền xác định: mẫu khác 0, biểu thức trong căn bậc chẵn không âm, biểu thức trong logarit dương.
          - Hàm **chẵn** f(−x) = f(x): đồ thị đối xứng qua Oy. Hàm **lẻ** f(−x) = −f(x): đối xứng qua gốc O.
          - Hàm **tuần hoàn**: f(x + T) = f(x), đồ thị lặp lại sau mỗi đoạn dài T.
          - Hàm hợp (f ∘ g)(x) = f(g(x)): tính bên trong trước, bên ngoài sau.`],
        ['2. Giới hạn và giới hạn một phía', `Ta viết lim_{x→a} f(x) = L nếu f(x) gần L bao nhiêu cũng được, miễn là x đủ gần a (và x ≠ a).
          **Định nghĩa chặt chẽ:** với mọi ε > 0 luôn có δ > 0 sao cho 0 < |x − a| < δ thì |f(x) − L| < ε.
          = lim_{x→a} f(x) = L   ⇔   lim_{x→a^−} f(x) = lim_{x→a^+} f(x) = L
          Vì thế, nếu hai giới hạn một phía **khác nhau** thì giới hạn không tồn tại. Ví dụ #{|x|}{x} khi x → 0: bên trái bằng −1, bên phải bằng 1.`],
        ['3. Cách tính', `Nếu lim f và lim g đều tồn tại hữu hạn thì giới hạn của tổng, hiệu, tích, thương bằng tổng, hiệu, tích, thương các giới hạn (với thương thì giới hạn của mẫu phải khác 0).
          Thứ tự nên thử:
          1. **Thế số** trực tiếp. Ra một số xác định là xong.
          2. Ra #{0}{0}: phân tích nhân tử hoặc nhân lượng liên hợp để rút gọn.
          3. Có sin, tan, cos: đưa về #{sin u}{u} → 1.
          4. Có đại lượng dao động nhưng bị chặn: dùng **định lý kẹp**.`],
        ['4. Định lý kẹp', `Nếu g(x) ≤ f(x) ≤ h(x) ở gần a và lim g = lim h = L thì lim f = L.
          > f bị kẹp giữa hai hàm cùng đi về L nên buộc phải về L.
          = lim_{x→0} #{sin x}{x} = 1,     lim_{x→0} #{1 − cos x}{x^2} = #{1}{2},     lim_{x→0} #{tan x}{x} = 1`]
      ],
      examples: [
        ['Ví dụ 1: Dạng 0/0', 'Tính lim_{x→3} #{x^2 − 9}{x − 3}.', [
          'Thế x = 3 được #{0}{0}, chưa kết luận được.',
          'Phân tích: x^2 − 9 = (x − 3)(x + 3). Rút gọn (x − 3) vì x ≠ 3.',
          'Còn lại lim_{x→3} (x + 3) = **6**.'
        ]],
        ['Ví dụ 2: Lượng giác', 'Tính lim_{x→0} #{sin 5x}{2x}.', [
          'Tạo đúng dạng: #{sin 5x}{2x} = #{sin 5x}{5x} · #{5}{2}.',
          'Khi x → 0 thì 5x → 0 nên thừa số đầu → 1.',
          'Kết quả **2,5**.'
        ]],
        ['Ví dụ 3: Định lý kẹp', 'Tính lim_{x→0} x^2 sin#{1}{x}.', [
          'sin#{1}{x} dao động mãi, nhưng luôn từ −1 đến 1.',
          'Do đó −x^2 ≤ x^2 sin#{1}{x} ≤ x^2.',
          'Cả hai đầu cùng về 0 nên giới hạn bằng **0**.'
        ]]
      ],
      mistakes: [
        'Kết luận “không có giới hạn” ngay khi gặp 0/0. Đó chỉ là dấu hiệu cần biến đổi.',
        'Dùng sin x / x → 1 khi x không tiến đến 0.',
        'Nhầm giới hạn tại a với giá trị f(a).'
      ],
      check: ['Biết giới hạn trái tại 2 bằng 5, giới hạn phải tại 2 bằng 5, f(2) = 1. Giới hạn của f khi x → 2 là gì?', ['5', '1', '3', 'Không tồn tại'],
        'Giới hạn có phụ thuộc vào f(2) không?', 'Hai giới hạn một phía bằng nhau nên giới hạn bằng 5. Giá trị f(2) không ảnh hưởng.'],
      figure: {
        caption: 'y = (x² − 9)/(x − 3) có một lỗ hổng tại x = 3, nhưng giới hạn tại đó vẫn bằng 6.',
        plot: { x: [-1, 6], y: [-0.6, 9.4], curves: [{ f: (x) => x + 3 }], segs: [[[3, 0], [3, 6], 'ink', 1], [[0, 6], [3, 6], 'ink', 1]], points: [[3, 6, '(3; 6)', true]], texts: [[-0.35, 5.9, '6'], [2.95, -0.65, '3']] }
      }
    },

    /* ============================ 2 ============================ */
    {
      title: 'Khử dạng vô định và hàm số liên tục',
      short: 'Vô định & Liên tục',
      summary: 'Vô cùng bé, vô cùng lớn tương đương, các dạng vô định, tính liên tục, phân loại điểm gián đoạn và định lý giá trị trung gian.',
      keywords: ['vô cùng bé', 'vô cùng lớn', 'tương đương', 'vô định', 'liên tục', 'gián đoạn', 'giá trị trung gian', 'weierstrass'],
      goals: [
        'Thay thế vô cùng bé tương đương để tính giới hạn nhanh.',
        'Nhận ra các dạng vô định và chọn cách xử lý.',
        'Kiểm tra hàm liên tục tại một điểm, tìm tham số để hàm liên tục.',
        'Dùng định lý giá trị trung gian để chứng minh phương trình có nghiệm.'
      ],
      plain: `**Vô cùng bé** là đại lượng tiến về 0. Hai vô cùng bé “tương đương” thì gần như giống nhau khi x → 0, nên được **thay cho nhau trong tích và thương**: thay sin x bằng x cho nhanh.
        Hàm **liên tục** là hàm mà đồ thị vẽ được liền một nét, không phải nhấc bút.`,
      formulas: [
        'sin x ~ tan x ~ x         // Khi x → 0',
        'eˣ − 1 ~ x ; ln(1+x) ~ x  // Khi x → 0',
        '1 − cos x ~ x²/2          // Khi x → 0',
        '(1+x)^a − 1 ~ a·x         // Khi x → 0',
        'lim f(x) = f(a), x → a    // f liên tục tại a'
      ],
      sections: [
        ['1. Vô cùng bé tương đương', `f, g là vô cùng bé khi x → a nếu cùng tiến về 0. Chúng **tương đương** (f ~ g) nếu #{f}{g} → 1. Bảng hay dùng khi x → 0:
          | Biểu thức | Tương đương với
          | sin x, tan x, arcsin x, arctan x | x
          | e^x − 1, ln(1 + x) | x
          | a^x − 1 | x ln a
          | 1 − cos x | x^2/2
          | (1 + x)^α − 1 | αx
          ! Chỉ được thay trong **tích hoặc thương**. Trong hiệu có thể sai: tan x − sin x ~ x^3/2 chứ không phải x − x = 0.`],
        ['2. Các dạng vô định', `| Dạng | Cách xử lý
          | #{0}{0} | Rút gọn, nhân liên hợp, thay tương đương
          | #{∞}{∞} | Chia cả tử và mẫu cho lũy thừa cao nhất
          | ∞ − ∞ | Quy đồng hoặc nhân liên hợp
          | 0 · ∞ | Đưa về dạng thương
          | 1^∞, 0^0, ∞^0 | Lấy logarit, hoặc dùng số e với dạng 1^∞
          = lim_{x→∞} (1 + #{1}{x})^x = e,     1^∞: lim u^v = e^{lim v(u − 1)}
          > Với #{∞}{∞} của hai đa thức, chỉ cần nhìn bậc cao nhất: tử lớn hơn thì ra ∞, mẫu lớn hơn thì ra 0, bằng nhau thì lấy tỷ số hai hệ số đầu.`],
        ['3. Hàm số liên tục', `f liên tục tại a khi đủ ba điều: f(a) xác định; lim_{x→a} f(x) tồn tại; và hai số đó bằng nhau. Đa thức, phân thức, căn, lượng giác, mũ, logarit đều liên tục trên miền xác định của chúng.
          Các loại điểm gián đoạn:
          - **Bỏ được**: có giới hạn hữu hạn nhưng khác f(a) (đồ thị có một lỗ).
          - **Bước nhảy**: hai giới hạn một phía hữu hạn nhưng khác nhau.
          - **Vô cực**: ít nhất một phía tiến ra vô cực.`],
        ['4. Hai định lý quan trọng trên đoạn [a; b]', `Cho f liên tục trên đoạn [a; b]:
          - **Giá trị trung gian:** f nhận mọi giá trị nằm giữa f(a) và f(b). Đặc biệt, f(a)·f(b) < 0 thì phương trình f(x) = 0 có ít nhất một nghiệm trong (a; b).
          - **Weierstrass:** f chắc chắn đạt giá trị lớn nhất và giá trị nhỏ nhất trên đoạn đó.`]
      ],
      examples: [
        ['Ví dụ 1: Thay tương đương', 'Tính lim_{x→0} #{(e^{3x} − 1) sin 2x}{1 − cos x}.', [
          'Khi x → 0: e^{3x} − 1 ~ 3x, sin 2x ~ 2x, 1 − cos x ~ #{x^2}{2}.',
          'Thay vào: #{3x · 2x}{x^2/2} = #{6x^2}{x^2/2}.',
          'Kết quả **12**.'
        ]],
        ['Ví dụ 2: Tìm tham số', 'Tìm a để f(x) = #{x^2 − 4}{x − 2} khi x ≠ 2, f(2) = a, liên tục tại x = 2.', [
          'lim_{x→2} #{x^2 − 4}{x − 2} = lim_{x→2} (x + 2) = 4.',
          'Để liên tục cần f(2) = 4, vậy **a = 4**.'
        ]],
        ['Ví dụ 3: Chứng minh có nghiệm', 'Chứng minh x^3 + x − 1 = 0 có nghiệm trong (0; 1).', [
          'f(x) = x^3 + x − 1 là đa thức nên liên tục trên [0; 1].',
          'f(0) = −1 < 0, f(1) = 1 > 0: trái dấu.',
          'Theo định lý giá trị trung gian, phương trình **có ít nhất một nghiệm** trong (0; 1).'
        ]]
      ],
      mistakes: [
        'Thay vô cùng bé tương đương trong phép cộng, trừ.',
        'Coi 1^∞ luôn bằng 1.',
        'Dùng định lý giá trị trung gian mà quên kiểm tra tính liên tục.'
      ],
      check: ['Khi x → 0, biểu thức nào tương đương với ln(1 + 4x)?', ['4x', 'x', 'ln 4 + x', '4 + x'],
        'ln(1 + u) ~ u khi u → 0.', 'Đặt u = 4x → 0 nên ln(1 + 4x) ~ 4x.'],
      figure: {
        caption: 'x³ + x − 1 đi từ âm sang dương nên phải cắt trục Ox trong (0; 1), tại x ≈ 0,682.',
        plot: { x: [-0.3, 1.3], y: [-1.4, 1.6], curves: [{ f: (x) => x ** 3 + x - 1 }], points: [[0, -1, 'f(0) = −1'], [1, 1, 'f(1) = 1'], [0.6823, 0, 'nghiệm']] }
      }
    },

    /* ============================ 3 ============================ */
    {
      title: 'Đạo hàm và các quy tắc tính',
      short: 'Đạo hàm',
      summary: 'Đạo hàm là tốc độ thay đổi và hệ số góc tiếp tuyến; quy tắc tổng, tích, thương, hàm hợp và đạo hàm hàm ẩn.',
      keywords: ['đạo hàm', 'tiếp tuyến', 'tốc độ', 'quy tắc dây chuyền', 'hàm hợp', 'hàm ẩn'],
      goals: [
        'Hiểu ý nghĩa hình học và vật lý của đạo hàm.',
        'Viết phương trình tiếp tuyến của đồ thị.',
        'Tính đạo hàm bằng quy tắc tích, thương và dây chuyền.',
        'Tính y′ khi y cho bởi một phương trình ẩn.'
      ],
      plain: `Đạo hàm là **tốc độ thay đổi tức thời**. Đồng hồ tốc độ trên xe máy chính là đạo hàm của quãng đường theo thời gian.
        Trên đồ thị, đạo hàm tại một điểm là **độ dốc** của tiếp tuyến: dương thì đang đi lên, âm thì đang đi xuống, bằng 0 thì nằm ngang.`,
      formulas: [
        "f′(a) = lim [f(a+h)−f(a)]/h  // h → 0",
        "y = f(a) + f′(a)(x − a)      // Tiếp tuyến tại a",
        "(uv)′ = u′v + uv′            // Tích",
        "(u/v)′ = (u′v − uv′)/v²      // Thương",
        "[f(g(x))]′ = f′(g(x))·g′(x)  // Dây chuyền"
      ],
      sections: [
        ['1. Định nghĩa và ý nghĩa', `= f′(a) = lim_{h→0} #{f(a + h) − f(a)}{h}
          - **Hình học:** hệ số góc của tiếp tuyến tại điểm có hoành độ a. Phương trình tiếp tuyến: y = f(a) + f′(a)(x − a).
          - **Vật lý:** nếu s(t) là quãng đường thì s′(t) là vận tốc.
          ! Có đạo hàm thì liên tục, nhưng liên tục **chưa chắc** có đạo hàm. Ví dụ y = |x| liên tục tại 0 nhưng có góc nhọn nên không có đạo hàm ở đó.`],
        ['2. Quy tắc tính', `| Quy tắc | Công thức
          | Tổng, hiệu | (u ± v)′ = u′ ± v′
          | Nhân hằng số | (cu)′ = cu′
          | Tích | (uv)′ = u′v + uv′
          | Thương | (#{u}{v})′ = #{u′v − uv′}{v^2}
          | Lũy thừa | (x^n)′ = n x^{n−1}
          | Lượng giác | (sin x)′ = cos x,  (cos x)′ = −sin x,  (tan x)′ = #{1}{cos^2 x}`],
        ['3. Quy tắc dây chuyền', `= [f(g(x))]′ = f′(g(x)) · g′(x)
          Cách làm: đạo hàm **lớp ngoài** (giữ nguyên lớp trong), rồi **nhân** với đạo hàm lớp trong. Nhiều lớp thì bóc dần từ ngoài vào.
          > Giống bóc hành: bóc lớp nào thì nhân đạo hàm của lớp đó.`],
        ['4. Đạo hàm hàm ẩn', `Khi y không tách riêng được, ví dụ x^2 + y^2 = 25:
          1. Lấy đạo hàm hai vế theo x, nhớ rằng y là hàm của x nên (y^2)′ = 2y · y′.
          2. Gom các số hạng chứa y′ về một vế.
          3. Giải ra y′.`]
      ],
      examples: [
        ['Ví dụ 1: Dây chuyền', 'Tính đạo hàm của y = (x^2 + 1)^5.', [
          'Lớp ngoài là u^5, đạo hàm 5u^4; lớp trong u = x^2 + 1, đạo hàm 2x.',
          'y′ = 5(x^2 + 1)^4 · 2x = **10x(x^2 + 1)^4**.'
        ]],
        ['Ví dụ 2: Tiếp tuyến', 'Viết tiếp tuyến của y = x^3 − 2x tại điểm x = 2.', [
          'y(2) = 8 − 4 = 4. y′ = 3x^2 − 2 nên y′(2) = 10.',
          'y = 4 + 10(x − 2), tức **y = 10x − 16**.'
        ]],
        ['Ví dụ 3: Hàm ẩn', 'Cho x^2 + y^2 = 25. Tính y′ tại điểm (3; 4).', [
          'Đạo hàm hai vế: 2x + 2y y′ = 0, suy ra y′ = −#{x}{y}.',
          'Tại (3; 4): y′ = **−0,75**.'
        ]]
      ],
      mistakes: [
        'Viết (uv)′ = u′v′.',
        'Quên nhân đạo hàm lớp trong khi tính hàm hợp.',
        'Đảo thứ tự ở tử số của quy tắc thương, dẫn tới sai dấu.'
      ],
      check: ['Đạo hàm của y = sin(3x) là gì?', ['3cos(3x)', 'cos(3x)', '−3cos(3x)', '3sin(3x)'],
        'Lớp trong là 3x, đạo hàm của nó bằng bao nhiêu?', 'Đạo hàm lớp ngoài là cos(3x), nhân với đạo hàm lớp trong là 3.'],
      figure: {
        caption: 'Đường nét đứt là tiếp tuyến y = 10x − 16 của y = x³ − 2x tại x = 2.',
        plot: { x: [-2.2, 3], y: [-6, 12], curves: [{ f: (x) => x ** 3 - 2 * x }, { f: (x) => 10 * x - 16, dash: true, c: 'b', from: 1, to: 2.8 }], points: [[2, 4, '(2; 4)']] }
      }
    },

    /* ============================ 4 ============================ */
    {
      title: 'Hàm ngược, vi phân và đạo hàm cấp cao',
      short: 'Hàm ngược & Vi phân',
      summary: 'Hàm ngược và hàm lượng giác ngược, bảng đạo hàm đầy đủ, vi phân để tính gần đúng, đạo hàm cấp cao và công thức Leibniz.',
      keywords: ['hàm ngược', 'arcsin', 'arctan', 'vi phân', 'tính gần đúng', 'đạo hàm cấp cao', 'leibniz'],
      goals: [
        'Tìm hàm ngược và tính đạo hàm của hàm ngược.',
        'Thuộc bảng đạo hàm của mũ, logarit và lượng giác ngược.',
        'Dùng vi phân để tính nhẩm gần đúng.',
        'Tính đạo hàm cấp n bằng quy luật hoặc công thức Leibniz.'
      ],
      plain: `**Hàm ngược** đảo chiều công việc: f biến 2 thành 8 thì f^{−1} biến 8 về 2. Đồ thị hai hàm đối xứng qua đường thẳng y = x.
        **Vi phân** là ý tưởng thay đường cong bằng tiếp tuyến ở gần một điểm. Nhờ vậy ta tính nhẩm được √{4,02} mà không cần máy.`,
      formulas: [
        "(f⁻¹)′(y) = 1/f′(x)         // với y = f(x)",
        "(arcsin x)′ = 1/√(1−x²)     // (arccos x)′ trái dấu",
        "(arctan x)′ = 1/(1+x²)",
        "dy = f′(x)·dx               // Vi phân",
        "f(a+Δx) ≈ f(a) + f′(a)·Δx   // Tính gần đúng"
      ],
      sections: [
        ['1. Hàm ngược', `Hàm có hàm ngược khi nó **một – một**: hai x khác nhau cho hai y khác nhau (đường nằm ngang cắt đồ thị tối đa một lần). Hàm luôn tăng hoặc luôn giảm thì có hàm ngược.
          = (f^{−1})′(b) = #{1}{f′(a)}   với b = f(a), f′(a) ≠ 0
          | Hàm | Miền xác định | Miền giá trị
          | arcsin x | [−1; 1] | [−π/2; π/2]
          | arccos x | [−1; 1] | [0; π]
          | arctan x | mọi x | (−π/2; π/2)`],
        ['2. Bảng đạo hàm cần thuộc', `| Hàm | Đạo hàm | Hàm | Đạo hàm
          | e^x | e^x | arcsin x | #{1}{√{1 − x^2}}
          | a^x | a^x ln a | arccos x | −#{1}{√{1 − x^2}}
          | ln |x| | #{1}{x} | arctan x | #{1}{1 + x^2}
          | log_a x | #{1}{x ln a} | arccot x | −#{1}{1 + x^2}
          Gặp dạng u(x)^{v(x)}: lấy ln hai vế rồi mới đạo hàm.`],
        ['3. Vi phân và tính gần đúng', `= dy = f′(x) dx,     f(a + ∆x) ≈ f(a) + f′(a)∆x
          1. Chọn a “đẹp” ở gần số cần tính.
          2. Tính f(a) và f′(a).
          3. Thay ∆x là phần chênh lệch.`],
        ['4. Đạo hàm cấp cao', `Đạo hàm cấp n là đạo hàm của đạo hàm cấp n − 1. Vài kết quả nên nhớ:
          - (e^{ax})^{(n)} = a^n e^{ax}.
          - (sin x)^{(n)} = sin(x + n π/2), (cos x)^{(n)} = cos(x + n π/2).
          - (#{1}{x + a})^{(n)} = #{(−1)^n n!}{(x + a)^{n+1}}.
          **Công thức Leibniz** cho đạo hàm cấp n của tích:
          = (uv)^{(n)} = ∑_{k=0}^{n} C(n, k) u^{(n−k)} v^{(k)}
          > Công thức này giống nhị thức Newton. Nó rất nhanh khi v là đa thức bậc thấp, vì đạo hàm của v sớm bằng 0.`]
      ],
      examples: [
        ['Ví dụ 1: Tính gần đúng', 'Tính gần đúng √{4,02}.', [
          'Chọn f(x) = √{x}, a = 4, ∆x = 0,02.',
          'f(4) = 2; f′(x) = #{1}{2√{x}} nên f′(4) = 0,25.',
          '√{4,02} ≈ 2 + 0,25·0,02 = **2,005** (giá trị đúng 2,004994…).'
        ]],
        ['Ví dụ 2: Đạo hàm hàm ngược', 'f(x) = x^3 + x. Tính (f^{−1})′(2).', [
          'Tìm x để f(x) = 2: x = 1.',
          'f′(x) = 3x^2 + 1 nên f′(1) = 4.',
          '(f^{−1})′(2) = **#{1}{4}**.'
        ]],
        ['Ví dụ 3: Leibniz', 'Tính đạo hàm cấp 10 của y = x^2 e^x.', [
          'Chọn v = x^2 vì v′ = 2x, v″ = 2, từ cấp 3 trở đi bằng 0.',
          'y^{(10)} = x^2e^x + 10·2x·e^x + 45·2·e^x.',
          'Kết quả **(x^2 + 20x + 90)e^x**.'
        ]]
      ],
      mistakes: [
        'Nhầm f⁻¹(x) với 1/f(x).',
        'Tính (f⁻¹)′(b) nhưng lại thay b vào f′. Phải tìm a sao cho f(a) = b.',
        'Dùng quy tắc lũy thừa cho x^x. Phải lấy logarit trước.'
      ],
      check: ['Đạo hàm của y = arctan(2x) là gì?', ['2/(1 + 4x²)', '1/(1 + 4x²)', '2/(1 + 2x²)', '1/(1 + x²)'],
        'Dùng dây chuyền với u = 2x.', '(arctan u)′ = u′/(1 + u²) = 2/(1 + 4x²).'],
      figure: {
        caption: 'Hàm eˣ và hàm ngược ln x đối xứng nhau qua đường thẳng y = x.',
        plot: { x: [-3.6, 5.4], y: [-2.6, 4], equal: true, curves: [{ f: Math.exp, to: 1.45 }, { f: (x) => (x > 0.05 ? Math.log(x) : NaN), c: 'b' }, { f: (x) => x, c: 'ink', dash: true, from: -2.5, to: 4 }], texts: [[-0.2, 3, 'eˣ'], [4.3, 1, 'ln x'], [3.4, 3, 'y = x']] }
      }
    },

    /* ============================ 5 ============================ */
    {
      title: 'Cực trị, định lý giá trị trung bình và quy tắc L’Hospital',
      short: 'Cực trị & L’Hospital',
      summary: 'Tìm giá trị lớn nhất, nhỏ nhất trên đoạn, định lý Rolle, định lý giá trị trung bình và quy tắc L’Hospital.',
      keywords: ['giá trị lớn nhất', 'giá trị nhỏ nhất', 'điểm tới hạn', 'rolle', 'lagrange', 'l hospital', 'lopitan'],
      goals: [
        'Tìm giá trị lớn nhất, nhỏ nhất của hàm liên tục trên một đoạn.',
        'Phát biểu và áp dụng định lý Rolle, định lý giá trị trung bình.',
        'Dùng quy tắc L’Hospital đúng điều kiện.'
      ],
      plain: `Muốn tìm điểm cao nhất trên một đoạn đường, bạn chỉ cần xem ba loại nơi: chỗ **bằng phẳng** (đạo hàm bằng 0), chỗ **gãy góc** (không có đạo hàm) và **hai đầu đường**.
        **Định lý giá trị trung bình**: nếu bạn đi 100 km trong 2 giờ thì có lúc đồng hồ chỉ đúng 50 km/h.`,
      formulas: [
        "f′(c) = 0 hoặc không tồn tại // Điểm tới hạn",
        "So f tại điểm tới hạn và 2 đầu // GTLN, GTNN",
        "f(a)=f(b) ⇒ ∃c: f′(c)=0      // Rolle",
        "f′(c) = [f(b)−f(a)]/(b−a)    // Giá trị trung bình",
        "lim f/g = lim f′/g′          // L’Hospital: 0/0, ∞/∞"
      ],
      sections: [
        ['1. Giá trị lớn nhất, nhỏ nhất trên [a; b]', `**Điểm tới hạn** là điểm c trong miền xác định mà f′(c) = 0 hoặc f′(c) không tồn tại.
          1. Tính f′(x), tìm các điểm tới hạn nằm trong (a; b).
          2. Tính f tại các điểm tới hạn đó và tại hai đầu a, b.
          3. Số lớn nhất là GTLN, số nhỏ nhất là GTNN.
          ! f′(c) = 0 chưa chắc là cực trị. Ví dụ y = x^3 có y′(0) = 0 nhưng vẫn luôn tăng.`],
        ['2. Rolle và giá trị trung bình', `Cho f liên tục trên [a; b] và có đạo hàm trong (a; b).
          - **Rolle:** nếu f(a) = f(b) thì có c ∈ (a; b) để f′(c) = 0.
          - **Giá trị trung bình (Lagrange):** có c ∈ (a; b) để
          = f′(c) = #{f(b) − f(a)}{b − a}
          Về hình học: có một tiếp tuyến **song song** với dây cung nối hai đầu. Hệ quả: f′ > 0 thì f tăng; f′ < 0 thì f giảm; f′ = 0 trên cả khoảng thì f là hằng số.`],
        ['3. Quy tắc L’Hospital', `Nếu lim #{f(x)}{g(x)} có dạng #{0}{0} hoặc #{∞}{∞} thì
          = lim #{f(x)}{g(x)} = lim #{f′(x)}{g′(x)}
          miễn là giới hạn bên phải tồn tại (hữu hạn hoặc vô cực). Có thể áp dụng nhiều lần.
          - Dạng 0 · ∞: viết thành thương rồi áp dụng.
          - Dạng 1^∞, 0^0, ∞^0: lấy ln, tính giới hạn L của ln y, đáp số là e^L.
          ! Đạo hàm **riêng** tử và mẫu, không dùng quy tắc đạo hàm của thương. Và phải kiểm tra lại dạng vô định trước **mỗi** lần áp dụng.`]
      ],
      examples: [
        ['Ví dụ 1: GTLN, GTNN', 'Tìm GTLN, GTNN của f(x) = x^3 − 3x + 1 trên [0; 3].', [
          'f′(x) = 3x^2 − 3 = 0 khi x = ±1; chỉ x = 1 nằm trong (0; 3).',
          'f(0) = 1; f(1) = −1; f(3) = 19.',
          'GTLN là **19** tại x = 3; GTNN là **−1** tại x = 1.'
        ]],
        ['Ví dụ 2: L’Hospital hai lần', 'Tính lim_{x→0} #{e^x − 1 − x}{x^2}.', [
          'Dạng #{0}{0}. Lần 1: #{e^x − 1}{2x}, vẫn là #{0}{0}.',
          'Lần 2: #{e^x}{2}.',
          'Giới hạn bằng **0,5**.'
        ]],
        ['Ví dụ 3: Dạng 0⁰', 'Tính lim_{x→0^+} x^x.', [
          'Đặt y = x^x, ln y = x ln x = #{ln x}{1/x}, dạng #{∞}{∞}.',
          'L’Hospital: #{1/x}{−1/x^2} = −x → 0.',
          'Vậy y → e^0 = **1**.'
        ]]
      ],
      mistakes: [
        'Quên tính giá trị ở hai đầu đoạn.',
        'Dùng L’Hospital khi giới hạn không phải dạng 0/0 hoặc ∞/∞.',
        'Đạo hàm cả phân thức thay vì đạo hàm riêng tử và mẫu.'
      ],
      check: ['Với f(x) = x² trên [1; 3], số c trong định lý giá trị trung bình bằng bao nhiêu?', ['2', '1,5', '√3', '4'],
        'Giải 2c = [f(3) − f(1)]/(3 − 1).', '(9 − 1)/2 = 4 nên 2c = 4, c = 2.'],
      figure: {
        caption: 'f(x) = x³ − 3x + 1 trên [0; 3]: nhỏ nhất tại x = 1, lớn nhất ở đầu mút x = 3.',
        plot: { x: [-0.4, 3.5], y: [-4, 21], curves: [{ f: (x) => x ** 3 - 3 * x + 1, from: 0, to: 3 }], points: [[0, 1], [1, -1, '(1; −1)'], [3, 19]], texts: [[2.25, 19.3, '(3; 19)']] }
      }
    },

    /* ============================ 6 ============================ */
    {
      title: 'Nguyên hàm: đổi biến và từng phần',
      short: 'Nguyên hàm',
      summary: 'Nguyên hàm là phép toán ngược của đạo hàm; bảng nguyên hàm, phương pháp đổi biến và tích phân từng phần.',
      keywords: ['nguyên hàm', 'tích phân bất định', 'đổi biến', 'từng phần'],
      goals: [
        'Dùng bảng nguyên hàm cơ bản.',
        'Nhận ra khi nào nên đổi biến và thực hiện đúng.',
        'Dùng tích phân từng phần và chọn u hợp lý.'
      ],
      plain: `Nguyên hàm là bài toán **ngược của đạo hàm**: biết tốc độ, tìm quãng đường. Vì đạo hàm của hằng số bằng 0 nên đáp án luôn có thêm **+ C**.
        Hai công cụ chính: **đổi biến** là đảo ngược quy tắc dây chuyền; **từng phần** là đảo ngược quy tắc tích.`,
      formulas: [
        '∫ xⁿ dx = xⁿ⁺¹/(n+1) + C   // n ≠ −1',
        '∫ dx/x = ln|x| + C',
        '∫ f(u(x))u′(x)dx = ∫ f(u)du // Đổi biến',
        '∫ u dv = u·v − ∫ v du       // Từng phần',
        'Luôn cộng hằng số C'
      ],
      sections: [
        ['1. Bảng nguyên hàm cơ bản', `| f(x) | ∫ f(x) dx | f(x) | ∫ f(x) dx
          | x^n (n ≠ −1) | #{x^{n+1}}{n + 1} + C | cos x | sin x + C
          | #{1}{x} | ln |x| + C | sin x | −cos x + C
          | e^x | e^x + C | #{1}{cos^2 x} | tan x + C
          | a^x | #{a^x}{ln a} + C | #{1}{sin^2 x} | −cot x + C
          | #{1}{x^2 + a^2} | #{1}{a} arctan #{x}{a} + C | #{1}{√{a^2 − x^2}} | arcsin #{x}{a} + C
          Tổng thì tính từng phần, hằng số đưa ra ngoài. Nhưng **không** có công thức cho tích: ∫ fg ≠ ∫ f · ∫ g.`],
        ['2. Đổi biến', `Dùng khi trong biểu thức có một hàm u và **đạo hàm của nó** (sai khác hằng số).
          1. Đặt u = phần bên trong (trong ngoặc, trong căn, trên mũ, dưới mẫu).
          2. Tính du = u′(x) dx.
          3. Thay hết x bằng u, tính nguyên hàm theo u.
          4. Trả lại biến x.`],
        ['3. Từng phần', `= ∫ u dv = uv − ∫ v du
          Chọn u theo thứ tự ưu tiên: **Logarit, Lượng giác ngược, Đa thức, Lượng giác, Mũ** (câu nhớ quen thuộc: “nhất log, nhì đa, tam lượng, tứ mũ”).
          - ∫ P(x)e^x dx, ∫ P(x) sin x dx: u = P(x).
          - ∫ P(x) ln x dx: u = ln x.
          - ∫ e^x sin x dx: từng phần hai lần rồi giải ra tích phân ban đầu.`]
      ],
      examples: [
        ['Ví dụ 1: Đổi biến', 'Tính ∫ 2x √{x^2 + 1} dx.', [
          'Đặt u = x^2 + 1, du = 2x dx: vừa khớp với biểu thức.',
          '∫ √{u} du = #{2}{3} u^{3/2} + C.',
          'Kết quả **#{2}{3}(x^2 + 1)^{3/2} + C**.'
        ]],
        ['Ví dụ 2: Từng phần', 'Tính ∫ x e^x dx.', [
          'Đặt u = x, dv = e^x dx. Khi đó du = dx, v = e^x.',
          '∫ x e^x dx = x e^x − ∫ e^x dx.',
          'Kết quả **(x − 1)e^x + C**. Kiểm tra: đạo hàm của (x − 1)e^x đúng bằng xe^x.'
        ]],
        ['Ví dụ 3: Từng phần với logarit', 'Tính ∫ ln x dx.', [
          'Đặt u = ln x, dv = dx. Khi đó du = #{dx}{x}, v = x.',
          '= x ln x − ∫ x · #{1}{x} dx.',
          'Kết quả **x ln x − x + C**.'
        ]]
      ],
      mistakes: [
        'Quên + C.',
        'Đổi biến nhưng còn sót x trong biểu thức theo u.',
        'Dùng công thức xⁿ cho n = −1. Trường hợp đó là ln|x|.'
      ],
      check: ['Muốn tính ∫ x²·cos(x³) dx nên đặt gì?', ['u = x³', 'u = x²', 'u = cos(x³)', 'u = x'],
        'Tìm hàm có đạo hàm xuất hiện sẵn trong biểu thức.', 'Với u = x³ thì du = 3x² dx, có sẵn x² dx.'],
      figure: {
        caption: 'Các nguyên hàm x²/2 + C của f(x) = x chỉ khác nhau một đoạn dịch lên xuống.',
        plot: { x: [-3, 3], y: [-2.5, 6], curves: [{ f: (x) => x * x / 2 - 1.5, c: 'b' }, { f: (x) => x * x / 2 }, { f: (x) => x * x / 2 + 1.5, c: 'c' }], texts: [[2.2, 1, 'C = −1,5'], [2.2, 2.1, 'C = 0'], [1.45, 3.5, 'C = 1,5']] }
      }
    },

    /* ============================ 7 ============================ */
    {
      title: 'Kỹ thuật tích phân và tích phân xác định',
      short: 'Tích phân xác định',
      summary: 'Nguyên hàm hàm hữu tỉ, lượng giác, vô tỉ; tích phân xác định là diện tích và định lý cơ bản của giải tích.',
      keywords: ['hàm hữu tỉ', 'phân tích phân thức', 'tích phân lượng giác', 'tích phân xác định', 'newton leibniz', 'định lý cơ bản'],
      goals: [
        'Tách phân thức thành các phân thức đơn giản.',
        'Chọn cách đổi biến cho tích phân lượng giác và vô tỉ.',
        'Tính tích phân xác định bằng công thức Newton – Leibniz.',
        'Tính đạo hàm của tích phân có cận thay đổi.'
      ],
      plain: `**Tích phân xác định** là diện tích có dấu: chia vùng dưới đồ thị thành rất nhiều dải mỏng rồi cộng lại. Phần trên trục tính dương, phần dưới trục tính âm.
        Điều kỳ diệu là **định lý cơ bản**: không cần cộng vô số dải, chỉ cần tìm nguyên hàm rồi lấy hiệu ở hai đầu.`,
      formulas: [
        '∫ₐᵇ f(x)dx = F(b) − F(a)    // Newton – Leibniz',
        'd/dx ∫ₐˣ f(t)dt = f(x)      // Định lý cơ bản',
        '(px+q)/((x−a)(x−b)) = A/(x−a) + B/(x−b)',
        't = tan(x/2)                // Lượng giác tổng quát',
        '√(a²−x²): x = a·sin t       // Vô tỉ'
      ],
      sections: [
        ['1. Hàm hữu tỉ', `Với #{P(x)}{Q(x)}:
          1. Nếu bậc tử ≥ bậc mẫu thì **chia đa thức** trước.
          2. Phân tích mẫu thành nhân tử.
          3. Tách thành tổng các phân thức đơn giản với hệ số chưa biết.
          4. Tìm hệ số bằng cách thay x đặc biệt hoặc so sánh hệ số.
          | Nhân tử ở mẫu | Phân thức tương ứng
          | (x − a) | #{A}{x − a}
          | (x − a)^2 | #{A}{x − a} + #{B}{(x − a)^2}
          | x^2 + px + q (vô nghiệm) | #{Bx + C}{x^2 + px + q}`],
        ['2. Lượng giác và vô tỉ', `Với ∫ sin^m x cos^n x dx:
          - Có một mũ **lẻ**: tách một thừa số ra để làm du, ví dụ n lẻ thì đặt u = sin x.
          - Cả hai mũ **chẵn**: hạ bậc sin^2 x = #{1 − cos 2x}{2}, cos^2 x = #{1 + cos 2x}{2}.
          - Dạng phân thức của sin, cos: đặt t = tan#{x}{2}.
          | Có căn | Đặt
          | √{a^2 − x^2} | x = a sin t
          | √{a^2 + x^2} | x = a tan t
          | √{x^2 − a^2} | x = #{a}{cos t}`],
        ['3. Tích phân xác định', `= ∫_{a}^{b} f(x) dx = F(b) − F(a)
          - Đổi cận thì đổi dấu: ∫_{a}^{b} = −∫_{b}^{a}.
          - Cắt đoạn: ∫_{a}^{b} = ∫_{a}^{c} + ∫_{c}^{b}.
          - Trên [−a; a]: hàm **lẻ** cho 0; hàm **chẵn** cho 2∫_{0}^{a}.
          ! Khi đổi biến trong tích phân xác định, nhớ **đổi luôn cận** theo biến mới, khi đó không cần trả lại x.`],
        ['4. Đạo hàm của tích phân', `= #{d}{dx} ∫_{a}^{x} f(t) dt = f(x)
          Nếu cận trên là u(x) thì nhân thêm u′(x): #{d}{dx} ∫_{a}^{u(x)} f(t) dt = f(u(x)) · u′(x).`]
      ],
      examples: [
        ['Ví dụ 1: Hàm hữu tỉ', 'Tính ∫ #{5x − 1}{(x − 1)(x + 1)} dx.', [
          'Đặt #{5x − 1}{(x − 1)(x + 1)} = #{A}{x − 1} + #{B}{x + 1}, suy ra 5x − 1 = A(x + 1) + B(x − 1).',
          'x = 1: 4 = 2A, A = 2. x = −1: −6 = −2B, B = 3.',
          'Kết quả **2 ln|x − 1| + 3 ln|x + 1| + C**.'
        ]],
        ['Ví dụ 2: Đổi biến và đổi cận', 'Tính ∫_{0}^{1} x(x^2 + 1)^3 dx.', [
          'u = x^2 + 1, du = 2x dx. Cận: x = 0 → u = 1; x = 1 → u = 2.',
          '= #{1}{2}∫_{1}^{2} u^3 du = #{1}{8}(16 − 1).',
          'Kết quả #{15}{8} = **1,875**.'
        ]],
        ['Ví dụ 3: Đạo hàm của tích phân', 'Cho G(x) = ∫_{0}^{x^2} cos t dt. Tính G′(x).', [
          'Cận trên u = x^2, u′ = 2x.',
          'G′(x) = **2x cos(x^2)**.'
        ]]
      ],
      mistakes: [
        'Quên đổi cận khi đổi biến.',
        'Áp dụng Newton – Leibniz khi hàm bị gián đoạn trong đoạn, ví dụ ∫ từ −1 đến 1 của 1/x².',
        'Quên chia đa thức khi bậc tử lớn hơn hoặc bằng bậc mẫu.'
      ],
      check: ['Tính ∫ từ −2 đến 2 của x³ dx.', ['0', '8', '4', '−4'],
        'Hàm x³ chẵn hay lẻ?', 'x³ là hàm lẻ, đoạn đối xứng nên hai phần diện tích triệt tiêu, kết quả 0.'],
      figure: {
        caption: 'Tích phân xác định là diện tích dưới đồ thị, xấp xỉ bằng tổng các hình chữ nhật mỏng.',
        plot: { x: [-0.3, 4.4], y: [-0.3, 3.4], bars: [0.25, 0.75, 1.25, 1.75, 2.25, 2.75, 3.25, 3.75].map((x) => [x, 1 + Math.sin(x) + x / 4, 'b', 0.25]), curves: [{ f: (x) => 1 + Math.sin(x) + x / 4, from: 0, to: 4 }], texts: [[-0.05, -0.3, 'a'], [3.95, -0.3, 'b']] }
      }
    },

    /* ============================ 8 ============================ */
    {
      title: 'Tích phân suy rộng',
      short: 'Tích phân suy rộng',
      summary: 'Tích phân có cận vô hạn (loại 1) hoặc hàm không bị chặn (loại 2), khái niệm hội tụ, phân kỳ và các tiêu chuẩn so sánh.',
      keywords: ['tích phân suy rộng', 'hội tụ', 'phân kỳ', 'tiêu chuẩn so sánh', 'hội tụ tuyệt đối'],
      goals: [
        'Nhận ra tích phân suy rộng loại 1 và loại 2.',
        'Tính tích phân suy rộng bằng giới hạn.',
        'Xét hội tụ bằng so sánh mà không cần tính ra giá trị.'
      ],
      plain: `Một miền **dài vô tận** có thể có diện tích **hữu hạn** không? Có, nếu nó mỏng đi đủ nhanh.
        Ta cắt miền tại một điểm t, tính diện tích như thường, rồi cho t tiến ra vô cực. Ra số hữu hạn thì gọi là **hội tụ**, ngược lại là **phân kỳ**.`,
      formulas: [
        '∫ₐ^∞ f dx = lim ∫ₐᵗ f dx   // t → ∞, loại 1',
        '∫₁^∞ dx/xᵖ: hội tụ ⇔ p > 1 // Mốc so sánh loại 1',
        '∫₀¹ dx/xᵖ: hội tụ ⇔ p < 1  // Mốc so sánh loại 2',
        '0 ≤ f ≤ g, ∫g hội tụ ⇒ ∫f hội tụ',
        'lim f/g = k ∈ (0;∞) ⇒ cùng tính chất'
      ],
      sections: [
        ['1. Loại 1: cận vô hạn', `= ∫_{a}^{+∞} f(x) dx = lim_{t→+∞} ∫_{a}^{t} f(x) dx
          Với cả hai đầu vô hạn, tách thành hai tích phân tại một điểm bất kỳ. Cả hai phải hội tụ thì tổng mới hội tụ.
          > Mốc phải nhớ: ∫_{1}^{+∞} #{dx}{x^p} hội tụ khi **p > 1**, phân kỳ khi p ≤ 1.`],
        ['2. Loại 2: hàm không bị chặn', `f tiến ra vô cực tại một đầu, ví dụ tại b:
          = ∫_{a}^{b} f(x) dx = lim_{t→b^−} ∫_{a}^{t} f(x) dx
          Nếu điểm xấu nằm **giữa** đoạn thì phải tách ra tại điểm đó.
          > Mốc phải nhớ: ∫_{0}^{1} #{dx}{x^p} hội tụ khi **p < 1**. Ngược với loại 1.
          ! Luôn kiểm tra mẫu số bằng 0 ở đâu trước khi tính. ∫_{−1}^{1} #{dx}{x^2} là loại 2 và phân kỳ, không phải −2.`],
        ['3. Tiêu chuẩn so sánh', `Với f, g ≥ 0:
          - **So sánh trực tiếp:** 0 ≤ f ≤ g. Tích phân g hội tụ thì f hội tụ; f phân kỳ thì g phân kỳ.
          - **So sánh giới hạn:** nếu lim #{f}{g} = k với 0 < k < ∞ thì hai tích phân cùng hội tụ hoặc cùng phân kỳ.
          Mẹo: khi x → ∞, chỉ giữ số hạng mạnh nhất ở tử và mẫu để tìm g.
          **Hội tụ tuyệt đối:** nếu ∫ |f| hội tụ thì ∫ f hội tụ. Dùng cho hàm đổi dấu như #{sin x}{x^2}.`]
      ],
      examples: [
        ['Ví dụ 1: Tính loại 1', 'Tính ∫_{0}^{+∞} e^{−2x} dx.', [
          '∫_{0}^{t} e^{−2x} dx = #{1 − e^{−2t}}{2}.',
          'Cho t → +∞ thì e^{−2t} → 0.',
          'Hội tụ, giá trị **0,5**.'
        ]],
        ['Ví dụ 2: Tính loại 2', 'Tính ∫_{0}^{4} #{dx}{√{x}}.', [
          'Hàm tiến ra vô cực tại x = 0.',
          '∫_{t}^{4} x^{−1/2} dx = 2√{4} − 2√{t} = 4 − 2√{t}.',
          'Cho t → 0^+: hội tụ, giá trị **4**.'
        ]],
        ['Ví dụ 3: Chỉ xét hội tụ', 'Xét ∫_{1}^{+∞} #{x dx}{x^3 + 5}.', [
          'Khi x lớn, #{x}{x^3 + 5} giống #{1}{x^2}.',
          'Tỷ số của chúng tiến tới 1, mà ∫_{1}^{+∞} #{dx}{x^2} hội tụ (p = 2 > 1).',
          'Vậy tích phân **hội tụ**.'
        ]]
      ],
      mistakes: [
        'Thay thẳng ∞ vào nguyên hàm mà không lấy giới hạn.',
        'Không nhận ra điểm gián đoạn nằm giữa đoạn lấy tích phân.',
        'Nhầm điều kiện p > 1 (loại 1) với p < 1 (loại 2).'
      ],
      check: ['Tích phân nào hội tụ?', ['∫ từ 1 đến ∞ của 1/x³', '∫ từ 1 đến ∞ của 1/x', '∫ từ 0 đến 1 của 1/x²', '∫ từ 1 đến ∞ của 1/√x'],
        'Nhớ hai mốc p > 1 và p < 1.', '1/x³ có p = 3 > 1 nên hội tụ trên [1; ∞). Ba tích phân còn lại phân kỳ.'],
      figure: {
        caption: 'Hai đường gần giống nhau, nhưng diện tích dưới 1/x² bằng 1 còn dưới 1/x là vô hạn.',
        plot: { x: [-0.3, 7], y: [-0.12, 1.5], areas: [{ f: (x) => 1 / x, from: 1, to: 6.8, c: 'b' }, { f: (x) => 1 / (x * x), from: 1, to: 6.8, c: 'a' }], curves: [{ f: (x) => 1 / x, from: 0.7, to: 6.8, c: 'b' }, { f: (x) => 1 / (x * x), from: 0.84, to: 6.8 }], texts: [[2.5, 0.52, '1/x'], [1.35, 0.17, '1/x²'], [0.96, -0.12, '1']] }
      }
    },

    /* ============================ 9 ============================ */
    {
      title: 'Đường cong tham số và tọa độ cực',
      short: 'Tham số & Tọa độ cực',
      summary: 'Mô tả đường cong bằng tham số t, tính độ dốc; hệ tọa độ cực, đổi tọa độ và nhận dạng các đường cong quen thuộc.',
      keywords: ['tham số', 'tọa độ cực', 'cycloid', 'cardioid', 'tiếp tuyến', 'đổi tọa độ'],
      goals: [
        'Vẽ và khử tham số của đường cong tham số.',
        'Tính dy/dx và viết tiếp tuyến của đường tham số.',
        'Đổi qua lại giữa tọa độ Descartes và tọa độ cực.',
        'Nhận dạng đường tròn, cardioid, hoa hồng trong tọa độ cực.'
      ],
      plain: `Nhiều đường cong không viết được dạng y = f(x), ví dụ đường tròn. Khi đó ta mô tả **vị trí theo thời gian t**: tại lúc t, điểm ở (x(t), y(t)).
        **Tọa độ cực** chỉ đường theo kiểu radar: quay một góc φ rồi đi thẳng một đoạn r. Rất gọn cho các hình tròn, xoắn ốc, cánh hoa.`,
      formulas: [
        'x = x(t), y = y(t)          // Đường tham số',
        'dy/dx = y′(t)/x′(t)         // x′(t) ≠ 0',
        'x = r·cos φ ; y = r·sin φ   // Cực → Descartes',
        'r² = x² + y² ; tan φ = y/x  // Descartes → cực',
        'r = a(1 + cos φ)            // Cardioid (trái tim)'
      ],
      sections: [
        ['1. Đường cong tham số', `| Đường | Tham số
          | Đường tròn bán kính R | x = R cos t, y = R sin t, 0 ≤ t ≤ 2π
          | Elip | x = a cos t, y = b sin t
          | Đoạn thẳng từ A đến B | (1 − t)A + tB, 0 ≤ t ≤ 1
          | Cycloid (điểm trên bánh xe lăn) | x = a(t − sin t), y = a(1 − cos t)
          = #{dy}{dx} = #{y′(t)}{x′(t)},     #{d^2y}{dx^2} = #{1}{x′(t)} · #{d}{dt}(#{dy}{dx})
          - Tiếp tuyến nằm ngang: y′(t) = 0 và x′(t) ≠ 0.
          - Tiếp tuyến thẳng đứng: x′(t) = 0 và y′(t) ≠ 0.`],
        ['2. Tọa độ cực', `Điểm M ứng với (r, φ): r là khoảng cách tới gốc O, φ là góc từ tia Ox.
          = x = r cos φ,   y = r sin φ,   r^2 = x^2 + y^2,   tan φ = #{y}{x}
          ! Khi tính φ từ tan φ, phải xem điểm nằm ở **góc phần tư nào**. (1; 1) và (−1; −1) có cùng tan φ = 1 nhưng góc khác nhau π.`],
        ['3. Đường cong hay gặp', `| Phương trình cực | Hình dạng
          | r = a | Đường tròn tâm O, bán kính a
          | φ = φ_0 | Đường thẳng qua O
          | r = 2a cos φ | Đường tròn tâm (a; 0), bán kính a
          | r = 2a sin φ | Đường tròn tâm (0; a), bán kính a
          | r = a(1 + cos φ) | Cardioid, hình trái tim
          | r = a cos(nφ) | Hoa hồng: n cánh nếu n lẻ, 2n cánh nếu n chẵn
          Để vẽ: lập bảng φ và r, đánh dấu các điểm rồi nối lại; tận dụng tính đối xứng.`]
      ],
      examples: [
        ['Ví dụ 1: Tiếp tuyến', 'Cho x = t^2, y = t^3 − 3t. Viết tiếp tuyến tại t = 2.', [
          'Điểm: x = 4, y = 8 − 6 = 2.',
          'x′ = 2t = 4; y′ = 3t^2 − 3 = 9. Hệ số góc #{9}{4}.',
          'y = 2 + #{9}{4}(x − 4), tức **y = 2,25x − 7**.'
        ]],
        ['Ví dụ 2: Đổi tọa độ', 'Đổi điểm (−1; √{3}) sang tọa độ cực.', [
          'r = √{1 + 3} = 2.',
          'Điểm ở góc phần tư II, cos φ = −#{1}{2}, sin φ = #{√{3}}{2} nên φ = #{2π}{3}.',
          'Kết quả **(2; 2π/3)**.'
        ]],
        ['Ví dụ 3: Nhận dạng', 'Đường r = 4 cos φ là hình gì?', [
          'Nhân hai vế với r: r^2 = 4r cos φ, tức x^2 + y^2 = 4x.',
          '(x − 2)^2 + y^2 = 4.',
          '**Đường tròn** tâm (2; 0), bán kính 2.'
        ]]
      ],
      mistakes: [
        'Tính dy/dx bằng x′/y′.',
        'Lấy φ = arctan(y/x) mà không xét góc phần tư.',
        'Tính đạo hàm cấp hai bằng y″(t)/x″(t).'
      ],
      check: ['Điểm có tọa độ cực (r; φ) = (2; π/2) có tọa độ Descartes là gì?', ['(0; 2)', '(2; 0)', '(1; 1)', '(0; −2)'],
        'x = r cos φ, y = r sin φ.', 'x = 2·0 = 0, y = 2·1 = 2.'],
      figure: {
        caption: 'Cardioid r = 1 + cos φ (hình trái tim) và đường tròn r = 1 (nét đứt).',
        plot: { x: [-2, 3], y: [-1.5, 1.5], equal: true, params: [{ p: (t) => [(1 + Math.cos(t)) * Math.cos(t), (1 + Math.cos(t)) * Math.sin(t)], from: 0, to: TURN }, { p: (t) => [Math.cos(t), Math.sin(t)], from: 0, to: TURN, c: 'b', dash: true }], points: [[2, 0, 'r = 2 khi φ = 0']] }
      }
    },

    /* ============================ 10 ============================ */
    {
      title: 'Ứng dụng tích phân: diện tích, công và trọng tâm',
      short: 'Diện tích & Công',
      summary: 'Diện tích hình phẳng trong tọa độ Descartes, tham số và cực; công của lực biến đổi; mô-men và trọng tâm.',
      keywords: ['diện tích', 'tọa độ cực', 'công', 'mô men', 'trọng tâm', 'pappus'],
      goals: [
        'Tính diện tích giữa hai đường cong.',
        'Tính diện tích hình phẳng trong tọa độ cực.',
        'Lập tích phân tính công của lực thay đổi.',
        'Tìm trọng tâm của một bản phẳng đồng chất.'
      ],
      plain: `Ý tưởng chung của mọi ứng dụng: **cắt nhỏ, tính một mẩu, rồi cộng lại** bằng tích phân.
        Diện tích thì cắt thành dải mỏng. Công thì cắt quãng đường thành đoạn nhỏ, trên mỗi đoạn coi lực như không đổi. **Trọng tâm** là điểm mà bạn có thể đỡ tấm bìa bằng một ngón tay.`,
      formulas: [
        'S = ∫ₐᵇ |f(x) − g(x)| dx     // Trên trừ dưới',
        'S = ½ ∫ r²(φ) dφ             // Tọa độ cực',
        'W = ∫ₐᵇ F(x) dx              // Công của lực',
        'x̄ = (1/S)∫ x(f−g) dx         // Hoành độ trọng tâm',
        'ȳ = (1/2S)∫ (f²−g²) dx       // Tung độ trọng tâm'
      ],
      sections: [
        ['1. Diện tích hình phẳng', `= S = ∫_{a}^{b} |f(x) − g(x)| dx
          1. Giải f(x) = g(x) để tìm giao điểm (cận).
          2. Xem đường nào ở **trên**. Nếu đổi chỗ thì tách đoạn.
          3. Lấy “trên trừ dưới” rồi tích phân.
          Nếu miền dễ mô tả theo y thì lấy “phải trừ trái” và tích phân theo y.
          Đường tham số: S = ∫_{t_1}^{t_2} |y(t) x′(t)| dt.`],
        ['2. Diện tích trong tọa độ cực', `Mỗi mẩu là một hình quạt mỏng có diện tích #{1}{2}r^2 dφ, nên:
          = S = #{1}{2} ∫_{α}^{β} r^2(φ) dφ
          Giữa hai đường: S = #{1}{2} ∫ (r_{ngoài}^2 − r_{trong}^2) dφ.
          ! Là hiệu của hai bình phương, không phải bình phương của hiệu.`],
        ['3. Công', `Lực F(x) thay đổi theo vị trí, đẩy vật từ a đến b:
          = W = ∫_{a}^{b} F(x) dx
          - **Lò xo** (định luật Hooke): F = kx, với x là độ dãn tính từ vị trí tự nhiên.
          - **Kéo dây, bơm nước:** cắt thành lớp mỏng; công mỗi lớp = trọng lượng lớp × quãng đường nâng.`],
        ['4. Trọng tâm', `Bản phẳng đồng chất giữa y = f(x) (trên) và y = g(x) (dưới), diện tích S:
          = x̄ = #{1}{S} ∫_{a}^{b} x(f − g) dx,     ȳ = #{1}{2S} ∫_{a}^{b} (f^2 − g^2) dx
          Hình có trục đối xứng thì trọng tâm nằm trên trục đó, đỡ phải tính một tọa độ.
          **Định lý Pappus:** quay hình phẳng quanh một trục không cắt nó thì thể tích bằng S × quãng đường trọng tâm đi được.`]
      ],
      examples: [
        ['Ví dụ 1: Diện tích giữa hai đường', 'Tính diện tích hình giới hạn bởi y = x^2 và y = x + 2.', [
          'x^2 = x + 2 có nghiệm x = −1, x = 2.',
          'Trong khoảng này x + 2 ở trên. S = ∫_{−1}^{2} (x + 2 − x^2) dx.',
          '= [#{x^2}{2} + 2x − #{x^3}{3}] từ −1 đến 2 = #{10}{3} + #{7}{6}.',
          'S = **4,5**.'
        ]],
        ['Ví dụ 2: Tọa độ cực', 'Tính diện tích cardioid r = 1 + cos φ.', [
          'S = #{1}{2} ∫_{0}^{2π} (1 + 2cos φ + cos^2 φ) dφ.',
          'Tích phân từng số hạng: 2π, 0, π.',
          'S = #{3π}{2} ≈ **4,712**.'
        ]],
        ['Ví dụ 3: Lò xo', 'Cần 40 N để giữ lò xo dãn 0,1 m. Tính công kéo dãn từ 0,1 m đến 0,2 m.', [
          'k = #{40}{0,1} = 400 N/m.',
          'W = ∫_{0,1}^{0,2} 400x dx = 200(0,04 − 0,01).',
          'W = **6 J**.'
        ]]
      ],
      mistakes: [
        'Quên hệ số 1/2 trong diện tích tọa độ cực.',
        'Không tách đoạn khi hai đường cong đổi vị trí trên dưới.',
        'Đo độ dãn lò xo từ đầu dây thay vì từ vị trí tự nhiên.'
      ],
      check: ['Diện tích giữa y = x và y = x² trên [0; 1] bằng bao nhiêu?', ['1/6', '1/2', '1/3', '5/6'],
        'Trên [0; 1], đường nào nằm trên?', '∫(x − x²)dx = 1/2 − 1/3 = 1/6.'],
      figure: {
        caption: 'Miền giữa y = x + 2 (trên) và y = x² (dưới), diện tích 4,5.',
        plot: { x: [-2.2, 3], y: [-0.6, 5.6], areas: [{ f: (x) => x + 2, g: (x) => x * x, from: -1, to: 2 }], curves: [{ f: (x) => x + 2, c: 'b' }, { f: (x) => x * x }], points: [[-1, 1], [2, 4]], texts: [[-1.95, 1.4, '(−1; 1)'], [2.12, 3.85, '(2; 4)']] }
      }
    },

    /* ============================ 11 ============================ */
    {
      title: 'Thể tích, độ dài cung và diện tích mặt tròn xoay',
      short: 'Thể tích & Độ dài cung',
      summary: 'Thể tích bằng lát cắt, phương pháp đĩa và vỏ trụ, độ dài đường cong và diện tích mặt tròn xoay.',
      keywords: ['thể tích', 'khối tròn xoay', 'phương pháp đĩa', 'vỏ trụ', 'độ dài cung', 'diện tích mặt'],
      goals: [
        'Tính thể tích bằng diện tích thiết diện.',
        'Chọn giữa phương pháp đĩa và phương pháp vỏ trụ.',
        'Tính độ dài cung trong ba dạng: y = f(x), tham số, cực.',
        'Tính diện tích mặt tròn xoay.'
      ],
      plain: `Muốn biết thể tích ổ bánh mì, hãy **cắt lát**: thể tích bằng tổng (diện tích lát × độ dày). Khối tròn xoay có lát cắt là hình tròn nên rất dễ tính.
        Muốn đo đường cong, ta chia nó thành những đoạn rất ngắn, coi mỗi đoạn là thẳng, rồi dùng định lý Pythagore.`,
      formulas: [
        'V = ∫ₐᵇ A(x) dx              // A(x): diện tích lát cắt',
        'V = π∫ₐᵇ [f(x)]² dx          // Đĩa, quay quanh Ox',
        'V = 2π∫ₐᵇ x·f(x) dx          // Vỏ trụ, quay quanh Oy',
        'L = ∫ₐᵇ √(1+[f′(x)]²) dx     // Độ dài cung',
        'S = 2π∫ₐᵇ f(x)√(1+[f′(x)]²) dx // Mặt tròn xoay'
      ],
      sections: [
        ['1. Thể tích bằng lát cắt', `= V = ∫_{a}^{b} A(x) dx
          trong đó A(x) là diện tích thiết diện vuông góc với Ox tại x.
          | Phương pháp | Quay miền dưới y = f(x) | Công thức
          | Đĩa | quanh Ox | V = π ∫_{a}^{b} [f(x)]^2 dx
          | Vòng đệm (có lỗ) | quanh Ox, giữa f và g | V = π ∫_{a}^{b} (f^2 − g^2) dx
          | Vỏ trụ | quanh Oy | V = 2π ∫_{a}^{b} x f(x) dx, với a ≥ 0
          > Lát cắt **vuông góc** với trục quay thì dùng đĩa. Lát cắt **song song** với trục quay thì dùng vỏ trụ.`],
        ['2. Độ dài cung', `| Dạng đường cong | Độ dài L
          | y = f(x) | ∫_{a}^{b} √{1 + [f′(x)]^2} dx
          | Tham số | ∫_{t_1}^{t_2} √{[x′(t)]^2 + [y′(t)]^2} dt
          | Cực r = r(φ) | ∫_{α}^{β} √{r^2 + [r′(φ)]^2} dφ`],
        ['3. Diện tích mặt tròn xoay', `Quay cung y = f(x) ≥ 0 quanh Ox:
          = S = 2π ∫_{a}^{b} f(x) √{1 + [f′(x)]^2} dx
          Hiểu đơn giản: chu vi vòng tròn 2πf(x) nhân với độ dài một mẩu cung.`]
      ],
      examples: [
        ['Ví dụ 1: Phương pháp đĩa', 'Quay miền dưới y = √{x}, 0 ≤ x ≤ 4, quanh Ox. Tính thể tích.', [
          'V = π ∫_{0}^{4} (√{x})^2 dx = π ∫_{0}^{4} x dx.',
          'V = 8π ≈ **25,133**.'
        ]],
        ['Ví dụ 2: Vỏ trụ', 'Quay miền dưới y = x^2, 0 ≤ x ≤ 2, quanh Oy. Tính thể tích.', [
          'V = 2π ∫_{0}^{2} x · x^2 dx = 2π · #{16}{4}.',
          'V = 8π ≈ **25,133**.'
        ]],
        ['Ví dụ 3: Độ dài cung', 'Tính độ dài y = #{2}{3}x^{3/2} với 0 ≤ x ≤ 3.', [
          'y′ = √{x} nên 1 + (y′)^2 = 1 + x.',
          'L = ∫_{0}^{3} √{1 + x} dx = #{2}{3}(8 − 1).',
          'L = #{14}{3} ≈ **4,667**.'
        ]]
      ],
      mistakes: [
        'Viết π(f − g)² thay vì π(f² − g²) cho khối có lỗ.',
        'Quên nhân x trong phương pháp vỏ trụ.',
        'Quên bình phương f′(x) trong công thức độ dài.'
      ],
      check: ['Quay miền dưới y = 2, 0 ≤ x ≤ 5 quanh Ox được hình trụ. Thể tích bằng bao nhiêu?', ['20π', '10π', '25π', '4π'],
        'V = π∫[f(x)]² dx.', 'V = π·4·5 = 20π, đúng bằng công thức hình trụ πr²h.'],
      figure: {
        caption: 'Khối tròn xoay tạo bởi y = √x quay quanh Ox. Mỗi lát cắt là một hình tròn bán kính √x. Kéo ngang để xoay.',
        surface: { x: [0.001, 4], y: [0, TURN], n: 26, equal: true, zoom: 1.35, par: (x, t) => [x, Math.sqrt(x) * Math.cos(t), Math.sqrt(x) * Math.sin(t)],
          lines: [{ p: (t) => [2.25, 1.5 * Math.cos(t), 1.5 * Math.sin(t)], from: 0, to: TURN, c: 'b' }, { p: (t) => [t, 0, 0], from: -0.5, to: 4.8, c: 'ink' }] }
      }
    },

    /* ============================ 12 ============================ */
    {
      title: 'Chuỗi số và các tiêu chuẩn hội tụ',
      short: 'Chuỗi số',
      summary: 'Tổng vô hạn, chuỗi hình học, điều kiện cần, p-chuỗi, tiêu chuẩn so sánh, tích phân, D’Alembert và Cauchy.',
      keywords: ['chuỗi số', 'hội tụ', 'chuỗi hình học', 'điều kiện cần', 'p chuỗi', 'd alembert', 'cauchy', 'so sánh'],
      goals: [
        'Hiểu tổng của chuỗi là giới hạn của tổng riêng.',
        'Tính tổng chuỗi hình học.',
        'Loại nhanh chuỗi phân kỳ bằng điều kiện cần.',
        'Chọn tiêu chuẩn phù hợp cho chuỗi dương.'
      ],
      plain: `Cộng **vô hạn** số có thể ra kết quả **hữu hạn** không? Ăn nửa cái bánh, rồi nửa phần còn lại, rồi nửa phần còn lại nữa…: tổng cộng đúng một cái bánh.
        Điều quan trọng là các số hạng giảm **đủ nhanh**. 1/n^2 giảm đủ nhanh nên hội tụ, 1/n thì không.`,
      formulas: [
        'Σ aqⁿ⁻¹ = a/(1−q), |q| < 1  // Chuỗi hình học',
        'uₙ không → 0 ⇒ phân kỳ     // Điều kiện cần',
        'Σ 1/nᵖ hội tụ ⇔ p > 1      // p-chuỗi',
        'D = lim uₙ₊₁/uₙ            // D’Alembert: D<1 hội tụ',
        'C = lim ⁿ√uₙ               // Cauchy: C<1 hội tụ'
      ],
      sections: [
        ['1. Tổng của chuỗi', `Tổng riêng S_n = u_1 + u_2 + … + u_n. Nếu S_n tiến tới số S hữu hạn thì chuỗi **hội tụ** và có tổng S. Ngược lại là **phân kỳ**.
          = ∑_{n=1}^{∞} a q^{n−1} = #{a}{1 − q}   khi |q| < 1;  phân kỳ khi |q| ≥ 1 (a ≠ 0)`],
        ['2. Điều kiện cần', `Nếu chuỗi hội tụ thì u_n → 0. Vì vậy **u_n không tiến về 0 thì chắc chắn phân kỳ**. Hãy kiểm tra điều này đầu tiên.
          ! Chiều ngược lại sai: u_n → 0 chưa chắc hội tụ. Chuỗi điều hòa ∑_{n=1}^{∞} #{1}{n} có u_n → 0 nhưng vẫn phân kỳ.`],
        ['3. Các tiêu chuẩn cho chuỗi dương', `| Tiêu chuẩn | Cách dùng | Nên dùng khi
          | p-chuỗi | ∑1/n^p hội tụ khi p > 1 | Làm mốc so sánh
          | So sánh | u_n ≤ v_n: v hội tụ thì u hội tụ; u phân kỳ thì v phân kỳ | Có bất đẳng thức rõ
          | So sánh giới hạn | u_n/v_n → k ∈ (0; ∞): cùng tính chất | Phân thức, căn thức
          | Tích phân | u_n = f(n), f dương giảm: xét ∫_{1}^{∞} f | Có ln n
          | D’Alembert | D = lim u_{n+1}/u_n | Có n!, a^n
          | Cauchy | C = lim ⁿ√{u_n} | Có mũ n cả biểu thức
          Với D’Alembert và Cauchy: giới hạn **< 1** thì hội tụ, **> 1** thì phân kỳ, **= 1** thì chưa kết luận được, phải đổi tiêu chuẩn.`],
        ['4. Thứ tự kiểm tra', `1. u_n có tiến về 0 không? Không thì phân kỳ, xong.
          2. Có phải chuỗi hình học hoặc p-chuỗi không?
          3. Có giai thừa hoặc lũy thừa a^n: D’Alembert. Có (…)^n: Cauchy.
          4. Là phân thức của n: giữ số hạng mạnh nhất rồi so sánh giới hạn với p-chuỗi.`]
      ],
      examples: [
        ['Ví dụ 1: Chuỗi hình học', 'Tính ∑_{n=0}^{∞} 3·(#{1}{4})^n.', [
          'Số hạng đầu a = 3, công bội q = #{1}{4}.',
          'Tổng = #{3}{1 − 1/4} = **4**.'
        ]],
        ['Ví dụ 2: D’Alembert', 'Xét ∑_{n=1}^{∞} #{2^n}{n!}.', [
          '#{u_{n+1}}{u_n} = #{2^{n+1}}{(n+1)!} · #{n!}{2^n} = #{2}{n + 1}.',
          'D = 0 < 1 nên chuỗi **hội tụ**.'
        ]],
        ['Ví dụ 3: So sánh giới hạn', 'Xét ∑_{n=1}^{∞} #{n + 1}{n^3 + 2n}.', [
          'Khi n lớn, u_n giống #{n}{n^3} = #{1}{n^2}.',
          'Tỷ số #{u_n}{1/n^2} → 1, mà ∑1/n^2 hội tụ.',
          'Chuỗi **hội tụ**.'
        ]]
      ],
      mistakes: [
        'Kết luận hội tụ chỉ vì uₙ → 0.',
        'Kết luận khi D = 1 hoặc C = 1.',
        'Dùng công thức a/(1 − q) khi |q| ≥ 1, hoặc lấy sai số hạng đầu.'
      ],
      check: ['Chuỗi có uₙ = n/(2n + 1) thì sao?', ['Phân kỳ vì uₙ → 1/2', 'Hội tụ vì uₙ → 1/2', 'Hội tụ, tổng bằng 1/2', 'Chưa kết luận được'],
        'Kiểm tra điều kiện cần.', 'uₙ → 1/2 ≠ 0 nên chuỗi phân kỳ.'],
      figure: {
        caption: 'Tổng riêng của 1/2 + 1/4 + 1/8 + … tiến dần tới 1 nhưng không vượt quá.',
        plot: { x: [0, 9], y: [-0.12, 1.25], xName: 'n', yName: 'Sₙ', bars: [1, 2, 3, 4, 5, 6, 7, 8].map((n) => [n, 1 - 0.5 ** n, 'a', 0.32]), segs: [[[0, 1], [8.7, 1], 'b', 1]], texts: [[0.12, 1.05, 'tổng = 1']] }
      }
    },

    /* ============================ 13 ============================ */
    {
      title: 'Chuỗi đan dấu, chuỗi lũy thừa và chuỗi Taylor',
      short: 'Chuỗi lũy thừa & Taylor',
      summary: 'Tiêu chuẩn Leibniz, hội tụ tuyệt đối, bán kính và miền hội tụ của chuỗi lũy thừa, khai triển Taylor – Maclaurin.',
      keywords: ['đan dấu', 'leibniz', 'hội tụ tuyệt đối', 'chuỗi lũy thừa', 'bán kính hội tụ', 'taylor', 'maclaurin'],
      goals: [
        'Xét hội tụ của chuỗi đan dấu bằng tiêu chuẩn Leibniz.',
        'Phân biệt hội tụ tuyệt đối và bán hội tụ.',
        'Tìm bán kính và miền hội tụ, xét cả hai đầu mút.',
        'Viết khai triển Maclaurin của các hàm cơ bản và áp dụng.'
      ],
      plain: `Ý tưởng lớn: **viết một hàm phức tạp thành đa thức dài vô hạn**. Máy tính bỏ túi tính sin, cos, e^x dựa trên ý tưởng xấp xỉ bằng đa thức như vậy.
        Mỗi chuỗi lũy thừa chỉ “chạy tốt” trong một khoảng quanh tâm, gọi là **khoảng hội tụ**. Ra ngoài khoảng đó thì tổng vô nghĩa.`,
      formulas: [
        'Σ(−1)ⁿbₙ: bₙ giảm, bₙ → 0 ⇒ hội tụ // Leibniz',
        'R = lim |aₙ/aₙ₊₁|           // Bán kính hội tụ',
        '|x − a| < R : hội tụ tuyệt đối',
        'f(x) = Σ f⁽ⁿ⁾(a)(x−a)ⁿ/n!   // Taylor tại a',
        'eˣ = 1 + x + x²/2! + x³/3! + …'
      ],
      sections: [
        ['1. Chuỗi đan dấu', `Chuỗi ∑(−1)^n b_n với b_n > 0. **Tiêu chuẩn Leibniz:** nếu b_n giảm và b_n → 0 thì chuỗi hội tụ. Sai số khi dừng ở số hạng thứ n không vượt quá số hạng tiếp theo b_{n+1}.
          - **Hội tụ tuyệt đối:** ∑|u_n| hội tụ. Khi đó ∑u_n chắc chắn hội tụ.
          - **Bán hội tụ:** ∑u_n hội tụ nhưng ∑|u_n| phân kỳ. Ví dụ ∑(−1)^n/n.`],
        ['2. Chuỗi lũy thừa và miền hội tụ', `Chuỗi ∑_{n=0}^{∞} a_n(x − a)^n có bán kính hội tụ R:
          = R = lim_{n→∞} |#{a_n}{a_{n+1}}|   hoặc   R = lim_{n→∞} #{1}{ⁿ√{|a_n|}}
          1. Tính R.
          2. Chuỗi hội tụ tuyệt đối khi |x − a| < R, phân kỳ khi |x − a| > R.
          3. Thay riêng x = a − R và x = a + R vào chuỗi để xét **hai đầu mút**.
          Trong khoảng hội tụ, được phép lấy đạo hàm và tích phân **từng số hạng**; bán kính R không đổi.`],
        ['3. Chuỗi Taylor và Maclaurin', `= f(x) = ∑_{n=0}^{∞} #{f^{(n)}(a)}{n!}(x − a)^n
          Khi a = 0 gọi là chuỗi Maclaurin. Bảng nên thuộc:
          | Hàm | Khai triển | Đúng với
          | e^x | 1 + x + #{x^2}{2!} + #{x^3}{3!} + … | mọi x
          | sin x | x − #{x^3}{3!} + #{x^5}{5!} − … | mọi x
          | cos x | 1 − #{x^2}{2!} + #{x^4}{4!} − … | mọi x
          | #{1}{1 − x} | 1 + x + x^2 + x^3 + … | |x| < 1
          | ln(1 + x) | x − #{x^2}{2} + #{x^3}{3} − … | −1 < x ≤ 1
          | arctan x | x − #{x^3}{3} + #{x^5}{5} − … | |x| ≤ 1
          > Ít khi phải tính đạo hàm từ đầu. Hãy **thay thế** vào khai triển có sẵn, ví dụ e^{−x^2}: thay x bằng −x^2.`]
      ],
      examples: [
        ['Ví dụ 1: Miền hội tụ', 'Tìm miền hội tụ của ∑_{n=1}^{∞} #{(x − 2)^n}{n·3^n}.', [
          'a_n = #{1}{n·3^n}; R = lim #{(n+1)3^{n+1}}{n·3^n} = 3. Khoảng hội tụ: −1 < x < 5.',
          'x = 5: chuỗi ∑#{1}{n} phân kỳ.',
          'x = −1: chuỗi ∑#{(−1)^n}{n} hội tụ (Leibniz).',
          'Miền hội tụ: **[−1; 5)**.'
        ]],
        ['Ví dụ 2: Khai triển bằng thay thế', 'Viết khai triển Maclaurin của #{1}{1 + x^2}.', [
          'Thay x bằng −x^2 trong #{1}{1 − x} = 1 + x + x^2 + ….',
          'Được **1 − x^2 + x^4 − x^6 + …** với |x| < 1.',
          'Lấy tích phân từng số hạng ta được khai triển của arctan x.'
        ]],
        ['Ví dụ 3: Tính gần đúng', 'Dùng 3 số hạng đầu khác 0 để tính e^{0,1}.', [
          'e^{0,1} ≈ 1 + 0,1 + #{0,01}{2}.',
          '= **1,105** (giá trị đúng 1,10517…).'
        ]]
      ],
      mistakes: [
        'Quên xét hai đầu mút của khoảng hội tụ.',
        'Quên chia cho n! trong chuỗi Taylor.',
        'Dùng khai triển của ln(1 + x) hoặc 1/(1 − x) ngoài khoảng cho phép.'
      ],
      check: ['Chuỗi Σ(−1)ⁿ/√n là loại nào?', ['Bán hội tụ', 'Hội tụ tuyệt đối', 'Phân kỳ', 'Chuỗi hình học'],
        'Xét chuỗi có dấu trước, rồi xét chuỗi trị tuyệt đối.', 'Leibniz cho hội tụ; nhưng Σ1/√n phân kỳ (p = 1/2) nên chỉ là bán hội tụ.'],
      figure: {
        caption: 'sin x và các đa thức Taylor bậc 1, 3, 5: bậc càng cao, khớp càng xa.',
        plot: { x: [-4.4, 4.4], y: [-2.4, 2.4], curves: [{ f: Math.sin, c: 'ink' }, { f: (x) => x, c: 'c', dash: true }, { f: (x) => x - x ** 3 / 6, c: 'b' }, { f: (x) => x - x ** 3 / 6 + x ** 5 / 120 }], texts: [[1.7, 2.15, 'bậc 1'], [2.55, -1.2, 'bậc 3'], [3.35, 0.95, 'bậc 5'], [-2.7, 0.25, 'sin x']] }
      }
    }
  ]);
})(window);
