/* ==========================================================================
   MathHelp — Giải tích nhiều biến (14 bài, id 41–54)
   Viết lại theo bài giảng Giải tích nhiều biến; ví dụ được soạn và tính lại riêng.
   Cú pháp viết gọn: xem đầu tệp lesson-kit.js
   ========================================================================== */
(function (global) {
  'use strict';

  const TURN = 2 * Math.PI;
  const { cos, sin, PI } = Math;

  global.MathHelpLessonKit.define({
    firstId: 41,
    prefix: 'GT2',
    group: 'Giải tích nhiều biến',
    source: (n) => 'Bài giảng Giải tích nhiều biến, bài ' + n + '. Nội dung được viết lại cho dễ đọc.'
  }, [
    /* ============================ 1 ============================ */
    {
      title: 'Hàm véc tơ và các mặt trong không gian',
      short: 'Hàm véc tơ & Mặt bậc hai',
      summary: 'Đường cong trong không gian, véc tơ tiếp tuyến, độ dài cung, độ cong và cách nhận dạng mặt trụ, mặt tròn xoay, mặt bậc hai.',
      keywords: ['hàm véc tơ', 'tiếp tuyến', 'độ cong', 'mặt trụ', 'mặt tròn xoay', 'mặt bậc hai', 'elipxoit', 'paraboloit', 'hypeboloit'],
      goals: [
        'Tính đạo hàm, véc tơ tiếp tuyến và độ dài của đường cong không gian.',
        'Tính độ cong tại một điểm.',
        'Nhận dạng mặt bậc hai từ phương trình.'
      ],
      plain: `Hàm véc tơ r(t) cho biết **vị trí của một con ong** tại thời điểm t. Đạo hàm r′(t) là véc tơ vận tốc: chỉ hướng bay và tốc độ.
        Để nhận ra một mặt cong, hãy **cắt nó bằng các mặt phẳng** rồi xem vết cắt là đường gì: tròn, elip, parabol hay hypebol.`,
      formulas: [
        'r(t) = (x(t), y(t), z(t))   // Vị trí',
        'r′(t) = (x′, y′, z′)        // Véc tơ tiếp tuyến',
        'L = ∫ₐᵇ |r′(t)| dt          // Độ dài cung',
        'κ = |r′ × r″| / |r′|³       // Độ cong',
        'z = x² + y²                 // Paraboloit tròn xoay'
      ],
      sections: [
        ['1. Hàm véc tơ', `Giới hạn, đạo hàm, tích phân của r(t) đều làm **theo từng thành phần**.
          = r′(t) = (x′(t), y′(t), z′(t)),     L = ∫_{a}^{b} |r′(t)| dt
          - Tiếp tuyến tại t_0 đi qua r(t_0), có véc tơ chỉ phương r′(t_0).
          - Véc tơ tiếp tuyến đơn vị: T = #{r′}{|r′|}.`],
        ['2. Độ cong', `Độ cong κ đo xem đường **rẽ gấp** đến mức nào. Đường thẳng có κ = 0; đường tròn bán kính R có κ = #{1}{R}, càng nhỏ càng cong.
          = κ = #{|r′ × r″|}{|r′|^3},     với y = f(x): κ = #{|f″(x)|}{(1 + [f′(x)]^2)^{3/2}}`],
        ['3. Mặt trụ và mặt tròn xoay', `- **Mặt trụ:** phương trình **thiếu một biến**. Ví dụ x^2 + y^2 = 4 không có z nên là trụ tròn, kéo dài vô hạn theo trục Oz.
          - **Mặt tròn xoay:** quay một đường quanh trục. Quay đường f(y, z) = 0 quanh Oz thì thay y bằng ±√{x^2 + y^2}. Ví dụ z = y^2 thành z = x^2 + y^2.`],
        ['4. Các mặt bậc hai', `| Tên | Phương trình | Cách nhận ra
          | Elipxoit | #{x^2}{a^2} + #{y^2}{b^2} + #{z^2}{c^2} = 1 | Ba dấu cộng, vế phải 1
          | Hypeboloit một tầng | #{x^2}{a^2} + #{y^2}{b^2} − #{z^2}{c^2} = 1 | Một dấu trừ, vế phải 1
          | Hypeboloit hai tầng | #{x^2}{a^2} + #{y^2}{b^2} − #{z^2}{c^2} = −1 | Một dấu trừ, vế phải −1
          | Nón | #{x^2}{a^2} + #{y^2}{b^2} − #{z^2}{c^2} = 0 | Vế phải bằng 0
          | Paraboloit eliptic | z = #{x^2}{a^2} + #{y^2}{b^2} | z bậc nhất, cùng dấu: cái bát
          | Paraboloit hypebolic | z = #{x^2}{a^2} − #{y^2}{b^2} | z bậc nhất, trái dấu: yên ngựa`]
      ],
      examples: [
        ['Ví dụ 1: Đường xoắn ốc', 'Cho r(t) = (cos t, sin t, t). Tính độ dài một vòng (0 ≤ t ≤ 2π) và độ cong.', [
          'r′ = (−sin t, cos t, 1), |r′| = √{sin^2 t + cos^2 t + 1} = √{2}.',
          'L = 2π√{2} ≈ **8,886**.',
          'r″ = (−cos t, −sin t, 0); r′ × r″ = (sin t, −cos t, 1), độ dài √{2}.',
          'κ = #{√{2}}{(√{2})^3} = **#{1}{2}**, như nhau tại mọi điểm.'
        ]],
        ['Ví dụ 2: Nhận dạng', 'Mặt x^2 + y^2 − z^2 − 2x = 0 là mặt gì?', [
          'Gom bình phương: (x − 1)^2 + y^2 − z^2 = 1.',
          'Một dấu trừ, vế phải bằng 1.',
          '**Hypeboloit một tầng**, trục song song Oz đi qua (1; 0; 0).'
        ]]
      ],
      mistakes: [
        'Trong không gian, đọc x² + y² = 4 là đường tròn. Đó là mặt trụ.',
        'Nhầm hypeboloit một tầng với hai tầng vì không chú ý dấu vế phải.',
        'Quên lũy thừa 3 ở mẫu của công thức độ cong.'
      ],
      check: ['Mặt z = x² − y² là mặt gì?', ['Paraboloit hypebolic (yên ngựa)', 'Paraboloit eliptic', 'Mặt nón', 'Hypeboloit một tầng'],
        'z bậc nhất, hai bình phương trái dấu.', 'Trái dấu nên là paraboloit hypebolic, có dạng yên ngựa.'],
      figure: {
        caption: 'Paraboloit z = x² + y²: vết cắt ngang là đường tròn, vết cắt dọc là parabol. Kéo ngang để xoay.',
        surface: { x: [0, 1.5], y: [0, TURN], n: 24, par: (r, t) => [r * cos(t), r * sin(t), r * r], lines: [
          { p: (t) => [1.1 * cos(t), 1.1 * sin(t), 1.21], from: 0, to: TURN }, { p: (t) => [t, 0, t * t], from: -1.5, to: 1.5, c: 'c' }] }
      }
    },

    /* ============================ 2 ============================ */
    {
      title: 'Hàm nhiều biến và đạo hàm riêng',
      short: 'Đạo hàm riêng',
      summary: 'Hàm hai và ba biến, đường mức, giới hạn, đạo hàm riêng cấp một và cấp hai, mặt phẳng tiếp xúc.',
      keywords: ['hàm nhiều biến', 'đường mức', 'đạo hàm riêng', 'mặt phẳng tiếp xúc', 'giới hạn hai biến'],
      goals: [
        'Tìm miền xác định và vẽ đường mức của hàm hai biến.',
        'Tính đạo hàm riêng cấp một, cấp hai.',
        'Chứng minh giới hạn hai biến không tồn tại.',
        'Viết phương trình mặt phẳng tiếp xúc.'
      ],
      plain: `Nhiệt độ trong phòng phụ thuộc cả hai tọa độ x, y: đó là hàm hai biến. Đồ thị của nó là một **mặt cong**, giống quả đồi.
        **Đạo hàm riêng** theo x: đứng yên theo y, chỉ bước theo hướng x, xem độ cao thay đổi nhanh đến đâu. Khi tính, chỉ cần **coi các biến khác là hằng số**.`,
      formulas: [
        'fₓ = ∂f/∂x                  // Coi y là hằng số',
        'f_y = ∂f/∂y                 // Coi x là hằng số',
        'f(x,y) = k                  // Đường mức độ cao k',
        'fₓᵧ = fᵧₓ                   // Khi liên tục (Clairaut)',
        'z = f(M) + fₓ(M)(x−a) + f_y(M)(y−b) // Tiếp diện'
      ],
      sections: [
        ['1. Đồ thị và đường mức', `**Đường mức** f(x, y) = k nối các điểm có cùng độ cao k, giống đường đồng mức trên bản đồ địa hình. Đường mức **dày sát nhau** nghĩa là dốc đứng, thưa nghĩa là thoải.
          Với hàm ba biến ta có **mặt mức** f(x, y, z) = k.`],
        ['2. Giới hạn và liên tục', `Trên trục số chỉ có hai hướng tiến đến a. Trên mặt phẳng có **vô số đường** tiến đến (a, b), và giới hạn phải giống nhau trên mọi đường.
          - Chứng minh **không tồn tại**: chỉ ra hai đường cho hai kết quả khác nhau.
          - Chứng minh **tồn tại**: dùng định lý kẹp hoặc đổi sang tọa độ cực.
          ! Kiểm tra vài đường thấy bằng nhau chưa đủ để kết luận giới hạn tồn tại.`],
        ['3. Đạo hàm riêng', `= f_x(x, y) = lim_{h→0} #{f(x + h, y) − f(x, y)}{h}
          Khi tính f_x, coi y là **số** rồi đạo hàm như hàm một biến. Tương tự với f_y.
          Đạo hàm cấp hai: f_{xx}, f_{xy}, f_{yx}, f_{yy}. Nếu f_{xy} và f_{yx} liên tục thì f_{xy} = f_{yx}, nên thứ tự lấy đạo hàm không quan trọng.`],
        ['4. Mặt phẳng tiếp xúc', `Tại điểm (a, b, f(a, b)) của mặt z = f(x, y):
          = z = f(a, b) + f_x(a, b)(x − a) + f_y(a, b)(y − b)
          Đây là bản hai biến của phương trình tiếp tuyến quen thuộc.`]
      ],
      examples: [
        ['Ví dụ 1: Đạo hàm riêng', 'Cho f(x, y) = x^3y^2 + sin(xy). Tính f_x, f_y.', [
          'Coi y là hằng số: f_x = **3x^2y^2 + y cos(xy)**.',
          'Coi x là hằng số: f_y = **2x^3y + x cos(xy)**.'
        ]],
        ['Ví dụ 2: Mặt phẳng tiếp xúc', 'Viết mặt phẳng tiếp xúc của z = x^2 + 3y^2 tại (1; 1; 4).', [
          'f_x = 2x = 2, f_y = 6y = 6 tại (1; 1).',
          'z = 4 + 2(x − 1) + 6(y − 1).',
          'Tức **z = 2x + 6y − 4**.'
        ]],
        ['Ví dụ 3: Giới hạn không tồn tại', 'Xét lim #{xy}{x^2 + y^2} khi (x, y) → (0, 0).', [
          'Theo trục Ox (y = 0): giá trị luôn là 0.',
          'Theo đường y = x: #{x^2}{2x^2} = #{1}{2}.',
          'Hai kết quả khác nhau nên giới hạn **không tồn tại**.'
        ]]
      ],
      mistakes: [
        'Quên coi biến còn lại là hằng số.',
        'Viết đạo hàm riêng theo x của x·y² là 2xy. Đúng phải là y².',
        'Kết luận giới hạn tồn tại sau khi chỉ thử vài đường thẳng.'
      ],
      check: ['Cho f(x, y) = x²y + y³. Giá trị f_y(2; 1) bằng bao nhiêu?', ['7', '4', '5', '3'],
        'Coi x là hằng số: f_y = x² + 3y².', 'f_y(2; 1) = 4 + 3 = 7.'],
      figure: {
        caption: 'Các đường mức của f = x² + 3y². Càng ra xa, đường mức càng sát nhau: mặt càng dốc.',
        plot: { x: [-4, 4], y: [-2, 2], equal: true, params: [1, 3, 5, 7, 9].map((k, i) => ({ p: (t) => [Math.sqrt(k) * cos(t), Math.sqrt(k / 3) * sin(t)], from: 0, to: TURN, c: i % 2 ? 'b' : 'a' })), texts: [[1.05, 0.08, 'k=1'], [3.05, 0.08, 'k=9']] }
      }
    },

    /* ============================ 3 ============================ */
    {
      title: 'Vi phân, đạo hàm theo hướng và gradient',
      short: 'Gradient',
      summary: 'Vi phân toàn phần để tính gần đúng, đạo hàm theo một hướng bất kỳ, véc tơ gradient và mặt phẳng tiếp xúc của mặt mức.',
      keywords: ['vi phân', 'đạo hàm theo hướng', 'gradient', 'tiếp diện', 'pháp tuyến', 'mặt mức'],
      goals: [
        'Dùng vi phân toàn phần để tính gần đúng và ước lượng sai số.',
        'Tính đạo hàm theo hướng của véc tơ bất kỳ.',
        'Hiểu gradient là hướng dốc nhất.',
        'Viết tiếp diện và pháp tuyến của mặt F(x, y, z) = k.'
      ],
      plain: `Đứng trên sườn đồi, độ dốc phụ thuộc bạn **bước theo hướng nào**. Đạo hàm theo hướng đo độ dốc của hướng đó.
        **Gradient** là chiếc la bàn chỉ **hướng dốc lên nhanh nhất**. Đi ngược lại là hướng xuống dốc nhanh nhất; đi vuông góc với nó thì độ cao không đổi. Đây cũng là ý tưởng để huấn luyện các mô hình học máy.`,
      formulas: [
        'df = fₓ dx + f_y dy         // Vi phân toàn phần',
        '∇f = (fₓ, f_y, f_z)         // Gradient',
        'D_u f = ∇f · u, |u| = 1     // Đạo hàm theo hướng',
        'max D_u f = |∇f|            // Theo hướng của ∇f',
        '∇F(M)·(X − M) = 0           // Tiếp diện của F = k'
      ],
      sections: [
        ['1. Vi phân toàn phần', `= df = f_x dx + f_y dy,     f(a + ∆x, b + ∆y) ≈ f(a, b) + f_x ∆x + f_y ∆y
          Dùng để tính nhẩm gần đúng, hoặc ước lượng sai số khi các số đo x, y có sai số nhỏ.`],
        ['2. Đạo hàm theo hướng', `= D_u f = ∇f · u = f_x u_1 + f_y u_2,   với |u| = 1
          1. Tính gradient tại điểm đã cho.
          2. **Đưa véc tơ chỉ hướng về độ dài 1**: u = #{v}{|v|}.
          3. Lấy tích vô hướng.
          ! Bước 2 hay bị quên nhất. Nếu không chia cho |v| thì kết quả sai.`],
        ['3. Ý nghĩa của gradient', `- f **tăng nhanh nhất** theo hướng ∇f, với tốc độ |∇f|.
          - f **giảm nhanh nhất** theo hướng −∇f.
          - ∇f **vuông góc** với đường mức (hoặc mặt mức) đi qua điểm đó.`],
        ['4. Tiếp diện và pháp tuyến của mặt F(x, y, z) = k', `Tại M(x_0, y_0, z_0), véc tơ pháp tuyến là ∇F(M).
          = F_x(M)(x − x_0) + F_y(M)(y − y_0) + F_z(M)(z − z_0) = 0
          Pháp tuyến là đường thẳng qua M nhận ∇F(M) làm véc tơ chỉ phương.`]
      ],
      examples: [
        ['Ví dụ 1: Đạo hàm theo hướng', 'Cho f(x, y) = x^2y. Tính đạo hàm tại (1; 2) theo hướng v = (3; 4) và tốc độ tăng lớn nhất.', [
          '∇f = (2xy, x^2), tại (1; 2) là (4; 1).',
          '|v| = 5 nên u = (0,6; 0,8).',
          'D_u f = 4·0,6 + 1·0,8 = **3,2**.',
          'Tốc độ tăng lớn nhất: |∇f| = √{17} ≈ **4,123**, theo hướng (4; 1).'
        ]],
        ['Ví dụ 2: Tiếp diện', 'Viết tiếp diện của mặt cầu x^2 + y^2 + z^2 = 14 tại (1; 2; 3).', [
          '∇F = (2x, 2y, 2z) = (2; 4; 6).',
          '2(x − 1) + 4(y − 2) + 6(z − 3) = 0.',
          'Rút gọn: **x + 2y + 3z = 14**.'
        ]],
        ['Ví dụ 3: Tính gần đúng', 'Tính gần đúng √{3,02^2 + 3,99^2}.', [
          'f = √{x^2 + y^2}, (a, b) = (3; 4), f = 5, f_x = #{3}{5}, f_y = #{4}{5}.',
          '∆x = 0,02; ∆y = −0,01.',
          'Kết quả ≈ 5 + 0,012 − 0,008 = **5,004**.'
        ]]
      ],
      mistakes: [
        'Không đưa véc tơ chỉ hướng về độ dài 1.',
        'Nhầm gradient (véc tơ) với đạo hàm theo hướng (một số).',
        'Với mặt z = f(x, y), quên chuyển về F = f(x, y) − z = 0 trước khi lấy gradient.'
      ],
      check: ['Tại một điểm ∇f = (3; −4). Đạo hàm theo hướng lớn nhất tại đó bằng bao nhiêu?', ['5', '7', '−1', '25'],
        'Giá trị lớn nhất bằng độ dài của gradient.', '|∇f| = √(9 + 16) = 5.'],
      figure: {
        caption: 'Các mũi tên gradient của f = x² + y² luôn vuông góc với đường mức và chỉ hướng tăng.',
        plot: { x: [-4, 4], y: [-2, 2], equal: true, params: [0.7, 1.2, 1.7].map((r) => ({ p: (t) => [r * cos(t), r * sin(t)], from: 0, to: TURN, c: 'b' })),
          arrows: [0, 1, 2, 3, 4, 5, 6, 7].map((k) => { const a = (k * PI) / 4 + 0.2; return [[1.2 * cos(a), 1.2 * sin(a)], [1.95 * cos(a), 1.95 * sin(a)], 'a']; }) }
      }
    },

    /* ============================ 4 ============================ */
    {
      title: 'Đạo hàm hàm hợp và hàm ẩn nhiều biến',
      short: 'Hàm hợp & Hàm ẩn',
      summary: 'Quy tắc dây chuyền với sơ đồ cây, đạo hàm hàm ẩn và đạo hàm dưới dấu tích phân.',
      keywords: ['hàm hợp', 'dây chuyền', 'hàm ẩn', 'sơ đồ cây', 'leibniz', 'đạo hàm dưới dấu tích phân'],
      goals: [
        'Vẽ sơ đồ cây để viết đúng quy tắc dây chuyền.',
        'Tính đạo hàm hàm ẩn bằng công thức −Fₓ/F_y.',
        'Tính đạo hàm của tích phân phụ thuộc tham số.'
      ],
      plain: `Khi f phụ thuộc x, y mà x, y lại phụ thuộc t, sự thay đổi của t truyền tới f qua **nhiều con đường**. Hãy vẽ sơ đồ cây: **nhân dọc theo mỗi nhánh, rồi cộng các nhánh**.
        Hàm ẩn cũng nhanh hơn hẳn: chỉ cần hai đạo hàm riêng và một dấu trừ.`,
      formulas: [
        'df/dt = fₓ·x′(t) + f_y·y′(t)   // Hai nhánh',
        '∂f/∂u = fₓ·xᵤ + f_y·yᵤ         // x, y theo u, v',
        'dy/dx = −Fₓ/F_y                // F(x,y) = 0',
        '∂z/∂x = −Fₓ/F_z                // F(x,y,z) = 0',
        'd/dx ∫ₐᵇ f(x,t)dt = ∫ₐᵇ fₓ(x,t)dt // Leibniz'
      ],
      sections: [
        ['1. Quy tắc dây chuyền', `**Một biến cuối t:** f(x(t), y(t)):
          = #{df}{dt} = #{∂f}{∂x} · #{dx}{dt} + #{∂f}{∂y} · #{dy}{dt}
          **Hai biến cuối u, v:** f(x(u, v), y(u, v)):
          = #{∂f}{∂u} = #{∂f}{∂x} · #{∂x}{∂u} + #{∂f}{∂y} · #{∂y}{∂u}
          1. Vẽ cây: f ở gốc, các biến trung gian ở giữa, biến cuối ở lá.
          2. Đi từ f xuống biến cần tính theo **mọi** con đường.
          3. Nhân các đạo hàm trên mỗi đường rồi cộng lại.`],
        ['2. Hàm ẩn', `F(x, y) = 0 xác định y theo x, với F_y ≠ 0:
          = #{dy}{dx} = −#{F_x}{F_y}
          F(x, y, z) = 0 xác định z theo x, y, với F_z ≠ 0:
          = #{∂z}{∂x} = −#{F_x}{F_z},     #{∂z}{∂y} = −#{F_y}{F_z}
          ! Khi tính F_x, F_y, F_z, coi x, y, z là **ba biến độc lập**. Phải chuyển hết về một vế trước.`],
        ['3. Đạo hàm dưới dấu tích phân', `Nếu f và f_x liên tục, cận là hằng số:
          = #{d}{dx} ∫_{a}^{b} f(x, t) dt = ∫_{a}^{b} f_x(x, t) dt
          Cận phụ thuộc x thì cộng thêm hai số hạng ở hai đầu:
          = f(x, v(x))·v′(x) − f(x, u(x))·u′(x)`]
      ],
      examples: [
        ['Ví dụ 1: Dây chuyền', 'f = x^2y với x = cos t, y = e^t. Tính #{df}{dt} tại t = 0.', [
          'f_x = 2xy, f_y = x^2; x′ = −sin t, y′ = e^t.',
          'Tại t = 0: x = 1, y = 1, x′ = 0, y′ = 1.',
          '#{df}{dt} = 2·0 + 1·1 = **1**.'
        ]],
        ['Ví dụ 2: Hàm ẩn', 'Cho x^3 + y^3 = 6xy. Tính y′ tại (3; 3).', [
          'F = x^3 + y^3 − 6xy; F_x = 3x^2 − 6y, F_y = 3y^2 − 6x.',
          'Tại (3; 3): F_x = 9, F_y = 9.',
          'y′ = **−1**.'
        ]],
        ['Ví dụ 3: Hàm ẩn hai biến', 'z xác định bởi x^2 + y^2 + z^2 = 9. Tính z_x tại (1; 2; 2).', [
          'F = x^2 + y^2 + z^2 − 9; F_x = 2x, F_z = 2z.',
          'z_x = −#{x}{z} = **−0,5**.'
        ]]
      ],
      mistakes: [
        'Bỏ sót một nhánh của sơ đồ cây.',
        'Quên dấu trừ trong công thức hàm ẩn.',
        'Đảo tử và mẫu: dy/dx = −Fₓ/F_y, không phải −F_y/Fₓ.'
      ],
      check: ['Cho xy + y² = 6. Tính dy/dx tại (1; 2).', ['−2/5', '2/5', '−5/2', '−1/2'],
        'F = xy + y² − 6, Fₓ = y, F_y = x + 2y.', 'Tại (1; 2): Fₓ = 2, F_y = 5 nên dy/dx = −2/5.'],
      figure: {
        caption: 'Sơ đồ cây của f(x(t), y(t)): nhân dọc mỗi nhánh, cộng hai nhánh.',
        plot: { x: [0, 10], y: [0, 6], axes: false, segs: [[[5, 5.2], [2.5, 3], 'a'], [[5, 5.2], [7.5, 3], 'b'], [[2.5, 2.5], [2.5, 0.8], 'a'], [[7.5, 2.5], [7.5, 0.8], 'b']],
          points: [[5, 5.2], [2.5, 2.75], [7.5, 2.75], [2.5, 0.6], [7.5, 0.6]], texts: [[5.2, 5.35, 'f'], [2.7, 2.65, 'x'], [7.7, 2.65, 'y'], [2.7, 0.4, 't'], [7.7, 0.4, 't'], [2.75, 4.25, '∂f/∂x'], [6.5, 4.25, '∂f/∂y'], [1.55, 1.6, 'x′(t)'], [7.65, 1.6, 'y′(t)']] }
      }
    },

    /* ============================ 5 ============================ */
    {
      title: 'Cực trị của hàm hai biến',
      short: 'Cực trị hai biến',
      summary: 'Điểm dừng, tiêu chuẩn đạo hàm cấp hai phân biệt cực đại, cực tiểu, điểm yên ngựa; GTLN, GTNN trên miền đóng.',
      keywords: ['cực trị', 'điểm dừng', 'yên ngựa', 'cực đại', 'cực tiểu', 'giá trị lớn nhất', 'miền đóng'],
      goals: [
        'Tìm điểm dừng bằng hệ hai phương trình.',
        'Phân loại điểm dừng bằng D = AC − B².',
        'Tìm GTLN, GTNN trên miền đóng và bị chặn.'
      ],
      plain: `Đỉnh đồi và đáy thung lũng đều **bằng phẳng theo mọi hướng**, nên cả hai đạo hàm riêng bằng 0. Nhưng còn loại thứ ba: **yên ngựa**, đi dọc thì là đáy mà đi ngang thì là đỉnh.
        Đại lượng D = AC − B^2 giúp phân biệt ba loại này.`,
      formulas: [
        'fₓ = 0 và f_y = 0           // Điểm dừng',
        'A = fₓₓ, B = fₓᵧ, C = f_yy  // Tại điểm dừng',
        'D = A·C − B²                // Biệt thức',
        'D > 0, A > 0: cực tiểu ; A < 0: cực đại',
        'D < 0: yên ngựa ; D = 0: chưa kết luận'
      ],
      sections: [
        ['1. Tìm và phân loại cực trị', `1. Giải hệ f_x = 0, f_y = 0 để tìm **điểm dừng**.
          2. Tính A = f_{xx}, B = f_{xy}, C = f_{yy} tại từng điểm.
          3. Tính D = AC − B^2 rồi tra bảng.
          | D | A | Kết luận
          | D > 0 | A > 0 | Cực tiểu
          | D > 0 | A < 0 | Cực đại
          | D < 0 | bất kỳ | Điểm yên ngựa, không phải cực trị
          | D = 0 | bất kỳ | Chưa kết luận, phải xét riêng
          > D chính là định thức của ma trận Hessian. D > 0 và A > 0 nghĩa là ma trận xác định dương (Bài 10 Đại số tuyến tính).`],
        ['2. Khi D = 0', `Xét dấu của f(x, y) − f(a, b) ở gần điểm đó. Nếu tìm được hai đường mà hiệu này trái dấu thì không phải cực trị. Ví dụ f = x^3 + y^3 tại (0; 0): dọc Ox, f dương khi x > 0 và âm khi x < 0.`],
        ['3. GTLN, GTNN trên miền đóng, bị chặn', `1. Tìm điểm dừng **bên trong** miền, tính f tại đó.
          2. Trên **biên**, thay phương trình biên vào f để còn một biến rồi tìm GTLN, GTNN.
          3. Tính f tại các **đỉnh** (góc) của biên.
          4. So sánh tất cả. Không cần dùng D.`]
      ],
      examples: [
        ['Ví dụ 1: Phân loại', 'Tìm cực trị của f = x^3 + y^3 − 3xy.', [
          'f_x = 3x^2 − 3y = 0, f_y = 3y^2 − 3x = 0. Suy ra y = x^2 và x = y^2, nghiệm (0; 0), (1; 1).',
          'A = 6x, B = −3, C = 6y.',
          'Tại (0; 0): D = 0 − 9 < 0: **yên ngựa**.',
          'Tại (1; 1): D = 36 − 9 = 27 > 0, A = 6 > 0: **cực tiểu**, f = **−1**.'
        ]],
        ['Ví dụ 2: Miền đóng', 'Tìm GTLN, GTNN của f = x^2 + y^2 − 2x trên hình vuông 0 ≤ x ≤ 3, 0 ≤ y ≤ 3.', [
          'Viết f = (x − 1)^2 + y^2 − 1: bình phương khoảng cách tới (1; 0) trừ 1.',
          'Điểm gần nhất trong miền là chính (1; 0) (trên biên y = 0): f = **−1** là GTNN.',
          'Điểm xa nhất là đỉnh (3; 3): f = 9 + 9 − 6 = **12** là GTLN.'
        ]]
      ],
      mistakes: [
        'Kết luận mọi điểm dừng đều là cực trị.',
        'Quên xét biên và các đỉnh của miền.',
        'Giải hệ thiếu nghiệm vì chia hai vế cho biểu thức có thể bằng 0.'
      ],
      check: ['Tại điểm dừng có A = 2, B = 3, C = 4. Đó là điểm gì?', ['Yên ngựa', 'Cực tiểu', 'Cực đại', 'Chưa kết luận được'],
        'Tính D = AC − B².', 'D = 8 − 9 = −1 < 0 nên là điểm yên ngựa.'],
      figure: {
        caption: 'Mặt yên ngựa z = x² − y²: tâm là đáy theo một hướng nhưng là đỉnh theo hướng kia. Kéo ngang để xoay.',
        surface: { x: [-1, 1], y: [-1, 1], n: 20, f: (x, y) => x * x - y * y, lines: [{ p: (t) => [t, 0, t * t], from: -1, to: 1 }, { p: (t) => [0, t, -t * t], from: -1, to: 1, c: 'c' }], points: [[0, 0, 0, 'yên ngựa']] }
      }
    },

    /* ============================ 6 ============================ */
    {
      title: 'Cực trị có điều kiện: nhân tử Lagrange',
      short: 'Nhân tử Lagrange',
      summary: 'Tìm giá trị lớn nhất, nhỏ nhất khi các biến phải thỏa một hoặc hai điều kiện.',
      keywords: ['lagrange', 'cực trị có điều kiện', 'ràng buộc', 'nhân tử', 'tối ưu'],
      goals: [
        'Lập hệ phương trình Lagrange cho một ràng buộc.',
        'Giải hệ và so sánh các giá trị tìm được.',
        'Mở rộng cho hai ràng buộc.',
        'Dùng cho bài toán thực tế như tiết kiệm vật liệu.'
      ],
      plain: `Bạn đi trên một **con đường mòn** (điều kiện g = k) quanh sườn đồi (hàm f). Điểm cao nhất của con đường không nhất thiết là đỉnh đồi.
        Tại điểm cao nhất đó, con đường **chạy song song với đường mức**. Vì vậy hai gradient cùng phương: ∇f = λ∇g.`,
      formulas: [
        '∇f = λ·∇g                   // Hai gradient cùng phương',
        'g(x, y, z) = k              // Điều kiện',
        'fₓ=λgₓ, f_y=λg_y, f_z=λg_z  // Viết từng thành phần',
        '∇f = λ·∇g + µ·∇h            // Hai điều kiện',
        'So sánh f tại mọi nghiệm    // Chọn GTLN, GTNN'
      ],
      sections: [
        ['1. Phương pháp', `Tìm GTLN, GTNN của f(x, y, z) với điều kiện g(x, y, z) = k (∇g ≠ 0 trên tập điều kiện):
          1. Lập hệ: f_x = λg_x, f_y = λg_y, f_z = λg_z và g = k.
          2. Giải hệ tìm x, y, z. Không bắt buộc tìm λ.
          3. Tính f tại **mọi** nghiệm. Lớn nhất là GTLN, nhỏ nhất là GTNN (khi chúng tồn tại).
          > Mẹo giải: nhân mỗi phương trình với biến tương ứng rồi so sánh, hoặc chia hai phương trình để khử λ. Nhớ xét riêng trường hợp chia cho 0.`],
        ['2. Khi miền là bất đẳng thức', `Với miền g ≤ k:
          1. Bên trong: tìm điểm dừng thông thường (∇f = 0).
          2. Trên biên g = k: dùng Lagrange.
          3. So sánh tất cả các giá trị.`],
        ['3. Hai điều kiện', `Với g = k và h = c:
          = ∇f = λ∇g + µ∇h
          Hệ có 5 phương trình, 5 ẩn x, y, z, λ, µ.`]
      ],
      examples: [
        ['Ví dụ 1: Một điều kiện', 'Tìm GTLN, GTNN của f = 3x + 4y trên đường tròn x^2 + y^2 = 25.', [
          'Hệ: 3 = 2λx, 4 = 2λy, x^2 + y^2 = 25.',
          'Suy ra x = #{3}{2λ}, y = #{4}{2λ}; thay vào: #{25}{4λ^2} = 25, λ = ±#{1}{2}.',
          'Nghiệm (3; 4) và (−3; −4).',
          'f = **25** (lớn nhất) và **−25** (nhỏ nhất).'
        ]],
        ['Ví dụ 2: Tiết kiệm vật liệu', 'Hộp không nắp, thể tích 32 dm³. Tìm kích thước để diện tích vật liệu nhỏ nhất.', [
          'Diện tích f = xy + 2xz + 2yz, điều kiện xyz = 32.',
          'Hệ: y + 2z = λyz; x + 2z = λxz; 2x + 2y = λxy.',
          'Nhân lần lượt với x, y, z: ba vế phải bằng nhau, suy ra x = y = 2z.',
          '4z^3 = 32, z = 2: hộp **4 × 4 × 2** dm, diện tích 48 dm².'
        ]]
      ],
      mistakes: [
        'Quên phương trình điều kiện g = k khi giải hệ.',
        'Chia hai vế cho biến mà không xét trường hợp biến bằng 0.',
        'Chỉ tính f tại một nghiệm rồi kết luận.'
      ],
      check: ['Tìm GTLN của f = xy với x + y = 10, x, y > 0.', ['25', '10', '100', '20'],
        'Hệ: y = λ, x = λ.', 'x = y = 5 nên f = 25.'],
      figure: {
        caption: 'Đường thẳng mức 3x + 4y = 25 vừa chạm đường tròn tại (3; 4): đó là chỗ f lớn nhất.',
        plot: { x: [-13, 13], y: [-6, 6.6], equal: true, params: [{ p: (t) => [5 * cos(t), 5 * sin(t)], from: 0, to: TURN }], curves: [{ f: (x) => (25 - 3 * x) / 4, c: 'b' }, { f: (x) => (10 - 3 * x) / 4, c: 'ink', dash: true }, { f: (x) => (-5 - 3 * x) / 4, c: 'ink', dash: true }],
          points: [[3, 4, '(3; 4)']], arrows: [[[3, 4], [4.5, 6], 'c']], texts: [[4.7, 6, '∇f']] }
      }
    },

    /* ============================ 7 ============================ */
    {
      title: 'Tích phân kép',
      short: 'Tích phân kép',
      summary: 'Tích phân lặp, tích phân kép trên miền tổng quát, cách xác định cận và đổi thứ tự lấy tích phân.',
      keywords: ['tích phân kép', 'tích phân bội hai', 'tích phân lặp', 'fubini', 'đổi thứ tự', 'thể tích'],
      goals: [
        'Tính tích phân lặp từ trong ra ngoài.',
        'Vẽ miền và xác định cận đúng.',
        'Đổi thứ tự lấy tích phân khi cần.'
      ],
      plain: `Tích phân thường cho **diện tích** dưới đường cong. Tích phân kép cho **thể tích** dưới một mặt cong.
        Phần khó không nằm ở tính toán mà ở **tìm cận**. Bí quyết: **luôn vẽ miền ra giấy trước**.`,
      formulas: [
        '∬_D f dA                      // Thể tích dưới z = f',
        '∫ₐᵇ ∫_{g₁(x)}^{g₂(x)} f dy dx // Dưới → trên',
        '∫_c^d ∫_{h₁(y)}^{h₂(y)} f dx dy // Trái → phải',
        'S(D) = ∬_D 1 dA               // Diện tích miền',
        'Cận ngoài luôn là HẰNG SỐ'
      ],
      sections: [
        ['1. Tích phân lặp', `Tính **từ trong ra ngoài**. Khi tính theo y thì coi x là hằng số.
          Trên hình chữ nhật a ≤ x ≤ b, c ≤ y ≤ d, thứ tự nào cũng cho cùng kết quả (định lý Fubini). Nếu f = g(x)h(y) thì tách được thành tích của hai tích phân.`],
        ['2. Miền tổng quát', `| Kiểu miền | Mô tả | Tích phân
          | Kiểu I (dưới – trên) | a ≤ x ≤ b, g_1(x) ≤ y ≤ g_2(x) | ∫_{a}^{b}∫_{g_1}^{g_2} f dy dx
          | Kiểu II (trái – phải) | c ≤ y ≤ d, h_1(y) ≤ x ≤ h_2(y) | ∫_{c}^{d}∫_{h_1}^{h_2} f dx dy
          Cách tìm cận kiểu I:
          1. Vẽ miền, tìm giao điểm.
          2. Kẻ một **mũi tên thẳng đứng** đi lên: vào miền ở đường nào thì đó là cận dưới, ra ở đường nào thì là cận trên.
          3. Cho mũi tên quét từ trái sang phải để có cận của x.`],
        ['3. Đổi thứ tự', `Dùng khi tích phân trong không tính được, ví dụ ∫ e^{x^2} dx.
          1. Từ cận đã cho, viết các bất đẳng thức và **vẽ miền**.
          2. Mô tả lại miền theo kiểu còn lại.
          3. Viết tích phân mới rồi tính.
          ! Không được đổi chỗ hai dấu tích phân mà giữ nguyên cận.`],
        ['4. Tính chất', `Tuyến tính như tích phân thường; tách miền D = D_1 ∪ D_2 thì cộng hai tích phân; ∬_{D}^{} dA là diện tích của D. Miền đối xứng qua Oy và f lẻ theo x thì tích phân bằng 0.`]
      ],
      examples: [
        ['Ví dụ 1: Miền giữa hai đường', 'Tính ∬_{D}^{} xy dA, D giới hạn bởi y = x^2 và y = x.', [
          'Giao điểm x = 0, x = 1; trên đoạn này x^2 ≤ y ≤ x.',
          'Tích phân trong: x · #{x^2 − x^4}{2}.',
          '∫_{0}^{1} #{x^3 − x^5}{2} dx = #{1}{2}(#{1}{4} − #{1}{6}).',
          'Kết quả #{1}{24} ≈ **0,0417**.'
        ]],
        ['Ví dụ 2: Đổi thứ tự', 'Tính ∫_{0}^{1}∫_{y}^{1} e^{x^2} dx dy.', [
          'Không tìm được nguyên hàm của e^{x^2} nên phải đổi thứ tự.',
          'Miền: 0 ≤ y ≤ 1, y ≤ x ≤ 1, là tam giác. Viết lại: 0 ≤ x ≤ 1, 0 ≤ y ≤ x.',
          '∫_{0}^{1}∫_{0}^{x} e^{x^2} dy dx = ∫_{0}^{1} x e^{x^2} dx.',
          'Kết quả #{e − 1}{2} ≈ **0,859**.'
        ]]
      ],
      mistakes: [
        'Để cận ngoài còn chứa biến.',
        'Đổi thứ tự nhưng giữ nguyên cận cũ.',
        'Không vẽ miền nên lấy nhầm cận trên và cận dưới.'
      ],
      check: ['Miền D: 0 ≤ x ≤ 2, 0 ≤ y ≤ x. Viết theo kiểu “trái – phải” thì thế nào?', ['0 ≤ y ≤ 2, y ≤ x ≤ 2', '0 ≤ y ≤ 2, 0 ≤ x ≤ y', '0 ≤ y ≤ x, 0 ≤ x ≤ 2', '0 ≤ y ≤ 2, 0 ≤ x ≤ 2'],
        'Vẽ tam giác có đỉnh (0;0), (2;0), (2;2) rồi kẻ mũi tên nằm ngang.', 'Mũi tên ngang vào tại x = y, ra tại x = 2; y chạy từ 0 đến 2.'],
      figure: {
        caption: 'Miền giữa y = x² và y = x. Mũi tên đứng vào ở y = x², ra ở y = x: đó là hai cận của y.',
        plot: { x: [-0.25, 1.35], y: [-0.08, 1.15], areas: [{ f: (x) => x, g: (x) => x * x, from: 0, to: 1 }], curves: [{ f: (x) => x, c: 'b', from: 0, to: 1.1 }, { f: (x) => x * x, from: 0, to: 1.05 }], arrows: [[[0.6, 0.12], [0.6, 0.85], 'c']], texts: [[0.36, 0.46, 'y = x'], [0.75, 0.45, 'y = x²'], [0.97, -0.075, '1']] }
      }
    },

    /* ============================ 8 ============================ */
    {
      title: 'Đổi biến, tọa độ cực và ứng dụng tích phân kép',
      short: 'Tọa độ cực & Jacobian',
      summary: 'Tích phân kép trong tọa độ cực, đổi biến bằng định thức Jacobian, khối lượng, trọng tâm và diện tích mặt cong.',
      keywords: ['tọa độ cực', 'jacobian', 'đổi biến', 'khối lượng', 'trọng tâm', 'mô men quán tính', 'diện tích mặt cong'],
      goals: [
        'Nhận ra khi nào nên dùng tọa độ cực.',
        'Nhớ nhân thêm r và tìm đúng cận.',
        'Tính Jacobian cho phép đổi biến tổng quát.',
        'Tính khối lượng, trọng tâm, diện tích mặt cong.'
      ],
      plain: `Miền là **hình tròn, quạt tròn, vành khăn** hoặc biểu thức có x^2 + y^2 thì dùng tọa độ cực, cận sẽ thành các con số đơn giản.
        Vì sao phải nhân thêm **r**? Các ô nhỏ ở xa tâm to hơn ô ở gần tâm, và diện tích mỗi ô là r dr dφ.`,
      formulas: [
        'dA = r dr dφ                 // Đừng quên r',
        'x² + y² = r²                 // Thay vào biểu thức',
        'J = xᵤ·yᵥ − xᵥ·yᵤ            // Jacobian',
        'dx dy = |J| du dv            // Đổi biến tổng quát',
        'S = ∬ √(1 + fₓ² + f_y²) dA   // Diện tích mặt z = f'
      ],
      sections: [
        ['1. Tọa độ cực', `= ∬_{D}^{} f(x, y) dA = ∫_{α}^{β} ∫_{r_1(φ)}^{r_2(φ)} f(r cos φ, r sin φ) · r dr dφ
          1. Vẽ miền; tìm khoảng góc φ quét qua miền.
          2. Kẻ tia từ gốc O: vào miền ở r_1, ra ở r_2.
          3. Thay x, y và **nhân thêm r**.`],
        ['2. Đổi biến tổng quát', `Với x = x(u, v), y = y(u, v):
          = J = @d{x_u, x_v; y_u, y_v},     ∬_{D}^{} f dx dy = ∬_{D′}^{} f(x(u,v), y(u,v)) |J| du dv
          Chọn u, v sao cho **biên của miền trở thành đường thẳng** u = hằng số, v = hằng số.
          > Nếu dễ tính ngược u, v theo x, y thì tính định thức ngược rồi lấy nghịch đảo: J = 1 / J^{−1}.`],
        ['3. Ứng dụng', `Bản phẳng có mật độ ρ(x, y):
          | Đại lượng | Công thức
          | Khối lượng | m = ∬_{D}^{} ρ dA
          | Trọng tâm | x̄ = #{1}{m}∬_{D}^{} xρ dA,  ȳ = #{1}{m}∬_{D}^{} yρ dA
          | Mô-men quán tính đối với O | I_0 = ∬_{D}^{} (x^2 + y^2)ρ dA
          | Diện tích mặt z = f(x, y) | S = ∬_{D}^{} √{1 + f_x^2 + f_y^2} dA`]
      ],
      examples: [
        ['Ví dụ 1: Thể tích', 'Tính thể tích khối nằm dưới z = 4 − x^2 − y^2 và trên mặt z = 0.', [
          'Miền là hình tròn x^2 + y^2 ≤ 4: 0 ≤ r ≤ 2, 0 ≤ φ ≤ 2π.',
          'V = ∫_{0}^{2π}∫_{0}^{2} (4 − r^2) r dr dφ = 2π[2r^2 − #{r^4}{4}] với r từ 0 đến 2.',
          'V = 2π · 4 = 8π ≈ **25,133**.'
        ]],
        ['Ví dụ 2: Đổi biến', 'Tính ∬_{D}^{} (x + y) dA, D: 0 ≤ x + y ≤ 2, 0 ≤ x − y ≤ 1.', [
          'Đặt u = x + y, v = x − y. Miền thành 0 ≤ u ≤ 2, 0 ≤ v ≤ 1.',
          'x = #{u + v}{2}, y = #{u − v}{2} nên |J| = #{1}{2}.',
          '#{1}{2}∫_{0}^{1}∫_{0}^{2} u du dv = #{1}{2} · 2 = **1**.'
        ]],
        ['Ví dụ 3: Diện tích mặt cong', 'Tính diện tích phần z = x^2 + y^2 nằm dưới z = 2.', [
          'f_x = 2x, f_y = 2y nên biểu thức dưới căn là 1 + 4r^2, với 0 ≤ r ≤ √{2}.',
          'S = 2π∫_{0}^{√{2}} r√{1 + 4r^2} dr = #{π}{6}(27 − 1).',
          'S = #{13π}{3} ≈ **13,614**.'
        ]]
      ],
      mistakes: [
        'Quên nhân r khi đổi sang tọa độ cực.',
        'Quên trị tuyệt đối của Jacobian.',
        'Lấy Jacobian ngược mà không nghịch đảo lại.'
      ],
      check: ['Tính ∬ của 1 trên hình tròn bán kính 3 bằng tọa độ cực.', ['9π', '3π', '6π', '27π'],
        '∫₀^{2π}∫₀³ r dr dφ.', '2π·9/2 = 9π, đúng bằng diện tích hình tròn.'],
      figure: {
        caption: 'Lưới tọa độ cực: ô càng xa tâm càng lớn. Diện tích một ô là r·dr·dφ.',
        plot: { x: [-4.4, 4.4], y: [-2, 2.1], equal: true, fills: [{ p: (s) => (s < 1 ? [1.5 * cos(PI / 6 + s * PI / 6), 1.5 * sin(PI / 6 + s * PI / 6)] : [2 * cos(PI / 3 - (s - 1) * PI / 6), 2 * sin(PI / 3 - (s - 1) * PI / 6)]), from: 0, to: 2 }, { p: (s) => (s < 1 ? [0.5 * cos(PI / 6 + s * PI / 6), 0.5 * sin(PI / 6 + s * PI / 6)] : [cos(PI / 3 - (s - 1) * PI / 6), sin(PI / 3 - (s - 1) * PI / 6)]), from: 0, to: 2, c: 'b' }],
          params: [0.5, 1, 1.5, 2].map((r) => ({ p: (t) => [r * cos(t), r * sin(t)], from: 0, to: TURN, c: 'ink' })), segs: Array.from({ length: 12 }, (_, k) => [[0, 0], [2 * cos(k * PI / 6), 2 * sin(k * PI / 6)], 'thin']), texts: [[1.55, 1.75, 'ô lớn'], [0.88, 0.95, 'ô nhỏ']] }
      }
    },

    /* ============================ 9 ============================ */
    {
      title: 'Tích phân bội ba',
      short: 'Tích phân bội ba',
      summary: 'Tích phân trên khối trong không gian, cách tìm cận bằng hình chiếu, thể tích, khối lượng và trọng tâm của vật thể.',
      keywords: ['tích phân bội ba', 'thể tích', 'khối lượng', 'hình chiếu', 'trọng tâm'],
      goals: [
        'Tính tích phân lặp ba lớp.',
        'Tìm cận bằng cách chiếu khối xuống một mặt phẳng.',
        'Tính thể tích, khối lượng và trọng tâm của vật thể.'
      ],
      plain: `Chia khối thành vô số **viên gạch nhỏ** dx dy dz. Nhân mỗi viên với mật độ rồi cộng lại thì được khối lượng của cả khối.
        Cách tìm cận: kẻ một mũi tên thẳng đứng xuyên qua khối (cho cận của z), rồi nhìn **bóng của khối** in xuống mặt Oxy (cho cận của x, y).`,
      formulas: [
        '∭_E f dV = ∬_D [∫_{z₁}^{z₂} f dz] dA',
        'V = ∭_E 1 dV                 // Thể tích',
        'm = ∭_E ρ dV                 // Khối lượng',
        'x̄ = (1/m)∭_E x·ρ dV          // Trọng tâm',
        'Cận trong cùng chứa được 2 biến còn lại'
      ],
      sections: [
        ['1. Trên hình hộp', `Với a ≤ x ≤ b, c ≤ y ≤ d, p ≤ z ≤ q, tính từ trong ra ngoài, thứ tự nào cũng được. Nếu f = g(x)h(y)k(z) thì tách thành tích của ba tích phân.`],
        ['2. Khối tổng quát', `= ∭_{E}^{} f dV = ∬_{D}^{} (∫_{z_1(x,y)}^{z_2(x,y)} f(x, y, z) dz) dA
          1. **Mũi tên theo Oz:** vào khối ở mặt z_1, ra ở mặt z_2.
          2. **Bóng D** của khối trên mặt Oxy: thường tìm bằng cách cho z = 0 hoặc cho z_1 = z_2.
          3. Lấy cận của x, y trên D như tích phân kép.
          Nếu chiếu xuống Oxy khó, hãy thử chiếu xuống Oyz hoặc Oxz.`],
        ['3. Ứng dụng', `- Thể tích: V = ∭_{E}^{} dV.
          - Khối lượng: m = ∭_{E}^{} ρ(x, y, z) dV.
          - Trọng tâm: x̄ = #{1}{m}∭_{E}^{} xρ dV, tương tự cho ȳ và z̄.
          - Mô-men quán tính quanh Oz: I_z = ∭_{E}^{} (x^2 + y^2)ρ dV.`]
      ],
      examples: [
        ['Ví dụ 1: Hình hộp', 'Tính ∭_{E}^{} xyz dV với 0 ≤ x ≤ 1, 0 ≤ y ≤ 2, 0 ≤ z ≤ 3.', [
          'Tách được: ∫_{0}^{1} x dx · ∫_{0}^{2} y dy · ∫_{0}^{3} z dz.',
          '= #{1}{2} · 2 · #{9}{2}.',
          'Kết quả **4,5**.'
        ]],
        ['Ví dụ 2: Tứ diện', 'Tính thể tích khối giới hạn bởi x + y + z = 1 và ba mặt tọa độ.', [
          'Mũi tên theo z: vào ở z = 0, ra ở z = 1 − x − y.',
          'Bóng D: 0 ≤ x ≤ 1, 0 ≤ y ≤ 1 − x.',
          'V = ∫_{0}^{1}∫_{0}^{1−x} (1 − x − y) dy dx = ∫_{0}^{1} #{(1 − x)^2}{2} dx.',
          'V = #{1}{6} ≈ **0,167**.'
        ]]
      ],
      mistakes: [
        'Cận ngoài cùng còn chứa biến.',
        'Tìm sai bóng của khối trên mặt phẳng tọa độ.',
        'Quên nhân mật độ khi tính khối lượng.'
      ],
      check: ['Khối E: x² + y² ≤ z ≤ 4. Bóng của E trên mặt Oxy là gì?', ['Hình tròn bán kính 2', 'Hình tròn bán kính 4', 'Hình vuông cạnh 2', 'Đường parabol'],
        'Cho mặt dưới gặp mặt trên: x² + y² = 4.', 'x² + y² ≤ 4 là hình tròn bán kính 2.'],
      figure: {
        caption: 'Tứ diện x + y + z ≤ 1. Mũi tên đứng đi từ mặt z = 0 lên mặt nghiêng z = 1 − x − y. Kéo ngang để xoay.',
        surface: { x: [0, 1], y: [0, 1], n: 12, par: (u, v) => [u, v * (1 - u), (1 - u) * (1 - v)], lines: [
          { p: (t) => [t, 0, 0], from: 0, to: 1, c: 'ink' }, { p: (t) => [0, t, 0], from: 0, to: 1, c: 'ink' }, { p: (t) => [0, 0, t], from: 0, to: 1, c: 'ink' }, { p: (t) => [t, 1 - t, 0], from: 0, to: 1, c: 'b' }],
          arrows: [[[0.25, 0.25, 0], [0.25, 0.25, 0.5], 'c']], points: [[1, 0, 0, 'x'], [0, 1, 0, 'y'], [0, 0, 1, 'z']] }
      }
    },

    /* ============================ 10 ============================ */
    {
      title: 'Tích phân bội ba trong tọa độ trụ và tọa độ cầu',
      short: 'Tọa độ trụ & Cầu',
      summary: 'Đổi tích phân bội ba sang tọa độ trụ, tọa độ cầu và đổi biến tổng quát trong không gian.',
      keywords: ['tọa độ trụ', 'tọa độ cầu', 'jacobian', 'hình cầu', 'hình nón', 'hình trụ'],
      goals: [
        'Chọn tọa độ trụ hay cầu theo hình dạng khối.',
        'Nhớ hệ số r (trụ) và ρ² sin θ (cầu).',
        'Tìm cận cho khối cầu, nón, trụ.'
      ],
      plain: `Chọn hệ tọa độ **khớp với hình dạng** thì cận sẽ gọn. Lon nước ngọt dùng **tọa độ trụ**; quả bóng hoặc cây kem ốc quế dùng **tọa độ cầu**.
        Mỗi hệ có một hệ số phải nhân thêm: trụ là r, cầu là ρ^2 sin θ.`,
      formulas: [
        'x = r cos φ, y = r sin φ, z = z // Trụ',
        'dV = r dz dr dφ                // Trụ',
        'x = ρ sinθ cosφ, y = ρ sinθ sinφ, z = ρ cosθ',
        'dV = ρ² sin θ dρ dθ dφ         // Cầu',
        'x²+y² = r² ; x²+y²+z² = ρ²     // Thay nhanh'
      ],
      sections: [
        ['1. Tọa độ trụ', `Là tọa độ cực trên mặt Oxy cộng thêm chiều cao z:
          = x = r cos φ,  y = r sin φ,  z = z,     dV = r dz dr dφ
          Dùng khi khối có trục đối xứng Oz hoặc biểu thức chứa x^2 + y^2: hình trụ, paraboloit, nón.`],
        ['2. Tọa độ cầu', `- ρ: khoảng cách tới gốc O (ρ ≥ 0).
          - θ: góc tính **từ trục Oz** xuống (0 ≤ θ ≤ π).
          - φ: góc quay quanh Oz (0 ≤ φ ≤ 2π).
          = x = ρ sin θ cos φ,  y = ρ sin θ sin φ,  z = ρ cos θ,     dV = ρ^2 sin θ dρ dθ dφ
          ! Sách khác nhau có thể đổi vai trò hai chữ θ và φ. Hãy xem góc nào đo từ trục Oz: góc đó đi với sin trong hệ số.`],
        ['3. Chọn hệ và cận thường gặp', `| Khối | Hệ | Cận
          | Hình trụ x^2 + y^2 ≤ R^2, 0 ≤ z ≤ h | Trụ | 0 ≤ r ≤ R, 0 ≤ z ≤ h
          | Trong paraboloit z = x^2 + y^2, dưới z = h | Trụ | 0 ≤ r ≤ √{h}, r^2 ≤ z ≤ h
          | Hình cầu bán kính R | Cầu | 0 ≤ ρ ≤ R, 0 ≤ θ ≤ π
          | Nửa cầu trên | Cầu | 0 ≤ ρ ≤ R, 0 ≤ θ ≤ π/2
          | Trong nón z = √{x^2 + y^2}, trong cầu bán kính R | Cầu | 0 ≤ ρ ≤ R, 0 ≤ θ ≤ π/4
          Đổi biến tổng quát: nhân với |J|, J là định thức cấp 3 của các đạo hàm riêng của x, y, z theo u, v, w.`]
      ],
      examples: [
        ['Ví dụ 1: Tọa độ trụ', 'Tính ∭_{E}^{} z dV, E nằm giữa z = x^2 + y^2 và z = 4.', [
          '0 ≤ φ ≤ 2π, 0 ≤ r ≤ 2, r^2 ≤ z ≤ 4.',
          'Lớp trong: ∫_{r^2}^{4} z dz = #{16 − r^4}{2}.',
          '2π∫_{0}^{2} #{16r − r^5}{2} dr = π(32 − #{64}{6}).',
          'Kết quả #{64π}{3} ≈ **67,021**.'
        ]],
        ['Ví dụ 2: Tọa độ cầu', 'Tính ∭_{E}^{} (x^2 + y^2 + z^2) dV, E là hình cầu bán kính 1.', [
          'Biểu thức là ρ^2, nhân hệ số ρ^2 sin θ.',
          '∫_{0}^{2π}dφ · ∫_{0}^{π} sin θ dθ · ∫_{0}^{1} ρ^4 dρ = 2π · 2 · #{1}{5}.',
          'Kết quả #{4π}{5} ≈ **2,513**.'
        ]]
      ],
      mistakes: [
        'Quên hệ số r hoặc ρ² sin θ.',
        'Cho θ (góc từ trục Oz) chạy đến 2π. Góc này chỉ từ 0 đến π.',
        'Dùng tọa độ cầu cho khối trụ, làm cận trở nên rắc rối.'
      ],
      check: ['Hệ số cần nhân khi đổi sang tọa độ cầu (θ đo từ trục Oz) là gì?', ['ρ² sin θ', 'ρ sin θ', 'ρ²', 'ρ² cos θ'],
        'Thử tính thể tích hình cầu để kiểm tra.', '∫∫∫ρ² sin θ dρ dθ dφ = 4πR³/3, đúng công thức thể tích hình cầu.'],
      figure: {
        caption: 'Khối “kem ốc quế”: trong hình cầu và phía trên mặt nón, 0 ≤ θ ≤ π/4. Kéo ngang để xoay.',
        surface: { x: [0, 2], y: [0, TURN], n: 24, equal: true, zoom: 1.1, par: (s, t) => (s < 1 ? [s * 0.7071 * cos(t), s * 0.7071 * sin(t), s * 0.7071] : [sin((2 - s) * PI / 4) * cos(t), sin((2 - s) * PI / 4) * sin(t), cos((2 - s) * PI / 4)]),
          lines: [{ p: (t) => [0.7071 * cos(t), 0.7071 * sin(t), 0.7071], from: 0, to: TURN }, { p: (t) => [0, 0, t], from: 0, to: 1.25, c: 'ink' }] }
      }
    },

    /* ============================ 11 ============================ */
    {
      title: 'Trường véc tơ và tích phân đường',
      short: 'Tích phân đường',
      summary: 'Trường véc tơ, tích phân đường theo độ dài cung và công của lực dọc theo một đường cong.',
      keywords: ['trường véc tơ', 'tích phân đường', 'công', 'tham số hóa', 'loại 1', 'loại 2'],
      goals: [
        'Hình dung trường véc tơ trong mặt phẳng và không gian.',
        'Tham số hóa đoạn thẳng, đường tròn, đồ thị.',
        'Tính tích phân đường loại 1 và loại 2.',
        'Hiểu tích phân đường loại 2 là công của lực.'
      ],
      plain: `**Trường véc tơ** gắn cho mỗi điểm một mũi tên, giống bản đồ gió hay dòng nước.
        **Tích phân đường loại 1** đo tổng dọc theo đường, ví dụ khối lượng sợi dây. **Loại 2** đo **công**: gió đẩy bạn đi hay cản bạn lại suốt quãng đường.`,
      formulas: [
        'r(t) = (x(t), y(t)), a ≤ t ≤ b  // Tham số hóa',
        '∫_C f ds = ∫ₐᵇ f(r(t))|r′(t)|dt // Loại 1',
        '∫_C F·dr = ∫ₐᵇ F(r(t))·r′(t)dt  // Loại 2',
        '∫_C P dx + Q dy                 // Cách viết khác',
        'Đổi chiều C: loại 2 đổi dấu'
      ],
      sections: [
        ['1. Tham số hóa đường', `| Đường | Tham số
          | Đoạn thẳng A → B | r(t) = A + t(B − A), 0 ≤ t ≤ 1
          | Đường tròn bán kính R, ngược chiều kim đồng hồ | (R cos t, R sin t), 0 ≤ t ≤ 2π
          | Đồ thị y = g(x) | (t, g(t)), a ≤ t ≤ b`],
        ['2. Tích phân đường loại 1', `= ∫_{C}^{} f ds = ∫_{a}^{b} f(x(t), y(t)) √{x′(t)^2 + y′(t)^2} dt
          Không phụ thuộc chiều đi. Khi f = 1 ta được **độ dài** của C; khi f là mật độ ta được **khối lượng** sợi dây.`],
        ['3. Tích phân đường loại 2: công', `Với F = (P, Q):
          = ∫_{C}^{} F · dr = ∫_{C}^{} P dx + Q dy = ∫_{a}^{b} [P x′(t) + Q y′(t)] dt
          1. Tham số hóa C **đúng chiều** đề cho.
          2. Thay x(t), y(t) vào P, Q.
          3. Tính x′(t), y′(t), nhân tương ứng rồi cộng.
          4. Lấy tích phân theo t.
          Trong không gian chỉ cần thêm số hạng R z′(t). Đường gồm nhiều đoạn thì tính từng đoạn rồi cộng.
          > F cùng hướng đi thì công dương; ngược hướng thì âm; vuông góc thì bằng 0.`]
      ],
      examples: [
        ['Ví dụ 1: Loại 1', 'Tính ∫_{C}^{} (x + y) ds, C là đoạn thẳng từ (0; 0) đến (3; 4).', [
          'r(t) = (3t, 4t), 0 ≤ t ≤ 1; |r′| = 5.',
          '∫_{0}^{1} 7t · 5 dt = #{35}{2}.',
          'Kết quả **17,5**.'
        ]],
        ['Ví dụ 2: Loại 2', 'Tính công của F = (y, x^2) dọc parabol y = x^2 từ (0; 0) đến (1; 1).', [
          'x = t, y = t^2, 0 ≤ t ≤ 1; x′ = 1, y′ = 2t.',
          'P x′ + Q y′ = t^2 + t^2 · 2t = t^2 + 2t^3.',
          '∫_{0}^{1} (t^2 + 2t^3) dt = #{1}{3} + #{1}{2}.',
          'Kết quả #{5}{6} ≈ **0,833**.'
        ]]
      ],
      mistakes: [
        'Quên nhân |r′(t)| trong tích phân loại 1.',
        'Tham số hóa ngược chiều làm tích phân loại 2 sai dấu.',
        'Thay x(t), y(t) nhưng quên đổi dx, dy thành x′dt, y′dt.'
      ],
      check: ['Nếu ∫ của F·dr dọc C từ A đến B bằng 7 thì dọc cùng đường đó từ B về A bằng bao nhiêu?', ['−7', '7', '0', '14'],
        'Loại 2 phụ thuộc chiều đi.', 'Đổi chiều thì tích phân loại 2 đổi dấu.'],
      figure: {
        caption: 'Trường F = (−y, x) xoáy quanh gốc. Đi ngược chiều kim đồng hồ thì luôn được “đẩy”, công dương.',
        plot: { x: [-3.3, 3.3], y: [-1.6, 1.6], equal: true, field: (x, y) => [-y, x], fieldN: 9, fieldScale: 0.9, params: [{ p: (t) => [1.2 * cos(t), 1.2 * sin(t)], from: 0, to: TURN }] }
      }
    },

    /* ============================ 12 ============================ */
    {
      title: 'Trường bảo toàn và công thức Green',
      short: 'Bảo toàn & Green',
      summary: 'Định lý cơ bản của tích phân đường, hàm thế, điều kiện để tích phân không phụ thuộc đường đi và công thức Green.',
      keywords: ['trường bảo toàn', 'hàm thế', 'không phụ thuộc đường đi', 'green', 'đường kín'],
      goals: [
        'Kiểm tra một trường phẳng có bảo toàn không.',
        'Tìm hàm thế và dùng nó để tính nhanh tích phân đường.',
        'Dùng công thức Green đổi tích phân đường kín thành tích phân kép.',
        'Tính diện tích bằng tích phân đường.'
      ],
      plain: `Leo núi: công thắng trọng lực chỉ phụ thuộc **độ cao đầu và cuối**, không phụ thuộc bạn đi đường nào. Trường như vậy gọi là **bảo toàn**, và “độ cao” chính là **hàm thế**.
        **Công thức Green** nối hai thế giới: tổng dọc theo **hàng rào** bằng tổng độ xoáy ở **bên trong** khu vườn.`,
      formulas: [
        '∫_C ∇f·dr = f(B) − f(A)      // Định lý cơ bản',
        '∂P/∂y = ∂Q/∂x                // Kiểm tra bảo toàn',
        '∮_C F·dr = 0                 // Bảo toàn, C kín',
        '∮_C P dx+Q dy = ∬_D (Qₓ − P_y) dA // Green',
        'S(D) = ½∮_C x dy − y dx      // Diện tích'
      ],
      sections: [
        ['1. Trường bảo toàn và hàm thế', `F là **bảo toàn** nếu F = ∇f với một hàm f nào đó, gọi là hàm thế. Khi đó:
          = ∫_{C}^{} F · dr = f(điểm cuối) − f(điểm đầu)
          Trên miền **đơn liên** (không có lỗ), F = (P, Q) bảo toàn khi và chỉ khi:
          = #{∂P}{∂y} = #{∂Q}{∂x}
          Các câu sau cùng nghĩa: F bảo toàn; tích phân không phụ thuộc đường đi; tích phân trên mọi đường kín bằng 0.`],
        ['2. Tìm hàm thế', `1. Từ f_x = P, lấy tích phân theo x: f = ∫ P dx + g(y). “Hằng số” ở đây là hàm của y.
          2. Đạo hàm theo y rồi so với Q để tìm g′(y).
          3. Lấy tích phân tìm g(y), viết ra f.`],
        ['3. Công thức Green', `C là đường **kín**, đi **ngược chiều kim đồng hồ** (miền D luôn ở bên trái), P và Q có đạo hàm riêng liên tục trên D:
          = ∮_{C}^{} P dx + Q dy = ∬_{D}^{} (#{∂Q}{∂x} − #{∂P}{∂y}) dA
          Diện tích miền D: S = #{1}{2}∮_{C}^{} x dy − y dx.
          ! Đi cùng chiều kim đồng hồ thì phải đổi dấu. Miền có chứa điểm mà P, Q không xác định thì không dùng trực tiếp được.
          > Đường chưa kín? Thêm một đoạn thẳng cho kín, dùng Green, rồi trừ đi phần vừa thêm.`]
      ],
      examples: [
        ['Ví dụ 1: Hàm thế', 'F = (2xy + 1, x^2 + 2y). Tính ∫_{C}^{} F · dr từ (0; 0) đến (1; 2).', [
          'P_y = 2x = Q_x nên F bảo toàn trên cả mặt phẳng.',
          'f = ∫ (2xy + 1) dx = x^2y + x + g(y). f_y = x^2 + g′(y) = x^2 + 2y nên g = y^2.',
          'f = x^2y + x + y^2.',
          'f(1; 2) − f(0; 0) = 2 + 1 + 4 = **7**.'
        ]],
        ['Ví dụ 2: Green', 'Tính ∮_{C}^{} (x^2 − y) dx + (3x + y^2) dy, C là đường tròn x^2 + y^2 = 4 ngược chiều kim đồng hồ.', [
          'Q_x − P_y = 3 − (−1) = 4.',
          'Tích phân = 4 × diện tích hình tròn = 4 · 4π.',
          'Kết quả 16π ≈ **50,265**.'
        ]]
      ],
      mistakes: [
        'Dùng Green cho đường chưa kín.',
        'Viết nhầm thành P_y − Qₓ.',
        'Quên rằng “hằng số” khi tích phân theo x có thể chứa y.'
      ],
      check: ['Trường nào bảo toàn trên cả mặt phẳng?', ['(y, x)', '(−y, x)', '(y, 2x)', '(xy, x)'],
        'Kiểm tra ∂P/∂y = ∂Q/∂x.', 'Với (y, x): P_y = 1 = Qₓ. Hàm thế là f = xy.'],
      figure: {
        caption: 'Green: các vòng xoáy nhỏ bên trong triệt tiêu nhau ở cạnh chung, chỉ còn lại đường biên C.',
        plot: { x: [-4, 4], y: [-1.95, 1.95], equal: true, axes: false, fills: [{ p: (t) => [2.6 * cos(t), 1.75 * sin(t)], from: 0, to: TURN }], params: [{ p: (t) => [2.6 * cos(t), 1.75 * sin(t)], from: 0, to: TURN }].concat([[-1.2, 0.5], [0, 0.5], [1.2, 0.5], [-1.2, -0.6], [0, -0.6], [1.2, -0.6]].map(([a, b]) => ({ p: (t) => [a + 0.35 * cos(t), b + 0.35 * sin(t)], from: 0.3, to: 5.9, c: 'b' }))),
          arrows: [[[2.6, -0.1], [2.58, 0.25], 'a'], [[-2.6, 0.1], [-2.58, -0.25], 'a'], [[0.1, 1.75], [-0.25, 1.74], 'a'], [[-0.1, -1.75], [0.25, -1.74], 'a']], texts: [[2.75, 0.1, 'C'], [-0.12, -0.1, 'D']] }
      }
    },

    /* ============================ 13 ============================ */
    {
      title: 'Tích phân mặt, thông lượng và công thức Gauss',
      short: 'Thông lượng & Gauss',
      summary: 'Tích phân mặt loại 1 và loại 2, ý nghĩa thông lượng, độ phân kỳ (div) và công thức Gauss – Ostrogradsky.',
      keywords: ['tích phân mặt', 'thông lượng', 'div', 'phân kỳ', 'gauss', 'ostrogradsky'],
      goals: [
        'Tính tích phân mặt loại 1.',
        'Tính thông lượng của trường véc tơ qua một mặt.',
        'Tính div F và hiểu ý nghĩa nguồn, giếng.',
        'Dùng công thức Gauss cho mặt kín.'
      ],
      plain: `**Thông lượng** là lượng nước chảy xuyên qua tấm lưới trong một đơn vị thời gian. Dòng chảy vuông góc với lưới thì qua nhiều nhất, song song thì không qua.
        **Gauss**: tổng lượng nước thoát ra khỏi một cái hộp kín bằng tổng lượng nước do các **nguồn bên trong** sinh ra.`,
      formulas: [
        '∬_S f dS = ∬_D f·√(1+z²ₓ+z²_y) dA // Loại 1',
        '∬_S F·n dS                   // Thông lượng',
        '∬_D (−P·zₓ − Q·z_y + R) dA   // z = z(x,y), hướng lên',
        'div F = Pₓ + Q_y + R_z       // Độ phân kỳ',
        '∯_S F·n dS = ∭_E div F dV    // Gauss, hướng ra'
      ],
      sections: [
        ['1. Tích phân mặt loại 1', `Mặt S: z = z(x, y), có hình chiếu D trên Oxy:
          = ∬_{S}^{} f dS = ∬_{D}^{} f(x, y, z(x, y)) √{1 + z_x^2 + z_y^2} dA
          f = 1 cho diện tích mặt; f là mật độ cho khối lượng tấm vỏ mỏng.`],
        ['2. Thông lượng (tích phân mặt loại 2)', `Với F = (P, Q, R), n là véc tơ pháp tuyến đơn vị. Mặt z = z(x, y) **hướng lên**:
          = ∬_{S}^{} F · n dS = ∬_{D}^{} (−P z_x − Q z_y + R) dA
          Hướng xuống thì đổi dấu.
          ! Phải xác định **hướng** của mặt trước khi tính. Với mặt kín, quy ước là hướng **ra ngoài**.`],
        ['3. Độ phân kỳ div', `= div F = #{∂P}{∂x} + #{∂Q}{∂y} + #{∂R}{∂z}
          - div F > 0: tại đó có **nguồn**, dòng chảy tỏa ra.
          - div F < 0: tại đó có **giếng**, dòng chảy hút vào.
          - div F là một **số**, không phải véc tơ.`],
        ['4. Công thức Gauss (Ostrogradsky)', `S là mặt **kín** bao khối E, hướng ra ngoài, F có đạo hàm riêng liên tục trong E:
          = ∬_{S}^{} F · n dS = ∭_{E}^{} div F dV
          Một tích phân trên mặt gồm nhiều mảnh trở thành **một** tích phân bội ba.
          > Mặt chưa kín? Đậy thêm một nắp, dùng Gauss, rồi trừ thông lượng qua nắp.`]
      ],
      examples: [
        ['Ví dụ 1: Thông lượng trực tiếp', 'F = (0, 0, z), S là phần mặt phẳng x + y + z = 1 trong góc phần tám thứ nhất, hướng lên. Tính thông lượng.', [
          'z = 1 − x − y, z_x = z_y = −1. Vì P = Q = 0 nên chỉ còn R = z.',
          '∫_{0}^{1}∫_{0}^{1−x} (1 − x − y) dy dx.',
          'Kết quả #{1}{6} ≈ **0,167**.'
        ]],
        ['Ví dụ 2: Gauss', 'Tính thông lượng của F = (x^3, y^3, z^3) qua mặt cầu bán kính 1, hướng ra ngoài.', [
          'div F = 3x^2 + 3y^2 + 3z^2 = 3ρ^2.',
          '∭_{E}^{} 3ρ^2 dV = 3 · 2π · 2 · #{1}{5}.',
          'Kết quả #{12π}{5} ≈ **7,540**.'
        ]]
      ],
      mistakes: [
        'Quên hướng của mặt nên sai dấu.',
        'Dùng Gauss cho mặt không kín.',
        'Dùng ρ = R hằng số bên trong khối cầu khi tính tích phân bội ba.'
      ],
      check: ['F = (2x, 3y, z). Thông lượng qua mặt kín bao khối có thể tích 5, hướng ra, bằng bao nhiêu?', ['30', '6', '5', '15'],
        'Tính div F rồi nhân với thể tích.', 'div F = 2 + 3 + 1 = 6 là hằng số nên thông lượng = 6·5 = 30.'],
      figure: {
        caption: 'Mặt cầu kín, các mũi tên pháp tuyến hướng ra ngoài. Thông lượng là tổng dòng chảy đi ra. Kéo ngang để xoay.',
        surface: { x: [0.001, PI], y: [0, TURN], n: 22, equal: true, zoom: 0.92, par: (a, t) => [sin(a) * cos(t), sin(a) * sin(t), cos(a)],
          arrows: [[0.8, 0.5], [0.8, 2.6], [0.8, 4.7], [1.6, 1.4], [1.6, 3.6], [1.6, 5.7], [0.01, 0]].map(([a, t]) => { const v = [sin(a) * cos(t), sin(a) * sin(t), cos(a)]; return [v, v.map((k) => k * 1.4), 'c']; }) }
      }
    },

    /* ============================ 14 ============================ */
    {
      title: 'Rot (curl) và công thức Stokes',
      short: 'Curl & Stokes',
      summary: 'Véc tơ xoáy curl F, công thức Stokes nối tích phân đường kín với tích phân mặt, điều kiện bảo toàn trong không gian và tổng kết các định lý.',
      keywords: ['curl', 'rot', 'stokes', 'xoáy', 'trường bảo toàn', 'hàm thế'],
      goals: [
        'Tính curl F bằng định thức.',
        'Kiểm tra trường bảo toàn trong không gian bằng curl F = 0.',
        'Dùng công thức Stokes theo cả hai chiều.',
        'Thấy mối liên hệ giữa các công thức Newton – Leibniz, Green, Stokes, Gauss.'
      ],
      plain: `Thả một **chong chóng nhỏ** vào dòng nước: nếu nó quay thì tại đó có xoáy. Véc tơ **curl** cho biết trục quay và mức quay nhanh hay chậm.
        **Stokes** là Green trong không gian: tổng dọc theo **vành** của một cái vợt bằng tổng độ xoáy đi xuyên qua **lưới** của vợt, dù lưới phồng hay phẳng.`,
      formulas: [
        'curl F = ∇ × F               // Véc tơ xoáy',
        'curl F = (R_y−Q_z, P_z−Rₓ, Qₓ−P_y)',
        'curl F = 0 ⇔ F bảo toàn      // Miền đơn liên',
        '∮_C F·dr = ∬_S curl F·n dS   // Stokes',
        'curl(∇f) = 0 ; div(curl F) = 0 // Luôn đúng'
      ],
      sections: [
        ['1. Véc tơ curl', `= curl F = ∇ × F = @d{i, j, k; ∂/∂x, ∂/∂y, ∂/∂z; P, Q, R}
          = curl F = (R_y − Q_z,  P_z − R_x,  Q_x − P_y)
          > Thành phần thứ ba Q_x − P_y chính là biểu thức trong công thức Green.
          Hai đẳng thức luôn đúng (khi đạo hàm cấp hai liên tục): curl(∇f) = 0 và div(curl F) = 0.`],
        ['2. Trường bảo toàn trong không gian', `Trên miền đơn liên, bốn điều sau tương đương:
          - F = ∇f với một hàm thế f.
          - curl F = 0.
          - Tích phân đường của F không phụ thuộc đường đi.
          - Tích phân của F trên mọi đường kín bằng 0.`],
        ['3. Công thức Stokes', `S là mặt có biên là đường kín C:
          = ∮_{C}^{} F · dr = ∬_{S}^{} curl F · n dS
          **Quy tắc bàn tay phải:** nắm bàn tay phải theo chiều của C thì ngón cái chỉ hướng của n.
          - Có thể **chọn mặt S đơn giản nhất** có cùng biên C, thường là mặt phẳng.
          - Khi curl F đơn giản: đổi tích phân đường thành tích phân mặt. Khi mặt phức tạp: đổi ngược lại.`],
        ['4. Nhìn lại toàn cảnh', `Mọi định lý lớn đều nói cùng một ý: **tổng bên trong bằng giá trị ở biên**.
          | Định lý | Bên trong | Biên
          | Newton – Leibniz | ∫_{a}^{b} f′ dx | f(b) − f(a)
          | Định lý cơ bản tích phân đường | ∫_{C}^{} ∇f · dr | f(B) − f(A)
          | Green | ∬_{D}^{} (Q_x − P_y) dA | ∮_{C}^{} P dx + Q dy
          | Stokes | ∬_{S}^{} curl F · n dS | ∮_{C}^{} F · dr
          | Gauss | ∭_{E}^{} div F dV | ∬_{S}^{} F · n dS`]
      ],
      examples: [
        ['Ví dụ 1: Tính curl', 'F = (yz, xz, xy). Trường này có bảo toàn không? Tìm hàm thế.', [
          'R_y − Q_z = x − x = 0; P_z − R_x = y − y = 0; Q_x − P_y = z − z = 0.',
          'curl F = 0 trên cả không gian nên F **bảo toàn**.',
          'Hàm thế: **f = xyz**.'
        ]],
        ['Ví dụ 2: Stokes', 'F = (−y, x, z). Tính ∮_{C}^{} F · dr, C là đường tròn x^2 + y^2 = 9, z = 2, ngược chiều kim đồng hồ nhìn từ trên xuống.', [
          'curl F = (0, 0, 2).',
          'Chọn S là hình tròn phẳng z = 2, n = (0, 0, 1): curl F · n = 2.',
          'Tích phân = 2 · 9π = 18π ≈ **56,549**.'
        ]]
      ],
      mistakes: [
        'Sai dấu ở thành phần thứ hai của curl.',
        'Chọn n không khớp với chiều của C.',
        'Nhầm curl F (véc tơ) với div F (số).'
      ],
      check: ['Với mọi hàm f có đạo hàm cấp hai liên tục, curl(∇f) bằng gì?', ['Véc tơ 0', 'Số 1', '∇f', 'div f'],
        'Các đạo hàm hỗn hợp f_xy và f_yx có bằng nhau không?', 'Các đạo hàm hỗn hợp bằng nhau nên mọi thành phần của curl(∇f) đều triệt tiêu.'],
      figure: {
        caption: 'Mặt S (lưới vợt) có biên là C (vành vợt). Dù S phồng hay phẳng, tích phân của curl F qua S vẫn như nhau. Kéo ngang để xoay.',
        surface: { x: [0, 1], y: [0, TURN], n: 22, equal: true, zoom: 1.15, par: (r, t) => [r * cos(t), r * sin(t), 0.8 * (1 - r * r)], lines: [{ p: (t) => [cos(t), sin(t), 0], from: 0, to: TURN }],
          arrows: [[[0, 0, 0.8], [0, 0, 1.4], 'c', 'n'], [[cos(5.2), sin(5.2), 0], [cos(5.45), sin(5.45), 0], 'b', 'C']] }
      }
    }
  ]);
})(window);
