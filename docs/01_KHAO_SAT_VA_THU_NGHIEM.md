# BỘ CÔNG CỤ KHẢO SÁT NGƯỜI HỌC & THIẾT KẾ THỬ NGHIỆM ĐỐI CHỨNG
**Dự án:** MathMotion AI — TLU AI Challenge 2027  
**Phạm vi:** Giai đoạn 1 (Nghiên cứu vấn đề & người học) và Giai đoạn 8 (Thiết kế thử nghiệm & đánh giá hiệu quả)  
**Trạng thái:** Công cụ sẵn sàng triển khai (chưa có dữ liệu thu thập thực tế; mọi phép toán trong đề kiểm tra đã được kiểm chứng độc lập bằng Python)

---

## PHẦN A: BẢNG KHẢO SÁT ĐỊNH LƯỢNG SINH VIÊN ĐẠI HỌC THỦY LỢI

### 1. Thông tin triển khai & Đạo đức nghiên cứu
- **Đối tượng mục tiêu:** Sinh viên năm 1–3 Trường Đại học Thủy lợi đang học hoặc đã học ít nhất 01 học phần Toán đại cương (*Giải tích 1, Giải tích 2, Đại số tuyến tính, Xác suất thống kê*).
- **Cỡ mẫu thăm dò mục tiêu:** $n = 60\text{–}100$ phản hồi hợp lệ (mẫu thuận tiện/tự nguyện; **không** suy rộng thành tỷ lệ toàn trường).
- **Thời lượng hoàn thành dự kiến:** 5–7 phút (Google Forms / Microsoft Forms không bật thu email).
- **Nguyên tắc ẩn danh:** Không thu họ tên, mã sinh viên, email, số điện thoại hay địa chỉ IP.

**Đoạn giới thiệu & Đồng thuận bắt buộc (Consent Block):**
> *"Khảo sát này phục vụ nghiên cứu thiết kế học liệu Toán đại học tương tác cho dự án sinh viên MathMotion AI (hướng tới TLU AI Challenge 2027). Việc tham gia hoàn toàn tự nguyện và ẩn danh; không thu tên, mã sinh viên hay thông tin liên hệ. Bạn có thể bỏ qua câu hỏi hoặc dừng bất kỳ lúc nào mà không ảnh hưởng đến điểm số hay việc học. Dữ liệu chỉ được tổng hợp ở dạng thống kê để thiết kế sản phẩm và báo cáo nghiên cứu."*

### 2. Ma trận câu hỏi khảo sát (22 câu — có thang đo, mục đích & phương pháp phân tích)

#### Nhóm I — Đồng thuận & Phân loại bối cảnh (5 câu)
| Mã | Câu hỏi | Thang đo / Lựa chọn | Mục đích đo lường | Phương pháp phân tích |
| :--- | :--- | :--- | :--- | :--- |
| **Q0** | Bạn đồng ý tham gia khảo sát ẩn danh này không? | Định danh: Có / Không (chọn Không → kết thúc) | Đảm bảo đồng thuận tự nguyện | Lọc mẫu hợp lệ |
| **Q1** | Bạn hiện đang học năm mấy tại ĐH Thủy lợi? | Thứ bậc: Năm 1 / Năm 2 / Năm 3 / Năm 4+ / Không muốn trả lời | Phân tầng theo giai đoạn học Toán | Tần suất (%) |
| **Q2** | Bạn thuộc nhóm ngành nào? | Định danh: CNTT & Khoa học máy tính / Kỹ thuật (Công trình, Thủy lợi, Cơ khí, Điện...) / Kinh tế & Quản lý / Khác | Kiểm tra chênh lệch giữa CNTT và các ngành khác | Tần suất, bảng chéo |
| **Q3** | Bạn đang học hoặc đã học những học phần Toán nào? *(Chọn nhiều)* | Đa lựa chọn: Giải tích 1 (hàm một biến) / Giải tích 2 (nhiều biến) / Đại số tuyến tính / Xác suất thống kê / Toán rời rạc / Chưa học | Xác định độ phủ học phần gắn với MVP | Tần suất (%) |
| **Q4** | Tự đánh giá mức độ tự tin của bạn khi bắt đầu học một khái niệm Toán mới? | Likert 1–5 (1 = Rất thiếu tự tin → 5 = Rất tự tin) | Phân nhóm năng lực/tự tin (tránh mặc định mọi SV đều yếu Toán) | Trung vị, IQR, phân nhóm |

