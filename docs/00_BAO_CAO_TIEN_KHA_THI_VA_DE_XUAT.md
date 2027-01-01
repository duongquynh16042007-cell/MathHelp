# BÁO CÁO NGHIÊN CỨU TIỀN KHẢ THI & ĐỀ XUẤT DỰ ÁN: MATHMOTION AI
**Nền tảng học Toán đại học tương tác ứng dụng Trí tuệ nhân tạo và Mô hình trực quan hóa động**

> **Ngày cập nhật:** 16/12/2026 (Phiên bản 2.0 — Bổ sung đối chiếu trực tiếp bộ bài giảng & đề luyện tập chính thức môn Toán 3 / Đại số tuyến tính cho CNTT Trường Đại học Thủy lợi, cùng phân tích thiết kế trực quan từ `dilum.dev/vi` & Algo Lab).  
> **Trạng thái nghiên cứu:** Nghiên cứu tiền khả thi & Đặc tả MVP — **Chưa thu thập dữ liệu khảo sát thực tế trên sinh viên TLU và chưa chạy thử nghiệm đối chứng** (mọi kế hoạch đo lường đều ghi rõ là giả thuyết hoặc kế hoạch đánh giá).  
> **Đích đến:** Hồ sơ & Sản phẩm dự thi **TLU AI Challenge 2027** (Kế hoạch số `145/KH-ĐHTL`, chủ đề *AI trong học tập thông minh*).

---

## TÓM TẮT ĐIỀU HÀNH & QUY ƯỚC MINH BẠCH KHOA HỌC

> [!IMPORTANT]
> **Cập nhật mốc thời gian thực tế (16/12/2026 → 23/01/2027):**  
> Tính đến ngày **16/12/2026**, thời gian còn lại tới mốc tổng kết dự kiến của *TLU AI Challenge 2027* (`23/01/2027`, theo Kế hoạch `145/KH-ĐHTL`) là **5 tuần (38 ngày)**. Nhóm áp dụng chiến lược **Deep Vertical MVP** với **04 Phòng thí nghiệm động chuẩn sư phạm** gắn trực tiếp học liệu ĐH Thủy lợi, kết hợp **Gia sư AI Socratic kiểm chứng SymPy** và **thử nghiệm đối chứng thí điểm** trên 30–40 sinh viên.

**Quy ước phân biệt thông tin xuyên suốt báo cáo:**
- **[DỮ KIỆN]:** Thông tin có nguồn khoa học bình duyệt, văn bản/bài giảng chính thức của ĐH Thủy lợi, hoặc kiểm chứng trực tiếp trên công cụ/mã nguồn.
- **[GIẢ THUYẾT]:** Nhận định suy luận từ quan sát hoặc lý thuyết quốc tế, **chưa có dữ liệu thực nghiệm trên sinh viên TLU**.
- **[ĐỀ XUẤT]:** Kiến trúc, học liệu, phương án UX/UI và kế hoạch triển khai do nhóm đề xuất.

---

## PHẦN 1: VẤN ĐỀ NGHIÊN CỨU & DỮ KIỆN GỐC TỪ CHƯƠNG TRÌNH ĐÀO TẠO ĐH THỦY LỢI
*(Trả lời Câu hỏi 1 & Câu hỏi 2 — Giai đoạn 1)*

### 1.1. Vấn đề cần giải quyết
Xác định mức độ tồn tại của tâm lý lo âu Toán học (*Math Anxiety*), xu hướng học đối phó và rào cản chuyển đổi từ trực giác sang ký hiệu ở sinh viên Trường Đại học Thủy lợi; tách bạch rõ các nhóm người học thay vì mặc định mọi sinh viên đều yếu Toán.

### 1.2. Dữ liệu và bằng chứng đã xác minh
- **[DỮ KIỆN – Nghiên cứu khoa học quốc tế]:**
  - **Barroso et al. (2021)** (meta-analysis 747 cỡ hiệu ứng, 1992–2018): Lo âu Toán học tương quan âm có ý nghĩa thống kê với thành tích Toán ($r = -0.28$), duy trì đến bậc đại học.
  - **Namkung, Peng & Lin (2019)** ($r = -0.34$): Độ trừu tượng và độ phức tạp bài toán làm tăng tác động cản trở của lo âu do chiếm dụng *trí nhớ làm việc (Working Memory)*.
  - **Dowker et al. (2016):** Lo âu Toán học vẫn xuất hiện ở sinh viên STEM có năng lực nền khá khi chuyển sang các khái niệm đại số/giải tích bậc cao.
  - **Freeman et al. (2014, *PNAS*):** Trong 225 nghiên cứu STEM đại học, lớp học thuyết giảng thụ động có nguy cơ trượt môn **cao gấp 1,5 lần** ($\text{OR} = 1.95$, tỷ lệ trượt tăng 55%) so với lớp học tập chủ động (*Active Learning*).
  - **Bastani et al. (2024, Wharton/UPenn):** Thử nghiệm ngẫu nhiên trên ~1.000 học sinh cho thấy dùng AI tạo sinh không có rào chắn sư phạm (GPT Base) giúp tăng 48% điểm lúc luyện tập nhưng khiến điểm **thi độc lập không AI giảm 17% so với nhóm đối chứng** (hiệu ứng "nạng nhận thức"). Ngược lại, **GPT Tutor có rào chắn Socratic** ngăn chặn hoàn toàn suy giảm này.
