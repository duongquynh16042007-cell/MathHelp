# ĐẶC TẢ HỆ THỐNG HỌC LIỆU & 04 PHÒNG THÍ NGHIỆM TOÁN ĐỘNG (v2.0)
**Dự án:** MathMotion AI — TLU AI Challenge 2027  
**Phạm vi:** Giai đoạn 4 — Đối chiếu trực tiếp Khung CTĐT CNTT K67 (QĐ 3511/QĐ-ĐHTL) và bộ bài giảng 13 tiết môn *Toán 3 / Đại số tuyến tính (3 TC cho CNTT)* của giảng viên TS. Vũ Nam Phong (Bộ môn Toán, Trường ĐH Thủy lợi).  
**Nguyên tắc sư phạm bắt buộc:** Tuân thủ *Nguyên lý Mạch lạc (Coherence Principle – Mayer)* — tuyệt đối không dùng hoạt họa trang trí; mọi chuyển động phải tính từ phương trình xác định.

---

## 1. BẢN ĐỒ ĐỐI CHIẾU CHƯƠNG TRÌNH ĐÀO TẠO TLU (13 TIẾT ĐSTT + GIẢI TÍCH 1)

### A. Giải tích 1 (`MATH111`, 3 tín chỉ — Khung CNTT K67)
| Chương | Bài học MVP | Trạng thái |
| :--- | :--- | :--- |
| Chương 2: Đạo hàm & Vi phân | **Lab 1:** Đạo hàm — Từ đường cát tuyến đến tiếp tuyến | **MVP (10 bước + SVG động)** |
| Chương 4: Tích phân xác định | **Lab 2:** Tích phân xác định — Tổng Riemann & Diện tích có dấu | **MVP (10 bước + SVG động)** |

### B. Toán 3 / Đại số tuyến tính (3 tín chỉ cho CNTT — 13 Tiết TS. Vũ Nam Phong)
| Tiết TLU | Tên bài giảng chính thức | Dạng bài trong 5 Đề tự luyện tập | Tích hợp vào MathMotion AI |
| :--- | :--- | :--- | :--- |
| Tiết 1–2 | Hệ PTTT, Khử Gauss, Ma trận & Nghịch đảo Gauss–Jordan | Câu 1, Câu 2 | Thẻ tri thức RAG + Lộ trình Giai đoạn 2 |
| Tiết 3 | Định thức & Quy tắc Cramer | Câu 1, 2 (Đề 3, 4) | **Tích hợp hình học $\det(A)$ trong Lab 3** |
| Tiết 4–6 | Không gian con, Hạng, Cơ sở & 4 Không gian con cơ bản $C(A), N(A)$ | Câu 3 mọi đề | Liên kết trực quan không gian cột $C(A)$ trong Lab 3 & 4 |
| Tiết 7 | **Vector riêng, Giá trị riêng & Chéo hóa ($A^n = S\Lambda^n S^{-1}$)** | Bài `7.10` ($B=[[3,1],[0,2]]$) | **MVP — Lab 3 (Kéo trực tiếp vector $\mathbf{v}$ săn Vector riêng)** |
| Tiết 8 | Tính trực giao ($V^\perp$) & Gram–Schmidt ($A=QR$) | Câu 5 Đề 3 | Liên kết điều kiện trực giao $\mathbf{e} \perp C(A)$ trong Lab 4 |
| Tiết 9 | **Phép chiếu vuông góc lên $C(A)$ & Bình phương tối thiểu** | Câu 5 Đề 2 + Bài `9.4`, `9.6`, Ví dụ Parabol | **MVP — Lab 4 (Kéo điểm thực nghiệm & tối ưu hóa $\text{SSE}$)** |
| Tiết 10 | Ma trận đối xứng, Xác định dương ($\mathbf{x}^T A \mathbf{x} > 0$), Chuẩn $L_1/L_2/L_\infty$ | Câu 5 Đề 1 | Thẻ tri thức RAG + Lab mở rộng Giai đoạn 2 |
| Tiết 11 | Ma trận đồng dạng, Dạng Jordan & Phân tích SVD ($A=U\Sigma V^T$) | Câu 5 Đề 4, 5 | Thẻ tri thức RAG + Lab SVD 2D Giai đoạn 2 |
| Tiết 12 | **Ma trận chuyển cơ sở & Phép biến đổi tuyến tính** | Câu 4 mọi đề + Bài `12.1` | **MVP — Lab 3 (Biến đổi lưới 2D & Cột ma trận chính tắc)** |
| Tiết 13 | Chéo hóa ($U^{-1}AV=\Sigma$) & Giả nghịch đảo Moore–Penrose ($A^+$) | Liên hệ nghiệm bình phương tối thiểu $\mathbf{x}^+ = A^+\mathbf{b}$ | Kết nối tổng kết ở Bước 10 của Lab 4 |