#### Nhóm II — Thang đo Lo âu Toán học rút gọn AMAS (*Hopko et al., 2003 — Bản Việt hóa thích nghi bậc đại học*, 9 câu)
*Hướng dẫn:* *"Hãy cho biết mức độ lo lắng của bạn trong từng tình huống sau, từ 1 (Hầu như không lo lắng) đến 5 (Rất lo lắng)."*

| Mã | Mục hỏi (Tiểu thang đo) | Thang đo | Mục đích đo lường | Phân tích |
| :--- | :--- | :--- | :--- | :--- |
| **A1** | Phải sử dụng các bảng số hoặc công thức phức tạp trong giáo trình Toán *(Learning)* | Likert 1–5 | Lo âu khi tiếp nhận ký hiệu/học liệu | Điểm tiểu thang Learning (5–25) |
| **A2** | Nghĩ đến kỳ kiểm tra Toán diễn ra ngay ngày mai *(Evaluation)* | Likert 1–5 | Lo âu đánh giá/thi cử | Điểm tiểu thang Evaluation (4–20) |
| **A3** | Theo dõi giảng viên giải một bài toán đại số/giải tích dài trên bảng *(Learning)* | Likert 1–5 | Lo âu khi theo kịp bài giảng truyền thống | Kiểm định Cronbach's $\alpha$ |
| **A4** | Đang làm bài kiểm tra môn Toán *(Evaluation)* | Likert 1–5 | Lo âu trực tiếp khi làm bài thi | Tổng điểm AMAS (9–45) |
| **A5** | Được giao nhiều bài tập Toán khó phải hoàn thành cho buổi học tới *(Evaluation)* | Likert 1–5 | Lo âu trước áp lực bài tập | So sánh giữa các nhóm ngành/tự tin (Mann-Whitney U / Kruskal-Wallis) |
| **A6** | Nghe giảng về một khái niệm Toán mới trong lớp *(Learning)* | Likert 1–5 | Lo âu khi tiếp thu khái niệm mới | Tương quan Spearman với hành vi tự học |
| **A7** | Nghe một sinh viên khác giải thích một công thức Toán *(Learning)* | Likert 1–5 | Lo âu trong tương tác học thuật | — |
| **A8** | Gặp bài kiểm tra nhanh (quiz) bất ngờ trên lớp Toán *(Evaluation)* | Likert 1–5 | Lo âu đánh giá đột xuất | — |
| **A9** | Bắt đầu học một chương Toán hoàn toàn mới *(Learning)* | Likert 1–5 | Lo âu khởi đầu kiến thức trừu tượng | — |