- **[DỮ KIỆN – Học liệu chính thức Trường Đại học Thủy lợi (Xác minh ngày 16/12/2026)]:**
  - **Khung CTĐT CNTT K67** (Quyết định `3511/QĐ-ĐHTL` ngày 15/09/2025): Gồm *Giải tích hàm một biến (`MATH111`, 3 TC)*, *Giải tích hàm nhiều biến*, *Đại số tuyến tính / Toán 3 (3 TC cho CNTT)* và *Xác suất thống kê*.
  - **Bộ bài giảng & Đề tự luyện tập chính thức môn Toán 3 / Đại số tuyến tính (3 tín chỉ cho CNTT)** của giảng viên **Vũ Nam Phong** (`phongvn@tlu.edu.vn`, Bộ môn Toán ĐHTL, biên soạn theo cấu trúc *Introduction to Linear Algebra* của Gilbert Strang) gồm **13 Tiết học** và **5 Đề tự luyện tập 90 phút**:
    - *Tiết 1–3:* Hệ PTTT & Khử Gauss, Ma trận & Nghịch đảo Gauss–Jordan, Định thức & Quy tắc Cramer.
    - *Tiết 4–6:* Không gian vector con, Hạng ma trận, Cơ sở & Bốn không gian con cơ bản ($C(A), C(A^T), N(A), N(A^T)$).
    - *Tiết 7:* **Vector riêng, Giá trị riêng & Chéo hóa ($A^n = S\Lambda^n S^{-1}$)** (ví dụ bài `7.10`: ma trận $B = \begin{pmatrix}3 & 1\\ 0 & 2\end{pmatrix}$).
    - *Tiết 8:* Tính trực giao ($V^\perp$) & Trực giao hóa Gram–Schmidt ($A = QR$).
    - *Tiết 9:* **Phép chiếu vuông góc lên $C(A)$ & Phương pháp bình phương tối thiểu** ($A^T A \hat{\mathbf{x}} = A^T \mathbf{b}$; tìm đường thẳng/parabol gần nhất: Bài `9.4`, Ví dụ Parabol Slide 9, Đề 2 Câu 5).
    - *Tiết 10:* Ma trận đối xứng, Ma trận xác định dương ($\mathbf{x}^T A \mathbf{x} > 0$, Cholesky, ứng dụng cực trị & elip) và Chuẩn vector/ma trận ($L_1, L_2, L_\infty$, Frobenius).
    - *Tiết 11–13:* Ma trận đồng dạng, Dạng Jordan, **Phân tích giá trị suy biến SVD ($A = U\Sigma V^T$)**, **Phép biến đổi tuyến tính ($T: \mathbb{R}^n \to \mathbb{R}^m$, ma trận chính tắc)** và **Giả nghịch đảo Moore–Penrose ($A^+ = V\Sigma^+ U^T$)**.
- **[GIẢ THUYẾT – Cần khảo sát xác minh tại TLU]:** Hiện chưa có dữ liệu khảo sát đại diện toàn trường về tỷ lệ sinh viên TLU sợ Toán. Mọi phân nhóm người học (Nhóm lo âu nền tảng / Nhóm học đối phó theo khuôn mẫu / Nhóm thiếu trực giác ứng dụng CNTT / Nhóm tự học muốn đào sâu) và mức độ phổ biến của từng nguyên nhân sẽ được kiểm chứng bằng bảng khảo sát 22 câu (thang AMAS + hành vi) và phỏng vấn 8–12 sinh viên trong Tuần 1.

---

## PHẦN 2: CƠ SỞ SƯ PHẠM & ĐỐI SÁNH NỀN TẢNG THAM KHẢO
*(Trả lời Câu hỏi 3 & Câu hỏi 7 — Giai đoạn 2, 3 & 9)*