---

## 2. TÓM TẮT ĐẶC TẢ LAB 1, LAB 2, LAB 3 (KẾ THỪA & BỔ SUNG ĐỀ TLU)
- **Lab 1 (Đạo hàm — 10 bước):** Hàm $f(x) \in \{x^2, x^3-3x, \sin x\}$, điểm $x_0$, số gia $h \neq 0$, tam giác $(\Delta x, \Delta y)$, cổng dự đoán giới hạn $f'(3)=6$, bài tập kiểm chứng $f'(2)=4$, chẩn đoán lỗi `M-CALC-01`..`M-CALC-05`.
- **Lab 2 (Tích phân Riemann — 10 bước):** Chế độ dương $f(x)=x^2$ trên $[0,3]$ ($\int=9$) và chế độ đổi dấu $f(x)=2x-2$ trên $[0,3]$ ($\int=3 \neq \text{diện tích } 5$), số phân đoạn $n \in [2,60]$, quy tắc `Left / Mid / Right`, chẩn đoán lỗi `M-CALC-06`..`M-CALC-09`.
- **Lab 3 (Biến đổi tuyến tính 2D, Định thức & Vector riêng — 10 bước, gắn Tiết 3, 7, 12 TLU):** Lưới biến dạng $M(t)=(1-t)I+tA$, 4 preset chuẩn (*Kéo giãn & Trượt*, *Suy biến $\det=0$*, *Lật hướng $\det<0$*, *Quay $90^\circ$ vô nghiệm thực*), **kéo trực tiếp vector $\mathbf{v}$** săn phương bất biến $A\mathbf{v}=\lambda\mathbf{v}$, bài tập kiểm chứng từ Tiết 7 (`7.10`: $B = \begin{pmatrix}3 & 1\\ 0 & 2\end{pmatrix}$), chẩn đoán lỗi `M-LA-01`..`M-LA-06`.

---

## 3. ĐẶC TẢ CHI TIẾT LAB 4 (MỚI): PHÉP CHIẾU VUÔNG GÓC & PHƯƠNG PHÁP BÌNH PHƯƠNG TỐI THIỂU
*(Bám sát trực tiếp **Bài 9 — TS. Vũ Nam Phong**, `9.pdf` & `BT Toán 3`)*

