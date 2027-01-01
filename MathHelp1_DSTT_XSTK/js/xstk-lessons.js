/* ==========================================================================
   MathHelp — Học liệu Xác suất thống kê, Bài 1–14.
   Thứ tự bài, ký hiệu và các ví dụ ghi "giáo án" theo 14 tệp PDF bài giảng của
   Vũ Mạnh Tới, Bộ môn Toán, Trường Đại học Thủy lợi (4–5/2024). Tình huống mở
   bài, lỗi hay gặp, câu tự kiểm tra và phần đánh dấu "bổ sung" do MathHelp biên soạn.
   ========================================================================== */
(function (global) {
  'use strict';

  const MR = global.MathRender;
  const F = MR.fracHTML;
  const EQ = MR.eqBlockHTML;
  const P = html => '<p>' + html + '</p>';
  const UL = items => '<ul class="step-list">' + items.map(item => '<li>' + item + '</li>').join('') + '</ul>';
  const TABLE = (head, rows) => '<div class="math-scroll"><table class="xs-table"><thead><tr>' +
    head.map(cell => '<th scope="col">' + cell + '</th>').join('') + '</tr></thead><tbody>' +
    rows.map(row => '<tr><th scope="row">' + row[0] + '</th>' + row.slice(1).map(cell => '<td>' + cell + '</td>').join('') + '</tr>').join('') +
    '</tbody></table></div>';
  // Viết đáp án đúng trước cho dễ soát. Vị trí hiển thị được dời ở cuối tệp.
  const options = (right, ...wrong) => [right, ...wrong].map((text, i) => ({ text, correct: i === 0 }));
  const tool = (id, preset, label) => ({ route: '#/xstk/tools/' + id, preset, label });
  const source = (n, pages) => 'Giáo án Bài ' + n + ', Trường Đại học Thủy lợi, tệp ' + n + '_' + n + '.pdf, trang ' + pages + '.';
  const zHalf = 'z<sub>α/2</sub>', tHalf = 't<sub>α/2</sub>';

  const LESSONS = [
    {
      id: 1, title: 'Xác suất của biến cố', shortTitle: 'Biến cố & Phép đếm',
      sourceNote: source(1, '5–18'),
      summary: 'Phép thử, không gian mẫu, biến cố và các phép toán. Quy tắc cộng, quy tắc nhân, hoán vị, chỉnh hợp, tổ hợp, phân hoạch. Xác suất cổ điển P(A) = |A| / |Ω|.',
      keywords: ['phép thử', 'không gian mẫu', 'biến cố', 'hoán vị', 'chỉnh hợp', 'tổ hợp', 'phân hoạch', 'de morgan', 'xúc xắc', 'phép đếm'],
      prerequisites: 'Tập hợp và giai thừa.',
      objectives: [
        'Viết được không gian mẫu và đếm số điểm mẫu của một phép thử.',
        'Chọn đúng giữa chỉnh hợp, tổ hợp và lấy có hoàn lại.',
        'Tính xác suất cổ điển theo bốn bước và biết khi nào công thức này dùng được.'
      ],
      formulas: ['P(A) = |A| / |Ω|          // các điểm mẫu đồng khả năng', 'Aₙᵏ = n! / (n − k)!        // chọn k, có thứ tự', 'Cₙᵏ = n! / (k!(n − k)!)    // chọn k, không thứ tự', 'n! / (n₁! n₂! … nᵣ!)       // phân hoạch vào r ngăn', 'P(A) = 1 − P(Aᶜ)          // dùng khi gặp “ít nhất một”'],
      sections: [
        { id: 'x1-start', title: 'I. Tình huống mở đầu', html:
          P('Bạn gieo hai con xúc xắc và thắng nếu tổng số chấm nhỏ hơn 8. Trước khi tính, hãy đoán: khả năng thắng lớn hơn hay nhỏ hơn một nửa?') +
          P('Chọn “Nhỏ hơn s” rồi kéo thanh <strong>Ngưỡng s</strong> đến 8. Đổi sang “Bằng s” và thử lại với 7. Mỗi ô là một kết quả (x; y), và cả 36 ô có khả năng như nhau.') },
        { id: 'x1-event', title: 'II. Phép thử, không gian mẫu, biến cố', html:
          P('<strong>Không gian mẫu Ω</strong> là tập mọi kết quả có thể xảy ra của phép thử. <strong>Biến cố</strong> là một tập con của Ω.') +
          UL(['<strong>A ∪ B</strong>: xảy ra A hoặc B hoặc cả hai.', '<strong>A ∩ B</strong> (viết gọn AB): xảy ra cả A và B.', '<strong>Aᶜ</strong>: không xảy ra A. Giáo án viết chữ A có gạch ngang trên đầu.', 'A và B <strong>xung khắc</strong> khi AB = ∅, tức là không thể cùng xảy ra.']) +
          EQ('(A ∪ B)ᶜ = Aᶜ ∩ Bᶜ &nbsp;&nbsp;và&nbsp;&nbsp; (A ∩ B)ᶜ = Aᶜ ∪ Bᶜ') },
        { id: 'x1-count', title: 'III. Chọn quy tắc đếm', html:
          P('Hỏi lần lượt hai câu: <strong>lấy xong có trả lại không</strong> và <strong>đổi thứ tự có thành kết quả khác không</strong>. Ví dụ với 3 quân bài lấy từ 52 quân:') +
          TABLE(['Cách lấy', 'Công thức', 'Số cách'], [['Cùng một lúc', 'C(52; 3)', '22 100'], ['Lần lượt, không hoàn lại', 'A(52; 3) = 52·51·50', '132 600'], ['Lần lượt, có hoàn lại', '52³', '140 608']]) +
          P('<strong>Phân hoạch</strong> xếp n phần tử vào r ngăn có cỡ n₁, …, nᵣ. Chia 10 cảnh sát thành các nhóm 2, 4, 2, 2 có 10!/(2!·4!·2!·2!) = 18 900 cách.') },
        { id: 'x1-classic', title: 'IV. Xác suất cổ điển', html:
          EQ('P(A) = ' + F('|A|', '|Ω|') + ', &nbsp; 0 ≤ P(A) ≤ 1') +
          P('<strong>Điều kiện:</strong> Ω hữu hạn và mọi điểm mẫu có khả năng như nhau. Tổng số chấm của hai xúc xắc không thỏa điều kiện này: tổng 7 có 6 cách, tổng 2 chỉ có 1 cách. Vì vậy phải lấy Ω là 36 cặp (x; y), không lấy 11 giá trị của tổng.') }
      ],
      examples: [
        { title: 'Ví dụ giáo án (trang 16): Bóng đỏ trong túi', statementHTML: 'Túi có 10 bóng xanh và 5 bóng đỏ. Lấy đồng thời 3 bóng. Tính xác suất có đúng 2 bóng đỏ và xác suất có ít nhất 1 bóng đỏ.',
          stepsHTML: ['Lấy đồng thời nên không có thứ tự: |Ω| = C(15; 3) = 455.', 'Đúng 2 đỏ: chọn 2 trong 5 đỏ và 1 trong 10 xanh, |A| = C(5; 2)·C(10; 1) = 10·10 = 100. P(A) = ' + F('100', '455') + ' ≈ 0,2198.', 'Ít nhất 1 đỏ: xét biến cố đối “cả 3 đều xanh”, P = 1 − ' + F('C(10; 3)', '455') + ' = 1 − ' + F('120', '455') + ' ≈ 0,7363.', '<strong>Kết luận:</strong> khoảng 22% số lần lấy có đúng 2 bóng đỏ, và gần 74% số lần có ít nhất 1 bóng đỏ.'] }
      ],
      mistakes: ['Dùng tổ hợp cho cách lấy lần lượt có hoàn lại.', 'Đếm |A| có thứ tự nhưng đếm |Ω| không thứ tự. Hai phép đếm phải cùng một quy ước.', 'Lấy 11 giá trị của tổng hai xúc xắc làm các điểm mẫu đồng khả năng.'],
      quickCheck: { questionHTML: 'Chọn 3 sinh viên trong 20 để giữ ba chức vụ khác nhau: lớp trưởng, lớp phó, bí thư. Số cách chọn là bao nhiêu?', options: options('20·19·18 = 6840', 'C(20; 3) = 1140', '20³ = 8000', '3! = 6'),
        hint: 'Đổi chỗ hai người giữa hai chức vụ có tạo ra kết quả khác không?', explanation: 'Các chức vụ khác nhau nên có thứ tự, một người không giữ hai chức vụ nên không hoàn lại. Đây là chỉnh hợp chập 3 của 20, bằng 6840.' }
    },
    {
      id: 2, title: 'Quy tắc xác suất, xác suất đầy đủ và Bayes', shortTitle: 'Có điều kiện & Bayes',
      sourceNote: source(2, '2–12') + ' Bài toán kiểm tra sản phẩm lỗi do MathHelp bổ sung.',
      summary: 'Quy tắc cộng, xác suất có điều kiện, quy tắc nhân, biến cố độc lập, công thức xác suất đầy đủ và quy tắc Bayes.',
      keywords: ['bayes', 'xác suất có điều kiện', 'xác suất toàn phần', 'xác suất đầy đủ', 'độc lập', 'xung khắc', 'quy tắc cộng', 'quy tắc nhân', 'cây xác suất', 'tỷ lệ nền'],
      prerequisites: 'Bài 1: biến cố, giao, hợp, biến cố đối.',
      objectives: [
        'Tính P(A ∪ B), P(B|A) và P(AB) từ dữ kiện của đề.',
        'Phân biệt hai biến cố độc lập với hai biến cố xung khắc.',
        'Lập cây xác suất, tính P(B) bằng công thức đầy đủ và đổi chiều điều kiện bằng Bayes.'
      ],
      formulas: ['P(A ∪ B) = P(A) + P(B) − P(AB)', 'P(B|A) = P(AB) / P(A)      // cần P(A) > 0', 'P(AB) = P(A)·P(B|A)        // độc lập: P(A)·P(B)', 'P(A) = Σ P(Bᵢ)·P(A|Bᵢ)     // {Bᵢ} là hệ đầy đủ', 'P(Bᵢ|A) = P(Bᵢ)·P(A|Bᵢ) / P(A)   // Bayes'],
      sections: [
        { id: 'x2-start', title: 'I. Máy báo lỗi có đáng tin?', html:
          P('Một lô có 10 000 sản phẩm, trong đó 1% bị lỗi. Máy kiểm tra phát hiện 99% sản phẩm lỗi, nhưng cũng báo nhầm 5% sản phẩm tốt. <strong>Máy vừa báo lỗi. Khả năng sản phẩm thật sự lỗi là bao nhiêu?</strong>') +
          P('Chọn dự đoán của bạn trên mô hình rồi mở từng nhánh để kiểm tra.') },
        { id: 'x2-rules', title: 'II. Quy tắc cộng, nhân và điều kiện', html:
          EQ('P(A ∪ B) = P(A) + P(B) − P(AB)') + EQ('P(B|A) = ' + F('P(AB)', 'P(A)') + ' với P(A) &gt; 0 &nbsp;⇒&nbsp; P(AB) = P(A)·P(B|A)') +
          P('P(B|A) thu hẹp không gian mẫu về những kết quả thuộc A. Với bảng 100 chuyến bay sau, “đến đúng giờ biết khởi hành đúng giờ” chỉ nhìn vào hàng đầu: 80/90 ≈ 0,889.') +
          TABLE(['', 'Đến đúng giờ', 'Đến trễ', 'Tổng'], [['Khởi hành đúng giờ', '80', '10', '90'], ['Khởi hành trễ', '5', '5', '10'], ['Tổng', '85', '15', '100']]) },
        { id: 'x2-indep', title: 'III. Độc lập khác xung khắc', html:
          UL(['<strong>Độc lập:</strong> P(AB) = P(A)·P(B). Biết A xảy ra không làm đổi khả năng của B.', '<strong>Xung khắc:</strong> P(AB) = 0. Biết A xảy ra thì B chắc chắn không xảy ra.']) +
          P('Nếu cả P(A) và P(B) đều dương, hai biến cố xung khắc thì không thể độc lập.') },
        { id: 'x2-bayes', title: 'IV. Xác suất đầy đủ và Bayes', html:
          P('Hệ {B₁, …, Bₙ} <strong>đầy đủ</strong> khi các biến cố đôi một xung khắc và hợp lại thành Ω. Khi đó:') +
          EQ('P(A) = P(B₁)P(A|B₁) + … + P(Bₙ)P(A|Bₙ)') + EQ('P(Bᵢ|A) = ' + F('P(Bᵢ)·P(A|Bᵢ)', 'P(A)')) +
          P('<strong>Chọn công thức:</strong> đề cho nguyên nhân và hỏi kết quả thì dùng xác suất đầy đủ. Đề cho kết quả đã xảy ra và hỏi nguyên nhân thì dùng Bayes.') }
      ],
      examples: [
        { title: 'Kiểm tra sản phẩm lỗi', statementHTML: 'Tỷ lệ lỗi 1%, P(báo lỗi | lỗi) = 0,99, P(báo lỗi | tốt) = 0,05. Tính P(lỗi | báo lỗi) và làm lại khi tỷ lệ lỗi là 10%.',
          stepsHTML: ['Trong 10 000 sản phẩm có 100 lỗi và 9900 tốt.', 'Lỗi và bị báo: 100·0,99 = <strong>99</strong>. Tốt nhưng bị báo nhầm: 9900·0,05 = <strong>495</strong>.', 'P(lỗi | báo lỗi) = ' + F('99', '99 + 495') + ' = ' + F('99', '594') + ' = ' + F('1', '6') + ' ≈ 16,67%.', 'Khi tỷ lệ lỗi là 10%: ' + F('990', '990 + 450') + ' = ' + F('990', '1440') + ' = 68,75%.', '<strong>Kết luận:</strong> P(báo lỗi | lỗi) = 99% nói về máy. P(lỗi | báo lỗi) nói về sản phẩm vừa bị báo và phụ thuộc mạnh vào tỷ lệ lỗi ban đầu.'],
          toolLink: tool('bayes', 'loi_san_pham', 'Mở trong công cụ Bayes →') },
        { title: 'Ví dụ giáo án (trang 10): Ba máy sản xuất', statementHTML: 'Ba máy B₁, B₂, B₃ sản xuất 30%, 45%, 25% sản phẩm với tỷ lệ phế phẩm 2%, 3%, 2%. Chọn một sản phẩm. Tính xác suất nó là phế phẩm. Nếu nó là phế phẩm, xác suất do máy B₃ làm ra là bao nhiêu?',
          stepsHTML: ['Gọi A là “sản phẩm là phế phẩm”. {B₁, B₂, B₃} là hệ đầy đủ vì 30% + 45% + 25% = 100%.', 'P(A) = 0,3·0,02 + 0,45·0,03 + 0,25·0,02 = 0,006 + 0,0135 + 0,005 = <strong>0,0245</strong>.', 'P(B₃|A) = ' + F('0,005', '0,0245') + ' = ' + F('10', '49') + ' ≈ 0,2041.', '<strong>Kết luận:</strong> 2,45% sản phẩm là phế phẩm, và khoảng 20,4% số phế phẩm đến từ máy B₃.'] }
      ],
      mistakes: ['Đánh đồng P(báo lỗi | lỗi) với P(lỗi | báo lỗi).', 'Cộng P(A) + P(B) mà quên trừ P(AB) khi hai biến cố có thể cùng xảy ra.', 'Kết luận hai biến cố độc lập chỉ vì chúng xung khắc.'],
      quickCheck: { questionHTML: 'P(A) = 0,5, P(B) = 0,4 và P(AB) = 0,2. Nhận xét nào đúng?', options: options('A và B độc lập', 'A và B xung khắc', 'P(A ∪ B) = 0,9', 'P(B|A) = 0,2'),
        hint: 'So sánh P(AB) với P(A)·P(B).', explanation: 'P(A)·P(B) = 0,5·0,4 = 0,2 = P(AB) nên A, B độc lập. P(A ∪ B) = 0,7 và P(B|A) = 0,4.' },
      relatedTools: [tool('bayes', '', 'Cây xác suất & Bayes')]
    },
    {
      id: 3, title: 'Biến ngẫu nhiên một chiều', shortTitle: 'Biến ngẫu nhiên',
      sourceNote: source(3, '2–11'),
      summary: 'Biến ngẫu nhiên rời rạc và liên tục, hàm xác suất, hàm mật độ, hàm phân phối tích lũy F(x) và cách tính xác suất theo khoảng.',
      keywords: ['biến ngẫu nhiên', 'hàm xác suất', 'hàm mật độ', 'phân phối tích lũy', 'rời rạc', 'liên tục', 'bảng phân phối'],
      prerequisites: 'Bài 1 và tích phân xác định.',
      objectives: [
        'Phân biệt biến ngẫu nhiên rời rạc và liên tục.',
        'Kiểm tra một hàm có phải hàm xác suất hoặc hàm mật độ, và tìm hằng số k.',
        'Lập F(x) và dùng F(x) để tính xác suất.'
      ],
      formulas: ['Rời rạc:  f(x) ≥ 0,  Σ f(x) = 1', 'Liên tục: f(x) ≥ 0,  ∫ f(x)dx = 1', 'F(x) = P(X ≤ x)', 'P(a < X ≤ b) = F(b) − F(a)', 'Liên tục: P(X = x₀) = 0,  f(x) = F′(x)'],
      sections: [
        { id: 'x3-start', title: 'I. Máy chạy bao lâu một năm?', html:
          P('Một gia đình chạy máy hút bụi X trăm giờ mỗi năm. X có thể là 0,73 hay 1,2045, nên không liệt kê hết được. Kéo mốc x trên mô hình: phần tô là P(X ≤ x). Hãy đoán xem mốc nào chia diện tích thành hai nửa bằng nhau.') },
        { id: 'x3-discrete', title: 'II. Biến rời rạc', html:
          P('Tập giá trị đếm được. Hàm xác suất f(x) = P(X = x) không âm và có tổng bằng 1. Xác suất của một khoảng là <strong>tổng</strong> các f(x) trong khoảng đó.') +
          P('Ví dụ f(−1) = 0,2; f(0) = 0,1; f(2) = 0,4; f(4) = 0,3. Khi đó F(2) = 0,2 + 0,1 + 0,4 = 0,7. F là hàm bậc thang, và độ cao mỗi bậc chính là P(X = x).') },
        { id: 'x3-cont', title: 'III. Biến liên tục', html:
          P('Tập giá trị không đếm được. Xác suất là <strong>diện tích</strong> dưới đường mật độ:') + EQ('P(a ≤ X ≤ b) = ∫<sub>a</sub><sup>b</sup> f(x)dx') +
          P('Tại một điểm, diện tích bằng 0 nên P(X = x₀) = 0. Vì vậy dấu &lt; và ≤ cho cùng kết quả. Điều này <strong>không đúng</strong> với biến rời rạc. Giá trị f(x) cũng không phải xác suất và có thể lớn hơn 1.') },
        { id: 'x3-cdf', title: 'IV. Hàm phân phối tích lũy', html:
          EQ('F(x) = P(X ≤ x), &nbsp; 0 ≤ F(x) ≤ 1, &nbsp; F không giảm') + P('Có F(x) của biến liên tục thì lấy đạo hàm để được mật độ. Với F(x) = 1 − e<sup>−8x</sup> khi x &gt; 0, ta có f(x) = 8e<sup>−8x</sup> khi x &gt; 0.') }
      ],
      examples: [
        { title: 'Ví dụ giáo án (trang 4): Số bóng xanh lấy được', statementHTML: 'Hộp có 5 bóng xanh và 3 bóng đỏ. Lấy cùng lúc 3 bóng, X là số bóng xanh. Lập bảng phân phối của X và tính P(X ≥ 1).',
          stepsHTML: ['X nhận 0, 1, 2, 3 và P(X = x) = C(5; x)·C(3; 3 − x)/C(8; 3), với C(8; 3) = 56.', TABLE(['x', '0', '1', '2', '3'], [['f(x)', '1/56', '15/56', '30/56', '10/56']]), 'Kiểm tra: 1 + 15 + 30 + 10 = 56 nên tổng xác suất bằng 1.', 'P(X ≥ 1) = 1 − P(X = 0) = 1 − ' + F('1', '56') + ' = ' + F('55', '56') + ' ≈ 0,9821.', '<strong>Kết luận:</strong> gần như chắc chắn lấy được ít nhất một bóng xanh.'] },
        { title: 'Ví dụ giáo án (trang 7): Tìm k của hàm mật độ', statementHTML: 'f(x) = k(2 − x)² với 0 &lt; x &lt; 2 và bằng 0 ở ngoài. Tìm k và tính P(1 &lt; X &lt; 2).',
          stepsHTML: ['∫₀² k(2 − x)²dx = k·' + F('8', '3') + ' = 1, suy ra k = ' + F('3', '8') + '.', 'P(1 &lt; X &lt; 2) = ' + F('3', '8') + '·∫₁² (2 − x)²dx = ' + F('3', '8') + '·' + F('1', '3') + ' = ' + F('1', '8') + ' = 0,125.', '<strong>Kết luận:</strong> X hiếm khi vượt 1, chỉ khoảng 12,5% số lần.'] }
      ],
      mistakes: ['Đọc f(x) của biến liên tục như một xác suất.', 'Bỏ qua dấu bằng với biến rời rạc: P(X < 2) khác P(X ≤ 2) khi P(X = 2) > 0.', 'Quên kiểm tra điều kiện f(x) ≥ 0 sau khi tìm k.'],
      quickCheck: { questionHTML: 'X rời rạc có F(1) = 0,3 và F(2) = 0,75, và X chỉ nhận giá trị nguyên. P(X = 2) bằng bao nhiêu?', options: options('0,45', '0,75', '0', '1,05'),
        hint: 'Độ cao của bậc thang tại 2 là bao nhiêu?', explanation: 'P(X = 2) = F(2) − F(1) = 0,75 − 0,3 = 0,45. Xác suất tại một điểm chỉ bằng 0 với biến liên tục.' }
    },
    {
      id: 4, title: 'Đặc trưng của biến ngẫu nhiên một chiều', shortTitle: 'Kỳ vọng & Phương sai',
      sourceNote: source(4, '2–10'),
      summary: 'Kỳ vọng, kỳ vọng của hàm g(X), phương sai, độ lệch chuẩn và các tính chất khi đổi biến aX + b.',
      keywords: ['kỳ vọng', 'phương sai', 'độ lệch chuẩn', 'trung bình', 'E(X)', 'D(X)'],
      prerequisites: 'Bài 3: hàm xác suất và hàm mật độ.',
      objectives: [
        'Tính E(X) và D(X) cho biến rời rạc và liên tục.',
        'Tính kỳ vọng của g(X) mà không cần tìm phân phối của g(X).',
        'Giải thích vì sao hai phân phối cùng kỳ vọng vẫn khác nhau.'
      ],
      formulas: ['E(X) = Σ x·f(x)  hoặc  ∫ x·f(x)dx', 'E[g(X)] = Σ g(x)·f(x)  hoặc  ∫ g(x)·f(x)dx', 'E(aX + b) = a·E(X) + b', 'D(X) = E(X²) − [E(X)]²', 'D(aX + b) = a²·D(X),   σ = √D(X)'],
      sections: [
        { id: 'x4-start', title: 'I. Hai trò chơi cùng trung bình', html:
          P('Hai trò chơi đều trả trung bình 3 điểm mỗi lượt. Trò thứ nhất luôn cho từ 2 đến 4 điểm. Trò thứ hai có khi 1, có khi 5. Chúng có “như nhau” không? Kéo thanh “Khoảng cách tới tâm” để thấy kỳ vọng đứng yên trong khi phương sai thay đổi.') },
        { id: 'x4-mean', title: 'II. Kỳ vọng', html:
          P('E(X), còn viết là μ, là trung bình của X theo xác suất, giống điểm cân bằng của các cột xác suất.') +
          P('E(X) <strong>không nhất thiết là giá trị X có thể nhận</strong>. Số chấm trung bình của một xúc xắc là 3,5.') +
          EQ('E[g(X) ± h(X)] = E[g(X)] ± E[h(X)]') },
        { id: 'x4-var', title: 'III. Phương sai và độ lệch chuẩn', html:
          EQ('D(X) = E[(X − μ)²] = E(X²) − μ²') + P('D(X) đo độ phân tán quanh μ và có đơn vị bình phương. Độ lệch chuẩn σ = √D(X) có cùng đơn vị với X nên dễ diễn giải hơn.') +
          P('Cộng hằng số chỉ dời phân phối, không đổi độ phân tán: D(X + b) = D(X). Nhân với a làm phương sai nhân với <strong>a²</strong>.') }
      ],
      examples: [
        { title: 'Ví dụ giáo án (trang 8): Phương sai của biến rời rạc', statementHTML: 'X có f(0) = 0,2; f(1) = 0,4; f(2) = 0,3; f(3) = 0,1. Tính D(X).',
          stepsHTML: ['E(X) = 0·0,2 + 1·0,4 + 2·0,3 + 3·0,1 = <strong>1,3</strong>.', 'E(X²) = 0 + 1·0,4 + 4·0,3 + 9·0,1 = <strong>2,5</strong>.', 'D(X) = 2,5 − 1,3² = 2,5 − 1,69 = <strong>0,81</strong>, σ = 0,9.', '<strong>Kết luận:</strong> X trung bình 1,3 và thường lệch khỏi mức đó chừng 0,9.'] },
        { title: 'Ví dụ giáo án (trang 6 và 10): Hàm g(X) = 4X + 3', statementHTML: 'X có mật độ f(x) = x²/3 trên (−1; 2). Tính kỳ vọng và phương sai của 4X + 3.',
          stepsHTML: ['E(X) = ∫ x·' + F('x²', '3') + 'dx từ −1 đến 2 = ' + F('16 − 1', '12') + ' = 1,25.', 'E(X²) = ∫ ' + F('x⁴', '3') + 'dx từ −1 đến 2 = ' + F('32 + 1', '15') + ' = 2,2. Suy ra D(X) = 2,2 − 1,5625 = 0,6375.', 'E(4X + 3) = 4·1,25 + 3 = <strong>8</strong>. D(4X + 3) = 16·0,6375 = <strong>10,2</strong>.', '<strong>Kết luận:</strong> số 3 cộng thêm chỉ ảnh hưởng tới kỳ vọng, không ảnh hưởng tới phương sai.'] }
      ],
      mistakes: ['Tính E(X²) bằng cách bình phương E(X).', 'Viết D(aX + b) = aD(X) + b. Kết quả đúng là a²D(X).', 'Quên lấy căn khi đề hỏi độ lệch chuẩn.'],
      quickCheck: { questionHTML: 'Biết E(X) = 2 và D(X) = 3. Tính D(2X − 5).', options: options('12', '6', '1', '7'),
        hint: 'Hằng số cộng thêm không làm đổi độ phân tán, còn hệ số nhân được bình phương.', explanation: 'D(2X − 5) = 2²·D(X) = 4·3 = 12.' }
    },
    {
      id: 5, title: 'Biến ngẫu nhiên hai chiều', shortTitle: 'BNN hai chiều',
      sourceNote: source(5, '2–13'),
      summary: 'Phân phối đồng thời của (X; Y), phân phối biên duyên, phân phối có điều kiện và kiểm tra tính độc lập, cho cả biến rời rạc và liên tục.',
      keywords: ['hai chiều', 'phân phối đồng thời', 'biên duyên', 'phân phối có điều kiện', 'độc lập', 'bảng hai chiều'],
      prerequisites: 'Bài 2, Bài 3 và tích phân hai lớp.',
      objectives: [
        'Lập bảng phân phối đồng thời và tính xác suất của một miền.',
        'Tìm phân phối biên duyên và phân phối có điều kiện từ bảng.',
        'Kiểm tra X và Y có độc lập hay không.'
      ],
      formulas: ['f(x, y) = P(X = x, Y = y),  ΣΣ f(x, y) = 1', 'g(x) = Σ_y f(x, y)          // cộng theo hàng', 'h(y) = Σ_x f(x, y)          // cộng theo cột', 'f(x|y) = f(x, y) / h(y)     // cần h(y) > 0', 'Độc lập ⇔ f(x, y) = g(x)·h(y) với mọi (x, y)'],
      sections: [
        { id: 'x5-start', title: 'I. Hai con số từ một lần lấy', html:
          P('Hộp có 3 ruột bút xanh lơ, 2 đỏ, 3 xanh lá. Lấy ngẫu nhiên 2 ruột. X là số xanh lơ, Y là số đỏ. Nếu đã biết Y = 2 thì X còn nhận được giá trị nào? Kéo thanh “Mốc s” trên mô hình để cộng các ô thỏa X + Y ≤ s.') },
        { id: 'x5-joint', title: 'II. Đồng thời và biên duyên', html:
          TABLE(['X \\ Y', '0', '1', '2', 'g(x)'], [['0', '3/28', '6/28', '1/28', '10/28'], ['1', '9/28', '6/28', '0', '15/28'], ['2', '3/28', '0', '0', '3/28'], ['h(y)', '15/28', '12/28', '1/28', '1']]) +
          P('Mỗi ô là một xác suất đồng thời. Cộng theo hàng được phân phối của riêng X, cộng theo cột được phân phối của riêng Y. Chúng nằm ở lề bảng nên gọi là <strong>biên duyên</strong>.') },
        { id: 'x5-cond', title: 'III. Có điều kiện và độc lập', html:
          P('Biết Y = 1, ta chỉ còn nhìn cột Y = 1 và chia lại cho tổng cột:') + EQ('P(X = 0 | Y = 1) = ' + F('6/28', '12/28') + ' = 0,5') +
          P('X và Y <strong>độc lập</strong> khi <em>mọi</em> ô bằng tích hai số ở lề. Chỉ cần một ô sai là đủ kết luận phụ thuộc. Ở bảng trên, f(2; 2) = 0 nhưng g(2)·h(2) &gt; 0, nên X và Y phụ thuộc.') },
        { id: 'x5-cont', title: 'IV. Trường hợp liên tục', html:
          P('Thay tổng bằng tích phân: g(x) = ∫ f(x, y)dy, h(y) = ∫ f(x, y)dx, và P((X; Y) ∈ A) = ∬ f(x, y)dxdy trên miền A. Khi miền không phải hình chữ nhật, ví dụ 0 &lt; x &lt; y &lt; 1, cận của tích phân bên trong phụ thuộc biến còn lại.') }
      ],
      examples: [
        { title: 'Ví dụ giáo án (trang 4): Hai ruột bút', statementHTML: 'Với hộp ruột bút ở trên, tìm f(x, y) và P(X + Y ≤ 1).',
          stepsHTML: ['Lấy 2 trong 8 ruột: C(8; 2) = 28 cách.', 'f(x, y) = ' + F('C(3; x)·C(2; y)·C(3; 2 − x − y)', '28') + ' với x + y ≤ 2.', 'P(X + Y ≤ 1) = f(0; 0) + f(0; 1) + f(1; 0) = ' + F('3 + 6 + 9', '28') + ' = ' + F('9', '14') + ' ≈ 0,6429.', '<strong>Kết luận:</strong> khoảng 64% số lần lấy có ít nhất một ruột xanh lá.'] },
        { title: 'Ví dụ giáo án (trang 8): Tìm k', statementHTML: 'f(x, y) = k(2x + 3y) trên hình vuông 0 &lt; x &lt; 1, 0 &lt; y &lt; 1. Tìm k và mật độ biên duyên g(x).',
          stepsHTML: ['∬ (2x + 3y)dxdy = 1 + 1,5 = 2,5 nên k = <strong>0,4</strong>.', 'g(x) = ∫₀¹ 0,4(2x + 3y)dy = 0,4(2x + 1,5) = 0,8x + 0,6 với 0 &lt; x &lt; 1.', 'Kiểm tra: ∫₀¹ (0,8x + 0,6)dx = 0,4 + 0,6 = 1.', '<strong>Kết luận:</strong> g(x) là một hàm mật độ hợp lệ. Tương tự h(y) = 1,2y + 0,4, và tích g(x)h(y) khác f(x, y) nên X, Y phụ thuộc.'] }
      ],
      cautions: [{ title: 'Tên bài và miền trong tệp 5_5.pdf', body: 'Trang bìa tệp 5_5.pdf ghi “Bài 4” trong khi các mục đánh số 5.1, 5.2; MathHelp gọi là Bài 5. Ở Ví dụ 5 (trang 13), dòng đầu ghi 0 < x < 1, 0 < y < 2 còn dòng dưới ghi (0, 2) × (0, 1). Hai miền không khớp, nên hỏi lại giảng viên trước khi làm.' }],
      mistakes: ['Kết luận độc lập sau khi chỉ kiểm tra một ô thấy đúng.', 'Quên chia cho tổng cột khi tính xác suất có điều kiện.', 'Dùng cận 0 đến 1 cho cả hai biến khi miền là 0 < x < y < 1.'],
      quickCheck: { questionHTML: 'X và Y độc lập, P(X = 1) = 0,4 và P(Y = 2) = 0,5. Tính P(X = 1, Y = 2).', options: options('0,2', '0,9', '0,8', 'Chưa đủ dữ kiện'),
        hint: 'Khi độc lập, mỗi ô bằng tích hai số ở lề.', explanation: 'P(X = 1, Y = 2) = 0,4·0,5 = 0,2. Nếu không có giả thiết độc lập thì mới thiếu dữ kiện.' }
    },
    {
      id: 6, title: 'Đặc trưng của biến ngẫu nhiên hai chiều', shortTitle: 'Covariance & Tương quan',
      sourceNote: source(6, '2–9'),
      summary: 'Kỳ vọng của g(X, Y), covariance (hiệp phương sai) và hệ số tương quan ρ, cùng ý nghĩa của dấu và độ lớn.',
      keywords: ['covariance', 'hiệp phương sai', 'hệ số tương quan', 'tương quan', 'E(XY)', 'không tương quan'],
      prerequisites: 'Bài 4 và Bài 5.',
      objectives: [
        'Tính E(XY), covariance và ρ từ bảng phân phối đồng thời.',
        'Diễn giải dấu của covariance và độ lớn của ρ.',
        'Phân biệt “không tương quan” với “độc lập”.'
      ],
      formulas: ['E[g(X, Y)] = ΣΣ g(x, y)·f(x, y)', 'σ_XY = E(XY) − μ_X·μ_Y', 'ρ = σ_XY / (σ_X·σ_Y),   −1 ≤ ρ ≤ 1', 'X, Y độc lập ⇒ σ_XY = 0    // chiều ngược lại sai', 'E(aX + bY) = a·E(X) + b·E(Y)'],
      sections: [
        { id: 'x6-start', title: 'I. Cùng tăng hay ngược chiều?', html:
          P('Hai công tắc X, Y đều bật với xác suất 0,5. Biết từng công tắc như vậy vẫn chưa biết chúng có hay bật cùng nhau không. Kéo P(X = 1, Y = 1) từ 0 đến 0,5: hai phân phối biên giữ nguyên, chỉ mối liên hệ thay đổi.') },
        { id: 'x6-cov', title: 'II. Covariance', html:
          EQ('σ<sub>XY</sub> = E[(X − μ<sub>X</sub>)(Y − μ<sub>Y</sub>)] = E(XY) − μ<sub>X</sub>μ<sub>Y</sub>') +
          UL(['σ<sub>XY</sub> &gt; 0: X lớn thường đi cùng Y lớn.', 'σ<sub>XY</sub> &lt; 0: X lớn thường đi cùng Y nhỏ.', 'Độ lớn của covariance phụ thuộc đơn vị đo, nên không dùng để nói “mạnh” hay “yếu”.']) },
        { id: 'x6-rho', title: 'III. Hệ số tương quan', html:
          EQ('ρ<sub>XY</sub> = ' + F('σ<sub>XY</sub>', 'σ<sub>X</sub>σ<sub>Y</sub>')) + P('ρ không có đơn vị và nằm trong [−1; 1]. |ρ| = 1 khi Y là hàm bậc nhất của X. ρ chỉ đo liên hệ <strong>tuyến tính</strong>.') +
          P('Độc lập suy ra ρ = 0, nhưng ρ = 0 không suy ra độc lập. Ví dụ X nhận −1, 0, 1 với xác suất bằng nhau và Y = X²: E(XY) = E(X³) = 0 nên ρ = 0, dù Y được xác định hoàn toàn bởi X.') }
      ],
      examples: [
        { title: 'Ví dụ giáo án (trang 3, 6, 8): Từ bảng đến ρ', statementHTML: 'Cho bảng phân phối đồng thời, tính E(XY), σ<sub>XY</sub> và ρ.' + TABLE(['X \\ Y', '0', '1', '2', 'g(x)'], [['0', '0,1', '0,2', '0,2', '0,5'], ['1', '0,05', '0,1', '0,1', '0,25'], ['2', '0,05', '0,2', '0', '0,25'], ['h(y)', '0,2', '0,5', '0,3', '1']]),
          stepsHTML: ['E(XY) = 1·1·0,1 + 1·2·0,1 + 2·1·0,2 + 2·2·0 = <strong>0,7</strong>.', 'μ<sub>X</sub> = 0,25 + 2·0,25 = 0,75. μ<sub>Y</sub> = 0,5 + 2·0,3 = 1,1.', 'σ<sub>XY</sub> = 0,7 − 0,75·1,1 = <strong>−0,125</strong>.', 'D(X) = 1,25 − 0,5625 = 0,6875. D(Y) = 1,7 − 1,21 = 0,49.', 'ρ = ' + F('−0,125', '√0,6875 · √0,49') + ' ≈ <strong>−0,2154</strong>.', '<strong>Kết luận:</strong> X và Y có liên hệ tuyến tính ngược chiều và khá yếu.'] }
      ],
      mistakes: ['Tính E(XY) = E(X)·E(Y) khi chưa biết X, Y độc lập.', 'Thấy ρ = 0 rồi kết luận độc lập.', 'So sánh “độ mạnh” bằng covariance của các cặp biến khác đơn vị.'],
      quickCheck: { questionHTML: 'Biết ρ<sub>XY</sub> = 0. Kết luận nào luôn đúng?', options: options('X và Y không có tương quan tuyến tính', 'X và Y độc lập', 'E(XY) = 0', 'Y là hằng số'),
        hint: 'Nhớ lại ví dụ Y = X² với X nhận −1, 0, 1.', explanation: 'ρ = 0 chỉ nói không có liên hệ tuyến tính, tức E(XY) = E(X)E(Y). Hai biến vẫn có thể phụ thuộc theo cách khác.' }
    },
    {
      id: 7, title: 'Một số phân phối xác suất thường gặp', shortTitle: 'Nhị thức & Chuẩn',
      sourceNote: source(7, '2–14') + ' Giáo án giao tự đọc phân phối Poisson, đều và mũ (trang 14); phần tóm tắt do MathHelp bổ sung.',
      summary: 'Phân phối nhị thức, siêu bội, chuẩn và chuẩn hóa Z. Phần đọc thêm gồm Poisson, đều liên tục và mũ.',
      keywords: ['nhị thức', 'bernoulli', 'siêu bội', 'phân phối chuẩn', 'chuẩn hóa', 'chuẩn tắc', 'poisson', 'phân phối mũ', 'phân phối đều', 'bảng A3'],
      prerequisites: 'Bài 3 và Bài 4.',
      objectives: [
        'Chọn đúng nhị thức hay siêu bội dựa vào cách lấy mẫu.',
        'Chuẩn hóa X ~ N(μ, σ) về Z và tính xác suất theo khoảng.',
        'Tìm mốc x khi biết trước xác suất bên trái.'
      ],
      formulas: ['b(x; n, p) = C(n; x) pˣ qⁿ⁻ˣ      // E = np, D = npq', 'h(x; N, n, k) = C(k; x) C(N−k; n−x) / C(N; n)', 'Z = (X − μ) / σ  ~  N(0; 1)', 'P(a < X < b) = Φ((b−μ)/σ) − Φ((a−μ)/σ)', 'Poisson: P(X = x) = e^(−λ) λˣ / x!   // E = D = λ'],
      sections: [
        { id: 'x7-start', title: 'I. Bảo hành bao nhiêu giờ?', html:
          P('Tuổi thọ bóng đèn có phân phối chuẩn, trung bình 800 giờ, độ lệch chuẩn 40 giờ. Có bao nhiêu phần bóng cháy trong khoảng 778 đến 834 giờ? Đoán trước, rồi kéo hai mốc trên mô hình.') },
        { id: 'x7-binom', title: 'II. Nhị thức và siêu bội', html:
          P('<strong>Nhị thức</strong> đếm số lần thành công trong n phép thử <em>độc lập</em> có cùng xác suất p. <strong>Siêu bội</strong> đếm số phần tử “thành công” khi lấy cùng lúc n phần tử từ tập N phần tử, trong đó có k phần tử thành công.') +
          TABLE(['', 'Nhị thức', 'Siêu bội'], [['Dấu hiệu', 'Có hoàn lại, hoặc lặp độc lập', 'Lấy cùng lúc, không hoàn lại'], ['Kỳ vọng', 'np', 'nk/N'], ['Phương sai', 'npq', F('N − n', 'N − 1') + '·n·' + F('k', 'N') + '(1 − ' + F('k', 'N') + ')']]) },
        { id: 'x7-normal', title: 'III. Phân phối chuẩn', html:
          P('Đường mật độ hình chuông, đối xứng quanh μ. Tham số σ càng lớn thì đường càng thấp và rộng. Mọi bài toán đưa được về Z:') + EQ('Z = ' + F('X − μ', 'σ') + ' ~ N(0; 1)') +
          P('Gọi Φ(z) = P(Z &lt; z), chính là giá trị tra trong bảng A3. Nhờ đối xứng, Φ(−z) = 1 − Φ(z).') },
        { id: 'x7-more', title: 'IV. Đọc thêm: Poisson, đều, mũ', html:
          UL(['<strong>Poisson(λ):</strong> số sự kiện trong một khoảng thời gian khi các sự kiện độc lập và có cường độ trung bình λ không đổi.', '<strong>Đều trên [a; b]:</strong> f(x) = 1/(b − a). E(X) = (a + b)/2, D(X) = (b − a)²/12.', '<strong>Mũ tham số λ:</strong> thời gian chờ sự kiện kế tiếp, f(x) = λe<sup>−λx</sup> khi x &gt; 0. E(X) = 1/λ, D(X) = 1/λ².']) }
      ],
      examples: [
        { title: 'Ví dụ giáo án (trang 4): Bệnh nhân sống sót', statementHTML: 'Mỗi bệnh nhân sống sót với xác suất 0,4, độc lập nhau. Trong 15 người, tính xác suất có đúng 5 người, và ít nhất 10 người sống sót.',
          stepsHTML: ['X ~ b(x; 15; 0,4) vì các ca độc lập và cùng xác suất.', 'P(X = 5) = C(15; 5)·0,4⁵·0,6¹⁰ ≈ <strong>0,1859</strong>.', 'P(X ≥ 10) = 1 − P(X ≤ 9) ≈ 1 − 0,9662 = <strong>0,0338</strong>.', 'E(X) = 15·0,4 = 6.', '<strong>Kết luận:</strong> trung bình 6 người sống sót, và rất hiếm khi có từ 10 người trở lên.'],
          toolLink: tool('distributions', 'benh_nhan', 'Mở trong công cụ phân phối →') },
        { title: 'Ví dụ giáo án (trang 13): Tuổi thọ bóng đèn', statementHTML: 'X ~ N(800; 40) giờ. Tính P(778 &lt; X &lt; 834) và thời gian bảo hành để chỉ khoảng 11,2% số bóng phải bảo hành.',
          stepsHTML: ['Chuẩn hóa: z₁ = (778 − 800)/40 = −0,55 và z₂ = (834 − 800)/40 = 0,85.', 'P = Φ(0,85) − Φ(−0,55) ≈ 0,8023 − 0,2912 = <strong>0,5112</strong>.', 'Bảo hành x giờ với P(X &lt; x) = 0,112. Tra ngược được z ≈ −1,216, nên x ≈ 800 − 1,216·40 ≈ <strong>751,4 giờ</strong>.', '<strong>Kết luận:</strong> hơn một nửa số bóng cháy trong khoảng 778–834 giờ. Nên bảo hành khoảng 751 giờ.'],
          toolLink: tool('distributions', 'bong_den', 'Kéo mốc trong công cụ →') }
      ],
      cautions: [{ title: 'Tham số thứ hai của N(x; μ, σ)', body: 'Giáo án ghi độ lệch chuẩn σ làm tham số thứ hai. Nhiều sách khác ghi phương sai σ². Khi gặp N(30; 25) ở tài liệu khác, hãy kiểm tra 25 là σ hay σ². MathHelp dùng σ như giáo án.' }],
      mistakes: ['Dùng nhị thức khi lấy cùng lúc, không hoàn lại từ một tập nhỏ.', 'Chia cho σ² thay vì σ khi chuẩn hóa.', 'Viết P(X ≥ 10) = 1 − P(X ≤ 10). Với biến rời rạc phải là 1 − P(X ≤ 9).'],
      quickCheck: { questionHTML: 'X ~ N(30; 5). P(X ≥ 25) bằng biểu thức nào?', options: options('1 − Φ(−1)', 'Φ(−1)', '1 − Φ(1)', 'Φ(5)'),
        hint: 'Chuẩn hóa mốc 25 rồi lấy phần diện tích bên phải.', explanation: 'z = (25 − 30)/5 = −1. P(X ≥ 25) = P(Z ≥ −1) = 1 − Φ(−1) = Φ(1) ≈ 0,8413.' },
      relatedTools: [tool('distributions', '', 'Khám phá phân phối')]
    },
    {
      id: 8, title: 'Mẫu ngẫu nhiên và một số thống kê quan trọng', shortTitle: 'Mẫu & Thống kê',
      sourceNote: source(8, '2–13') + ' Phần trung vị, tứ phân vị và ngoại lệ do MathHelp bổ sung.',
      summary: 'Tổng thể và mẫu, trung bình mẫu, phương sai mẫu với mẫu số n − 1, phân phối của trung bình mẫu, định lý giới hạn trung tâm và phân phối Student.',
      keywords: ['mẫu ngẫu nhiên', 'tổng thể', 'trung bình mẫu', 'phương sai mẫu', 'trung vị', 'tứ phân vị', 'giới hạn trung tâm', 'student', 'sai số chuẩn', 'bảng tần số', 'thống kê mô tả', 'casio'],
      prerequisites: 'Bài 4 và phân phối chuẩn ở Bài 7.',
      objectives: [
        'Tính trung bình, phương sai và độ lệch chuẩn mẫu từ dãy số hoặc bảng tần số.',
        'Phân biệt μ, σ² của tổng thể với x̄, s² của mẫu.',
        'Phát biểu định lý giới hạn trung tâm và nêu điều kiện dùng z hoặc t.'
      ],
      formulas: ['x̄ = Σxᵢ / n', 's² = Σ(xᵢ − x̄)² / (n − 1)', 'E(X̄) = μ,   sai số chuẩn = σ / √n', 'Z = (X̄ − μ) / (σ/√n)  ≈ N(0; 1)   // n ≥ 30', 'T = (X̄ − μ) / (s/√n)  ~ t bậc n − 1'],
      sections: [
        { id: 'x8-start', title: 'I. Từ một nồi canh, nếm một thìa', html:
          P('Không thể đo chiều cao mọi người Việt Nam, nên ta đo một mẫu. Mẫu khác nhau cho trung bình khác nhau. Mô hình lấy hàng trăm mẫu từ một tổng thể rất lệch. Khi tăng cỡ mẫu n, biểu đồ các trung bình mẫu sẽ có hình gì?') },
        { id: 'x8-stat', title: 'II. Các thống kê của mẫu', html:
          EQ('x̄ = ' + F('Σxᵢ', 'n') + ', &nbsp;&nbsp; s² = ' + F('Σ(xᵢ − x̄)²', 'n − 1')) +
          P('Mẫu số là <strong>n − 1</strong> để s² ước lượng không chệch cho σ². Chỉ chia cho n khi dữ liệu là toàn bộ tổng thể.') +
          P('<strong>Trung vị</strong> là giá trị đứng giữa khi xếp tăng dần. Một giá trị quá lớn kéo trung bình đi xa, nhưng gần như không làm đổi trung vị.') },
        { id: 'x8-clt', title: 'III. Phân phối của trung bình mẫu', html:
          P('X̄ có kỳ vọng μ và độ lệch chuẩn σ/√n, gọi là <strong>sai số chuẩn</strong>. Muốn giảm sai số một nửa phải tăng cỡ mẫu gấp 4 lần.') +
          UL(['Tổng thể chuẩn: X̄ có phân phối chuẩn với mọi n.', 'Tổng thể bất kỳ: X̄ xấp xỉ chuẩn khi n đủ lớn, giáo án lấy n ≥ 30.']) +
          P('Định lý nói về phân phối của <strong>trung bình mẫu</strong>. Bản thân dữ liệu gốc không trở thành chuẩn khi n lớn.') },
        { id: 'x8-t', title: 'IV. Phân phối Student', html:
          P('Khi chưa biết σ và thay bằng s, thống kê T có phân phối t với n − 1 bậc tự do, với điều kiện tổng thể chuẩn hoặc xấp xỉ chuẩn. Đường t có đuôi dày hơn Z và tiến về Z khi n tăng. Với bậc 15, t<sub>0,025</sub> = 2,131, lớn hơn z<sub>0,025</sub> = 1,96.') }
      ],
      examples: [
        { title: 'Ví dụ giáo án (trang 10): Tạp chất trong cá ngừ', statementHTML: 'Đo phần trăm tạp chất ở 7 hộp cá ngừ: 1,8; 2,1; 1,7; 1,6; 0,9; 2,7; 1,8. Tính x̄, s² và s.',
          stepsHTML: ['x̄ = ' + F('12,6', '7') + ' = <strong>1,8</strong>.', 'Các độ lệch: 0; 0,3; −0,1; −0,2; −0,9; 0,9; 0. Tổng bình phương: 0,09 + 0,01 + 0,04 + 0,81 + 0,81 = 1,76.', 's² = ' + F('1,76', '6') + ' ≈ <strong>0,2933</strong>, s ≈ <strong>0,5416</strong>.', '<strong>Kết luận:</strong> tạp chất trung bình 1,8%, các hộp thường lệch khỏi mức đó khoảng 0,54 điểm phần trăm.'],
          toolLink: tool('descriptive', 'ca_ngu', 'Mở dữ liệu trong công cụ →') },
        { title: 'Ví dụ giáo án (trang 10): Bảng tần số trứng gà', statementHTML: 'Khối lượng 150, 160, 165, 170, 180, 185 gam với số quả 4, 16, 25, 30, 15, 10. Tính x̄ và s.',
          stepsHTML: ['n = 4 + 16 + 25 + 30 + 15 + 10 = 100.', 'x̄ = ' + F('Σ xᵢnᵢ', 'n') + ' = ' + F('16 935', '100') + ' = <strong>169,35</strong>.', 's = √[Σ nᵢ(xᵢ − x̄)²/99] ≈ <strong>8,7229</strong>.', '<strong>Kết luận:</strong> phải nhân với số quả. Lấy trung bình sáu mức khối lượng sẽ sai.'],
          toolLink: tool('descriptive', 'trung_ga', 'Mở bảng tần số trong công cụ →') }
      ],
      mistakes: ['Chia cho n khi tính phương sai mẫu.', 'Quên nhân tần số khi dữ liệu cho dạng bảng.', 'Hiểu định lý giới hạn trung tâm là “dữ liệu trở thành chuẩn khi mẫu lớn”.'],
      quickCheck: { questionHTML: 'Tổng thể có σ = 12. Sai số chuẩn của trung bình mẫu cỡ n = 36 là bao nhiêu?', options: options('2', '12', '1/3', '72'),
        hint: 'Sai số chuẩn là σ/√n.', explanation: 'σ/√n = 12/√36 = 12/6 = 2.' },
      relatedTools: [tool('descriptive', '', 'Phân tích dữ liệu')]
    },
    {
      id: 9, title: 'Bài toán ước lượng trung bình', shortTitle: 'Ước lượng trung bình',
      sourceNote: source(9, '2–20'),
      summary: 'Ước lượng điểm và khoảng tin cậy cho μ khi biết hoặc chưa biết σ, sai số, cỡ mẫu tối thiểu và khoảng tin cậy cho hiệu hai trung bình.',
      keywords: ['khoảng tin cậy', 'ước lượng', 'độ tin cậy', 'sai số', 'cỡ mẫu', 'hiệu hai trung bình', 'phương sai gộp', 'z', 't'],
      prerequisites: 'Bài 8: sai số chuẩn, phân phối Z và t.',
      objectives: [
        'Chọn đúng z hoặc t để lập khoảng tin cậy cho μ.',
        'Tính sai số ε và cỡ mẫu tối thiểu.',
        'Lập khoảng tin cậy cho μ₁ − μ₂ và đọc ý nghĩa của số 0 trong khoảng.'
      ],
      formulas: ['x̄ ± zα/2 · σ/√n          // biết σ', 'x̄ ± tα/2 · s/√n          // chưa biết σ, n < 30, bậc n − 1', 'n = [(zα/2 · σ / ε)²] + 1  // [ ] là phần nguyên', '(x̄₁ − x̄₂) ± tα/2 · sp · √(1/n₁ + 1/n₂)', 'sp² = [(n₁−1)s₁² + (n₂−1)s₂²] / (n₁ + n₂ − 2)'],
      sections: [
        { id: 'x9-start', title: 'I. Tin 95% nghĩa là gì?', html:
          P('Mô hình lấy nhiều mẫu từ cùng một tổng thể và lập khoảng tin cậy cho từng mẫu. Đoán xem trong 40 khoảng có khoảng bao nhiêu khoảng <strong>trượt</strong> giá trị thật μ khi độ tin cậy là 95%.') +
          P('Độ tin cậy nói về <strong>phương pháp</strong>: nếu lặp lại nhiều lần, khoảng 95% số khoảng chứa μ. Với một khoảng đã tính xong, μ hoặc nằm trong hoặc không.') },
        { id: 'x9-one', title: 'II. Khoảng tin cậy cho một trung bình', html:
          TABLE(['Tình huống', 'Công thức', 'Điều kiện'], [['Biết σ', 'x̄ ± ' + zHalf + '·σ/√n', 'Tổng thể chuẩn hoặc n ≥ 30'], ['Chưa biết σ, n &lt; 30', 'x̄ ± ' + tHalf + '·s/√n, bậc n − 1', 'Tổng thể xấp xỉ chuẩn'], ['Chưa biết σ, n ≥ 30', 'x̄ ± ' + zHalf + '·s/√n', 'Mẫu lớn']]) +
          P('Dòng cuối là cách làm của giáo án. Dùng t cho mọi n cũng được và cho khoảng rộng hơn một chút.') },
        { id: 'x9-size', title: 'III. Sai số và cỡ mẫu', html:
          EQ('ε = ' + zHalf + '·' + F('σ', '√n') + ' &nbsp;⇒&nbsp; n = [(' + F(zHalf + '·σ', 'ε') + ')²] + 1') + P('Tăng độ tin cậy làm khoảng rộng ra. Tăng cỡ mẫu làm khoảng hẹp lại. Cỡ mẫu luôn làm tròn <strong>lên</strong>.') },
        { id: 'x9-two', title: 'IV. Hiệu hai trung bình', html:
          UL(['Biết σ₁, σ₂: dùng z với √(σ₁²/n₁ + σ₂²/n₂).', 'Chưa biết, mẫu nhỏ, giả thiết σ₁ = σ₂: dùng t bậc n₁ + n₂ − 2 với độ lệch chuẩn gộp s<sub>p</sub>.', 'Chưa biết, cả hai mẫu từ 30 trở lên: dùng z với s₁, s₂.']) +
          P('Các công thức này cần <strong>hai mẫu độc lập</strong>. Nếu đo cùng một người trước và sau, dữ liệu ghép cặp: hãy lấy hiệu của từng cặp rồi làm bài toán một trung bình (phần bổ sung).') +
          P('Khoảng chứa số 0 nghĩa là dữ liệu chưa cho thấy hai trung bình khác nhau.') }
      ],
      examples: [
        { title: 'Ví dụ giáo án (trang 10): Hàm lượng kẽm', statementHTML: 'Đo ở 35 địa điểm được x̄ = 2,5 g/ml. Biết σ = 0,3. Lập khoảng tin cậy 95% và tìm cỡ mẫu để sai số không quá 0,05.',
          stepsHTML: ['Biết σ nên dùng z: ' + zHalf + ' = z<sub>0,025</sub> = 1,96.', 'ε = 1,96·' + F('0,3', '√35') + ' ≈ 0,0994.', 'Khoảng tin cậy: 2,5 ± 0,0994, tức <strong>2,4006 &lt; μ &lt; 2,5994</strong>.', 'Cỡ mẫu: (1,96·0,3/0,05)² = 138,30, phần nguyên cộng 1 được <strong>n = 139</strong>.', '<strong>Kết luận:</strong> với độ tin cậy 95%, hàm lượng kẽm trung bình nằm trong khoảng 2,40 đến 2,60 g/ml.'],
          toolLink: tool('inference', 'ham_luong_kem', 'Mở trong công cụ ước lượng →') },
        { title: 'Ví dụ giáo án (trang 13): Mẫu nhỏ, chưa biết σ', statementHTML: 'Số liệu: 9,8; 10,2; 10,4; 9,8; 10,0; 10,2; 9,6 từ tổng thể xấp xỉ chuẩn. Lập khoảng tin cậy 95% cho μ.',
          stepsHTML: ['n = 7, x̄ = 10,0 và s ≈ 0,2828.', 'Chưa biết σ, n &lt; 30 nên dùng t bậc 6: t<sub>0,025</sub> = 2,447.', 'ε = 2,447·' + F('0,2828', '√7') + ' ≈ 0,2616.', '<strong>Kết luận:</strong> với độ tin cậy 95%, 9,7384 &lt; μ &lt; 10,2616.'],
          toolLink: tool('inference', 'mau_nho', 'Mở trong công cụ ước lượng →') },
        { title: 'Ví dụ giáo án (trang 18): Hiệu hai trung bình', statementHTML: 'Mẫu A: n₁ = 12, x̄₁ = 3,11, s₁ = 0,771. Mẫu B: n₂ = 10, x̄₂ = 2,04, s₂² = 0,2007. Hai tổng thể xấp xỉ chuẩn, cùng phương sai. Lập khoảng tin cậy 90% cho μ₁ − μ₂.',
          stepsHTML: ['s<sub>p</sub>² = ' + F('11·0,771² + 9·0,2007', '20') + ' ≈ 0,4173, s<sub>p</sub> ≈ 0,6460.', 'Bậc tự do 20, t<sub>0,05</sub> = 1,725.', 'ε = 1,725·0,6460·√(1/12 + 1/10) ≈ 0,4770.', '<strong>Kết luận:</strong> 0,5930 &lt; μ₁ − μ₂ &lt; 1,5470. Khoảng không chứa 0 nên dữ liệu cho thấy μ₁ lớn hơn μ₂.'] }
      ],
      cautions: [{ title: 'Đáp số Ví dụ 2, trang 19 của tệp 9_9.pdf không khớp số liệu', body: 'Tính lại từ bảng điểm in trên trang: trường A có x̄₁ = 8,0 và s₁² = 2,125; trường B có x̄₂ ≈ 7,8333 và s₂² = 5,3125. Khoảng tin cậy 97% tương ứng là −1,9983 < μ₁ − μ₂ < 2,3316. Trang 19 ghi x̄₁ = 7,6667, s₁² = 2,375, x̄₂ = 7,1667, s₂² = 2,1360 và khoảng (−0,2080; 1,2080). Nên hỏi lại giảng viên.' }],
      mistakes: ['Nói “μ nằm trong khoảng với xác suất 95%” cho một khoảng đã tính xong.', 'Dùng z khi mẫu nhỏ và chưa biết σ.', 'Làm tròn cỡ mẫu xuống.', 'Dùng công thức hai mẫu độc lập cho dữ liệu trước và sau của cùng một nhóm người.'],
      quickCheck: { questionHTML: 'Giữ nguyên dữ liệu và tăng độ tin cậy từ 95% lên 99%. Khoảng tin cậy thay đổi thế nào?', options: options('Rộng ra', 'Hẹp lại', 'Không đổi', 'Dịch sang phải'),
        hint: 'So sánh z₀,₀₂₅ = 1,96 với z₀,₀₀₅ = 2,576.', explanation: 'Giá trị tới hạn lớn hơn nên sai số ε lớn hơn. Tâm khoảng vẫn là x̄, chỉ độ rộng tăng.' },
      relatedTools: [tool('inference', '', 'Ước lượng & Kiểm định')]
    },
    {
      id: 10, title: 'Bài toán ước lượng tỷ lệ', shortTitle: 'Ước lượng tỷ lệ',
      sourceNote: source(10, '2–10') + ' Khoảng Wilson do MathHelp bổ sung.',
      summary: 'Khoảng tin cậy cho một tỷ lệ với mẫu lớn, sai số và cỡ mẫu khi biết hoặc chưa biết p̂, khoảng tin cậy cho hiệu hai tỷ lệ.',
      keywords: ['tỷ lệ', 'khoảng tin cậy', 'ước lượng tỷ lệ', 'cỡ mẫu', 'sai số', 'wilson', 'hiệu hai tỷ lệ'],
      prerequisites: 'Bài 7 (nhị thức) và Bài 9.',
      objectives: [
        'Lập khoảng tin cậy cho p và diễn giải bằng lời.',
        'Tính cỡ mẫu tối thiểu khi biết và khi chưa biết p̂.',
        'So sánh hai tỷ lệ bằng khoảng tin cậy cho p₁ − p₂.'
      ],
      formulas: ['p̂ = x / n,   q̂ = 1 − p̂', 'p̂ ± zα/2 · √(p̂q̂ / n)           // n ≥ 30', 'n = [zα/2² · p̂q̂ / ε²] + 1       // biết p̂', 'n = [zα/2² / (4ε²)] + 1          // chưa biết p̂', '(p̂₁ − p̂₂) ± zα/2 · √(p̂₁q̂₁/n₁ + p̂₂q̂₂/n₂)'],
      sections: [
        { id: 'x10-start', title: 'I. Hỏi bao nhiêu người là đủ?', html:
          P('Bạn muốn biết tỷ lệ gia đình xem một kênh truyền hình, sai số không quá 2 điểm phần trăm. Hỏi 500 gia đình đã đủ chưa? Kéo cỡ mẫu trên mô hình và xem sai số giảm nhanh đến đâu.') },
        { id: 'x10-one', title: 'II. Khoảng tin cậy cho một tỷ lệ', html:
          EQ('p̂ − ' + zHalf + '√' + F('p̂q̂', 'n') + ' &lt; p &lt; p̂ + ' + zHalf + '√' + F('p̂q̂', 'n')) + P('Giáo án dùng khi n ≥ 30. Công thức kém chính xác khi p̂ gần 0 hoặc gần 1, ví dụ x = 0 cho khoảng rộng bằng 0.') +
          P('<strong>Bổ sung:</strong> khoảng Wilson giữ được độ tin cậy tốt hơn trong các trường hợp đó và không vượt ra ngoài [0; 1]. Công cụ của MathHelp hiện cả hai kết quả. Khi làm bài theo giáo án, dùng công thức ở trên.') },
        { id: 'x10-size', title: 'III. Cỡ mẫu', html:
          P('Tích p̂q̂ lớn nhất bằng 1/4 khi p̂ = 0,5. Vì vậy khi chưa có p̂, thay p̂q̂ bằng 1/4 để chắc chắn đủ mẫu:') + EQ('n = [' + F(zHalf + '²', '4ε²') + '] + 1') },
        { id: 'x10-two', title: 'IV. Hiệu hai tỷ lệ', html:
          P('Với hai mẫu độc lập, n₁, n₂ ≥ 30, lập khoảng cho p₁ − p₂. Nếu khoảng chứa 0, dữ liệu chưa cho thấy hai tỷ lệ khác nhau.') }
      ],
      examples: [
        { title: 'Ví dụ giáo án (trang 4): Gia đình xem HBO', statementHTML: 'Trong 500 gia đình có 340 gia đình xem HBO. Lập khoảng tin cậy 95% cho tỷ lệ p và tìm cỡ mẫu để sai số không quá 0,02.',
          stepsHTML: ['p̂ = ' + F('340', '500') + ' = 0,68 và q̂ = 0,32.', 'ε = 1,96·√(0,68·0,32/500) ≈ 0,0409.', 'Khoảng tin cậy: <strong>0,6391 &lt; p &lt; 0,7209</strong>.', 'Cỡ mẫu: 1,96²·0,68·0,32/0,02² ≈ 2089,8 nên <strong>n = 2090</strong>.', '<strong>Kết luận:</strong> với độ tin cậy 95%, từ 63,9% đến 72,1% số gia đình xem HBO. 500 gia đình chưa đủ cho sai số 2 điểm phần trăm.'],
          toolLink: tool('inference', 'hbo', 'Mở trong công cụ ước lượng →') },
        { title: 'Ví dụ giáo án (trang 8): Quy trình cũ và mới', statementHTML: 'Quy trình cũ có 75 phế phẩm trong 1500, quy trình mới có 80 phế phẩm trong 2000. Lập khoảng tin cậy 90% cho p₁ − p₂.',
          stepsHTML: ['p̂₁ = 0,05 và p̂₂ = 0,04, hiệu bằng 0,01.', 'ε = 1,645·√(0,05·0,95/1500 + 0,04·0,96/2000) ≈ 0,0117.', 'Khoảng tin cậy: −0,0017 &lt; p₁ − p₂ &lt; 0,0217.', '<strong>Kết luận:</strong> khoảng chứa 0, nên ở độ tin cậy 90% chưa đủ cơ sở nói quy trình mới tốt hơn.'] }
      ],
      mistakes: ['Dùng 68 thay cho 0,68 khi tính p̂q̂.', 'Đọc “sai số 2 điểm phần trăm” thành 2% của p̂.', 'Kết luận quy trình mới tốt hơn chỉ vì p̂₂ < p̂₁.'],
      quickCheck: { questionHTML: 'Chưa có thông tin gì về p. Vì sao công thức cỡ mẫu dùng p̂q̂ = 1/4?', options: options('Đó là giá trị lớn nhất của p̂q̂ nên cỡ mẫu luôn đủ', 'Vì p thường bằng 1/4', 'Vì n ≥ 30', 'Vì đó là giá trị nhỏ nhất của p̂q̂'),
        hint: 'Xét hàm p(1 − p) trên đoạn [0; 1].', explanation: 'p(1 − p) đạt lớn nhất bằng 1/4 tại p = 1/2. Dùng giá trị này cho cỡ mẫu đủ với mọi p.' },
      relatedTools: [tool('inference', 'hbo', 'Ước lượng & Kiểm định')]
    },
    {
      id: 11, title: 'Kiểm định giả thuyết về trung bình', shortTitle: 'Kiểm định trung bình',
      sourceNote: source(11, '2–22') + ' Phần p-value do MathHelp bổ sung.',
      summary: 'Giả thuyết H₀ và đối thuyết H₁, sai lầm loại I và II, mức ý nghĩa, miền bác bỏ, kiểm định một phía và hai phía cho một hoặc hai trung bình.',
      keywords: ['kiểm định', 'giả thuyết', 'đối thuyết', 'mức ý nghĩa', 'miền bác bỏ', 'p-value', 'sai lầm loại I', 'sai lầm loại II', 'một phía', 'hai phía', 'hai mẫu', 'ghép cặp'],
      prerequisites: 'Bài 8 và Bài 9.',
      objectives: [
        'Viết đúng H₀ và H₁ từ câu hỏi bằng lời.',
        'Chọn z hoặc t, tìm miền bác bỏ và tính chỉ tiêu kiểm định.',
        'Viết kết luận bằng lời và đọc đúng ý nghĩa của p-value.'
      ],
      formulas: ['z = (x̄ − μ₀) / (σ/√n)       // biết σ', 't = (x̄ − μ₀) / (s/√n)        // chưa biết σ, bậc n − 1', 'H₁: ≠  D = (−∞; −zα/2] ∪ [zα/2; +∞)', 'H₁: >  D = [zα; +∞)      H₁: <  D = (−∞; −zα]', 'z hoặc t ∈ D  ⇔  p-value ≤ α  ⇒  bác bỏ H₀'],
      sections: [
        { id: 'x11-start', title: 'I. Lệch bao nhiêu thì đáng nghi?', html:
          P('Nhà sản xuất nói dây câu chịu trung bình 8 kg. Kiểm tra 50 dây được trung bình 7,8 kg. Lệch 0,2 kg là do ngẫu nhiên hay lời nói sai? Kéo x̄ trên mô hình để xem lúc nào chỉ tiêu kiểm định rơi vào vùng bác bỏ.') },
        { id: 'x11-idea', title: 'II. Giả thuyết và hai loại sai lầm', html:
          P('H₀ luôn có dấu bằng: θ = θ₀. H₁ là điều ta chấp nhận khi bác bỏ H₀.') +
          TABLE(['Trong đề có', 'H₁'], [['lớn hơn, tốt hơn', 'θ &gt; θ₀'], ['nhỏ hơn, ít hơn', 'θ &lt; θ₀'], ['cùng lắm, không quá', 'θ &gt; θ₀'], ['ít nhất, lớn hơn hoặc bằng', 'θ &lt; θ₀'], ['như nhau, khác nhau', 'θ ≠ θ₀']]) +
          UL(['<strong>Sai lầm loại I:</strong> bác bỏ H₀ khi H₀ đúng. Xác suất bằng mức ý nghĩa α.', '<strong>Sai lầm loại II:</strong> không bác bỏ H₀ khi H₀ sai. Xác suất ký hiệu là β.']) },
        { id: 'x11-steps', title: 'III. Các bước và chọn phương pháp', html:
          P('Gọi tên tham số, viết H₀ và H₁, tính chỉ tiêu, tìm miền bác bỏ D, kiểm tra rồi kết luận.') +
          TABLE(['Tình huống', 'Chỉ tiêu'], [['Một trung bình, biết σ', 'z = (x̄ − μ₀)/(σ/√n)'], ['Một trung bình, chưa biết σ, n &lt; 30', 't = (x̄ − μ₀)/(s/√n), bậc n − 1'], ['Một trung bình, chưa biết σ, n ≥ 30', 'z = (x̄ − μ₀)/(s/√n)'], ['Hai mẫu độc lập, σ₁ = σ₂ chưa biết, mẫu nhỏ', 't = (x̄₁ − x̄₂ − d₀)/(s<sub>p</sub>√(1/n₁ + 1/n₂)), bậc n₁ + n₂ − 2'], ['Hai mẫu độc lập, cả hai n ≥ 30', 'z = (x̄₁ − x̄₂ − d₀)/√(s₁²/n₁ + s₂²/n₂)']]) },
        { id: 'x11-p', title: 'IV. Đọc p-value (bổ sung)', html:
          P('<strong>p-value</strong> là xác suất thu được chỉ tiêu ít nhất cực đoan như đã thấy, <em>tính khi H₀ đúng</em>. Nếu p-value ≤ α thì bác bỏ H₀. Cách này luôn cho cùng kết luận với miền bác bỏ.') +
          P('p-value <strong>không phải</strong> xác suất H₀ đúng. Khi p-value &gt; α, viết “chưa đủ bằng chứng bác bỏ H₀”, không viết “đã chứng minh H₀ đúng”.') }
      ],
      examples: [
        { title: 'Ví dụ giáo án (trang 11): Dây câu', statementHTML: 'Nhà sản xuất nói dây chịu trung bình 8 kg, σ = 0,5 kg. Kiểm tra 50 dây được x̄ = 7,8 kg. Kiểm định với α = 0,01.',
          stepsHTML: ['Gọi μ là khối lượng trung bình dây chịu được. H₀: μ = 8, H₁: μ ≠ 8.', 'Biết σ nên z = ' + F('7,8 − 8', '0,5/√50') + ' ≈ <strong>−2,828</strong>.', 'z<sub>0,005</sub> = 2,576 nên D = (−∞; −2,576] ∪ [2,576; +∞).', 'z = −2,828 ∈ D, p-value ≈ 0,0047 &lt; 0,01.', '<strong>Kết luận:</strong> với mức ý nghĩa 0,01, bác bỏ H₀. Dữ liệu không ủng hộ khẳng định 8 kg.'],
          toolLink: tool('inference', 'day_cau', 'Mở trong công cụ kiểm định →') },
        { title: 'Ví dụ giáo án (trang 13): Máy hút bụi', statementHTML: 'Báo cáo nói mỗi máy tiêu thụ 46 kWh một năm. Mẫu 12 gia đình có x̄ = 42, s = 11,9. Kiểm định với α = 0,05, tổng thể chuẩn.',
          stepsHTML: ['H₀: μ = 46, H₁: μ ≠ 46. Chưa biết σ, n &lt; 30 nên dùng t bậc 11.', 't = ' + F('42 − 46', '11,9/√12') + ' ≈ <strong>−1,164</strong>.', 't<sub>0,025</sub> = 2,201 nên D = (−∞; −2,201] ∪ [2,201; +∞), và t ∉ D. p-value ≈ 0,269.', '<strong>Kết luận:</strong> với mức ý nghĩa 0,05, chưa đủ bằng chứng bác bỏ con số 46 kWh.'],
          toolLink: tool('inference', 'may_hut_bui', 'Mở trong công cụ kiểm định →') },
        { title: 'Ví dụ giáo án (trang 19): So sánh hai kim loại', statementHTML: 'Kim loại I: n₁ = 12, x̄₁ = 84, s₁ = 4. Kim loại II: n₂ = 10, x̄₂ = 81, s₂ = 5. Kim loại I có mài mòn hơn không, với α = 0,05? Hai tổng thể xấp xỉ chuẩn, cùng phương sai.',
          stepsHTML: ['Hai nhóm miếng kim loại khác nhau nên là mẫu độc lập. H₀: μ₁ − μ₂ = 0, H₁: μ₁ − μ₂ &gt; 0.', 's<sub>p</sub> = √[(11·16 + 9·25)/20] ≈ 4,478.', 't = ' + F('84 − 81', '4,478·√(1/12 + 1/10)') + ' ≈ <strong>1,565</strong>, bậc 20.', 't<sub>0,05</sub> = 1,725 nên D = [1,725; +∞), và t ∉ D.', '<strong>Kết luận:</strong> chưa đủ bằng chứng nói kim loại I mài mòn hơn kim loại II.'],
          toolLink: tool('inference', 'mai_mon', 'Mở trong công cụ kiểm định →') }
      ],
      cautions: [{ title: 'Cách viết “chấp nhận giả thuyết”', body: 'Giáo án viết “chấp nhận H₀” khi chỉ tiêu không thuộc miền bác bỏ. MathHelp viết “chưa đủ bằng chứng bác bỏ H₀” để tránh hiểu là H₀ đã được chứng minh. Hai cách viết ứng với cùng một quyết định.' },
        { title: 'Nhận xét về sai lầm loại I, trang 5', body: 'Trang 5 ghi sai lầm loại I “là không đáng lo ngại”. Mức nghiêm trọng của mỗi loại sai lầm tùy bài toán. Điều chắc chắn là α được chọn trước và kiểm soát xác suất sai lầm loại I.' }],
      mistakes: ['Chọn H₁ theo dấu của số liệu mẫu thay vì theo câu hỏi của đề.', 'Dùng zα/2 cho kiểm định một phía.', 'Đọc p-value là xác suất H₀ đúng.', 'Kết luận “H₀ đúng” khi chưa bác bỏ được H₀.'],
      quickCheck: { questionHTML: 'Kiểm định với α = 0,05 cho p-value = 0,12. Kết luận nào đúng?', options: options('Chưa đủ bằng chứng bác bỏ H₀', 'H₀ đúng với xác suất 12%', 'Bác bỏ H₀', 'H₁ đã được chứng minh là sai'),
        hint: 'So sánh p-value với α, và nhớ p-value được tính khi giả sử H₀ đúng.', explanation: '0,12 > 0,05 nên chưa bác bỏ H₀. p-value không cho biết xác suất H₀ đúng.' },
      relatedTools: [tool('inference', 'day_cau', 'Ước lượng & Kiểm định')]
    },
    {
      id: 12, title: 'Kiểm định cho tỷ lệ', shortTitle: 'Kiểm định tỷ lệ',
      sourceNote: source(12, '2–6'),
      summary: 'Kiểm định một tỷ lệ p = p₀ và so sánh hai tỷ lệ p₁ = p₂ với mẫu lớn, một phía và hai phía.',
      keywords: ['kiểm định tỷ lệ', 'hai tỷ lệ', 'tỷ lệ gộp', 'miền bác bỏ', 'mức ý nghĩa'],
      prerequisites: 'Bài 10 và Bài 11.',
      objectives: [
        'Kiểm định một tỷ lệ bằng thống kê z với sai số chuẩn tính theo p₀.',
        'So sánh hai tỷ lệ bằng tỷ lệ gộp p̂.',
        'Chọn kiểm định một phía hay hai phía từ câu hỏi.'
      ],
      formulas: ['H₀: p = p₀', 'z = (p̂ − p₀) / √(p₀q₀ / n)', 'H₀: p₁ = p₂,   p̂ = (x₁ + x₂) / (n₁ + n₂)', 'z = (p̂₁ − p̂₂) / √(p̂q̂(1/n₁ + 1/n₂))', 'H₁: >  D = [zα; +∞)     H₁: ≠  |z| ≥ zα/2'],
      sections: [
        { id: 'x12-start', title: 'I. Thuốc mới có tốt hơn?', html:
          P('Thuốc cũ có tác dụng với 60% người dùng. Thuốc mới có tác dụng với 70 trong 100 người. Nếu thuốc mới chỉ ngang thuốc cũ, kết quả 70 người có hiếm không? Kéo số người trên mô hình để tìm mốc bắt đầu bác bỏ.') },
        { id: 'x12-one', title: 'II. Một tỷ lệ', html:
          EQ('z = ' + F('p̂ − p₀', '√(p₀q₀/n)')) + P('Mẫu số dùng <strong>p₀</strong>, vì ta tính dưới giả thiết H₀ đúng. Đây là điểm khác với khoảng tin cậy ở Bài 10, nơi dùng p̂.') +
          P('Bổ sung: xấp xỉ chuẩn đáng tin khi np₀ và nq₀ đều từ khoảng 5 trở lên.') },
        { id: 'x12-two', title: 'III. Hai tỷ lệ', html:
          P('Dưới H₀: p₁ = p₂, hai mẫu có chung một tỷ lệ nên gộp lại để ước lượng:') + EQ('p̂ = ' + F('x₁ + x₂', 'n₁ + n₂') + ', &nbsp; z = ' + F('p̂₁ − p̂₂', '√(p̂q̂(1/n₁ + 1/n₂))')) }
      ],
      examples: [
        { title: 'Ví dụ giáo án (trang 3): Thuốc an thần', statementHTML: 'p₀ = 0,6, n = 100, x = 70. Có thể tin thuốc mới tốt hơn không, với α = 0,04?',
          stepsHTML: ['Gọi p là tỷ lệ người thuốc mới có tác dụng. H₀: p = 0,6, H₁: p &gt; 0,6.', 'z = ' + F('0,7 − 0,6', '√(0,6·0,4/100)') + ' ≈ <strong>2,041</strong>.', 'Một phía nên z<sub>0,04</sub> ≈ 1,751 và D = [1,751; +∞). z ∈ D.', '<strong>Kết luận:</strong> với mức ý nghĩa 0,04, bác bỏ H₀. Có thể tin thuốc mới tốt hơn.'],
          toolLink: tool('inference', 'thuoc_moi', 'Mở trong công cụ kiểm định →') },
        { title: 'Ví dụ giáo án (trang 5): Cử tri thành phố và ngoại ô', statementHTML: '120 trên 200 cử tri thành phố và 240 trên 500 cử tri ngoại ô đồng ý. Tỷ lệ đồng ý có như nhau không, với α = 0,025?',
          stepsHTML: ['H₀: p₁ = p₂, H₁: p₁ ≠ p₂. p̂₁ = 0,6 và p̂₂ = 0,48.', 'Tỷ lệ gộp p̂ = ' + F('360', '700') + ' ≈ 0,5143.', 'z = ' + F('0,12', '√(0,5143·0,4857·(1/200 + 1/500))') + ' ≈ <strong>2,870</strong>.', 'Hai phía: z<sub>0,0125</sub> ≈ 2,241 nên z ∈ D.', '<strong>Kết luận:</strong> với mức ý nghĩa 0,025, tỷ lệ đồng ý ở hai khu vực khác nhau.'],
          toolLink: tool('inference', 'cu_tri', 'Mở trong công cụ kiểm định →') }
      ],
      mistakes: ['Thay p̂ vào mẫu số khi kiểm định một tỷ lệ.', 'Lấy trung bình cộng của p̂₁ và p̂₂ làm tỷ lệ gộp khi hai cỡ mẫu khác nhau.', 'Với nhận định “cùng lắm 1,5%”, chọn nhầm H₁: p < 0,015. Theo giáo án phải là p > 0,015.'],
      quickCheck: { questionHTML: 'Kiểm định H₀: p = 0,3 với n = 200. Sai số chuẩn trong thống kê z là biểu thức nào?', options: options('√(0,3·0,7/200)', '√(p̂q̂/200)', '0,3·0,7/200', '√(0,3/200)'),
        hint: 'Mọi phép tính của kiểm định đều giả sử H₀ đúng.', explanation: 'Khi H₀ đúng, p = 0,3 nên sai số chuẩn là √(p₀q₀/n) = √(0,3·0,7/200).' },
      relatedTools: [tool('inference', 'thuoc_moi', 'Ước lượng & Kiểm định')]
    },
    {
      id: 13, title: 'Hồi quy và tương quan tuyến tính', shortTitle: 'Hồi quy tuyến tính',
      sourceNote: source(13, '2–8') + ' Phần r, R² từ mẫu và quan hệ nhân quả do MathHelp bổ sung.',
      summary: 'Mô hình hồi quy tuyến tính đơn, phương pháp bình phương tối thiểu, công thức hệ số a, b, ước lượng phương sai s² và đọc phần dư.',
      keywords: ['hồi quy', 'tương quan', 'bình phương tối thiểu', 'phần dư', 'đường thẳng', 'hệ số góc', 'R²', 'nhân quả'],
      prerequisites: 'Bài 6 và Bài 8.',
      objectives: [
        'Tính a, b của đường hồi quy ŷ = a + bx từ số liệu.',
        'Dùng đường hồi quy để dự đoán và nêu giới hạn của dự đoán.',
        'Phân biệt tương quan với quan hệ nhân quả.'
      ],
      formulas: ['Y = α + βx + E,   ŷ = a + bx', 'b = Sxy / Sxx,    a = ȳ − b·x̄', 'Sxy = Σxᵢyᵢ − n·x̄·ȳ,  Sxx = Σxᵢ² − n·x̄²', 's² = SSE / (n − 2) = (Syy − b·Sxy) / (n − 2)', 'r = Sxy / √(Sxx·Syy),   R² = r²'],
      sections: [
        { id: 'x13-start', title: 'I. Vẽ đường thẳng qua đám điểm', html:
          P('Mưa càng nhiều thì bụi trong không khí càng ít. Kéo thanh “Hệ số góc b” để đường thẳng qua tâm dữ liệu đi sát các điểm nhất. Sau đó thay đổi lượng bụi ở điểm cuối và thử lại. SSE là tổng bình phương phần dư. Bạn hạ được SSE xuống bao nhiêu?') },
        { id: 'x13-model', title: 'II. Mô hình và bình phương tối thiểu', html:
          P('Mỗi quan sát có phần dư eᵢ = yᵢ − ŷᵢ, là khoảng cách theo <strong>chiều dọc</strong> tới đường thẳng. Chọn a, b làm cực tiểu:') + EQ('SSE = Σ(yᵢ − a − bxᵢ)²') +
          EQ('b = ' + F('S<sub>xy</sub>', 'S<sub>xx</sub>') + ', &nbsp; a = ȳ − bx̄') + P('Đường hồi quy luôn đi qua điểm (x̄; ȳ). Không tính được b khi mọi xᵢ bằng nhau.') +
          P('Đây chính là phép chiếu véc tơ y lên không gian cột của ma trận [1 | x]. Xem <a href="#/lesson/9">Bài 9, môn Đại số tuyến tính</a> (liên kết này chuyển sang môn khác).') },
        { id: 'x13-r', title: 'III. Đọc r, R² và phần dư', html:
          P('r cùng dấu với b và đo mức độ các điểm nằm sát một đường thẳng. R² là tỷ lệ biến động của y được đường thẳng giải thích. Phần dư nên rải ngẫu nhiên quanh 0; nếu chúng tạo thành đường cong thì mô hình đường thẳng chưa phù hợp.') +
          P('<strong>Tương quan không phải nhân quả.</strong> Lượng kem bán ra và số vụ đuối nước cùng tăng vào mùa hè, nhưng không cái nào gây ra cái kia.') }
      ],
      examples: [
        { title: 'Ví dụ giáo án (trang 8): Lượng mưa và ô nhiễm', statementHTML: 'x là lượng mưa (0,01 cm), y là lượng hạt ô nhiễm (mcg/cum).' + TABLE(['x', '4,3', '4,5', '5,9', '5,6', '6,1', '5,2', '3,8', '2,1', '7,5'], [['y', '126', '121', '116', '118', '114', '118', '132', '141', '108']]) + 'Tìm đường hồi quy và dự đoán y khi x = 4,8.',
          stepsHTML: ['n = 9, x̄ = 5, ȳ ≈ 121,5556. S<sub>xx</sub> = 19,26 và S<sub>xy</sub> = −121,8.', 'b = ' + F('−121,8', '19,26') + ' ≈ <strong>−6,3240</strong>.', 'a = 121,5556 + 6,3240·5 ≈ <strong>153,1755</strong>. Đường hồi quy: ŷ = 153,1755 − 6,3240x.', 'Tại x = 4,8: ŷ ≈ 153,1755 − 30,3551 ≈ <strong>122,82</strong>. Hệ số tương quan r ≈ −0,979.', '<strong>Kết luận:</strong> mưa thêm một đơn vị thì lượng hạt giảm trung bình khoảng 6,3 đơn vị, trong phạm vi x từ 2,1 đến 7,5.'],
          toolLink: tool('descriptive', 'luong_mua', 'Mở dữ liệu trong công cụ →') }
      ],
      mistakes: ['Tính b = Sxy/Syy thay vì Sxy/Sxx.', 'Dự đoán cho x nằm xa ngoài phạm vi dữ liệu.', 'Kết luận x gây ra y chỉ vì |r| gần 1.', 'Đo phần dư theo đường vuông góc với đường thẳng thay vì theo chiều dọc.'],
      quickCheck: { questionHTML: 'Đường hồi quy là ŷ = 10 − 2x. Quan sát (3; 5) có phần dư bằng bao nhiêu?', options: options('1', '−1', '4', '5'),
        hint: 'e = y − ŷ, với ŷ tính tại x = 3.', explanation: 'ŷ = 10 − 6 = 4 nên e = 5 − 4 = 1. Điểm nằm trên đường thẳng 1 đơn vị.' },
      relatedTools: [tool('descriptive', 'luong_mua', 'Phân tích dữ liệu')]
    },
    {
      id: 14, title: 'Khoảng tin cậy cho hệ số đường hồi quy và dự báo', shortTitle: 'Dự báo hồi quy',
      sourceNote: source(14, '2–4'),
      summary: 'Khoảng tin cậy cho α và β, khoảng tin cậy cho trung bình của Y tại x₀ và khoảng dự đoán cho một giá trị mới của Y.',
      keywords: ['hồi quy', 'khoảng tin cậy', 'khoảng dự đoán', 'dự báo', 'hệ số góc', 'bậc tự do n − 2'],
      prerequisites: 'Bài 9 và Bài 13.',
      objectives: [
        'Lập khoảng tin cậy cho α và β với bậc tự do n − 2.',
        'Phân biệt khoảng cho trung bình của Y với khoảng dự đoán một giá trị Y.',
        'Giải thích vì sao dự báo kém chính xác khi x₀ xa x̄.'
      ],
      formulas: ['b ± tα/2 · s / √Sxx               // cho β', 'a ± tα/2 · s · √(Σxᵢ² / (n·Sxx))   // cho α', 'ŷ₀ ± tα/2 · s · √(1/n + (x₀−x̄)²/Sxx)      // trung bình', 'ŷ₀ ± tα/2 · s · √(1 + 1/n + (x₀−x̄)²/Sxx)  // một giá trị', 'Bậc tự do v = n − 2'],
      sections: [
        { id: 'x14-start', title: 'I. Dự báo ngày mai hay dự báo trung bình?', html:
          P('Lượng mưa ngày mai là 4,8 đơn vị. Bạn muốn biết lượng hạt <em>trung bình</em> của mọi ngày mưa 4,8, hay lượng hạt của <em>đúng ngày mai</em>? Kéo x₀ trên mô hình và so sánh hai dải.') },
        { id: 'x14-coef', title: 'II. Khoảng tin cậy cho hệ số', html:
          EQ('b ± ' + tHalf + '·' + F('s', '√S<sub>xx</sub>') + ', &nbsp;&nbsp; a ± ' + tHalf + '·s·√' + F('Σxᵢ²', 'n·S<sub>xx</sub>')) + P('Bậc tự do là <strong>n − 2</strong> vì đã ước lượng hai hệ số. Nếu khoảng của β không chứa 0, dữ liệu cho thấy y thay đổi tuyến tính theo x.') },
        { id: 'x14-pred', title: 'III. Hai loại dự báo', html:
          TABLE(['', 'Trung bình của Y tại x₀', 'Một giá trị Y tại x₀'], [['Dưới căn', '1/n + (x₀ − x̄)²/S<sub>xx</sub>', '1 + 1/n + (x₀ − x̄)²/S<sub>xx</sub>'], ['Độ rộng', 'Hẹp hơn', 'Luôn rộng hơn']]) +
          P('Số 1 thêm vào là biến động của riêng một quan sát, nên không mất đi dù mẫu rất lớn. Cả hai khoảng hẹp nhất tại x₀ = x̄.') +
          P('Giả thiết: sai số E độc lập, có phân phối chuẩn và cùng phương sai với mọi x.') }
      ],
      examples: [
        { title: 'Ví dụ giáo án (trang 4): Lượng mưa, độ tin cậy 98%', statementHTML: 'Dùng số liệu lượng mưa ở Bài 13. Lập khoảng tin cậy 98% cho β, cho trung bình của Y và khoảng dự đoán của Y tại x₀ = 4,8.',
          stepsHTML: ['SSE ≈ 33,9605 nên s = √(33,9605/7) ≈ 2,2026. Bậc tự do 7, t<sub>0,01</sub> = 2,998.', 'β: −6,3240 ± 2,998·' + F('2,2026', '√19,26') + ', tức <strong>−7,829 &lt; β &lt; −4,819</strong>.', 'α: <strong>145,337 &lt; α &lt; 161,014</strong>.', 'Trung bình tại 4,8: 122,820 ± 2,222, tức <strong>(120,599; 125,042)</strong>.', 'Một ngày tại 4,8: 122,820 ± 6,967, tức <strong>(115,853; 129,787)</strong>.', '<strong>Kết luận:</strong> β chắc chắn âm ở độ tin cậy 98%. Dự báo cho một ngày cụ thể rộng gấp hơn ba lần dự báo cho trung bình.'],
          toolLink: tool('descriptive', 'luong_mua', 'Mở dữ liệu trong công cụ →') }
      ],
      mistakes: ['Dùng bậc tự do n − 1 thay vì n − 2.', 'Dùng khoảng của trung bình để dự báo một quan sát đơn lẻ.', 'Quên số 1 dưới dấu căn của khoảng dự đoán.'],
      quickCheck: { questionHTML: 'Cùng dữ liệu, cùng x₀ và độ tin cậy, khoảng nào rộng hơn?', options: options('Khoảng dự đoán cho một giá trị Y', 'Khoảng tin cậy cho trung bình của Y', 'Hai khoảng bằng nhau', 'Tùy dấu của b'),
        hint: 'So sánh hai biểu thức dưới dấu căn.', explanation: 'Khoảng dự đoán có thêm số 1 dưới căn, thể hiện biến động của riêng một quan sát, nên luôn rộng hơn.' },
      relatedTools: [tool('descriptive', 'luong_mua', 'Phân tích dữ liệu')]
    }
  ];

  const rotate = (list, by) => [...list.slice(by), ...list.slice(0, by)].map((option, i) => ({ id: 'abcd'[i], ...option }));
  const CORE = global.MathHelpCourses.get('xstk').coreIds;
  global.XSTK_LESSONS = LESSONS.map(lesson => ({
    relatedTools: [], ...lesson,
    code: 'Bài ' + lesson.id,
    quickCheck: { ...lesson.quickCheck, options: rotate(lesson.quickCheck.options, lesson.id * 3 % 4) },
    isCore: CORE.includes(lesson.id),
    group: global.MathHelpCourses.get('xstk').chapters.find(ch => ch.ids.includes(lesson.id)).title
  }));
})(typeof window === 'undefined' ? globalThis : window);