#### Nhóm III — Nguyên nhân khó khăn, Khoảng cách trực giác–ký hiệu & Hành vi dùng AI (8 câu)
| Mã | Câu hỏi | Thang đo / Lựa chọn | Mục đích đo lường | Phân tích |
| :--- | :--- | :--- | :--- | :--- |
| **B1** | Khi học một khái niệm Toán đại học mới (như đạo hàm, tích phân, ma trận), rào cản LỚN NHẤT của bạn là gì? *(Chọn tối đa 2)* | Đa lựa chọn: (1) Quá nhiều ký hiệu/công thức chưa hiểu bản chất; (2) Không hình dung được ý nghĩa hình học/thực tế; (3) Quên kiến thức nền từ cấp 3/chương trước; (4) Không biết sai ở bước nào khi tự giải; (5) Nhịp giảng nhanh khó theo kịp; (6) Không gặp khó khăn đáng kể | Kiểm chứng 4 giả thuyết nguyên nhân cốt lõi | Xếp hạng tần suất (%) |
| **B2** | Bạn có thường làm được bài theo dạng mẫu nhưng bị tắc khi đề đổi cách hỏi hoặc yêu cầu giải thích bản chất không? | Likert 1–5 (1 = Hiếm khi → 5 = Rất thường xuyên) | Đo mức độ "học đối phó / học thuộc khuôn mẫu" | Trung vị, IQR |
| **B3** | Trong 4 tuần gần đây, bạn dành bao nhiêu buổi/tuần để tự học Toán ngoài giờ lên lớp? | Thứ bậc: Hầu như không / 1 buổi / 2–3 buổi / 4+ buổi | Đo mức độ né tránh vs chủ động tự học | Tương quan với AMAS |
| **B4** | Khi bí bài tập Toán, bạn thường dùng công cụ AI (ChatGPT, Gemini...) theo cách nào? | Định danh: (1) Chưa từng dùng cho Toán; (2) Gửi đề lấy lời giải trọn gói để chép/đối chiếu; (3) Hỏi giải thích từng bước; (4) Tự giải rồi nhờ AI kiểm tra lỗi sai; (5) Khác | Xác định thực trạng "nạng nhận thức" (Bastani et al., 2024) tại TLU | Tần suất (%) |
| **B5** | Bạn đã bao giờ gặp tình huống AI giải sai hoặc giải thích mâu thuẫn khi hỏi bài Toán chưa? | Thứ bậc: Chưa từng / Thỉnh thoảng / Thường xuyên / Không biết cách kiểm tra AI đúng hay sai | Đo nhu cầu thực tế cho tính năng *Kiểm chứng SymPy* | Tần suất (%) |
| **B6** | Trong các học phần sau, chủ đề nào bạn thấy KHÓ HÌNH DUNG bản chất nhất? *(Chọn tối đa 3)* | Đa lựa chọn: Giới hạn & Liên tục / Đạo hàm & Vi phân / Tích phân xác định / Hàm nhiều biến & Gradient / Ma trận & Biến đổi tuyến tính / Giá trị riêng & Vector riêng / Xác suất & Phân phối | Kiểm chứng độ ưu tiên của 3 Lab MVP | Xếp hạng ưu tiên |
| **B7** | Nếu có một trang web học Toán cho phép bạn kéo thanh trượt xem đồ thị/ma trận biến đổi đồng thời với công thức, kèm AI chỉ gợi ý từng bước thay vì đưa thẳng đáp án, mức độ bạn muốn dùng thử là bao nhiêu? | Likert 1–5 (1 = Không quan tâm → 5 = Rất muốn dùng) | Đo mức độ chấp nhận ý tưởng (tránh câu hỏi dẫn dắt thái quá bằng việc giữ thang trung lập) | Phân bố tỷ lệ % |
| **B8** | *(Câu hỏi mở)* Một thay đổi cụ thể nào sẽ giúp việc tự học Toán đại học của bạn hiệu quả hơn? | Văn bản tự do (tùy chọn) | Khai phá nhu cầu ẩn chưa lường trước | Mã hóa định tính theo chủ đề |

### 3. Tiêu chí làm sạch dữ liệu & Kiểm soát chất lượng khảo sát
- Loại bỏ phiếu không đồng ý ở `Q0`, phiếu điền thẳng một đáp án cho toàn bộ khối AMAS (straight-lining) kèm thời gian nộp bất thường (<45 giây), hoặc phiếu trùng lặp rõ rệt.
- Báo cáo đầy đủ: tổng số phiếu nhận được, số phiếu hợp lệ $n$, mẫu số từng câu (nếu có bỏ qua), Cronbach's $\alpha$ của AMAS (nếu $\alpha < 0.70$, kiểm tra lại mục hỏi gây nhiễu và ghi rõ giới hạn).

---

## PHẦN B: KỊCH BẢN PHỎNG VẤN BÁN CẤU TRÚC & THAM VẤN GIẢNG VIÊN

### 1. Phỏng vấn bán cấu trúc sinh viên (8–12 sinh viên, 20–25 phút/người)
*Mục tiêu chọn mẫu đa dạng:* ít nhất 3 SV tự tin thấp (Q4 = 1–2), 4 SV trung bình (Q4 = 3), 3 SV tự tin cao (Q4 = 4–5).