### A. Đặc tả Mô hình động (7 tiêu chí bắt buộc)
1. **Đối tượng được mô phỏng:** Tập $m$ điểm dữ liệu thực nghiệm $(t_i, y_i) \in \mathbb{R}^2$, đường khớp bình phương tối thiểu tối ưu $\hat{y}(t) = C_0 + C_1 t$ (hoặc parabol $C_0 + C_1 t + C_2 t^2$), các đoạn **sai số thẳng đứng $e_i = y_i - \hat{y}(t_i)$** kèm hình vuông diện tích $e_i^2$ (trực quan hóa khái niệm *"bình phương tối thiểu"*), và chế độ **Đường thử thủ công** để sinh viên tự xoay/dịch đường thẳng xem có thể làm tổng bình phương sai số $\text{SSE}$ nhỏ hơn nghiệm chuẩn tắc không.
2. **Tham số đầu vào & 3 Preset chuẩn từ học liệu TLU (đã kiểm chứng SymPy):**
   - *Preset 1 — Bài `9.4` (BT Toán 3 TLU):* 4 điểm $(0,0), (1,8), (3,8), (4,20)$ → Đường tối thiểu chính xác: $\hat{y} = 1 + 4t$, $\text{SSE}_{\min} = 44$.
   - *Preset 2 — Ví dụ Slide Bài 9 (TS. Vũ Nam Phong):* 4 điểm $(0,12), (1,8), (2,16), (3,16)$, chế độ **Parabol** → $\hat{y} = 11 - t + t^2$, $\text{SSE}_{\min} = 20$.
   - *Preset 3 — Đề số 2 Câu 5 (Đề luyện tập ĐSTT 23–24 TLU):* 5 điểm $(1,3), (2,4.8), (3,7.8), (4,13.2), (5,17.2)$ → $\hat{y} = -1.84 + 3.68t$, $\text{SSE}_{\min} = 4.336$.
   - *Tương tác tự do:* Bật/tắt chế độ Đường thử thủ công với thanh trượt hệ số góc $D_{\text{test}}$ và tung độ gốc $C_{\text{test}}$; **kéo trực tiếp từng điểm dữ liệu $(t_i, y_i)$** lên/xuống trên mặt phẳng tọa độ!
3. **Thao tác người dùng:** Kéo trực tiếp bất kỳ điểm dữ liệu nào theo phương dọc; chuyển đổi giữa mô hình Bậc 1 (đường thẳng) và Bậc 2 (parabol); bật đường thử thủ công để so sánh $\text{SSE}_{\text{test}} \ge \text{SSE}_{\min}$; bấm `Play` xem đường thử tự động hội tụ về nghiệm chuẩn tắc $A^T A \hat{\mathbf{x}} = A^T \mathbf{b}$.
4. **Thay đổi đồng bộ theo từng thao tác:**
   - Đường khớp tối ưu, các đoạn sai số $e_i$ và các hình vuông $e_i^2$ cập nhật tức thời 60fps.
   - Khung tính toán SymPy/chuẩn tắc hiển thị trực tiếp ma trận $A^T A$, vector $A^T \mathbf{b}$, nghiệm $\hat{\mathbf{x}}$, tổng bình phương sai số $\text{SSE} = \|\mathbf{b} - A\hat{\mathbf{x}}\|^2$ và kiểm tra trực giao $A^T \mathbf{e} = \mathbf{0}$.
5. **Nội dung toán học truyền tải:** Hệ $A\mathbf{x}=\mathbf{b}$ vô nghiệm khi $\mathbf{b} \notin C(A)$; nghiệm bình phương tối thiểu chính là hình chiếu vuông góc $\mathbf{p} = A\hat{\mathbf{x}}$ của $\mathbf{b}$ lên không gian cột $C(A)$; phương trình chuẩn tắc $A^T A \hat{\mathbf{x}} = A^T \mathbf{b}$ xuất phát trực tiếp từ điều kiện trực giao $\mathbf{e} = \mathbf{b} - A\hat{\mathbf{x}} \perp C(A) \Leftrightarrow A^T(\mathbf{b}-A\hat{\mathbf{x}})=\mathbf{0}$.
6. **Lỗi hiểu sai cần cảnh báo:**
   - `M-LA-07`: Nhầm sai số trong hồi quy bình phương tối thiểu là khoảng cách *vuông góc tới đường thẳng* (thực ra là hiệu thẳng đứng $e_i = y_i - \hat{y}(t_i)$ dọc theo trục $Oy$, tức chuẩn Euclid $\|\mathbf{b} - A\mathbf{x}\|_2$).
   - `M-LA-08`: Lập sai ma trận thiết kế $A$ (quên cột toàn số $1$ ứng với hệ số tự do $C_0$, hoặc viết nhầm thứ tự cột $1, t, t^2$).
   - `M-LA-09`: Nghĩ chỉ cần tổng sai số $\sum e_i = 0$ là đủ xác định đường tối ưu (mọi đường đi qua trọng tâm $(\bar{t}, \bar{y})$ đều có $\sum e_i = 0$, cần thêm điều kiện trực giao thứ hai $\sum t_i e_i = 0$, tức $A^T \mathbf{e} = \mathbf{0}$).
