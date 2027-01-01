# MathMotion AI & MathHelpDQ — Nền tảng học Toán đại học tương tác

Dự án sinh viên ngành Công nghệ thông tin — Trường Đại học Thủy lợi, phát triển hướng tới **TLU AI Challenge 2027** (chủ đề *AI trong học tập thông minh*).

## Mở trang web trực tuyến (bấm vào chạy ngay, không cần tải về)

### 1. MathMotion AI (4 Phòng thí nghiệm động + Lab 3D — nhánh `Tiqi`)
- **Mở trang web trực tiếp (Raw.Githack):** https://raw.githack.com/duongquynh16042007-cell/MathHelp/Tiqi/frontend/index.html
- **Link dự phòng (HTMLPreview):** https://htmlpreview.github.io/?https://github.com/duongquynh16042007-cell/MathHelp/blob/Tiqi/frontend/index.html

### 2. MathHelp — Đại số tuyến tính (13 bài, 3 công cụ 3D & luyện tập)
- **Xem trực tuyến Trang giới thiệu (`index.html`):** https://raw.githack.com/duongquynh16042007-cell/MathHelp/MathHelp1/index.html
- **Xem trực tuyến Không gian học tập (`app.html`):** https://raw.githack.com/duongquynh16042007-cell/MathHelp/MathHelp1/app.html
- **Link dự phòng (HTMLPreview):** https://htmlpreview.github.io/?https://github.com/duongquynh16042007-cell/MathHelp/blob/MathHelp1/index.html
- **Mã nguồn bản Full-Stack (FastAPI + PostgreSQL):** Xem chi tiết tại [MathHelpDQ/README.md](MathHelpDQ/README.md) *(Raw.Githack/GitHub Pages chỉ chạy được giao diện tĩnh, không chạy được backend FastAPI/PostgreSQL; để bấm link chạy đủ đăng nhập & chấm bài phía máy chủ cần deploy `MathHelpDQ` lên Render bằng `MathHelpDQ/render.yaml`)*.

### 3. MathHelp1 bản mới (54 bài, 4 môn: Đại số tuyến tính, Xác suất thống kê, Giải tích một biến và nhiều biến)
- **[Bấm vào đây để mở trang web](https://htmlpreview.github.io/?https://github.com/duongquynh16042007-cell/MathHelp/blob/Tiqi/MathHelp1/index.html)** ([link dự phòng](https://raw.githack.com/duongquynh16042007-cell/MathHelp/Tiqi/MathHelp1/index.html))
- **Mã nguồn (Node.js + Express + PostgreSQL) và cách chạy đầy đủ:** [MathHelp1/README.md](MathHelp1/README.md)

### 4. MathHelp1 bản Đại số tuyến tính và Xác suất thống kê (27 bài, 162 câu luyện tập, 7 công cụ)
- **Xem thử trực tuyến:** https://raw.githack.com/duongquynh16042007-cell/MathHelp/Tiqi/MathHelp1_DSTT_XSTK/index.html
- **Dùng đầy đủ tài khoản, lớp học, thi thử và MathHelpAI:** tải về rồi chạy `node server.cjs`, xem [MathHelp1_DSTT_XSTK/README.md](MathHelp1_DSTT_XSTK/README.md)

## Cấu trúc kho lưu trữ (Nhánh làm việc: `Tiqi`)

- `docs/` — Bộ 07 tài liệu nghiên cứu tiền khả thi, khảo sát AMAS, đề Pre/Post-test đồng cấu, đặc tả 04 Phòng thí nghiệm động đối chiếu trực tiếp bộ 13 tiết Toán 3 / Đại số tuyến tính CNTT (TS. Vũ Nam Phong), đặc tả AI Tutor Socratic + SymPy, kiến trúc UX/UI (`dilum.dev/vi` + Algo Lab + Designed to Scale + SportCoach), kiến trúc Backend FastAPI và bộ khung hồ sơ dự thi TLU AI Challenge 2027.
- `frontend/` — Ứng dụng web giao diện **Architectural Lab Workbench** (Hỗ trợ Chế độ Sáng/Tối, 3-Pane Lab Workbench, 04 Phòng thí nghiệm tương tác 10 bước, AI Math Tutor Socratic đồng bộ `Lab-State JSON`, Không gian cá nhân & Quản trị Admin Lite, tối ưu di động với thanh điều hướng nổi đáy màn hình).
- `MathHelpDQ/` — Phiên bản **MathHelp1 Full-Stack** (HTML/CSS/JS + FastAPI + SQLAlchemy 2.x + Alembic + PostgreSQL 16 + NumPy/SciPy/SymPy + CI/Docker/Render + tài liệu vận hành & kiểm thử).
- `MathHelp1/` — Bản MathHelp1 mới 54 bài, 107 câu luyện tập (HTML/CSS/JS + Node.js/Express 5 + PostgreSQL 16).
- `MathHelp1_DSTT_XSTK/` — Bản MathHelp1 cho Đại số tuyến tính và Xác suất thống kê (HTML/CSS/JS + Node.js, lưu bằng SQLite trên máy).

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