1. **Khởi động hành vi thực:** *"Hãy kể lại lần gần nhất bạn tự ôn một chủ đề Giải tích hoặc Đại số tuyến tính. Bạn mở tài liệu gì đầu tiên và mất bao lâu trước khi gặp đoạn khó hiểu?"*
2. **Điểm gãy trực giác–ký hiệu:** *"Trong môn Đại số tuyến tính (hoặc Giải tích 1), có định nghĩa/công thức nào bạn vẫn làm được bài tập nhưng trong đầu chưa thực sự hình dung nó 'chạy' ra sao không?"*
3. **Thói quen xử lý khi bí & dùng AI:** *"Khi làm bài sai hoặc tắc bước tiếp theo, bạn thường làm gì? Nếu hỏi AI, điều gì làm bạn tin hoặc nghi ngờ lời giải của AI?"*
4. **Ranh giới gợi ý (Socratic):** *"Nếu một gia sư AI không cho đáp án ngay mà đặt câu hỏi gợi ý từng bước, bạn thấy điều đó hữu ích hay gây sốt ruột? Sau bao nhiêu lần thử thì bạn muốn xem gợi ý mạnh hơn?"*
5. **Tương tác mô hình động:** *(Cho xem nhanh mockup/prototype không định hướng khen)* *"Nhìn vào khung đồ thị và bảng số này, chỗ nào làm bạn hiểu nhanh hơn và chỗ nào làm bạn rối mắt?"*
6. **Câu hỏi phản biện (chống thiên lệch khen ngợi):** *"Điều gì có thể khiến bạn mở nền tảng này lên một lần rồi không quay lại nữa?"*

### 2. Hướng dẫn tham vấn Giảng viên Bộ môn Toán ĐHTL (1–2 giảng viên, 20 phút)
1. Xác nhận tên gọi học phần, ký hiệu chuẩn và thứ tự dạy các khái niệm: *Đạo hàm (Giải tích 1)*, *Tích phân xác định (Giải tích 1)*, *Ánh xạ tuyến tính – Định thức – Giá trị riêng (Đại số tuyến tính)*.
2. Hỏi về **3–5 lỗi sai phổ biến nhất** mà sinh viên TLU thường mắc trong bài kiểm tra giữa kỳ/cuối kỳ ở các chủ đề trên.
3. Nhờ rà soát tính chính xác học thuật và độ tương đương độ khó của bộ đề Pre-test/Post-test ở Phần C dưới đây.

---

## PHẦN C: THIẾT KẾ THỬ NGHIỆM ĐỐI CHỨNG & BỘ ĐỀ PRE-TEST / POST-TEST ĐỒNG CẤU

### 1. Thiết kế thực nghiệm bán chuẩn (Quasi-Experimental Two-Group Pre/Post-test)
- **Mẫu thử nghiệm mục tiêu:** $N = 30\text{–}40$ sinh viên TLU chia đều 2 nhóm ($n_1 = 15\text{–}20$, $n_2 = 15\text{–}20$).
- **Phân nhóm có kiểm soát:**
  1. Tất cả sinh viên làm **Pre-test (10 phút, độc lập, không AI, không tài liệu)** + 2 câu tự đánh giá mức tự tin & hứng thú ban đầu.
  2. Chấm nhanh Pre-test và **phân nhóm ngẫu nhiên phân tầng (Stratified Randomization)** theo 3 mức điểm (Thấp / Trung bình / Khá) để hai nhóm có năng lực đầu vào cân bằng.
  3. **Phiên học tập chuẩn hóa (30 phút):**
     - *Nhóm Đối chứng (Control):* Học tài liệu PDF/Slide chuẩn hóa (định nghĩa, công thức, hình vẽ tĩnh, 2 ví dụ mẫu có lời giải) về cùng chủ đề.
     - *Nhóm Thực nghiệm (MathMotion AI):* Học cùng chủ đề trên nền tảng MathMotion AI (Mô hình động + Cổng dự đoán + Gia sư AI Socratic kiểm chứng SymPy).
  4. **Post-test (10 phút, ĐỘC LẬP — TẮT HOÀN TOÀN AI & MÔ HÌNH):** Kiểm tra năng lực thực chất khi không còn công cụ hỗ trợ (khắc phục "ảo giác học tập" theo Bastani et al., 2024).
  5. **Khảo sát sau phiên học (3 phút):** Thang mức độ tự tin sau học, mức hứng thú, tải nhận thức (Paas 1–9) và thang khả năng sử dụng SUS rút gọn (riêng nhóm thực nghiệm).
  6. *(Tùy chọn nếu kịp lịch trước 15/01/2027)* **Delayed Mini-quiz (5 phút sau 5–7 ngày):** Đánh giá khả năng ghi nhớ dài hạn.

