# MathMotion AI — Nền tảng học Toán đại học tương tác bằng Mô hình động & Gia sư AI Socratic

Dự án sinh viên ngành Công nghệ thông tin — Trường Đại học Thủy lợi, phát triển hướng tới **TLU AI Challenge 2027** (chủ đề *AI trong học tập thông minh*).

## Cấu trúc kho lưu trữ (Nhánh làm việc: `Tiqi`)

- `docs/` — Bộ 07 tài liệu nghiên cứu tiền khả thi, khảo sát AMAS, đề Pre/Post-test đồng cấu, đặc tả 04 Phòng thí nghiệm động đối chiếu trực tiếp bộ 13 tiết Toán 3 / Đại số tuyến tính CNTT (TS. Vũ Nam Phong), đặc tả AI Tutor Socratic + SymPy, kiến trúc UX/UI (`dilum.dev/vi` + Algo Lab + Designed to Scale + SportCoach), kiến trúc Backend FastAPI và bộ khung hồ sơ dự thi TLU AI Challenge 2027.
- `frontend/` — Ứng dụng web giao diện **Architectural Lab Workbench** (Hỗ trợ Chế độ Sáng/Tối, 3-Pane Lab Workbench, 04 Phòng thí nghiệm tương tác 10 bước, AI Math Tutor Socratic đồng bộ `Lab-State JSON`, Không gian cá nhân & Quản trị Admin Lite, tối ưu di động với thanh điều hướng nổi đáy màn hình).

## Chạy nhanh Frontend cục bộ

```powershell
cd frontend
python -m http.server 8000
```
Mở trình duyệt tại `http://localhost:8000` (hoặc mở trực tiếp tệp `frontend/index.html`).

## 04 Phòng thí nghiệm động trong phiên bản MVP

1. **Lab 1 (Giải tích 1 · `MATH111`):** Đạo hàm — Từ đường cát tuyến đến tiếp tuyến.
2. **Lab 2 (Giải tích 1 · `MATH111`):** Tích phân xác định — Tổng Riemann & Diện tích đại số có dấu.
3. **Lab 3 (Toán 3 / ĐSTT CNTT · Tiết 3, 7, 12):** Biến đổi tuyến tính 2D, Định thức & Kéo trực tiếp vector săn Vector riêng (gồm Bài `7.10` TLU).
4. **Lab 4 (Toán 3 / ĐSTT CNTT · Tiết 9):** Phép chiếu vuông góc & Phương pháp Bình phương tối thiểu — Kéo trực tiếp điểm thực nghiệm, so sánh đường thử thủ công với nghiệm chuẩn tắc $A^TA\hat{\mathbf{x}}=A^T\mathbf{b}$ (gồm Bài `9.4`, Parabol Slide Bài 9 và Đề 2 Câu 5 TLU).
