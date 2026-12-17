# MathMotion AI — Frontend Prototype (Designed-to-Scale 3D Isometric Math Edition)

Giao diện học Toán đại học tương tác cho **MathMotion AI** (TLU AI Challenge 2027), xây dựng theo ngôn ngữ thị giác **Designed to Scale** (*Warm Technical Paper* `#f4ebe0` & *Obsidian Blueprint Dark Mode* `#0b0c11`, 100% `JetBrains Mono`, bố cục 4 vùng toàn màn hình không cuộn, mô hình khối 3D Isometric Pure-SVG với hạt dữ liệu chuyển động và tự căn khung camera theo từng bước) bằng HTML5, CSS3 và Vanilla JavaScript (`zero-build`, 100% offline).

## Cách chạy nhanh tại máy cục bộ

Yêu cầu: Python 3 (hoặc mở trực tiếp `index.html` trên trình duyệt hiện đại).

```bash
cd MathHelp/frontend
python -m http.server 8088
```

Sau đó truy cập: `http://127.0.0.1:8088`

## Cấu trúc thư mục

- `index.html` & `css/styles.css`: Khung ứng dụng 4 vùng (Topbar 4 tab `Học tương tác` · `Luyện tập` · `Bản đồ TLU` · `AI & Công thức` + `Ctrl+K`, Sidebar Giáo trình TLU + `TIẾN ĐỘ`, Sân khấu 3D trung tâm + Thanh 10 bước đáy, Cột kể chuyện phải với Callout / `THAY ĐỔI Ở BƯỚC NÀY` / `BẠN SẼ NẮM VỮNG` & AI Tutor Socratic).
- `js/isoMathEngine.js` & `js/isoScenesData.js`: Lõi vẽ 3D Isometric 2:1 Pure-SVG (khối lăng trụ vát cạnh 6 lớp, hình trụ 3D, bệ dữ liệu, nhãn viên thuốc nổi có bóng đổ cứng, vòng sáng xanh chân khối khi nhấp chọn, trạng thái lỗi `×`, hoạt ảnh hạt chuyển động 60fps & nội suy `viewBox`), kèm kịch bản 10 bước cho 4 bài học TLU và Bản đồ 5 giai đoạn 13 Tiết Toán 3.
- `js/engine3d.js` & `js/labRenderers3d.js`: Chế độ **Đồ thị 3D** xoay 360° (Canvas HiDPI không phụ thuộc CDN) cho phép chuyển ngay từ sơ đồ khối Isometric sang hình học 3D Euclid (Không gian cột `C(A)` Gram-Schmidt, Mặt Paraboloid `SSE(C, D)`, Khối tròn xoay, Khối hộp `|det(A₃)|`, Mặt cong & Tiếp diện).
- `js/studio3d.js`: **Phòng Lab 3D Đa Năng** (GeoGebra 3D × Desmos 3D × CalcPlot3D) chạy 100% offline kèm bộ phân tích biểu thức toán học đệ quy an toàn (không dùng `eval`), gồm 4 chuyên đề: Mặt cong tự nhập `z = f(x, y)` + Tiếp diện/Đạo hàm riêng/Tích phân kép `∬`; Hình học không gian (Cầu, Trụ, Nón, Chóp, Giao tuyến 2 mặt phẳng + mặt phẳng cắt `z = h`); Mặt cong tham số (Torus, Helicoid, Möbius, Đường xoắn Frenet); Tích có hướng `u × v` & Trường Vector 3D (`Div`, `Curl`) + xuất ảnh PNG.
- `js/labRenderers.js`: Chế độ **Đồ thị 2D** tương tác kéo trực tiếp điểm đo `(tᵢ, yᵢ)` hoặc vector `v`.
- `js/mathEngine.js`, `js/curriculumData.js`, `js/tutorEngine.js`, `js/app.js`: Bộ tính xác định chuẩn SymPy (`Bài 9.4`, `Parabol Slide 9`, `Đề 2 Câu 5`, `Bài 7.10`), 18 mã lỗi tư duy, Gia sư AI Socratic 3 mức đọc `Lab-State JSON`, phân quyền RBAC và xuất log ẩn danh CSV/JSON.

## Lưu ý minh bạch dữ liệu (Nguyên tắc khoa học)

- Bản Frontend độc lập hiện sử dụng `localStorage` để lưu nhật ký học tập ngay trên máy người dùng (chưa kết nối cơ sở dữ liệu máy chủ).
- Không có số liệu khảo sát hay kết quả thử nghiệm giả lập; các bảng trong Không gian cá nhân và Quản trị Lite chỉ hiển thị dữ liệu sinh ra trực tiếp từ tương tác thực của phiên hiện tại.