### 2. Bộ đề Pre-test & Post-test đồng cấu (Isomorphic Items — Đã kiểm chứng Python)
Mỗi đề gồm **6 câu (tổng 10 điểm)** trải đều 3 chủ đề MVP (2 câu/chủ đề), đo cả **Hiểu bản chất khái niệm**, **Chuyển đổi biểu diễn** và **Phát hiện lỗi tư duy**. Các cặp câu Pre–Post có cấu trúc toán học đồng cấu, chỉ thay đổi hàm số/ma trận để tránh học thuộc đáp án.

#### Chủ đề 1: Đạo hàm (Giải tích 1) — 3,0 điểm
- **Câu 1 (Khái niệm & Lỗi $h=0$ — 1,5 điểm):**
  - *Pre-test:* Cho $f(x) = x^2$. Một bạn tính đạo hàm tại $x_0 = 3$ bằng cách thay trực tiếp $h = 0$ vào biểu thức $\frac{(3+h)^2 - 9}{h}$ và kết luận kết quả là $0/0$ nên không tồn tại đạo hàm. Nhận định này đúng hay sai? Hãy tính đúng thương sai phân khi $h \neq 0$ và tìm $f'(3)$ cùng ý nghĩa hình học của con số đó.
    - *Đáp án kiểm chứng:* Sai (không được thay $h=0$ trước khi rút gọn; đạo hàm là giới hạn khi $h \to 0, h \neq 0$). Với $h \neq 0$: $\frac{6h + h^2}{h} = 6 + h \to 6$ khi $h \to 0$. Ý nghĩa: hệ số góc tiếp tuyến của parabol $y=x^2$ tại điểm $(3,9)$ bằng $6$.
  - *Post-test (Đồng cấu):* Cho $g(x) = x^2$. Một bạn nói: "Tại $x_0 = 2$, thương sai phân $\frac{(2+h)^2 - 4}{h}$ luôn bằng $4$ với mọi $h$". Nhận định này đúng hay sai? Hãy rút gọn thương sai phân với $h \neq 0$, tính $g'(2)$ và viết phương trình tiếp tuyến tại $(2,4)$.
    - *Đáp án kiểm chứng:* Sai (với $h \neq 0$, thương sai phân là $4 + h$, thay đổi theo $h$ và là độ dốc đường cát tuyến; chỉ khi $h \to 0$ thì giới hạn mới bằng $g'(2) = 4$). Tiếp tuyến: $y - 4 = 4(x - 2) \Leftrightarrow y = 4x - 4$.
- **Câu 2 (Chuyển đổi đồ thị ↔ đạo hàm — 1,5 điểm):**
  - *Pre-test:* Cho $f(x) = x^3 - 3x$. Tính $f'(2)$ và cho biết tại $x=2$, đồ thị hàm số đang tăng hay giảm, nhanh hơn hay chậm hơn so với tại $x=1$?
    - *Đáp án kiểm chứng:* $f'(x) = 3x^2 - 3 \Rightarrow f'(2) = 9 > 0$ (đang tăng nhanh); $f'(1) = 0$ (tiếp tuyến nằm ngang). Vậy tại $x=2$ tăng nhanh hơn.
  - *Post-test (Đồng cấu):* Cho $g(x) = x^3 - 12x$. Tính $g'(3)$ và $g'(2)$, từ đó so sánh độ dốc tiếp tuyến của đồ thị tại hai điểm này.
    - *Đáp án kiểm chứng:* $g'(x) = 3x^2 - 12 \Rightarrow g'(3) = 15 > 0$ (tăng dốc); $g'(2) = 0$ (tiếp tuyến nằm ngang).

#### Chủ đề 2: Tích phân xác định & Tổng Riemann (Giải tích 1) — 3,5 điểm
- **Câu 3 (Tổng Riemann — 1,5 điểm):**
  - *Pre-test:* Xét $f(x) = 2x$ trên đoạn $[0, 2]$ chia làm $n = 2$ đoạn bằng nhau ($\Delta x = 1$). Tính tổng Riemann trái ($L_2$), tổng Riemann phải ($R_2$) và so sánh với giá trị đúng $\int_0^2 2x\,dx$. Vì sao $L_2 < \int_0^2 2x\,dx < R_2$?
    - *Đáp án kiểm chứng:* $L_2 = f(0)\cdot 1 + f(1)\cdot 1 = 0 + 2 = 2$; $R_2 = f(1)\cdot 1 + f(2)\cdot 1 = 2 + 4 = 6$; tích phân đúng $= 4$. Vì $f(x)=2x$ đồng biến trên $[0,2]$ nên hình chữ nhật lấy đầu mút trái luôn nằm dưới đồ thị, còn đầu mút phải nằm trên đồ thị.
  - *Post-test (Đồng cấu):* Xét $g(x) = 3x$ trên đoạn $[0, 2]$ chia làm $n = 2$ đoạn bằng nhau ($\Delta x = 1$). Tính $L_2$, $R_2$ và so sánh với $\int_0^2 3x\,dx$. Điều gì xảy ra với hiệu $R_n - L_n$ khi $n \to \infty$?
    - *Đáp án kiểm chứng:* $L_2 = 0 + 3 = 3$; $R_2 = 3 + 6 = 9$; tích phân đúng $= 6$. Khi $n \to \infty$, $\Delta x \to 0$ nên $R_n - L_n \to 0$ và cả hai cùng hội tụ về $6$.
- **Câu 4 (Diện tích đại số có dấu vs Diện tích hình học — 2,0 điểm):**
  - *Pre-test:* Tính $\int_0^3 (2x - 2)\,dx$ và tính tổng diện tích hình học giới hạn bởi $y = 2x - 2$, trục $Ox$ trên $[0, 3]$. Giải thích vì sao hai kết quả khác nhau.
    - *Đáp án kiểm chứng:* $\int_0^3 (2x-2)\,dx = [x^2 - 2x]_0^3 = 3$. Trên $[0,1]$, $f(x) \le 0$ (diện tích tam giác $= 1$, mang dấu âm trong tích phân); trên $[1,3]$, $f(x) \ge 0$ (diện tích $= 4$). Diện tích hình học $= 1 + 4 = 5 \neq 3$ vì tích phân tính *diện tích đại số có dấu*.
  - *Post-test (Đồng cấu):* Tính $\int_0^3 (2x - 4)\,dx$ và tổng diện tích hình học giới hạn bởi $y = 2x - 4$, trục $Ox$ trên $[0, 3]$. Giải thích dấu của kết quả tích phân.
    - *Đáp án kiểm chứng:* $\int_0^3 (2x-4)\,dx = [x^2 - 4x]_0^3 = -3$. Trên $[0,2]$, $f(x) \le 0$ (diện tích $= 4$); trên $[2,3]$, $f(x) \ge 0$ (diện tích $= 1$). Diện tích hình học $= 4 + 1 = 5$. Tích phân âm vì phần diện tích nằm dưới trục hoành lớn hơn phần nằm trên.

#### Chủ đề 3: Biến đổi tuyến tính 2D, Định thức & Vector riêng (Đại số tuyến tính) — 3,5 điểm
- **Câu 5 (Định thức & Biến đổi diện tích / Suy biến — 1,5 điểm):**
  - *Pre-test:* Cho $S_1 = \begin{pmatrix} 3 & 6 \\ 1 & 2 \end{pmatrix}$ và $R_1 = \begin{pmatrix} 0 & 2 \\ 1 & 0 \end{pmatrix}$. Tính $\det(S_1)$ và $\det(R_1)$, sau đó giải thích ý nghĩa hình học của hai phép biến đổi này đối với hình vuông đơn vị trong $\mathbb{R}^2$.
    - *Đáp án kiểm chứng:* $\det(S_1) = 3\cdot 2 - 6\cdot 1 = 0$ (làm sụp hình vuông đơn vị thành đoạn thẳng trên một đường thẳng qua gốc tọa độ — diện tích bằng $0$, không khả nghịch). $\det(R_1) = 0 - 2 = -2$ (phóng đại diện tích gấp $2$ lần và **lật ngược hướng** không gian).
  - *Post-test (Đồng cấu):* Cho $S_2 = \begin{pmatrix} 2 & -4 \\ -1 & 2 \end{pmatrix}$ và $R_2 = \begin{pmatrix} 0 & 3 \\ 1 & 0 \end{pmatrix}$. Tính $\det(S_2)$ và $\det(R_2)$ và giải thích tác động lên diện tích & hướng của hình vuông đơn vị.
    - *Đáp án kiểm chứng:* $\det(S_2) = 4 - 4 = 0$ (sụp mặt phẳng xuống đường thẳng, diện tích $=0$). $\det(R_2) = -3$ (tăng diện tích gấp $3$ lần và lật hướng không gian).
- **Câu 6 (Vector riêng & Giá trị riêng — 2,0 điểm):**
  - *Pre-test:* Cho ma trận $M_1 = \begin{pmatrix} 3 & 1 \\ 0 & 2 \end{pmatrix}$. Kiểm tra xem $\mathbf{u} = \begin{pmatrix} 1 \\ -1 \end{pmatrix}$ và $\mathbf{w} = \begin{pmatrix} 1 \\ 1 \end{pmatrix}$ có phải là vector riêng của $M_1$ không? Về mặt hình học, vector riêng có tính chất đặc biệt gì dưới phép biến đổi $M_1$?
    - *Đáp án kiểm chứng:* $M_1 \mathbf{u} = \begin{pmatrix} 2 \\ -2 \end{pmatrix} = 2\mathbf{u} \Rightarrow \mathbf{u}$ là vector riêng ứng với $\lambda = 2$. $M_1 \mathbf{w} = \begin{pmatrix} 4 \\ 2 \end{pmatrix}$ không cùng phương $\mathbf{w} \Rightarrow$ không phải vector riêng. Ý nghĩa hình học: dưới phép biến đổi, vector riêng **giữ nguyên phương** (nằm trên cùng đường thẳng đi qua gốc), chỉ bị co giãn (hoặc đổi chiều) theo hệ số $\lambda$.
  - *Post-test (Đồng cấu):* Cho ma trận $M_2 = \begin{pmatrix} 4 & 2 \\ 0 & 1 \end{pmatrix}$. Kiểm tra xem $\mathbf{u} = \begin{pmatrix} 2 \\ -3 \end{pmatrix}$ và $\mathbf{w} = \begin{pmatrix} 1 \\ 1 \end{pmatrix}$ có phải là vector riêng của $M_2$ không? Nếu có, tìm hệ số co giãn $\lambda$ và mô tả ý nghĩa hình học.
    - *Đáp án kiểm chứng:* $M_2 \mathbf{u} = \begin{pmatrix} 2 \\ -3 \end{pmatrix} = 1\cdot\mathbf{u} \Rightarrow \mathbf{u}$ là vector riêng với $\lambda = 1$ (bất biến hoàn toàn: không đổi phương lẫn độ dài). $M_2 \mathbf{w} = \begin{pmatrix} 6 \\ 1 \end{pmatrix}$ không cùng phương $\mathbf{w} \Rightarrow$ không phải vector riêng.

### 3. Rubric chấm điểm & Quy chuẩn báo cáo kết quả thử nghiệm
- Chấm mù (ẩn tên nhóm đối chứng/thực nghiệm khi chấm câu giải thích tự luận) theo thang chi tiết từng ý (0 / 0,5 / 1,0 / 1,5 / 2,0).
- **Bắt buộc báo cáo đầy đủ trong hồ sơ TLU AI Challenge 2027:**
  - Bảng so sánh 2 nhóm trên cả 8 chỉ số (Pre-test, Post-test, Normalized Gain $g$, Thời gian làm bài, Tỷ lệ hoàn thành, Tự tin, Hứng thú, Mức độ tương tác/SUS).
  - Kiểm định ý nghĩa thống kê ($p$-value từ ANCOVA hoặc Mann-Whitney U) + cỡ hiệu ứng (*Cohen's $d$*).
  - **Minh bạch giới hạn:** Nêu rõ cỡ mẫu thử nghiệm, phạm vi học phần và mọi kết quả không đạt kỳ vọng (nếu có) để chứng minh tính trung thực khoa học.