### 2.1. Tổ hợp sư phạm khuyến nghị
Dựa trên bằng chứng đã công bố (**Mayer CTML – Coherence Principle**, **Freeman 2014**, **Roediger & Karpicke 2006**, **Adesope 2017**, **Cepeda 2006**, **Bastani 2024**), MathMotion AI chọn trục sư phạm cốt lõi:
1. **Dynamic Mathematics (Toán học động):** Đồng bộ tức thời *Hình học/Đồ thị ↔ Bảng số ↔ Biểu thức đại số*; cấm tuyệt đối hoạt họa trang trí.
2. **Guided Inquiry với Prediction Gate (Khám phá có định hướng):** Người học buộc phải đưa ra dự đoán bản chất trước khi mở khóa định lý/công thức.
3. **Retrieval Practice (Luyện tập truy xuất):** Câu hỏi kiểm tra nhanh không gợi ý ở cuối mỗi bài nhằm củng cố trí nhớ khi thi độc lập.
4. **Socratic AI Guardrails (Rào chắn gia sư AI):** 3 cấp gợi ý tăng dần, không giải hộ, chẩn đoán mã lỗi tư duy và kiểm chứng phép tính bằng SymPy.

### 2.2. Học hỏi có chọn lọc từ 8 nền tảng tham khảo (Bổ sung `dilum.dev/vi` & Algo Lab)
| Nền tảng tham khảo | Điểm mạnh kế thừa ở mức nguyên tắc | Khoảng trống MathMotion AI khai thác |
| :--- | :--- | :--- |
| **Dilum Sanjaya (`dilum.dev/vi`) & Algo Lab** *(đã khảo sát trực tiếp 16/12/2026)* | Hệ thống thiết kế **bàn vẽ kiến trúc (architectural frosted-glass grid)** có Chế độ Sáng/Tối mượt mà, chỉ mục mono `01–0N`, giao diện **3-Pane Workbench** (Cây học phần thu gọn + Sân khấu trực quan + Cột thanh tra gồm hướng dẫn bước, khung mã ký hiệu nền tối độ tương phản cao và bảng chỉ số sống) cùng thanh điều hướng nổi đáy màn hình trên mobile. | Algo Lab dạy thuật toán/Big-O; chưa có Toán đại học Việt Nam, chưa có kiểm chứng ký hiệu SymPy và chưa tích hợp Gia sư AI Socratic hai chiều. |
| **Designed to Scale (`designedtoscale.app`)** | Thanh tiến trình từng bước ngắn gọn, mỗi bước gắn một trạng thái mô hình động đồng bộ với số liệu thời gian thực và điều khiển `Play / Pause / Replay`. | Dạy System Design (không phải Toán), không có bài tập tự kiểm tra hay AI chẩn đoán lỗi. |
| **SportCoach** *(đã khảo sát trực tiếp 09/12/2026)* | **Guest-first Sandbox ngay trên Hero** (cho phép thử mô phỏng, đổi tốc độ `0.5×–2×` không cần đăng nhập) và tách bạch rõ 3 vai trò (*Khách / Sinh viên / Quản trị*). | Khắc phục triệt để lỗi runtime canvas và lỗi tràn header trên màn hình trung bình/hẹp. |
| **GeoGebra / Desmos** | Công cụ đồ thị/hình học mạnh (nhưng Desmos API thương mại tốn 100–300+ USD/tháng; GeoGebra thiếu dẫn dắt 10 bước và AI đồng bộ). | Xây dựng SVG/Canvas xác định miễn phí 100% (MIT), toàn quyền đọc/ghi `lab_state` JSON sang AI Tutor. |
| **PhET / Brilliant / Khanmigo / 3Blue1Brown** | Học khám phá có dẫn dắt (PhET), cổng dự đoán (Brilliant), kỷ luật Socratic (Khanmigo), trực giác hình học ĐSTT/Giải tích (3Blue1Brown). | Hợp nhất 3 thế giới đang bị tách rời (*Xem trực giác → Tự kéo tham số → Hỏi AI kiểm chứng*) vào một vòng lặp khép kín bám sát đề cương ĐH Thủy lợi. |

---

## PHẦN 3: DANH MỤC 04 PHÒNG THÍ NGHIỆM ĐỘNG MVP (GẮN CHẶT ĐỀ CƯƠNG TLU)
*(Trả lời Câu hỏi 4 & Câu hỏi 5 — Giai đoạn 4 & 6)*

