/* ==========================================================================
   MathHelp — 42 câu luyện tập Xác suất thống kê: mỗi bài hai câu trắc nghiệm và
   một câu nhập số, từ nhận biết đến vận dụng. Câu hỏi do MathHelp biên soạn theo
   phạm vi và ký hiệu của giáo án.
   ========================================================================== */
(function (global) {
  'use strict';

  const F = global.MathRender.fracHTML;
  const LEVELS = ['Nhận biết', 'Thông hiểu', 'Vận dụng'];
  const HINTS = { prob: 'Ví dụ 0,25 hoặc 1/4', num: 'Ví dụ 1,25', whole: 'Một số nguyên' };

  // [đề, đáp án đúng, ba phương án sai, gợi ý, lời giải]
  const mcq = (title, questionHTML, right, wrong, hint, solutionHTML) => ({ type: 'mcq', title, questionHTML, right, wrong, hint, solutionHTML });
  const num = (title, questionHTML, answer, tolerance, unit, hint, solutionHTML) =>
    ({ type: 'numeric', title, questionHTML, answer, tolerance, unitHint: HINTS[unit], hint, solutionHTML });

  // Thứ tự trong mỗi bài là thứ tự mức độ.
  const BANK = {
    1: [
      mcq('Nhận ra cách đếm', 'Lấy cùng một lúc 4 quân bài từ bộ 52 quân. Số phần tử của không gian mẫu là:', 'C(52; 4)', ['A(52; 4)', '52⁴', '4!'],
        'Lấy cùng một lúc thì có thứ tự không?', 'Lấy cùng lúc nên không có thứ tự và không hoàn lại. |Ω| = C(52; 4) = <strong>270 725</strong>.'),
      num('Hai bóng khác màu', 'Hộp có 4 bóng đỏ và 6 bóng xanh. Lấy đồng thời 2 bóng. Tính xác suất hai bóng <strong>khác màu</strong>. Làm tròn 4 chữ số thập phân hoặc nhập phân số.', 24 / 45, 6e-4, 'prob',
        '|Ω| = C(10; 2). Muốn khác màu phải chọn 1 đỏ và 1 xanh.', '|Ω| = 45, |A| = 4·6 = 24. P = ' + F('24', '45') + ' = ' + F('8', '15') + ' ≈ <strong>0,5333</strong>.'),
      mcq('Biến cố đối', 'Tung một đồng xu cân đối 4 lần. Xác suất xuất hiện ít nhất một mặt ngửa là:', '15/16', ['1/16', '4/16', '1/2'],
        'Biến cố đối của “ít nhất một mặt ngửa” là gì?', 'P(không có mặt ngửa) = (1/2)⁴ = 1/16, nên P = 1 − 1/16 = <strong>15/16</strong>.')
    ],
    2: [
      mcq('Đọc ký hiệu có điều kiện', 'A là “người được chọn mắc bệnh”, B là “xét nghiệm dương tính”. P(A|B) là xác suất:', 'mắc bệnh, biết rằng xét nghiệm dương tính', ['xét nghiệm dương tính, biết rằng mắc bệnh', 'vừa mắc bệnh vừa dương tính', 'mắc bệnh hoặc dương tính'],
        'Phần đứng sau dấu | là điều đã biết.', 'P(A|B) lấy B làm điều đã biết và hỏi khả năng của A.'),
      num('Phế phẩm từ máy nào?', 'Máy 1 làm 60% sản phẩm với tỷ lệ lỗi 1%, máy 2 làm 40% với tỷ lệ lỗi 3%. Chọn được một sản phẩm lỗi. Tính xác suất nó do <strong>máy 2</strong> làm ra. Nhập số trong [0; 1], làm tròn 4 chữ số thập phân, hoặc nhập phân số.', 2 / 3, 6e-4, 'prob',
        'Tính P(lỗi) trước bằng công thức xác suất đầy đủ.', 'P(lỗi) = 0,6·0,01 + 0,4·0,03 = 0,018. P(máy 2 | lỗi) = ' + F('0,012', '0,018') + ' = ' + F('2', '3') + ' ≈ <strong>0,6667</strong>.'),
      mcq('Tác động của tỷ lệ nền', 'Một máy phát hiện 99% sản phẩm lỗi và báo nhầm 5% sản phẩm tốt. Giữ nguyên máy, tỷ lệ lỗi của lô tăng từ 1% lên 10%. P(lỗi | báo lỗi) thay đổi thế nào?', 'Tăng từ khoảng 16,7% lên 68,75%', ['Giữ nguyên 99%', 'Tăng từ 1% lên 10%', 'Giảm vì có nhiều báo nhầm hơn'],
        'Lập bảng cho 10 000 sản phẩm ở mỗi trường hợp.', '1%: 99/(99 + 495) ≈ 16,7%. 10%: 990/(990 + 450) = <strong>68,75%</strong>. P(báo lỗi | lỗi) vẫn là 99%.')
    ],
    3: [
      mcq('Điều kiện của hàm xác suất', 'Bảng nào có thể là hàm xác suất của một biến rời rạc nhận các giá trị 0, 1, 2?', '0,2; 0,5; 0,3', ['0,2; 0,5; 0,4', '−0,1; 0,6; 0,5', '0,3; 0,3; 0,3'],
        'Có hai điều kiện: không âm và tổng bằng 1.', 'Chỉ 0,2 + 0,5 + 0,3 = <strong>1</strong> và mọi giá trị không âm.'),
      mcq('Dấu bằng có quan trọng?', 'X chỉ nhận giá trị nguyên và P(X = 3) = 0,1. So sánh P(X &lt; 3) và P(X ≤ 3):', 'P(X ≤ 3) lớn hơn đúng 0,1', ['Hai xác suất bằng nhau', 'P(X < 3) lớn hơn đúng 0,1', 'Không so sánh được'],
        'P(X ≤ 3) = P(X < 3) + P(X = 3).', 'X rời rạc nên giá trị tại điểm 3 có xác suất dương. P(X ≤ 3) = P(X &lt; 3) + <strong>0,1</strong>.'),
      num('Mật độ bậc nhất', 'X có mật độ f(x) = kx trên (0; 4) và bằng 0 ở ngoài. Tính P(X &lt; 2).', 0.25, 1e-3, 'prob',
        'Tìm k từ điều kiện diện tích bằng 1.', '∫₀⁴ kx dx = 8k = 1 nên k = 1/8. P(X &lt; 2) = ∫₀² ' + F('x', '8') + 'dx = ' + F('4', '16') + ' = <strong>0,25</strong>.')
    ],
    4: [
      mcq('Tính chất của kỳ vọng', 'Biết E(X) = 5. Giá trị E(3X − 4) là:', '11', ['15', '41', '19'], 'E(aX + b) = aE(X) + b.', 'E(3X − 4) = 3·5 − 4 = <strong>11</strong>.'),
      num('Phương sai từ bảng', 'X có P(X = 0) = 0,5; P(X = 1) = 0,3; P(X = 2) = 0,2. Tính D(X), làm tròn 2 chữ số thập phân.', 0.61, 5e-3, 'num',
        'Tính E(X) và E(X²) trước.', 'E(X) = 0,3 + 0,4 = 0,7. E(X²) = 0,3 + 0,8 = 1,1. D(X) = 1,1 − 0,49 = <strong>0,61</strong>.'),
      mcq('Cùng kỳ vọng, khác phân tán', 'Hai cách đầu tư có cùng lãi kỳ vọng 5 triệu đồng, độ lệch chuẩn lần lượt 1 và 4 triệu. Nhận xét nào đúng?', 'Trung bình dài hạn như nhau, cách thứ hai biến động mạnh hơn', ['Cách thứ hai lãi nhiều hơn', 'Hai cách giống nhau hoàn toàn', 'Cách thứ nhất chắc chắn lãi 5 triệu'],
        'Kỳ vọng và độ lệch chuẩn trả lời hai câu hỏi khác nhau.', 'Kỳ vọng bằng nhau nên trung bình dài hạn như nhau. Độ lệch chuẩn lớn hơn nghĩa là kết quả từng lần <strong>dao động nhiều hơn</strong>.')
    ],
    5: [
      mcq('Tìm phân phối biên duyên', 'Có bảng phân phối đồng thời của (X; Y). Muốn tìm P(X = 1), ta:', 'cộng mọi ô có X = 1', ['cộng mọi ô có Y = 1', 'lấy ô có X = 1 và Y = 1', 'chia ô X = 1, Y = 1 cho tổng cột'],
        'Y nhận giá trị nào cũng được.', 'P(X = 1) = Σ P(X = 1, Y = y) trên mọi y, tức <strong>cộng cả hàng</strong> X = 1.'),
      num('Xác suất có điều kiện từ bảng', 'P(X=0, Y=0) = 0,1; P(X=0, Y=1) = 0,3; P(X=1, Y=0) = 0,2; P(X=1, Y=1) = 0,4. Tính <strong>P(X = 1 | Y = 0)</strong>, làm tròn 4 chữ số thập phân hoặc nhập phân số.', 2 / 3, 6e-4, 'prob',
        'Tổng của các ô có Y = 0 là bao nhiêu?', 'P(Y = 0) = 0,1 + 0,2 = 0,3. P(X = 1 | Y = 0) = ' + F('0,2', '0,3') + ' ≈ <strong>0,6667</strong>.'),
      mcq('Kiểm tra độc lập', 'Trong một bảng 2×2 có P(X = 0) = 0,4, P(Y = 0) = 0,3 và P(X = 0, Y = 0) = 0,1. Kết luận:', 'X và Y phụ thuộc vì 0,1 ≠ 0,12', ['X và Y độc lập vì 0,1 > 0', 'X và Y xung khắc', 'Cần biết thêm ba ô còn lại'],
        'Chỉ cần một ô khác tích hai xác suất biên.', '0,4·0,3 = 0,12 ≠ 0,1 nên X, Y <strong>phụ thuộc</strong>. Một ô sai là đủ.')
    ],
    6: [
      mcq('Dấu của covariance', 'σ<sub>XY</sub> &lt; 0 cho biết điều gì?', 'X lớn thường đi cùng Y nhỏ', ['X và Y độc lập', 'X luôn nhỏ hơn Y', 'E(XY) < 0'],
        'Nghĩ về dấu của (X − μ_X)(Y − μ_Y).', 'Covariance âm nghĩa là hai biến có xu hướng thay đổi <strong>ngược chiều</strong>.'),
      num('Tính covariance', 'X, Y nhận 0 hoặc 1 với P(0; 0) = 0,3; P(0; 1) = 0,2; P(1; 0) = 0,1; P(1; 1) = 0,4 (viết theo thứ tự X; Y). Tính <strong>σ<sub>XY</sub></strong>.', 0.1, 1e-3, 'num',
        'E(XY) chỉ có đóng góp từ ô (1; 1).', 'E(XY) = 0,4. E(X) = 0,5, E(Y) = 0,6. σ<sub>XY</sub> = 0,4 − 0,3 = <strong>0,1</strong>.'),
      mcq('Đổi đơn vị đo', 'X đo bằng mét được đổi sang xentimét (nhân 100), Y giữ nguyên. Điều gì xảy ra?', 'Covariance nhân 100, ρ không đổi', ['Cả hai cùng nhân 100', 'Cả hai không đổi', 'Covariance không đổi, ρ chia 100'],
        'Hệ số tương quan không phụ thuộc đơn vị đo.', 'σ<sub>XY</sub> và σ<sub>X</sub> cùng nhân 100 nên tỷ số <strong>ρ giữ nguyên</strong>.')
    ],
    7: [
      mcq('Chọn mô hình', 'Hộp 20 sản phẩm có 4 phế phẩm. Lấy cùng lúc 5 sản phẩm, X là số phế phẩm lấy được. X có phân phối:', 'siêu bội với N = 20, n = 5, k = 4', ['nhị thức với n = 5, p = 0,2', 'chuẩn với μ = 1', 'nhị thức với n = 20, p = 0,2'],
        'Lấy cùng lúc thì các lần lấy có độc lập không?', 'Lấy cùng lúc từ tập nhỏ nên các lần lấy không độc lập. X có phân phối <strong>siêu bội</strong>.'),
      mcq('Đổi “ít nhất” thành phần bù', 'X có phân phối nhị thức. P(X ≥ 3) bằng:', '1 − P(X ≤ 2)', ['1 − P(X ≤ 3)', 'P(X ≤ 3)', '1 − P(X = 3)'],
        'Phần bù của {3, 4, 5, …} là tập nào?', 'Phần bù là {0, 1, 2} nên P(X ≥ 3) = 1 − <strong>P(X ≤ 2)</strong>.'),
      num('Chuẩn hóa', 'X ~ N(50; 4), với độ lệch chuẩn 4. Tính <strong>P(X &lt; 56)</strong>, làm tròn 4 chữ số thập phân.', 0.9331927987, 6e-4, 'prob',
        'Tính z = (56 − 50)/4 rồi tra bảng A3.', 'z = 6/4 = 1,5. P(X &lt; 56) = Φ(1,5) ≈ <strong>0,9332</strong>.')
    ],
    8: [
      mcq('Mẫu số của phương sai mẫu', 'Dữ liệu là một mẫu cỡ n. Phương sai mẫu s² chia tổng bình phương độ lệch cho:', 'n − 1', ['n', 'n + 1', '√n'],
        'Xem công thức s² trong bài.', 's² = Σ(xᵢ − x̄)²/<strong>(n − 1)</strong>. Chia cho n chỉ dùng khi có toàn bộ tổng thể.'),
      num('Tính phương sai mẫu', 'Mẫu gồm 4; 6; 8; 10. Tính phương sai mẫu <strong>s²</strong>, làm tròn 2 chữ số thập phân.', 20 / 3, 6e-3, 'num',
        'Trung bình mẫu là 7.', 'Các độ lệch −3, −1, 1, 3 có tổng bình phương 20. s² = ' + F('20', '3') + ' ≈ <strong>6,67</strong>.'),
      mcq('Hiểu định lý giới hạn trung tâm', 'Thu nhập trong một thành phố lệch phải rất mạnh. Lấy nhiều mẫu ngẫu nhiên cỡ 100. Phát biểu nào đúng?', 'Các trung bình mẫu có phân phối xấp xỉ chuẩn', ['Thu nhập của 100 người trong mỗi mẫu có phân phối chuẩn', 'Thu nhập cả thành phố trở thành phân phối chuẩn', 'Mọi mẫu có cùng trung bình'],
        'Định lý nói về đại lượng nào?', 'Định lý giới hạn trung tâm nói về phân phối của <strong>trung bình mẫu</strong>, không nói về dữ liệu gốc.')
    ],
    9: [
      mcq('Chọn z hay t', 'Mẫu cỡ 16 từ tổng thể xấp xỉ chuẩn, chưa biết σ. Khoảng tin cậy cho μ dùng giá trị tới hạn của:', 'phân phối t với 15 bậc tự do', ['phân phối chuẩn tắc', 'phân phối t với 16 bậc tự do', 'phân phối nhị thức'],
        'n < 30 và phải dùng s thay cho σ.', 'Chưa biết σ và n &lt; 30 nên dùng <strong>t bậc n − 1 = 15</strong>.'),
      num('Sai số của ước lượng', 'n = 64, x̄ = 120, biết σ = 16. Với độ tin cậy 95% (z = 1,96), tính <strong>sai số ε</strong>, làm tròn 2 chữ số thập phân.', 3.92, 6e-3, 'num',
        'ε = z·σ/√n.', 'ε = 1,96·' + F('16', '8') + ' = <strong>3,92</strong>. Khoảng tin cậy là (116,08; 123,92).'),
      mcq('Đọc khoảng cho hiệu hai trung bình', 'Khoảng tin cậy 95% cho μ₁ − μ₂ là (−1,2; 3,4). Kết luận phù hợp:', 'Dữ liệu chưa cho thấy hai trung bình khác nhau', ['μ₁ chắc chắn lớn hơn μ₂', 'Hai trung bình bằng nhau', 'μ₁ − μ₂ = 1,1'],
        'Số 0 có nằm trong khoảng không?', 'Khoảng chứa 0 nên hiệu bằng 0 vẫn phù hợp với dữ liệu. Điều đó <strong>không chứng minh</strong> hai trung bình bằng nhau.')
    ],
    10: [
      mcq('Ước lượng điểm', 'Trong 250 người được hỏi có 90 người đồng ý. Ước lượng điểm của tỷ lệ đồng ý là:', '0,36', ['0,9', '2,78', '0,64'], 'p̂ = x/n.', 'p̂ = 90/250 = <strong>0,36</strong>.'),
      mcq('Giảm sai số', 'Giữ nguyên p̂ và độ tin cậy. Muốn sai số ε giảm còn một nửa, cỡ mẫu phải:', 'tăng gấp 4', ['tăng gấp 2', 'giảm một nửa', 'tăng gấp √2'],
        'n nằm dưới dấu căn trong công thức của ε.', 'ε tỷ lệ với 1/√n. Muốn ε chia 2 thì √n nhân 2, tức n <strong>nhân 4</strong>.'),
      num('Cỡ mẫu khi chưa biết p̂', 'Chưa có thông tin về p. Với độ tin cậy 95% (z = 1,96), tìm <strong>cỡ mẫu tối thiểu</strong> để sai số không quá 0,05.', 385, 1e-3, 'whole',
        'Dùng n = [z²/(4ε²)] + 1.', F('1,96²', '4·0,05²') + ' = 384,16. Phần nguyên cộng 1 được <strong>385</strong>.')
    ],
    11: [
      mcq('Viết giả thuyết', 'Hãng sản xuất nói lượng chất béo trung bình <em>nhiều nhất</em> 1,5 mg. Theo giáo án, cặp giả thuyết để kiểm định là:', 'H₀: μ = 1,5; H₁: μ > 1,5', ['H₀: μ = 1,5; H₁: μ < 1,5', 'H₀: μ > 1,5; H₁: μ = 1,5', 'H₀: μ = 1,5; H₁: μ ≠ 1,5'],
        '“Nhiều nhất” cùng loại với “cùng lắm”, “không quá”.', 'Muốn bác bỏ lời nói “nhiều nhất 1,5” phải có bằng chứng μ lớn hơn 1,5, nên <strong>H₁: μ &gt; 1,5</strong>.'),
      num('Tính chỉ tiêu kiểm định', 'n = 16, x̄ = 53, s = 8, kiểm định H₀: μ = 50. Tính giá trị <strong>t</strong>.', 1.5, 1e-3, 'num',
        't = (x̄ − μ₀)/(s/√n).', 't = ' + F('53 − 50', '8/4') + ' = <strong>1,5</strong>, với 15 bậc tự do.'),
      mcq('Hiểu p-value', 'Một kiểm định cho p-value = 0,03. Câu nào diễn giải đúng?', 'Nếu H₀ đúng, xác suất thu được kết quả ít nhất cực đoan như vậy là 3%', ['Xác suất H₀ đúng là 3%', 'Xác suất H₁ đúng là 97%', 'Nếu lặp lại, 3% số lần sẽ cho cùng kết quả'],
        'p-value được tính dưới giả thiết nào?', 'p-value tính <strong>khi giả sử H₀ đúng</strong>, nên không phải xác suất của H₀ hay H₁.')
    ],
    12: [
      num('Kiểm định một tỷ lệ', 'n = 100, x = 58, kiểm định H₀: p = 0,5. Tính giá trị <strong>z</strong>.', 1.6, 1e-3, 'num',
        'Mẫu số là √(p₀q₀/n).', 'z = ' + F('0,58 − 0,5', '√(0,25/100)') + ' = ' + F('0,08', '0,05') + ' = <strong>1,6</strong>.'),
      mcq('Tỷ lệ gộp', 'Mẫu 1 có 30 trên 100, mẫu 2 có 90 trên 200. Tỷ lệ gộp p̂ khi kiểm định p₁ = p₂ là:', '0,4', ['0,375', '0,3', '0,45'],
        'Gộp số phần tử và gộp cỡ mẫu.', 'p̂ = (30 + 90)/(100 + 200) = <strong>0,4</strong>. Trung bình cộng 0,375 bỏ qua việc hai mẫu khác cỡ.'),
      mcq('Kết luận kiểm định một phía', 'H₀: p = 0,015, H₁: p &gt; 0,015, α = 0,05 (z tới hạn 1,645). Tính được z = 1,30. Kết luận:', 'Chưa đủ bằng chứng bác bỏ H₀', ['Bác bỏ H₀', 'p chắc chắn bằng 0,015', 'Phải đổi sang kiểm định hai phía'],
        'Miền bác bỏ là [1,645; +∞).', '1,30 &lt; 1,645 nên z không thuộc miền bác bỏ. <strong>Chưa đủ bằng chứng</strong> bác bỏ H₀.')
    ],
    13: [
      mcq('Phần dư', 'Phương pháp bình phương tối thiểu chọn a, b để cực tiểu đại lượng nào?', 'Tổng bình phương các độ lệch yᵢ − ŷᵢ', ['Tổng các độ lệch yᵢ − ŷᵢ', 'Tổng bình phương các khoảng cách vuông góc tới đường thẳng', 'Khoảng cách lớn nhất tới đường thẳng'],
        'SSE viết tắt cho tổng của cái gì?', 'SSE = Σ(yᵢ − ŷᵢ)², tính theo <strong>chiều dọc</strong>.'),
      num('Hệ số góc', 'Dữ liệu (1; 2), (2; 3), (3; 5), (4; 6). Tính <strong>hệ số góc b</strong> của đường hồi quy.', 1.4, 1e-3, 'num',
        'x̄ = 2,5 và ȳ = 4.', 'S<sub>xy</sub> = 3 + 0,5 + 0,5 + 3 = 7, S<sub>xx</sub> = 5. b = 7/5 = <strong>1,4</strong>.'),
      mcq('Tương quan và nhân quả', 'Số lính cứu hỏa đến hiện trường và thiệt hại do cháy có r = 0,8. Nhận xét nào hợp lý?', 'Độ lớn đám cháy có thể làm cả hai cùng tăng', ['Nhiều lính cứu hỏa gây thiệt hại lớn hơn', 'r = 0,8 chứng minh quan hệ nhân quả', 'r = 0,8 nghĩa là 80% số điểm nằm trên đường thẳng'],
        'Có yếu tố thứ ba nào ảnh hưởng tới cả hai không?', 'Đám cháy lớn cần nhiều người và cũng gây thiệt hại nhiều. Tương quan <strong>không chứng minh</strong> nhân quả.')
    ],
    14: [
      mcq('Bậc tự do', 'Hồi quy tuyến tính đơn với n = 12 cặp số liệu. Khoảng tin cậy cho β dùng phân phối t với số bậc tự do:', '10', ['11', '12', '2'], 'Đã ước lượng hai hệ số từ dữ liệu.', 'Bậc tự do v = n − 2 = <strong>10</strong>.'),
      num('Sai số khi ước lượng β', 'n = 10, b = 2, s = 1,5, S<sub>xx</sub> = 25. Với độ tin cậy 95% (t<sub>0,025</sub> = 2,306, bậc 8), tính sai số <strong>ε = t·s/√S<sub>xx</sub></strong>, làm tròn 3 chữ số thập phân.', 0.6918, 2e-3, 'num',
        '√25 = 5.', 'ε = 2,306·' + F('1,5', '5') + ' ≈ <strong>0,692</strong>. Khoảng tin cậy cho β là (1,308; 2,692), không chứa 0.'),
      mcq('Khi mẫu rất lớn', 'Tăng n lên rất lớn. Khoảng dự đoán cho <em>một giá trị</em> Y tại x₀ sẽ:', 'không co về 0 vì vẫn còn biến động của từng quan sát', ['co về 0', 'rộng ra vô hạn', 'trùng với khoảng cho trung bình của Y'],
        'Xem số 1 dưới dấu căn.', 'Khi n lớn, 1/n và (x₀ − x̄)²/S<sub>xx</sub> tiến về 0 nhưng <strong>số 1 vẫn còn</strong>.')
    ]
  };

  const pad = n => String(n).padStart(2, '0');
  global.XSTK_QUIZZES = Object.entries(BANK).flatMap(([lesson, items]) => items.map(({ right, wrong, ...item }, i) => {
    const lessonId = Number(lesson);
    const quiz = { id: 'xstk-q' + pad(lessonId) + '-' + pad(i + 1), lessonId, level: LEVELS[i], ...item };
    if (item.type !== 'mcq') return quiz;
    // Dời vị trí đáp án đúng theo một quy tắc cố định để không dồn vào phương án A.
    const all = [{ text: right, correct: true }, ...wrong.map(text => ({ text, correct: false }))];
    const by = (lessonId + i) % 4;
    return { ...quiz, options: [...all.slice(by), ...all.slice(0, by)].map((option, k) => ({ id: 'abcd'[k], ...option })) };
  }));

  // Giữ nguyên số thứ tự cũ. Mỗi bài có hai câu ở mỗi mức.
  const extra = {
    1: [
      [0,"Không gian mẫu","Tung đồng thời 3 đồng xu phân biệt. Có bao nhiêu kết quả?",8,"Mỗi đồng có hai mặt.","Theo quy tắc nhân có 2 × 2 × 2 = 8 kết quả."],
      [1,"Biến cố đối","Xác suất trễ xe là 0,18. Xác suất không trễ là bao nhiêu?",0.82,"Tổng hai xác suất bằng 1.","Lấy 1 − 0,18 = 0,82."],
      [2,"Tổng hai mặt","Gieo hai xúc xắc cân đối độc lập. Xác suất tổng ít nhất 11 là bao nhiêu?",0.08333333333333333,"Đếm cả hai thứ tự.","Có (5,6), (6,5), (6,6) trong 36 cặp nên xác suất là 3/36."]
    ],
    2: [
      [0,"Giao độc lập","Hai biến cố độc lập có xác suất 0,4 và 0,5. Tính xác suất giao.",0.2,"Nhân hai xác suất.","0,4 × 0,5 = 0,2."],
      [1,"Biết điều kiện","P(A ∩ B) = 0,12 và P(B) = 0,3. Tính P(A khi biết B).",0.4,"Giới hạn mẫu trong B.","Chia 0,12 cho 0,3 được 0,4."],
      [2,"Bayes","Hai máy làm lượng sản phẩm bằng nhau. Tỷ lệ lỗi là 2% và 6%. Biết hàng lỗi, tính xác suất do máy thứ hai làm.",0.75,"So sánh lượng hàng lỗi.","Trong 100 sản phẩm mỗi máy có 2 và 6 sản phẩm lỗi theo tỷ lệ. Máy hai chiếm 6/8 = 0,75."]
    ],
    3: [
      [0,"Hàm phân phối","Nếu F(4) = 0,7, tính P(X > 4).",0.3,"Lấy biến cố đối.","P(X ≤ 4) = 0,7 nên phần còn lại là 0,3."],
      [1,"Khoảng giá trị","F(1) = 0,2 và F(3) = 0,85. Tính P(1 < X ≤ 3).",0.65,"Lấy hiệu hai giá trị F.","F(3) − F(1) = 0,85 − 0,2 = 0,65."],
      [2,"Chuẩn hóa mật độ","Mật độ bằng cx trên [0,4], ngoài khoảng bằng 0. Tính c.",0.125,"Tích phân mật độ bằng 1.","Tích phân bằng c × 4²/2 = 8c, nên c = 1/8."]
    ],
    4: [
      [0,"Phương sai hằng","Biến luôn nhận giá trị 9 có phương sai bao nhiêu?",0,"Xét độ lệch khỏi kỳ vọng.","Mọi độ lệch đều bằng 0, nên phương sai bằng 0."],
      [1,"Kỳ vọng","X nhận 2 và 10 với xác suất 0,75 và 0,25. Tìm E(X).",4,"Tính trung bình có trọng số.","2 × 0,75 + 10 × 0,25 = 4."],
      [2,"Đổi đơn vị","Var(X) = 5. Tính Var(3X − 2).",45,"Bình phương hệ số nhân.","Hằng số cộng không ảnh hưởng. Phương sai mới là 3² × 5 = 45."]
    ],
    5: [
      [0,"Biên hàng","Một hàng của bảng xác suất chung gồm 0,12 và 0,28. Tìm xác suất biên của hàng.",0.4,"Cộng các ô của hàng.","0,12 + 0,28 = 0,4."],
      [1,"Ô còn thiếu","Ba ô trong bảng xác suất 2 × 2 là 0,1, 0,25 và 0,35. Tính ô cuối.",0.3,"Tổng bốn ô bằng 1.","Ba ô cộng lại bằng 0,7 nên ô còn lại là 0,3."],
      [2,"Lấy không hoàn lại","Từ 3 bi đỏ, 2 bi xanh và 1 bi trắng chọn đều 2 bi. Xác suất lấy đúng 1 đỏ và 1 xanh là bao nhiêu?",0.4,"Đếm cặp không xét thứ tự.","Có 3 × 2 = 6 cặp thuận lợi trên 6 × 5/2 = 15 cặp. Tỷ số là 6/15."]
    ],
    6: [
      [0,"Độc lập","Hai biến độc lập có phương sai hữu hạn. Hiệp phương sai bằng bao nhiêu?",0,"Phân tích E(XY).","E(XY) = E(X)E(Y), hiệu bằng 0."],
      [1,"Hệ số tương quan","Hiệp phương sai bằng −3, độ lệch chuẩn là 2 và 3. Tìm hệ số tương quan.",-0.5,"Chia cho tích độ lệch chuẩn.","−3/(2 × 3) = −0,5."],
      [2,"Phương sai tổng","Var(X) = 4, Var(Y) = 9, Cov(X,Y) = 2. Tính Var(X + Y).",17,"Nhớ hai lần hiệp phương sai.","4 + 9 + 2 × 2 = 17."]
    ],
    7: [
      [0,"Nhị thức","Số lần thành công trong 20 phép thử độc lập có cùng xác suất 0,3. Tìm kỳ vọng.",6,"Dùng np.","20 × 0,3 = 6."],
      [1,"Chuẩn hóa","X có trung bình 50, độ lệch chuẩn 4. Giá trị 44 tương ứng điểm z nào?",-1.5,"Trừ trung bình rồi chia độ lệch chuẩn.","(44 − 50)/4 = −1,5."],
      [2,"Ít nhất một","Mỗi linh kiện hỏng với xác suất 0,1, độc lập. Trong 3 linh kiện, xác suất có ít nhất một chiếc hỏng là bao nhiêu?",0.271,"Tính xác suất cả ba đều tốt.","Cả ba tốt với xác suất 0,9³. Lấy 1 − 0,729 = 0,271."]
    ],
    8: [
      [0,"Trung vị","Tìm trung vị mẫu 9, 1, 4, 7, 2.",4,"Xếp tăng dần.","Dãy 1, 2, 4, 7, 9 có số thứ ba là 4."],
      [1,"Phương sai mẫu","Tính phương sai mẫu hiệu chỉnh của 2, 4, 6.",4,"Chia tổng bình phương lệch cho n − 1.","Trung bình 4, tổng bình phương lệch 8. Chia 2 được 4."],
      [2,"Sai số chuẩn","Lấy 64 quan sát độc lập cùng phân phối có độ lệch chuẩn 12. Tìm độ lệch chuẩn của trung bình mẫu.",1.5,"Chia cho căn bậc hai của cỡ mẫu.","12/√64 = 12/8 = 1,5."]
    ],
    9: [
      [0,"Tâm khoảng","Tìm tâm của khoảng tin cậy đối xứng [12,18].",15,"Lấy trung bình hai đầu.","(12 + 18)/2 = 15."],
      [1,"Biên sai số","Khoảng ước lượng là [8,5 ; 11,5]. Tính nửa độ rộng.",1.5,"Lấy nửa hiệu hai mốc.","(11,5 − 8,5)/2 = 1,5."],
      [2,"Cận trên","Trung bình mẫu 30, σ đã biết bằng 5, n = 25. Dùng hệ số 1,96 để ước lượng trung bình. Tìm cận trên.",31.96,"Cộng biên sai số vào trung bình.","Sai số chuẩn bằng 1 nên cận trên bằng 30 + 1,96 = 31,96."]
    ],
    10: [
      [0,"Tỷ lệ mẫu","Có 36 sinh viên trong 80 người đồng ý. Tỷ lệ mẫu là bao nhiêu?",0.45,"Chia số đồng ý cho tổng số.","36/80 = 0,45."],
      [1,"Sai số tỷ lệ","Tỷ lệ mẫu 0,5 trên 100 quan sát độc lập. Tính sai số chuẩn ước tính.",0.05,"Dùng căn của p̂(1−p̂)/n.","√(0,25/100) = 0,05."],
      [2,"Cỡ mẫu tối thiểu","Dùng p = 0,5 và hệ số 1,96. Cỡ mẫu tối thiểu để sai số ước lượng tỷ lệ không quá 0,05 là bao nhiêu?",385,"Luôn làm tròn lên.","n ≥ 1,96² × 0,25/0,05² = 384,16 nên lấy 385."]
    ],
    11: [
      [0,"Mức ý nghĩa","Kiểm định hai phía chia đều α = 0,05. Mỗi đuôi có xác suất bao nhiêu?",0.025,"Chia α cho hai.","0,05/2 = 0,025."],
      [1,"Thống kê z","Trung bình mẫu 103, giả thuyết μ = 100, sai số chuẩn 2. Tính z.",1.5,"Chuẩn hóa độ lệch.","z = (103 − 100)/2 = 1,5."],
      [2,"Kiểm định t","Mẫu 16 giá trị có trung bình 18 và độ lệch chuẩn mẫu 4. Với μ₀ = 20, tìm t.",-2,"Tính sai số chuẩn bằng s/√n.","Sai số chuẩn là 4/4 = 1. Suy ra t = (18 − 20)/1 = −2."]
    ],
    12: [
      [0,"Tần số kỳ vọng","Giả thuyết tỷ lệ thành công 0,2 trên 150 phép thử. Số thành công kỳ vọng là bao nhiêu?",30,"Nhân cỡ mẫu với tỷ lệ giả thuyết.","150 × 0,2 = 30."],
      [1,"Độ lệch tỷ lệ","Có 62 lần đạt trong 100 lần, p₀ = 0,55. Tìm p̂ − p₀.",0.07,"Đổi số lần thành tỷ lệ.","62/100 − 0,55 = 0,07."],
      [2,"Kiểm định tỷ lệ","Có 60 lần đạt trong 100 lần thử độc lập. Với p₀ = 0,5, tính z không hiệu chỉnh liên tục.",2,"Dùng p₀ trong mẫu số.","Sai số chuẩn dưới giả thuyết là 0,05. Chia 0,1 cho 0,05 được 2."]
    ],
    13: [
      [0,"Độ dốc","Tìm hệ số góc của đường ŷ = 14 − 3x.",-3,"Đọc hệ số của x.","Viết dưới dạng a + bx được b = −3."],
      [1,"Phần dư","Quan sát y = 20, dự báo ŷ = 22. Tính phần dư y − ŷ.",-2,"Lấy thực tế trừ dự báo.","20 − 22 = −2."],
      [2,"Hệ số chặn","Hồi quy có hệ số góc 2, x̄ = 3 và ȳ = 11. Tính hệ số chặn.",5,"Đường đi qua tâm dữ liệu.","a = ȳ − b x̄ = 11 − 6 = 5."]
    ],
    14: [
      [0,"Bậc tự do","Hồi quy tuyến tính đơn có hệ số chặn, 17 quan sát và x không hằng. Tìm bậc tự do của phần dư.",15,"Trừ số hệ số đã ước lượng.","Ước lượng hai hệ số nên còn 17 − 2 = 15."],
      [1,"Sai số hồi quy","Hồi quy đơn có hệ số chặn, SSE = 32 và n = 10. Tính độ lệch chuẩn phần dư ước tính.",2,"Dùng căn bậc hai của MSE.","MSE = 32/8 = 4. Lấy căn được 2."],
      [2,"Khoảng dự báo","Dự báo điểm 40, sai số chuẩn dự báo cá thể 3, hệ số tới hạn 2,1. Tính cận dưới.",33.7,"Lấy dự báo trừ biên sai số.","Biên sai số 2,1 × 3 = 6,3. Cận dưới là 40 − 6,3 = 33,7."]
    ],
  };
  for (const [key, rows] of Object.entries(extra)) {
    const lessonId=Number(key);
    rows.forEach(([level,title,questionHTML,answer,hint,solutionHTML],i)=>{
      const number=7-rows.length+i;
      const id='xstk-q'+pad(lessonId)+'-'+pad(number);
      global.XSTK_QUIZZES.push({id, lessonId, level:LEVELS[level], type:'numeric', title, questionHTML,
        answer, hint, solutionHTML, tolerance:0.0005, unitHint:'Số hoặc phân số', supplemental:true});
    });
  }
  global.XSTK_QUIZZES.sort((a,b)=>a.lessonId-b.lessonId);
})(typeof window === 'undefined' ? globalThis : window);