7. **Kết quả mong đợi:** Sinh viên lập đúng ma trận $A$ và phương trình chuẩn tắc $A^T A \hat{\mathbf{x}} = A^T \mathbf{b}$ cho tập điểm cho trước, hiểu ý nghĩa hình học của hình chiếu vuông góc và giải được dạng Câu 5 Đề số 2 TLU.

### B. Kịch bản bài học 10 bước chuẩn (Lab 4)
1. **Tình huống thực tế (Đề 2 Câu 5 TLU):** Bảng đo 4–5 cặp số liệu thực nghiệm $(t_i, y_i)$ không thẳng hàng hoàn toàn — hệ phương trình $C + Dt_i = y_i$ vô nghiệm. Làm sao tìm đường thẳng "gần nhất" đi qua đám mây điểm này (nền tảng của Hồi quy tuyến tính trong Machine Learning)?
2. **Câu hỏi khám phá:** *"Vì sao ta tối thiểu hóa tổng BÌNH PHƯƠNG sai số $\sum e_i^2$ thay vì chỉ cần $\sum e_i = 0$?"* (Cổng thăm dò trực giác).
3. **Mô hình trực quan ban đầu:** Preset Bài `9.4` TLU với 4 điểm $(0,0), (1,8), (3,8), (4,20)$, các đoạn sai số dọc $e_i$ và hình vuông diện tích $e_i^2$.
4. **Mô hình động tương tác (Thử thách thủ công):** Bật **Đường thử thủ công** — kéo thanh trượt $C_{\text{test}}, D_{\text{test}}$ cố gắng thu nhỏ tổng diện tích các hình vuông sai số. Quan sát $\text{SSE}_{\text{test}}$ luôn lớn hơn hoặc bằng $44$ (đạt cực tiểu đúng tại $C=1, D=4$).
5. **Cổng dự đoán bản chất:** Quan sát kết quả kiểm chứng $A^T \mathbf{e} = (0, 0)^T$ và chọn đúng ý nghĩa hình học: vector sai số $\mathbf{e} = \mathbf{b} - \mathbf{p}$ phải **trực giao** với mọi vector trong không gian cột $C(A)$.
6. **Liên hệ công thức & định lý (Bài 9):** Từ $A^T(\mathbf{b} - A\hat{\mathbf{x}}) = \mathbf{0} \Leftrightarrow A^T A \hat{\mathbf{x}} = A^T \mathbf{b}$ (Phương trình chuẩn tắc) và ma trận chiếu $P = A(A^T A)^{-1}A^T$.
7. **Ví dụ mở rộng Parabol (Slide Bài 9 TS. Vũ Nam Phong):** Bấm Preset 2 — 4 điểm $(0,12), (1,8), (2,16), (3,16)$ ở chế độ Bậc 2 để thấy ma trận $A$ thêm cột $t^2$, giải ra đúng $y = 11 - t + t^2$ với $\text{SSE} = 20$.
8. **Bài tập vận dụng (Kiểm chứng):** Với Bài `9.4` TLU — nhập hệ số góc $D$ của đường thẳng bình phương tối thiểu $y = C + Dt$ qua 4 điểm $(0,0),(1,8),(3,8),(4,20)$ (đáp án chuẩn $D=4$, phát hiện lỗi quên cột 1 hoặc nhầm $C$ với $D$).
9. **Kiểm tra truy xuất (Retrieval Quiz):** Câu hỏi về điều kiện tồn tại $(A^T A)^{-1}$ (hạng $r(A) = n$, các cột $A$ độc lập tuyến tính) và cách xử lý khi $r(A) < n$ (chọn ma trận cột trụ $D$ hoặc dùng giả nghịch đảo $A^+$).
10. **Tổng kết & Kết nối AI/ML:** Tổng kết chuỗi kiến thức *Phép chiếu $\mathbf{p}=P\mathbf{b}$ → Phương trình chuẩn tắc → Hồi quy tuyến tính & Giả nghịch đảo Moore–Penrose (Tiết 13)*.