Nhờ đối chiếu trực tiếp bộ bài giảng Toán 3 / ĐSTT của TS. Vũ Nam Phong, phạm vi MVP được nâng cấp từ 3 lên **04 Phòng thí nghiệm động cốt lõi** (2 bài Giải tích 1 + 2 bài Đại số tuyến tính TLU), mỗi bài đủ **10 bước sư phạm chuẩn**:

| Lab MVP | Học phần TLU | Nguồn đối chiếu trực tiếp | Thao tác tương tác nổi bật | Giá trị giáo dục & Điểm nhấn BGK |
| :--- | :--- | :--- | :--- | :--- |
| **Lab 1: Đạo hàm** | Giải tích 1 (`MATH111`) | Khung CTĐT CNTT K67 | Kéo $h \to 0$ ($h \neq 0$), kéo $x_0$, đổi hàm ($x^2, x^3-3x, \sin x$), `Play/Pause` | Chấm dứt hiểu lầm thay trực tiếp $h=0$ (`M-CALC-01`); nối cát tuyến → tiếp tuyến. |
| **Lab 2: Tích phân Riemann** | Giải tích 1 (`MATH111`) | Khung CTĐT CNTT K67 | Tăng $n \in [2,60]$, đổi quy tắc $L_n / M_n / R_n$, chuyển hàm đổi dấu $2x-2$ | Phân biệt rạch ròi tích phân đại số có dấu ($3$) vs diện tích hình học ($5$) (`M-CALC-06`). |
| **Lab 3: Biến đổi tuyến tính 2D, Định thức & Vector riêng** | Đại số tuyến tính (Toán 3 CNTT) | **Tiết 3, 7 & 12** (TS. Vũ Nam Phong) + Đề luyện tập | Chỉnh 4 phần tử ma trận $A$, chạy biến dạng lưới $I \to A$, **kéo trực tiếp đầu mũi tên $\mathbf{v}$ săn Vector riêng** | Thấy rõ $\det(A)=0$ làm sụp không gian 2D → 1D, $\det<0$ lật hướng, và nghiệm của $\det(A-\lambda I)=0$. |
| **Lab 4: Phép chiếu vuông góc & Bình phương tối thiểu** *(MỚI)* | Đại số tuyến tính (Toán 3 CNTT) | **Tiết 9** (`9.pdf`, `BT Toán 3` Bài `9.4`, `9.6`, Đề 2 Câu 5) | **Kéo trực tiếp các điểm thực nghiệm $(t_i, y_i)$**, bật đường thử thủ công so với đường tối thiểu, đổi chế độ Đường thẳng vs Parabol | Trực quan hóa sống động $A^T A \hat{\mathbf{x}} = A^T \mathbf{b}$ và kiểm chứng trực giao $A^T \mathbf{e} = \mathbf{0}$ trên đúng các bài tập thi của TLU! |

---

## PHẦN 4: KIẾN TRÚC AI TUTOR, KỸ THUẬT & KẾ HOẠCH 5 TUẦN ĐẾN DỰ THI
*(Trả lời Câu hỏi 6, 8, 9 & 10 — Giai đoạn 5, 7, 8 & 10)*

### 4.1. Kiến trúc AI Neuro-Symbolic & Hệ thống kỹ thuật
- **Frontend:** Kiến trúc SPA mô-đun HTML5/CSS3/JS + SVG xác định 60fps theo ngôn ngữ thiết kế mới (*Architectural Frosted Grid + 3-Pane Lab Workbench + Chế độ Sáng/Tối + Mobile Bottom Dock*), chạy mượt cả ngoại tuyến khi demo hội trường lẫn kết nối API.
- **Backend (thiết kế tại `docs/06_THIET_KE_BACKEND.md`):** Python FastAPI + **SymPy Safe Engine** (5 lớp lọc bảo mật, không dùng `eval()` tùy tiện) + **Tutor Orchestrator** (Input Guard lọc prompt injection & PII → Server-side Lab Facts → RAG thẻ tri thức TLU → LLM tùy chọn tắt mặc định → Output Verifier chặn ảo giác/lộ đáp án) + SQLite (mở rộng PostgreSQL).
- **Minh bạch độ tin cậy:** Mọi phản hồi AI đều hiển thị nhãn trạng thái (`VERIFIED_SYMPY`, `GUIDED_CONCEPT`, `UNVERIFIED_EXTERNAL`) kèm hộp xem trực tiếp `Lab-State JSON` và dấu vết kiểm chứng toán học.

