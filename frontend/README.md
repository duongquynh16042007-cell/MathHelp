# MathMotion AI — Frontend Prototype (Architectural Lab Workbench)

Giao diện tương tác cho **MathMotion AI** (TLU AI Challenge 2027), xây dựng theo phong cách **Architectural Drafting Table** kết hợp **3-Pane Interactive Lab Workbench** (Light & Dark Mode) bằng HTML5, CSS3 và Vanilla JavaScript + SVG xác định (`zero-build`, không phụ thuộc Node.js/npm).

## Cách chạy nhanh tại máy cục bộ

Yêu cầu: Python 3 (hoặc mở trực tiếp `index.html` trên trình duyệt hiện đại).

```bash
cd MathHelp/frontend
python -m http.server 8088
```

Sau đó truy cập: `http://127.0.0.1:8088`

## Cấu trúc thư mục

- `index.html`: Ứng dụng SPA gồm Trang chủ (Hero 4-Lab Sandbox, 04 thẻ Primer, Cơ sở khoa học, Bản đồ 13 Tiết Toán 3 TLU, Phân quyền RBAC), Thư viện học liệu, Phòng thí nghiệm Toán học (3-Pane Workbench), Không gian cá nhân và Quản trị viên Lite.
- `css/styles.css`: Hệ thống thiết kế Light/Dark Drafting Table, nút xúc giác, responsive từ desktop (`1280px+`) đến mobile (`390px` với thanh điều hướng đáy cố định) và hỗ trợ `prefers-reduced-motion`.
- `js/mathEngine.js`: Bộ tính toán xác định cho 4 phòng thí nghiệm (Đạo hàm, Tích phân Riemann, Biến đổi tuyến tính 2D, Phép chiếu vuông góc & Bình phương tối thiểu giải chính xác hệ chuẩn tắc `AᵀAx̂ = Aᵀb`) và bộ kiểm tra 18 mã lỗi tư duy.
- `js/curriculumData.js`: Dữ liệu 04 bài học 10 bước sư phạm gắn sát đề cương Giải tích 1 & 13 Tiết Toán 3 (ĐSTT CNTT, TS. Vũ Nam Phong – ĐH Thủy lợi), 02 bài xem trước Giai đoạn 2 và bảng 18 lỗi tư duy.
- `js/labRenderers.js`: Trình vẽ đồ họa SVG 2D xác định thích ứng Light/Dark và hỗ trợ kéo trực tiếp vector `v` (Lab 3) hoặc điểm thực nghiệm `(tᵢ, yᵢ)` (Lab 4).
- `js/engine3d.js`: Lõi đồ họa 3D Canvas HiDPI không phụ thuộc thư viện ngoài (chiếu phối cảnh, sắp xếp chiều sâu Painter's Algorithm, đổ bóng Lambert, xoay camera 360° bằng chuột/cảm ứng và thu phóng).
- `js/labRenderers3d.js`: Trình vẽ 3D toán học cho cả 4 phòng thí nghiệm (Mặt cong & Tiếp diện 3D; Khối Riemann 3D & Khối tròn xoay; Không gian tuyến tính ℝ³ & Khối hộp `|det|`; Phép chiếu đẳng cự 3D Không gian cột `C(A)` + Mặt Paraboloid sai số `SSE(C, D)`).
- `js/tutorEngine.js`: Gia sư AI Socratic 3 mức đọc trực tiếp `Lab-State JSON`, chặn hỏi đáp án trực tiếp trước khi hoàn thành bài, gắn nhãn minh bạch trạng thái kiểm chứng toán học.
- `js/app.js`: Bộ điều phối trạng thái SPA, chuyển đổi giao diện Sáng/Tối, phân quyền 3 vai trò (`Khách`, `Sinh viên TLU`, `Quản trị / GV`), lưu tiến độ cục bộ (`localStorage`) và xuất log ẩn danh dạng JSON/CSV.

## Lưu ý minh bạch dữ liệu (Nguyên tắc khoa học)

- Bản Frontend độc lập hiện sử dụng `localStorage` để lưu nhật ký học tập ngay trên máy người dùng (chưa kết nối cơ sở dữ liệu máy chủ).
- Không có số liệu khảo sát hay kết quả thử nghiệm giả lập; các bảng trong Không gian cá nhân và Quản trị Lite chỉ hiển thị dữ liệu sinh ra trực tiếp từ tương tác thực của phiên hiện tại.
