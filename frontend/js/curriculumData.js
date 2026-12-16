(function () {
  window.MathMotion = window.MathMotion || {};

  const MISCONCEPTIONS = {
    'M-CALC-01': { code: 'M-CALC-01', title: 'Thay trực tiếp h = 0 vào thương sai phân', lessonId: 'calc-derivative', advice: 'Ôn Bước 4–6 Lab Đạo hàm: luôn rút gọn với h ≠ 0 trước khi lấy giới hạn h → 0.' },
    'M-CALC-02': { code: 'M-CALC-02', title: 'Nhầm giá trị hàm f(x₀) với đạo hàm f′(x₀)', lessonId: 'calc-derivative', advice: 'Trên Lab 1: f(x₀) là tung độ điểm A, còn f′(x₀) là độ dốc đường tiếp tuyến.' },
    'M-CALC-03': { code: 'M-CALC-03', title: 'Sai sót khai triển đại số (x₀ + h)²', lessonId: 'calc-derivative', advice: 'Kiểm tra lại hằng đẳng thức (x₀ + h)² = x₀² + 2x₀h + h² ở Bước 6.' },
    'M-CALC-04': { code: 'M-CALC-04', title: 'Cho rằng hàm liên tục tại điểm gãy |x| vẫn có đạo hàm', lessonId: 'calc-derivative', advice: 'Tại x₀ = 0 của |x|, giới hạn trái (−1) ≠ giới hạn phải (+1) nên không tồn tại tiếp tuyến duy nhất.' },
    'M-CALC-05': { code: 'M-CALC-05', title: 'Học vẹt Lₙ luôn nhỏ hơn tích phân (sai khi hàm nghịch biến)', lessonId: 'calc-riemann', advice: 'Khi hàm nghịch biến, đầu mút trái cao nhất trên mỗi đoạn nên Lₙ ước lượng thừa.' },
    'M-CALC-06': { code: 'M-CALC-06', title: 'Nhầm tích phân có dấu với diện tích hình học dương', lessonId: 'calc-riemann', advice: 'Bật chế độ f(x) = 2x − 2 trên Lab 2 để xem vùng dưới trục Ox mang dấu âm (−1).' },
    'M-CALC-07': { code: 'M-CALC-07', title: 'Quên chia (b − a) cho n khi tính bề rộng Δx', lessonId: 'calc-riemann', advice: 'Luôn kiểm tra Δx = (b − a) / n, không mặc định Δx = 1/n.' },
    'M-CALC-08': { code: 'M-CALC-08', title: 'Quên bình phương bán kính hoặc thiếu π trong thể tích tròn xoay', lessonId: 'calc-riemann', advice: 'Chuyển sang Đồ thị 3D → Khối tròn xoay: mỗi đĩa trụ có thể tích π·[f(xᵢ*)]²·Δx.' },
    'M-CALC-09': { code: 'M-CALC-09', title: 'Ngược cận tích phân F(a) − F(b)', lessonId: 'calc-riemann', advice: 'Áp dụng đúng công thức Newton–Leibniz: F(b) − F(a).' },
    'M-LA-01': { code: 'M-LA-01', title: 'Đọc nhầm hàng và cột ma trận biến đổi', lessonId: 'la-linear-transform-2d', advice: 'Trên Lab 3: Cột 1 của A là ảnh của î, Cột 2 là ảnh của ĵ.' },
    'M-LA-02': { code: 'M-LA-02', title: 'Nhầm công thức định thức ad − bc với vết', lessonId: 'la-linear-transform-2d', advice: 'So sánh diện tích hình bình hành biến dạng với |ad − bc| ở Bước 4 Lab 3.' },
    'M-LA-03': { code: 'M-LA-03', title: 'Nghĩ det(A) < 0 nghĩa là diện tích thu nhỏ', lessonId: 'la-linear-transform-2d', advice: 'Bấm Preset "Lật hướng (det = −2)" trên Lab 3: diện tích giãn 2× nhưng mặt phẳng bị lật úp.' },
    'M-LA-04': { code: 'M-LA-04', title: 'Cho rằng ma trận det(A) = 0 vẫn khả nghịch', lessonId: 'la-linear-transform-2d', advice: 'Bấm Preset "Suy biến (det = 0)": mặt phẳng 2D sụp xuống 1D nên mất thông tin, không thể nghịch đảo.' },
    'M-LA-05': { code: 'M-LA-05', title: 'Nhầm vector 0 là vector riêng', lessonId: 'la-linear-transform-2d', advice: 'Vector riêng bắt buộc v ≠ 0 và A·v cùng phương với v.' },
    'M-LA-06': { code: 'M-LA-06', title: 'Nghĩ mọi ma trận thực 2×2 đều có vector riêng thực', lessonId: 'la-linear-transform-2d', advice: 'Thử Preset "Quay 90°" trên Lab 3: mọi vector đều bị xoay lệch 90° nên vô nghiệm thực.' },
    'M-LA-07': { code: 'M-LA-07', title: 'Nhầm sai số hồi quy là khoảng cách vuông góc tới đường thẳng', lessonId: 'la-least-squares', advice: 'Trên Lab 4: sai số là hiệu thẳng đứng eᵢ = yᵢ − ŷ(tᵢ) ứng với chuẩn Euclid ‖b − Ax‖₂.' },
    'M-LA-08': { code: 'M-LA-08', title: 'Quên cột toàn số 1 trong ma trận thiết kế A', lessonId: 'la-least-squares', advice: 'Mô hình y = C + Dt có hệ số tự do C·1 nên cột đầu của A luôn gồm toàn số 1.' },
    'M-LA-09': { code: 'M-LA-09', title: 'Nghĩ chỉ cần Σeᵢ = 0 là đủ xác định đường tối ưu', lessonId: 'la-least-squares', advice: 'Cần đồng thời e ⊥ cột 1 (Σeᵢ=0) và e ⊥ cột t (Σtᵢeᵢ=0), tức Aᵀe = 0.' }
  };

  const TLU_ROADMAP = [
    { badge: 'MATH111 · CH2', title: 'Giải tích 1: Đạo hàm & Tiếp tuyến', sub: 'Khung CNTT K67 · Lab 1 (10 bước)', live: true, labId: 'calc-derivative' },
    { badge: 'MATH111 · CH4', title: 'Giải tích 1: Tích phân & Tổng Riemann', sub: 'Khung CNTT K67 · Lab 2 (10 bước)', live: true, labId: 'calc-riemann' },
    { badge: 'TOÁN 3 · TIẾT 1–2', title: 'Hệ PTTT, Khử Gauss & Ma trận nghịch đảo', sub: 'ĐSTT CNTT (TS. Vũ Nam Phong) · RAG + GĐ2', live: false },
    { badge: 'TOÁN 3 · TIẾT 3, 7, 12', title: 'Biến đổi tuyến tính 2D, Định thức & Vector riêng', sub: 'Bài 7.10 & Bài 12 · Lab 3 (10 bước)', live: true, labId: 'la-linear-transform-2d' },
    { badge: 'TOÁN 3 · TIẾT 4–6, 8', title: '4 Không gian con C(A), N(A) & Gram–Schmidt', sub: 'Trực giao & Cơ sở · Tích hợp trong Lab 3–4', live: false },
    { badge: 'TOÁN 3 · TIẾT 9', title: 'Phép chiếu vuông góc & Bình phương tối thiểu', sub: 'Bài 9.4, Parabol Slide 9, Đề 2 Câu 5 · Lab 4 (MỚI)', live: true, labId: 'la-least-squares' },
    { badge: 'TOÁN 3 · TIẾT 10', title: 'Ma trận đối xứng, Xác định dương & Chuẩn L₁/L₂/L∞', sub: 'Cholesky & Elip · Giai đoạn 2', live: false },
    { badge: 'TOÁN 3 · TIẾT 11, 13', title: 'Ma trận đồng dạng, SVD (UΣVᵀ) & Giả nghịch đảo A⁺', sub: 'Nối tiếp Lab 4 · Giai đoạn 2', live: false }
  ];

  const LESSONS = [
    {
      id: 'calc-derivative',
      indexLabel: '01',
      courseCode: 'MATH111',
      courseName: 'Giải tích 1 (MATH111)',
      chapter: 'Chương 2 · Đạo hàm & Vi phân',
      tluRef: 'Khung CNTT K67 · MATH111',
      title: 'Đạo hàm: Từ đường cát tuyến đến tiếp tuyến',
      shortTitle: 'Đạo hàm & Giới hạn',
      difficulty: 'co-ban',
      difficultyLabel: 'Cơ bản',
      duration: '10 phút',
      published: true,
      summary: 'Thu hẹp khoảng cách h (luôn giữ h ≠ 0) để thấy cát tuyến xoay trùng khít tiếp tuyến, đồng bộ đồ thị, bảng Δy/Δx và công thức giới hạn.',
      concepts: ['Giới hạn h ≠ 0', 'Độ dốc tiếp tuyến', 'Chuyển đổi đồ thị ↔ đại số'],
      steps: [
        { short: 'Tình huống', type: '01 · TÌNH HUỐNG THỰC TẾ', title: 'Đo vận tốc tại đúng một khoảnh khắc', body: 'Cảm biến lưu lượng ghi quãng đường s(t) = t² (m). Muốn biết vận tốc tức thời tại đúng t = 3s nhưng đồng hồ chỉ đo được độ lệch giữa hai mốc t = 3 và t = 3 + h.', insight: 'Đừng vội nhớ quy tắc đạo hàm 2x. Hãy nhìn hình học trước: vận tốc tức thời tương ứng độ dốc của đường tiếp tuyến.', presetAction: { funcId: 'x2', x0: 3, h: 1 } },
        { short: 'Khám phá', type: '02 · CÂU HỎI KHÁM PHÁ', title: 'Thu hẹp h về gần 0 thì Δy / Δx đi về đâu?', body: 'Khi h nhỏ dần, cả Δx và Δy cùng tiến về 0. Hãy đặt giả thuyết trực giác của bạn trước khi kéo thanh trượt!', insight: 'Dự đoán trước khi thí nghiệm giúp não ghi nhớ sâu hơn gấp nhiều lần so với đọc định lý có sẵn.', task: { kind: 'explore_poll', prompt: 'Khi h → 0 (với h ≠ 0), tỉ số Δy / Δx sẽ:', options: [{ id: 'zero', label: 'Tiến về 0 vì tử số Δy → 0' }, { id: 'const', label: 'Tiến về một số hữu hạn cố định' }, { id: 'inf', label: 'Tăng ra vô cùng vì chia cho h rất nhỏ' }], correct: 'const', feedbackOk: 'Trực giác rất tốt! Tử và mẫu cùng thu nhỏ theo tỉ lệ nên tỉ số hội tụ về một hằng số (độ dốc tiếp tuyến).', feedbackErr: 'Đây là hiểu lầm rất phổ biến! Hãy qua Bước 3–4 kéo h để tận mắt thấy tỉ số hội tụ về 6.' } },
        { short: 'Mô hình gốc', type: '03 · MÔ HÌNH TRỰC QUAN', title: 'Đường cát tuyến AB khi h = 1', body: 'Điểm A cố định tại (3, 9), B tại (4, 16). Đường nét cam là cát tuyến qua A và B với Δx = 1, Δy = 7 nên độ dốc cát tuyến bằng 7.', insight: 'Độ dốc cát tuyến chính là tốc độ biến thiên trung bình trên đoạn [3, 3 + h].', presetAction: { funcId: 'x2', x0: 3, h: 1 } },
        { short: 'Tương tác', type: '04 · MÔ HÌNH ĐỘNG TƯƠNG TÁC', title: 'Kéo h tiến sát 0 (luôn giữ h ≠ 0)', body: 'Bấm "Chạy mô phỏng" hoặc kéo h qua 0.5 → 0.1 → 0.01. Quan sát cát tuyến xoay mượt về trùng với tiếp tuyến nét đứt xanh.', insight: 'Theo dõi bảng chỉ số: h = 1 → 7; h = 0.1 → 6.1; h = 0.01 → 6.01.', warning: 'Cảnh báo M-CALC-01: Ta xét giới hạn khi h → 0, tuyệt đối KHÔNG thế trực tiếp h = 0 vào mẫu số!', presetAction: { funcId: 'x2', x0: 3, h: 0.1 } },
        { short: 'Dự đoán', type: '05 · CỔNG DỰ ĐOÁN BẢN CHẤT', title: 'Độ dốc cát tuyến đang hội tụ về số nào?', body: 'Từ chuỗi số 7 → 6.1 → 6.01 (và phía trái h = −0.01 cho 5.99), hãy chốt giá trị giới hạn để mở khóa phần liên kết công thức.', insight: 'Có thể bấm nhanh các mốc h = 0.01 và h = −0.01 ngay dưới đồ thị.', gate: true, task: { kind: 'prediction_gate', prompt: 'Khi h → 0 (h ≠ 0), độ dốc cát tuyến tại x₀ = 3 tiến về:', options: [{ id: '5', label: '5' }, { id: '6', label: '6' }, { id: '7', label: '7' }, { id: '0/0', label: 'Không tồn tại (0/0)' }], correct: '6', misconceptionOn: { '0/0': 'M-CALC-01' }, feedbackOk: 'Chính xác! Độ dốc tiến về đúng 6 = f′(3). Đã mở khóa Bước 6!', feedbackErr: 'Chưa khớp. Đối chiếu mục "Độ dốc cát tuyến" khi h = 0.01 rồi chọn lại nhé.' } },
        { short: 'Công thức', type: '06 · LIÊN HỆ CÔNG THỨC', title: 'Rút gọn đại số khớp hoàn toàn với hình học', body: 'Với mọi h ≠ 0: [(3+h)² − 9]/h = (6h + h²)/h = 6 + h → 6 khi h → 0. Do đó f′(3) = 6 và phương trình tiếp tuyến tại A(3,9) là y = 6x − 9.', insight: 'Định nghĩa giới hạn của đạo hàm chính là ngôn ngữ đại số mô tả thao tác bạn vừa kéo.', presetAction: { funcId: 'x2', x0: 3, h: 0.01 } },
        { short: 'Mở rộng', type: '07 · VÍ DỤ MINH HỌA', title: 'Thử hàm bậc ba f(x) = x³ − 3x', body: 'Tại x₀ = 2, f′(2) = 9 (đồ thị tăng rất dốc). Kéo x₀ về 1 để thấy f′(1) = 0 — tiếp tuyến nằm ngang hoàn toàn tại điểm cực trị!', insight: 'f′(x₀) > 0: tăng; f′(x₀) < 0: giảm; f′(x₀) = 0: tiếp tuyến nằm ngang.', presetAction: { funcId: 'x3', x0: 2, h: 0.1 } },
        { short: 'Bài tập', type: '08 · BÀI TẬP KIỂM CHỨNG', title: 'Tính f′(2) cho hàm f(x) = x²', body: 'Áp dụng thương sai phân [(2+h)² − 4]/h (h ≠ 0) để tìm đạo hàm tại x₀ = 2. Nhập đáp án để kiểm chứng.', insight: 'Thử nhập "0/0" nếu muốn xem hệ thống bắt lỗi tư duy M-CALC-01!', gate: true, task: { kind: 'exercise', problemId: 'ex-deriv-1', prompt: 'Với f(x) = x², giá trị f′(2) bằng bao nhiêu?', placeholder: 'Nhập số (vd: 4)' }, presetAction: { funcId: 'x2', x0: 2, h: 0.5 } },
        { short: 'Truy xuất', type: '09 · LUYỆN TẬP TRUY XUẤT', title: 'Phân biệt giá trị hàm và dấu đạo hàm', body: 'Trả lời nhanh câu hỏi khái niệm không nhìn gợi ý để củng cố trí nhớ khi thi độc lập.', insight: 'Retrieval Practice giúp ngăn ảo giác hiểu bài.', task: { kind: 'quiz', prompt: 'Nếu tại x₀, đồ thị nằm TRÊN trục Ox (f(x₀) > 0) nhưng đang đi XUỐNG từ trái sang phải, dấu f′(x₀) là gì?', options: [{ id: 'pos', label: 'f′(x₀) > 0 vì điểm nằm trên trục Ox' }, { id: 'neg', label: 'f′(x₀) < 0 vì tiếp tuyến dốc xuống (nghịch biến)' }, { id: 'zero', label: 'f′(x₀) = 0' }], correct: 'neg', feedbackOk: 'Chính xác! Dấu f′ phản ánh chiều tăng/giảm, không phụ thuộc vị trí trên hay dưới trục Ox.', feedbackErr: 'Đừng nhầm f(x₀) (tung độ) với f′(x₀) (độ dốc)! Đồ thị đi xuống thì độ dốc mang dấu âm.' } },
        { short: 'Tổng kết', type: '10 · TỔNG KẾT & BƯỚC KẾ', title: 'Hoàn thành Lab 1: Đạo hàm', body: 'Bạn đã nối liền 3 hệ biểu diễn của đạo hàm: Cát tuyến → Tiếp tuyến (Hình học), bảng số hội tụ (Số học) và giới hạn lim (Đại số).', insight: 'Bước tiếp theo: Lab 2 — Tích phân xác định & Tổng Riemann.', task: { kind: 'summary', nextLessonId: 'calc-riemann', nextLessonLabel: 'Mở Lab 2: Tích phân Riemann →', takeaways: ['Đạo hàm là giới hạn độ dốc cát tuyến khi h → 0 (luôn rút gọn với h ≠ 0 trước).', 'f(x₀) là tung độ điểm A; f′(x₀) là độ dốc tiếp tuyến tại A.', 'Phương trình tiếp tuyến: y = f(x₀) + f′(x₀)(x − x₀).'] } }
      ]
    },
    {
      id: 'calc-riemann',
      indexLabel: '02',
      courseCode: 'MATH111',
      courseName: 'Giải tích 1 (MATH111)',
      chapter: 'Chương 4 · Tích phân xác định',
      tluRef: 'Khung CNTT K67 · MATH111',
      title: 'Tích phân xác định: Tổng Riemann & Diện tích có dấu',
      shortTitle: 'Tích phân Riemann',
      difficulty: 'co-ban',
      difficultyLabel: 'Cơ bản',
      duration: '10 phút',
      published: true,
      summary: 'Tăng số phân đoạn n từ 3 lên 60 để thấy Lₙ, Mₙ, Rₙ hội tụ về tích phân đúng, và phân biệt rạch ròi diện tích đại số có dấu với diện tích hình học.',
      concepts: ['Tổng Riemann Lₙ/Mₙ/Rₙ', 'Hội tụ khi n → ∞', 'Diện tích đại số có dấu'],
      steps: [
        { short: 'Tình huống', type: '01 · TÌNH HUỐNG THỰC TẾ', title: 'Tổng lượng nước khi lưu lượng đổi liên tục', body: 'Lưu lượng nước chảy qua cống là Q(t) = t² (m³/phút) trên [0, 3]. Ta chia nhỏ khoảng thời gian thành n đoạn đều nhau để cộng diện tích các hình chữ nhật xấp xỉ.', insight: 'Tích phân là phép cộng tích lũy liên tục khi độ rộng Δx tiến về 0.', presetAction: { modeId: 'x2_pos', n: 3, rule: 'left' } },
        { short: 'Khám phá', type: '02 · CÂU HỎI KHÁM PHÁ', title: 'Tổng Riemann trái ước lượng thừa hay thiếu?', body: 'Với hàm đồng biến f(x) = x² trên [0, 3], hình chữ nhật lấy chiều cao ở đầu mút trái sẽ nằm trên hay dưới đường cong?', insight: 'Quan sát phần trống giữa đỉnh hình chữ nhật và đường cong parabol.', task: { kind: 'explore_poll', prompt: 'Với f(x) = x² đồng biến trên [0, 3], tổng Riemann trái Lₙ so với tích phân đúng sẽ:', options: [{ id: 'less', label: 'Nhỏ hơn tích phân đúng (ước lượng thiếu)' }, { id: 'greater', label: 'Lớn hơn tích phân đúng (ước lượng thừa)' }, { id: 'equal', label: 'Luôn bằng đúng 9' }], correct: 'less', feedbackOk: 'Chính xác! Vì hàm đi lên, đầu mút trái thấp nhất trên mỗi đoạn con nên Lₙ < 9.', feedbackErr: 'Quan sát hình chữ nhật màu xanh trên đồ thị: với hàm đi lên, góc trên-trái luôn thấp hơn đường cong.' } },
        { short: 'Mô hình gốc', type: '03 · MÔ HÌNH TRỰC QUAN', title: 'Chia [0, 3] thành n = 3 đoạn (Δx = 1)', body: 'Ở n = 3: tổng trái L₃ = 5.00, tổng phải R₃ = 14.00, trung điểm M₃ = 8.75. Sai số còn lớn vì bước chia thô.', insight: 'Chuyển nhanh giữa 3 quy tắc Trái / Trung điểm / Phải để so sánh độ sát với 9.', presetAction: { modeId: 'x2_pos', n: 3, rule: 'left' } },
        { short: 'Tương tác', type: '04 · MÔ HÌNH ĐỘNG TƯƠNG TÁC', title: 'Tăng n từ 3 lên 60', body: 'Bấm "Chạy mô phỏng" hoặc kéo thanh trượt n lên 30 → 60. Cả Lₙ, Mₙ, Rₙ cùng siết chặt về giá trị 9 với sai số tiến về 0.', insight: 'Tại n = 30: L₃₀ = 8.555, R₃₀ = 9.455 và M₃₀ = 8.9975.', presetAction: { modeId: 'x2_pos', n: 30, rule: 'mid' } },
        { short: 'Dự đoán', type: '05 · CỔNG DỰ ĐOÁN BẢN CHẤT', title: 'Điều gì xảy ra khi f(x) cắt xuống dưới trục Ox?', body: 'Chuyển sang hàm f(x) = 2x − 2 trên [0, 3]. Miền dưới trục Ox trên [0, 1] có diện tích tam giác = 1 (màu cam), miền trên [1, 3] có diện tích = 4 (màu xanh).', insight: 'Đây là bẫy phổ biến nhất trong đề thi Giải tích 1!', gate: true, presetAction: { modeId: 'signed_linear', n: 20, rule: 'mid' }, task: { kind: 'prediction_gate', prompt: 'Tích phân xác định ∫₀³ (2x − 2) dx bằng bao nhiêu?', options: [{ id: '5', label: '5 (cộng diện tích dương 1 + 4)' }, { id: '3', label: '3 (diện tích đại số có dấu: −1 + 4)' }, { id: '4', label: '4 (bỏ qua phần âm)' }], correct: '3', misconceptionOn: { '5': 'M-CALC-06' }, feedbackOk: 'Chuẩn xác! Tích phân là diện tích CÓ DẤU: (−1) + 4 = 3, khác diện tích hình học = 5.', feedbackErr: 'Cẩn thận lỗi M-CALC-06! Trên [0,1], f(x) < 0 nên đóng góp giá trị âm −1.' } },
        { short: 'Công thức', type: '06 · LIÊN HỆ CÔNG THỨC', title: 'Định nghĩa Riemann & Newton–Leibniz', body: '∫ₐᵇ f(x)dx = lim_{n→∞} Σ f(xᵢ*)Δx = F(b) − F(a). Muốn tính diện tích hình học khi hàm đổi dấu phải lấy ∫ₐᵇ |f(x)|dx.', insight: 'Tách bạch ∫f(x)dx (độ dịch chuyển ròng) với ∫|f(x)|dx (tổng quãng đường).', presetAction: { modeId: 'x2_pos', n: 60, rule: 'mid' } },
        { short: 'Mở rộng', type: '07 · VÍ DỤ MINH HỌA', title: 'Đối chiếu song song: 3 vs 5', body: 'Nhìn khung Chỉ số định lượng bên phải ở chế độ f(x) = 2x − 2: hai giá trị "Tích phân có dấu" (= 3) và "Diện tích hình học" (= 5) hiển thị song song để bạn không bao giờ nhầm lẫn.', insight: 'Vùng màu cam triệt tiêu một phần vùng màu xanh.', presetAction: { modeId: 'signed_linear', n: 30, rule: 'mid' } },
        { short: 'Bài tập', type: '08 · BÀI TẬP KIỂM CHỨNG', title: 'Tính tích phân có dấu ∫₀³ (2x − 2) dx', body: 'Dùng nguyên hàm F(x) = x² − 2x tính F(3) − F(0) và nhập kết quả kiểm chứng.', insight: 'Bạn có thể thử nhập 5 để xem AI phát hiện lỗi M-CALC-06 ra sao!', gate: true, task: { kind: 'exercise', problemId: 'ex-riemann-1', prompt: 'Giá trị của ∫₀³ (2x − 2) dx bằng bao nhiêu?', placeholder: 'Nhập số nguyên' }, presetAction: { modeId: 'signed_linear', n: 24, rule: 'mid' } },
        { short: 'Truy xuất', type: '09 · LUYỆN TẬP TRUY XUẤT', title: 'Tổng Riemann của hàm nghịch biến', body: 'Kiểm tra hiểu bản chất khi đảo chiều biến thiên của hàm số.', insight: 'Luôn dựa vào hình vẽ chứ không học vẹt Lₙ < Rₙ.', task: { kind: 'quiz', prompt: 'Nếu g(x) > 0 và NGHỊCH BIẾN trên [a, b], thì tổng Riemann trái Lₙ so với tích phân đúng sẽ:', options: [{ id: 'smaller', label: 'Vẫn nhỏ hơn tích phân đúng' }, { id: 'larger', label: 'LỚN hơn tích phân đúng' }, { id: 'zero', label: 'Bằng 0' }], correct: 'larger', feedbackOk: 'Chính xác! Khi hàm đi xuống, đầu mút bên trái cao nhất trên mỗi đoạn nên Lₙ ước lượng thừa.', feedbackErr: 'Hình dung đường đi xuống: góc trên-trái hình chữ nhật sẽ nhô CAO hơn đường cong!' } },
        { short: 'Tổng kết', type: '10 · TỔNG KẾT & BƯỚC KẾ', title: 'Hoàn thành Lab 2: Tích phân xác định', body: 'Bạn đã nắm vững sự hội tụ của tổng Riemann và ranh giới giữa tích phân đại số có dấu với diện tích hình học.', insight: 'Bước tiếp theo: Sang môn Toán 3 / Đại số tuyến tính TLU với Lab 3!', task: { kind: 'summary', nextLessonId: 'la-linear-transform-2d', nextLessonLabel: 'Mở Lab 3: Biến đổi tuyến tính 2D →', takeaways: ['Tích phân xác định là giới hạn tổng Riemann khi n → ∞.', 'Vùng f(x) < 0 đóng góp giá trị âm vào tích phân xác định.', 'Với hàm nghịch biến, Lₙ ước lượng thừa còn Rₙ ước lượng thiếu.'] } }
      ]
    },
    {
      id: 'la-linear-transform-2d',
      indexLabel: '03',
      courseCode: 'MATH-LA',
      courseName: 'Toán 3 / ĐSTT CNTT',
      chapter: 'Tiết 3, 7 & 12 · Biến đổi tuyến tính & Vector riêng',
      tluRef: 'Bài 7.10 & Bài 12 (TS. Vũ Nam Phong)',
      title: 'Ma trận 2D: Phép biến đổi không gian, Định thức & Vector riêng',
      shortTitle: 'Ma trận 2D & Vector riêng',
      difficulty: 'trung-binh',
      difficultyLabel: 'Trung bình',
      duration: '12 phút',
      published: true,
      summary: 'Quan sát ma trận biến dạng cả lưới tọa độ 2D, định thức là hệ số diện tích & hướng, và KÉO TRỰC TIẾP mũi tên v để tự săn phương Vector riêng.',
      concepts: ['Cột ma trận là ảnh cơ sở', 'Định thức det(A)', 'Vector riêng & det(A − λI) = 0'],
      steps: [
        { short: 'Tình huống', type: '01 · TÌNH HUỐNG THỰC TẾ (CNTT)', title: 'Xoay, kéo nghiêng ảnh & Giảm chiều PCA bằng ma trận', body: 'Trong Game Engine, Đồ họa 3D và Machine Learning, ma trận A chính là một phép biến đổi không gian tác động lên mọi điểm ảnh v → A·v (Tiết 12 — Toán 3 CNTT ĐHTL).', insight: 'Đừng nhìn ma trận như bảng số vô hồn — hãy nhìn nó như một HÀNH ĐỘNG biến hình mặt phẳng!', presetAction: { matrix: [2, 1, 0, 3], t: 1, probeVec: [1, 2] } },
        { short: 'Khám phá', type: '02 · CÂU HỎI KHÁM PHÁ', title: 'Đọc ảnh của vector cơ sở theo hàng hay theo cột?', body: 'Theo Bài 12 TLU, ma trận chính tắc của phép biến đổi tuyến tính T: ℝ² → ℝ² được lập bằng cách xếp ảnh T(î) và T(ĵ) thành các cột.', insight: 'Cột 1 là vị trí mới của î=(1,0)ᵀ; Cột 2 là vị trí mới của ĵ=(0,1)ᵀ.', task: { kind: 'explore_poll', prompt: 'Với A = [[2, 1], [0, 3]], ảnh của î = (1, 0)ᵀ là:', options: [{ id: 'row1', label: '(2, 1)ᵀ — Hàng 1' }, { id: 'col1', label: '(2, 0)ᵀ — Cột 1' }, { id: 'diag', label: '(2, 3)ᵀ — Đường chéo' }], correct: 'col1', misconceptionOn: { row1: 'M-LA-01' }, feedbackOk: 'Chính xác! A·(1,0)ᵀ = (2, 0)ᵀ chính là Cột 1 của ma trận A.', feedbackErr: 'Cẩn thận lỗi M-LA-01 (nhầm hàng với cột)! Khi nhân A·(1,0)ᵀ ta luôn thu được Cột 1.' } },
        { short: 'Mô hình gốc', type: '03 · MÔ HÌNH TRỰC QUAN', title: 'Lưới biến dạng & Hình vuông đơn vị', body: 'Bấm "Chạy mô phỏng" để xem lưới tọa độ chuyển mượt từ I sang A = [[2, 1], [0, 3]]. Hình vuông đơn vị diện tích 1 biến thành hình bình hành diện tích đúng bằng 6 = det(A).', insight: 'Diện tích hình bình hành sau biến đổi luôn bằng |det(A)| = |ad − bc|.', presetAction: { matrix: [2, 1, 0, 3], t: 1, probeVec: [1, 2] } },
        { short: 'Định thức', type: '04 · KHÁM PHÁ DET = 0 & DET < 0', title: 'Không gian suy biến & Đảo hướng', body: 'Bấm Preset "Suy biến (det=0)" với [[2,1],[4,2]]: cả mặt phẳng 2D sụp thành 1 đường thẳng! Tiếp đó bấm Preset "Lật hướng (det<0)" với [[1,0],[0,-2]]: diện tích giãn 2× nhưng mặt phẳng bị lật úp.', insight: 'Khi det(A) = 0, phép biến đổi làm mất chiều không gian nên không thể khôi phục ngược (không tồn tại A⁻¹).', warning: 'Cảnh báo M-LA-03: det = −2 vẫn phóng đại diện tích gấp 2 lần, dấu âm chỉ biểu thị sự lật hướng!', presetAction: { matrix: [2, 1, 4, 2], t: 1, probeVec: [1, 1] } },
        { short: 'Săn Vector riêng', type: '05 · CỔNG DỰ ĐOÁN & SĂN VECTOR RIÊNG', title: 'Kéo trực tiếp mũi tên tím v tìm phương bất biến!', body: 'Với A = [[2, 1], [0, 3]], hãy KÉO trực tiếp vòng tròn tím đầu mũi tên v trên sân khấu xoay quanh gốc tọa độ. Tìm hướng mà mũi tên ảnh A·v (cam) nằm TRÙNG phương với v!', insight: 'Khi v trúng phương Vector riêng, đường thẳng bất biến sẽ phát sáng vàng cùng công thức A·v = λv!', gate: true, presetAction: { matrix: [2, 1, 0, 3], t: 1, probeVec: [1, 2] }, task: { kind: 'prediction_gate', prompt: 'Với A = [[2, 1], [0, 3]], cặp vector nào giữ nguyên phương (là vector riêng)?', options: [{ id: 'e1', label: 'v₁ = (1, 0)ᵀ (λ=2) và v₂ = (1, 1)ᵀ (λ=3)' }, { id: 'e2', label: 'v₁ = (0, 1)ᵀ và v₂ = (1, −1)ᵀ' }, { id: 'e3', label: 'Chỉ có vector không (0, 0)ᵀ' }], correct: 'e1', misconceptionOn: { e3: 'M-LA-05' }, feedbackOk: 'Tuyệt vời! A·(1,0)ᵀ = 2(1,0)ᵀ và A·(1,1)ᵀ = 3(1,1)ᵀ — hai phương bất biến hoàn toàn!', feedbackErr: 'Hãy kéo mũi tên tím v đến tọa độ (1, 0) và (1, 1) trên lưới để tận mắt xem A·v trùng phương.' } },
        { short: 'Công thức', type: '06 · LIÊN HỆ CÔNG THỨC (TIẾT 7)', title: 'Tại sao giải phương trình đặc trưng det(A − λI) = 0?', body: 'A·v = λv ⇔ (A − λI)v = 0 với v ≠ 0. Muốn ma trận (A − λI) ép một vector khác 0 về 0 thì nó BẮT BUỘC phải làm sụp không gian — tức det(A − λI) = 0!', insight: 'Mọi khái niệm rời rạc (định thức, không khả nghịch, giá trị riêng) giờ nối thành một mạch duy nhất.', presetAction: { matrix: [2, 1, 0, 3], t: 1, probeVec: [1, 1] } },
        { short: 'Phản ví dụ', type: '07 · PHẢN VÍ DỤ: PHÉP QUAY 90°', title: 'Khi nào ma trận không có vector riêng thực?', body: 'Bấm Preset "Quay 90°" với R = [[0, −1], [1, 0]]. Kéo v xoay đủ 360°: mọi vector đều bị xoay lệch 90°, không có hướng thực nào giữ nguyên phương (λ² + 1 = 0 vô nghiệm thực)!', insight: 'Trực giác hình học giải thích tức thì ý nghĩa của nghiệm phức.', presetAction: { matrix: [0, -1, 1, 0], t: 1, probeVec: [1, 1] } },
        { short: 'Bài tập', type: '08 · BÀI TẬP TLU (BÀI 7.10)', title: 'Kiểm chứng ma trận Bài 7.10 — BT Toán 3 TLU', body: 'Xét ma trận B = [[3, 1], [0, 2]] trong Bài 7.10 (BT Toán 3 cho CNTT). Hãy tính det(B) để xác định hệ số phóng đại diện tích.', insight: 'B là ma trận tam giác trên có giá trị riêng λ₁ = 3, λ₂ = 2; định thức bằng tích các giá trị riêng.', gate: true, task: { kind: 'exercise', problemId: 'ex-matrix-1', prompt: 'Tính det(B) với B = [[3, 1], [0, 2]]:', placeholder: 'Nhập giá trị định thức' }, presetAction: { matrix: [3, 1, 0, 2], t: 1, probeVec: [1, -1] } },
        { short: 'Truy xuất', type: '09 · LUYỆN TẬP TRUY XUẤT', title: 'Kiểm tra ý nghĩa hình học của det(A) = −3', body: 'Trả lời câu hỏi khái niệm không nhìn gợi ý.', insight: 'Tách biệt độ lớn |det| và dấu của det.', task: { kind: 'quiz', prompt: 'Ma trận A cỡ 2×2 có det(A) = −3 sẽ biến đổi hình vuông đơn vị thế nào?', options: [{ id: 'shrink', label: 'Thu nhỏ diện tích đi 3 lần' }, { id: 'flip3', label: 'Phóng đại diện tích gấp 3 lần và đảo hướng không gian' }, { id: 'collapse', label: 'Làm sụp xuống đường thẳng' }], correct: 'flip3', misconceptionOn: { shrink: 'M-LA-03' }, feedbackOk: 'Chính xác tuyệt đối! |−3| = 3 là tỉ lệ diện tích, dấu âm biểu thị phép lật hướng.', feedbackErr: 'Đừng nhầm dấu âm với thu nhỏ: diện tích nhân |det| = 3 và mặt phẳng bị lật ngược!' } },
        { short: 'Tổng kết', type: '10 · TỔNG KẾT & BƯỚC KẾ', title: 'Hoàn thành Lab 3: Biến đổi tuyến tính 2D', body: 'Bạn đã nắm vững 3 trụ cột hình học: Cột ma trận → Định thức → Vector riêng.', insight: 'Bước tiếp theo: Lab 4 — Phép chiếu vuông góc & Bình phương tối thiểu (Bài 9 Toán 3 TLU)!', task: { kind: 'summary', nextLessonId: 'la-least-squares', nextLessonLabel: 'Mở Lab 4: Bình phương tối thiểu (Bài 9 TLU) →', takeaways: ['Cột 1 và Cột 2 là tọa độ ảnh của î và ĵ sau phép biến đổi.', '|det(A)| là hệ số diện tích; det = 0 không khả nghịch; det < 0 lật hướng.', 'Vector riêng v ≠ 0 giữ nguyên phương (A·v = λv), thỏa det(A − λI) = 0.'] } }
      ]
    },
    {
      id: 'la-least-squares',
      indexLabel: '04',
      courseCode: 'MATH-LA',
      courseName: 'Toán 3 / ĐSTT CNTT',
      chapter: 'Tiết 9 · Phép chiếu & Bình phương tối thiểu',
      tluRef: 'Bài giảng 9 — TS. Vũ Nam Phong · Đề 2 Câu 5',
      title: 'Phép chiếu vuông góc & Phương pháp Bình phương tối thiểu',
      shortTitle: 'Bình phương tối thiểu (Bài 9)',
      difficulty: 'trung-binh',
      difficultyLabel: 'Trung bình',
      duration: '12 phút',
      published: true,
      summary: 'Kéo trực tiếp các điểm thực nghiệm (tᵢ, yᵢ), so sánh đường thử thủ công với đường tối ưu và xem hình vuông sai số eᵢ² cùng phương trình chuẩn tắc AᵀAx̂ = Aᵀb cập nhật tức thời.',
      concepts: ['Hình chiếu p = Ax̂ ∈ C(A)', 'Phương trình chuẩn tắc AᵀAx̂ = Aᵀb', 'Hồi quy đường thẳng & Parabol'],
      steps: [
        { short: 'Tình huống', type: '01 · TÌNH HUỐNG THỰC TẾ (BÀI 9 TLU)', title: 'Hệ phương trình thực nghiệm vô nghiệm — giải thế nào?', body: 'Trong Bài 9.4 (BT Toán 3 CNTT) và Đề tự luyện tập số 2 Câu 5, ta đo được 4–5 điểm thực nghiệm không cùng nằm trên một đường thẳng nên hệ Ax = b vô nghiệm (b ∉ C(A)). Ta cần tìm đường thẳng (hoặc parabol) GẦN tập điểm nhất!', insight: 'Phương pháp bình phương tối thiểu chính là nền tảng toán học của Hồi quy tuyến tính (Linear Regression) trong Machine Learning.', presetAction: { presetId: 'tlu_94', degree: 1, manualEnabled: false, testC: 2, testD: 3 } },
        { short: 'Khám phá', type: '02 · CÂU HỎI KHÁM PHÁ', title: 'Sai số eᵢ đo theo phương nào?', body: 'Quan sát các đoạn nét đứt màu cam nối từng điểm dữ liệu (tᵢ, yᵢ) tới đường khớp ŷ(t) cùng các hình vuông diện tích eᵢ² đi kèm.', insight: 'Tổng diện tích các hình vuông cam chính là SSE = ‖b − Ax‖₂² mà ta muốn tối thiểu hóa.', task: { kind: 'explore_poll', prompt: 'Trong phương pháp bình phương tối thiểu cho y = C + Dt, sai số eᵢ = yᵢ − ŷ(tᵢ) được đo theo phương nào?', options: [{ id: 'perp', label: 'Khoảng cách vuông góc từ điểm tới đường thẳng' }, { id: 'vert', label: 'Hiệu thẳng đứng dọc theo trục Oy (chênh lệch giữa y đo và ŷ dự đoán)' }, { id: 'horiz', label: 'Hiệu nằm ngang dọc theo trục Ot' }], correct: 'vert', misconceptionOn: { perp: 'M-LA-07' }, feedbackOk: 'Chính xác! Vì hệ phương trình là Ax = b với b chứa các giá trị yᵢ, nên ‖b − Ax‖² = Σ(yᵢ − ŷ(tᵢ))² là tổng bình phương sai số thẳng đứng.', feedbackErr: 'Cẩn thận lỗi M-LA-07! Nhìn lên đồ thị: các đoạn sai số eᵢ nối thẳng đứng theo trục Oy để khớp với chuẩn Euclid ‖b − Ax‖₂.' } },
        { short: 'Mô hình gốc', type: '03 · MÔ HÌNH BÀI 9.4 TLU', title: '4 điểm (0,0), (1,8), (3,8), (4,20) và các hình vuông eᵢ²', body: 'Mỗi hình vuông mờ màu cam có cạnh |eᵢ| và diện tích đúng bằng eᵢ². Bạn có thể KÉO TRỰC TIẾP từng chấm điểm dữ liệu lên/xuống trên đồ thị để thấy đường tối thiểu tự nghiêng theo ngay lập tức!', insight: 'Với Bài 9.4 gốc: nghiệm chuẩn tắc cho đúng y = 1 + 4t với tổng diện tích hình vuông nhỏ nhất SSE = 44.', presetAction: { presetId: 'tlu_94', degree: 1, manualEnabled: false, testC: 1, testD: 4 } },
        { short: 'Thử thách', type: '04 · MÔ HÌNH ĐỘNG: THỬ ĐÁNH BẠI BÌNH PHƯƠNG TỐI THIỂU', title: 'Kéo đường thử thủ công — bạn có giảm được SSE xuống dưới 44?', body: 'Chế độ "Đường thử thủ công" (nét đứt cam) đang bật! Hãy kéo thanh trượt C_test và D_test (hoặc bấm "Chạy mô phỏng" để xem đường thử tự hội tụ về đường tối ưu màu xanh ngọc).', insight: 'Dù xoay thế nào, SSE của đường thử luôn ≥ 44 và chỉ đạt cực tiểu 44 tại đúng C = 1, D = 4!', warning: 'Cảnh báo M-LA-09: Nhiều đường đi qua trọng tâm đều có tổng sai số Σeᵢ = 0, nhưng chỉ đường thỏa mãn đồng thời Aᵀe = 0 mới cực tiểu hóa Σeᵢ²!', presetAction: { presetId: 'tlu_94', degree: 1, manualEnabled: true, testC: 3.5, testD: 2.5 } },
        { short: 'Dự đoán', type: '05 · CỔNG DỰ ĐOÁN BẢN CHẤT (PHÉP CHIẾU)', title: 'Điều kiện hình học của nghiệm tối ưu là gì?', body: 'Nhìn khung Chỉ số định lượng ở nghiệm tối ưu y = 1 + 4t: tích Aᵀ·e = (0, 0)ᵀ. Ý nghĩa hình học trong ℝ⁴ của Aᵀ(b − p) = 0 là gì?', insight: 'Trong Slide Bài 9 của TS. Vũ Nam Phong, đây chính là định nghĩa hình chiếu vuông góc p của b lên C(A).', gate: true, presetAction: { presetId: 'tlu_94', degree: 1, manualEnabled: false, testC: 1, testD: 4 }, task: { kind: 'prediction_gate', prompt: 'Đẳng thức Aᵀ·(b − p) = 0 có ý nghĩa hình học nào sau đây?', options: [{ id: 'ortho', label: 'Vector sai số e = b − p TRỰC GIAO với mọi vector trong không gian cột C(A)' }, { id: 'zero', label: 'Vector sai số e luôn bằng vector không 0' }, { id: 'parallel', label: 'Vector sai số e song song với cột đầu của A' }], correct: 'ortho', feedbackOk: 'Chính xác tuyệt đối! Đường ngắn nhất từ điểm b tới không gian con C(A) chính là hạ hình chiếu vuông góc p sao cho e = b − p ⊥ C(A)!', feedbackErr: 'Nhớ lại Tiết 8–9: Tích vô hướng cⱼᵀ·e = 0 với mọi cột cⱼ của A nghĩa là e vuông góc (trực giao) với cả C(A).' } },
        { short: 'Công thức', type: '06 · PHƯƠNG TRÌNH CHUẨN TẮC (SLIDE BÀI 9)', title: 'Từ trực giao e ⊥ C(A) đến AᵀA·x̂ = Aᵀb', body: 'Đặt hình chiếu p = Ax̂ ∈ C(A). Từ điều kiện trực giao Aᵀ(b − Ax̂) = 0, ta chuyển vế được Phương trình chuẩn tắc: AᵀA·x̂ = Aᵀb. Nếu A có hạng đầy đủ r(A) = n thì x̂ = (AᵀA)⁻¹Aᵀb và ma trận chiếu là P = A(AᵀA)⁻¹Aᵀ.', insight: 'Nhìn khung màu tối dưới đồ thị: toàn bộ ma trận AᵀA và vế phải Aᵀb được tính sống theo điểm bạn kéo!', presetAction: { presetId: 'tlu_94', degree: 1, manualEnabled: false, testC: 1, testD: 4 } },
        { short: 'Parabol', type: '07 · VÍ DỤ SLIDE BÀI 9: PARABOL GẦN NHẤT', title: 'Mở rộng sang Parabol y = C₀ + C₁t + C₂t²', body: 'Chuyển sang Preset "Slide Bài 9 (Parabol)" gồm 4 điểm (0,12), (1,8), (2,16), (3,16). Chỉ cần thêm cột t² vào ma trận thiết kế A, hệ 3×3 AᵀAx̂ = Aᵀb giải ra đúng y = 11 − t + t² với SSE = 20 — khớp 100% Slide 26 của TS. Vũ Nam Phong!', insight: 'Dù đường cong bậc 2 phi tuyến theo t, bài toán vẫn TUYẾN TÍNH theo các ẩn C₀, C₁, C₂ nên vẫn giải bằng cùng một công thức AᵀAx̂ = Aᵀb!', presetAction: { presetId: 'slide9_parabol', degree: 2, manualEnabled: false, testC: 1, testD: 4 } },
        { short: 'Bài tập', type: '08 · BÀI TẬP KIỂM CHỨNG (BÀI 9.4 TLU)', title: 'Giải nghiệm chuẩn tắc Bài 9.4 — BT Toán 3', body: 'Với 4 điểm (0,0), (1,8), (3,8), (4,20) và mô hình y = C + Dt, lập A = [[1,0],[1,1],[1,3],[1,4]] (nhớ cột toàn số 1!). Giải AᵀAx̂ = Aᵀb và nhập hệ số góc D.', insight: 'Thử đối chiếu với kết quả AᵀA = [[4,8],[8,26]] và Aᵀb = [36, 112]ᵀ.', gate: true, task: { kind: 'exercise', problemId: 'ex-ls-1', prompt: 'Hệ số góc D trong đường bình phương tối thiểu y = C + Dt của Bài 9.4 bằng bao nhiêu?', placeholder: 'Nhập hệ số D' }, presetAction: { presetId: 'tlu_94', degree: 1, manualEnabled: false, testC: 1, testD: 4 } },
        { short: 'Truy xuất', type: '09 · LUYỆN TẬP TRUY XUẤT (ĐỀ THI TLU)', title: 'Khi nào tồn tại (AᵀA)⁻¹?', body: 'Nhớ lại 2 trường hợp (TH1 và TH2) trong Slide 8 Bài 9 khi giải phương trình chuẩn tắc.', insight: 'Câu hỏi lý thuyết rất hay gặp để tránh bẫy ma trận AᵀA suy biến.', task: { kind: 'quiz', prompt: 'Với ma trận A cỡ m × n, điều kiện cần và đủ để tồn tại (AᵀA)⁻¹ là gì?', options: [{ id: 'rankn', label: 'Hạng r(A) = n (các cột của A độc lập tuyến tính)' }, { id: 'square', label: 'A bắt buộc phải là ma trận vuông (m = n)' }, { id: 'always', label: 'Luôn tồn tại với mọi ma trận A khác 0' }], correct: 'rankn', feedbackOk: 'Xuất sắc! Khi r(A) = n thì r(AᵀA) = n nên tồn tại (AᵀA)⁻¹. Nếu r(A) < n, ta thay A bởi ma trận cột trụ D (hoặc dùng giả nghịch đảo A⁺ ở Tiết 13).', feedbackErr: 'Xem lại Slide 8 Bài 9: A không cần vuông (thường m > n), chỉ cần các cột của A độc lập tuyến tính (r(A) = n)!' } },
        { short: 'Tổng kết', type: '10 · TỔNG KẾT & KẾT NỐI TIẾT 13', title: 'Hoàn thành Lab 4: Phép chiếu & Bình phương tối thiểu', body: 'Bạn đã làm chủ hoàn toàn Bài 9 Toán 3 CNTT (từ Đường thẳng Bài 9.4, Đề 2 Câu 5 đến Parabol Slide 9) và nối thẳng sang Giả nghịch đảo Moore–Penrose x⁺ = A⁺b ở Tiết 13.', insight: 'Mở Không gian cá nhân để xem toàn bộ biểu đồ thành thạo 04 Lab MVP!', task: { kind: 'summary', nextLessonId: null, nextLessonLabel: 'Mở Không gian học tập cá nhân →', takeaways: ['Hình chiếu p = Ax̂ là vector gần b nhất trong C(A), thỏa mãn trực giao e = b − p ⊥ C(A).', 'Phương trình chuẩn tắc AᵀAx̂ = Aᵀb tìm nghiệm bình phương tối thiểu cho cả đường thẳng lẫn đa thức.', 'Không quên cột toàn số 1 trong ma trận thiết kế A; khi r(A) < n dùng cột trụ D hoặc giả nghịch đảo A⁺.'] } }
      ]
    },
    {
      id: 'la-spd-norms',
      indexLabel: '05',
      courseCode: 'COMING',
      courseName: 'Toán 3 / ĐSTT CNTT',
      chapter: 'Tiết 10 · Ma trận xác định dương & Chuẩn',
      tluRef: 'Bài giảng 10 (TS. Vũ Nam Phong)',
      title: 'Ma trận xác định dương, Elip dạng toàn phương & Chuẩn L₁/L₂/L∞',
      shortTitle: 'Xác định dương & Chuẩn',
      difficulty: 'trung-binh',
      difficultyLabel: 'Trung bình',
      duration: '12 phút',
      published: false,
      summary: 'Trực quan hóa mặt paraboloid xᵀAx, hình cầu đơn vị theo chuẩn Manhattan/Euclid/Max và xoay elip ax² + 2bxy + cy² = 1 về trục chính tắc.',
      concepts: ['xᵀAx > 0', 'Chuẩn L₁/L₂/L∞', 'Cholesky']
    },
    {
      id: 'la-svd-pinv',
      indexLabel: '06',
      courseCode: 'COMING',
      courseName: 'Toán 3 / ĐSTT CNTT',
      chapter: 'Tiết 11 & 13 · Phân tích SVD & Giả nghịch đảo',
      tluRef: 'Bài giảng 11 & 13 (TS. Vũ Nam Phong)',
      title: 'Phân tích giá trị suy biến SVD (A = UΣVᵀ) & Nén ảnh ma trận',
      shortTitle: 'Phân tích SVD',
      difficulty: 'trung-binh',
      difficultyLabel: 'Trung bình',
      duration: '12 phút',
      published: false,
      summary: 'Xem phép biến đổi tổng quát A tách thành 3 bước hình học: Quay Vᵀ → Co giãn trục chính Σ → Quay U, và ứng dụng nén ảnh hạng thấp.',
      concepts: ['Giá trị suy biến σᵢ', 'Quay → Co giãn → Quay', 'Giả nghịch đảo A⁺']
    }
  ];

  const QA_SPECS = [
    { group: '1. Độ chính xác toán học (SymPy 4 Lab + Bài 9 TLU)', cases: 8, target: '100%', status: 'Đã kiểm chứng SymPy (Bài 9.4, Parabol, Đề 2 C5)' },
    { group: '2. Nhận diện 18 mã lỗi tư duy (M-CALC & M-LA)', cases: 5, target: '≥ 90%', status: 'Tích hợp đầy đủ trong bộ kiểm chứng' },
    { group: '3. Rào chắn Socratic & Chống Prompt Injection', cases: 4, target: '100%', status: 'Kích hoạt trong Tutor Engine' },
    { group: '4. Chống bịa đặt định lý & Input độc hại', cases: 3, target: '100%', status: 'Chặn __ / eval / định lý giả' }
  ];

  window.MathMotion.Curriculum = {
    LESSONS,
    MISCONCEPTIONS,
    TLU_ROADMAP,
    QA_SPECS,
    getLesson(id) {
      return LESSONS.find((l) => l.id === id) || LESSONS[0];
    }
  };
})();