### 4.2. Kế hoạch 5 tuần còn lại (16/12/2026 – 23/01/2027)
| Tuần | Mốc thời gian | Trọng tâm & Đầu ra kiểm chứng (Go/No-Go) |
| :--- | :--- | :--- |
| **Tuần 1** | 16/12 – 22/12/2026 | Hoàn tất nâng cấp bộ hồ sơ nghiên cứu & giao diện Frontend 4 Lab (nhánh `Tiqi`); phát bảng khảo sát 22 câu AMAS + hành vi ($n \ge 60$ SV TLU) và phỏng vấn 8–10 SV; xin phản hồi 1 giảng viên Toán TLU về đề Pre/Post-test. |
| **Tuần 2** | 23/12 – 29/12/2026 | Xây dựng Backend FastAPI + SymPy Safe Engine + kho tri thức RAG trích từ 13 Tiết Toán 3 TLU + chạy bộ test tự động 20+ kịch bản chống ảo giác & 30+ bài toán chuẩn (`pytest` đạt 100%). |
| **Tuần 3** | 30/12 – 05/01/2027 | Nối hoàn chỉnh Frontend ↔ Backend, kiểm thử QA bảo mật & responsive; triển khai **Thử nghiệm đối chứng Pilot** trên 30–40 sinh viên TLU (chia 2 nhóm phân tầng theo Pre-test: Tài liệu tĩnh vs MathMotion AI; Post-test làm độc lập không AI). |
| **Tuần 4** | 06/01 – 12/01/2027 | Phân tích thống kê trung thực kết quả thử nghiệm (Normalized Learning Gain $g$, ANCOVA / Mann-Whitney U, Cohen's $d$, SUS); hoàn thiện Poster A1, Video demo 2p30s, Hướng dẫn vận hành & Bộ dữ liệu thử nghiệm ẩn danh nộp sơ khảo. |
| **Tuần 5** | 13/01 – 23/01/2027 | Tinh chỉnh UX theo phản hồi pilot, diễn tập Demo trực tiếp (kèm bản Offline Fallback) và phản biện 10 câu hỏi chuyên sâu trước Hội đồng Chung kết dự kiến `23/01/2027`. |

---

## PHẦN 5: BẢN ĐỀ XUẤT DỰ ÁN CHUẨN HỒ SƠ TLU AI CHALLENGE 2027

1. **Tên đề tài:** *MathMotion AI — Nền tảng học Toán đại học tương tác ứng dụng Trí tuệ nhân tạo và Mô hình trực quan hóa động*.
2. **Chủ đề dự thi:** AI trong học tập thông minh.
3. **Vấn đề thực tiễn:** Sinh viên khối ngành CNTT và Kỹ thuật tại ĐH Thủy lợi phải tiếp thu khối lượng lớn khái niệm Toán trừu tượng (*Giải tích 1*, *Toán 3 / Đại số tuyến tính* gồm 13 chuyên đề từ Khử Gauss, Không gian con, Vector riêng đến Phép chiếu – Bình phương tối thiểu, Ma trận xác định dương và SVD). Học liệu tĩnh khó giúp hình dung bản chất biến thiên, còn việc lạm dụng AI tạo sinh phổ thông không có rào chắn có nguy cơ gây ảo giác toán học và làm suy giảm năng lực tự giải độc lập (Bastani et al., 2024).
4. **Giải pháp 3 trụ cột tích hợp:** (1) *Dynamic Math Visualization* (04 Phòng thí nghiệm động chuẩn sư phạm 10 bước bám sát học liệu TLU), (2) *Neuro-Symbolic Socratic AI Tutor* (đồng bộ `Lab-State JSON`, gợi ý 3 nấc không giải hộ, kiểm chứng độc lập bằng SymPy), (3) *Personalized Learning & Diagnostics* (chẩn đoán 18 mã lỗi tư duy và đề xuất ôn tập theo lỗ hổng).
5. **Điểm mới & Sáng tạo:** Hợp nhất vòng lặp khép kín *Mô hình động ↔ Gia sư AI hai chiều* (AI đọc tham số trực tiếp và cung cấp nút áp dụng ngược ví dụ lên đồ thị); chẩn đoán sai lầm tư duy thay vì chỉ chấm đúng/sai; bám trực tiếp giáo trình & đề luyện tập Toán 3 CNTT ĐH Thủy lợi.
6. **Minh chứng & Cam kết liêm chính học thuật:** Mã nguồn phát triển minh bạch trên GitHub (`MathHelp`, phân nhánh rõ theo thành viên và nhánh tổng hợp `mergebranch`); bộ dữ liệu khảo sát & thử nghiệm đối chứng hoàn toàn ẩn danh, không thu PII và báo cáo trung thực cả giới hạn nghiên cứu.
