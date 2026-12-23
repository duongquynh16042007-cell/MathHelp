# MathHelp — Phiên bản 1 (`MathHelp1`)

MathHelp là nền tảng web học **Đại số tuyến tính** trực quan và tương tác, giúp sinh viên hiểu bản chất thông qua mô hình động, hình ảnh 3D và các công cụ tính toán thật.

Nhánh **`MathHelp1`** (tạo từ nhánh `DuongQuynh`) lưu trữ **giao diện đa trang** đầy đủ (tương ứng bản chạy cục bộ `http://127.0.0.1:8780/`).

Toàn bộ trang chạy phía trình duyệt bằng HTML/CSS/JavaScript thuần, không có backend hay bước build.

## Xem trực tuyến (dành cho người xem bên ngoài)

- **Trang giới thiệu (`index.html`) — Raw.Githack:** https://raw.githack.com/duongquynh16042007-cell/MathHelp/MathHelp1/index.html
- **Không gian học tập (`app.html`) — Raw.Githack:** https://raw.githack.com/duongquynh16042007-cell/MathHelp/MathHelp1/app.html
- **Xem dự phòng (HTMLPreview):** https://htmlpreview.github.io/?https://github.com/duongquynh16042007-cell/MathHelp/blob/MathHelp1/index.html
- **GitHub (nhánh `MathHelp1`):** https://github.com/duongquynh16042007-cell/MathHelp/tree/MathHelp1

> *Lưu ý:* GitHub Pages chỉ xuất bản trực tiếp 1 nhánh cho mỗi kho mã nguồn. Các liên kết Raw.Githack và HTMLPreview phía trên giúp người khác xem trực tiếp đồng thời cả hai giao diện trên nhánh `MathHelp1` và `MathHelp2` mà không cần cài đặt hay cấu hình thêm. (Nếu muốn dùng tên miền `github.io` riêng cho nhánh này, vào **Settings → Pages → Source: Deploy from a branch → Branch: `MathHelp1` / `(root)`**; khi đó đường dẫn sẽ là `https://duongquynh16042007-cell.github.io/MathHelp/`.)

## Phạm vi màn hình

| STT | Màn hình                   | Tệp                   | Đối tượng sử dụng   |
| --- | -------------------------- | --------------------- | ------------------- |
| 1   | Trang giới thiệu & 3D      | `index.html`          | Sinh viên / Khách   |
| 2   | Không gian học tập (SPA)   | `app.html`            | Sinh viên           |
| 3   | Đăng nhập (Demo cục bộ)    | `login.html`          | Sinh viên           |
| 4   | Đăng ký nhanh              | `register.html`       | Sinh viên           |
| 5   | Tạo tài khoản & Hồ sơ      | `create-account.html` | Sinh viên           |
| 6   | Cài đặt trang web          | `settings.html`       | Sinh viên           |

## Màn hình 1 — Trang giới thiệu & Mô phỏng nhanh (`index.html`)

**Mục đích:** Giới thiệu tổng quan MathHelp, cho phép xoay/quan sát trực tiếp mô hình 3D và chuyển nhanh vào 13 bài giảng hoặc 3 công cụ tương tác.

### Chức năng chính

- Khu vực Hero với hình ảnh 3D và khung mô phỏng trực quan tương tác nhanh.
- Trình xem hình học Đại số tuyến tính trong không gian 3D.
- Danh mục 13 bài giảng Đại số tuyến tính được sắp xếp theo trình tự chương.
- Giới thiệu 3 công cụ tính toán – trực quan hóa và biểu mẫu góp ý cục bộ.

## Màn hình 2 — Không gian học tập SPA (`app.html`)

**Mục đích:** Học 13 bài giảng có cấu trúc, sử dụng công cụ tính toán thật, luyện tập và theo dõi tiến độ học tập.

### Chức năng chính

- Cây bài học bên trái sắp xếp theo **4 chương / 13 bài** theo đúng thứ tự:
  - **Chương 1:** Ma trận & Định thức (Bài 1–3)
  - **Chương 2:** Không gian véc tơ (Bài 4–6)
  - **Chương 3:** Trị riêng & Phép chiếu (Bài 7–9)
  - **Chương 4:** Đối xứng, SVD & A⁺ (Bài 10–13)
- **3 công cụ tương tác chạy trực tiếp trên trình duyệt:**
  1. Phép chiếu vuông góc & Bình phương tối thiểu (`#/tools/projection`).
  2. Phân tích SVD & Ma trận giả nghịch đảo Moore–Penrose A⁺ (`#/tools/svd`).
  3. Ma trận đối xứng, phân loại xác định dấu, Cholesky & 5 chuẩn ma trận (`#/tools/symmetric`).
- **16 bài tập luyện tập** (`#/practice`) kèm gợi ý, lời giải từng bước và lưu tiến độ qua `localStorage`.
- Tìm kiếm nhanh bài học/công thức (`Ctrl+K`) và đổi giao diện Sáng/Tối.

## Màn hình 3 — Tài khoản & Cài đặt (`login.html`, `register.html`, `create-account.html`, `settings.html`)

**Mục đích:** Cá nhân hóa trải nghiệm học tập, giao diện và quản lý dữ liệu cục bộ.

### Chức năng chính

- Các trang giao diện Đăng nhập, Đăng ký nhanh và Tạo tài khoản/Hồ sơ học tập (chế độ Demo cục bộ).
- Trang Cài đặt: chủ đề màu sắc Sáng/Tối, hiệu ứng chuyển động & 3D, cỡ chữ đọc bài giảng/công thức và đặt lại dữ liệu `localStorage`.

## Các tệp chính

- `index.html` — trang giới thiệu và mô phỏng tương tác nhanh.
- `app.html` — không gian học tập SPA (hash-routed).
- `login.html`, `register.html`, `create-account.html`, `settings.html` — các trang tài khoản và cài đặt.
- `css/tokens.css`, `css/landing.css`, `css/app.css`, `css/auth-settings.css` — hệ thống biến thiết kế, giao diện trang chủ, không gian học và trang tài khoản/cài đặt.
- `js/app.js`, `js/landing.js`, `js/data-lessons.js`, `js/data-quizzes.js`, `js/math-engine.js`, `js/math-render.js`, `js/models-3d.js`, `js/storage.js`, `js/auth.js`, `js/settings.js`, `js/ui-fx.js` — bộ điều hướng, dữ liệu 13 bài & 16 câu hỏi, bộ tính toán Đại số tuyến tính, mô hình 3D, hiệu ứng và lưu trữ `localStorage`.
- `assets/images/` — 5 hình minh họa 3D chất lượng cao.
- `.nojekyll` — tắt xử lý Jekyll khi triển khai trên GitHub Pages.

## Chạy thử

1. Mở thư mục dự án trong VS Code.
2. Chạy **Live Server** (hoặc máy chủ HTTP tĩnh bất kỳ) trỏ tới thư mục gốc.
3. Mở `index.html` để xem trang giới thiệu, sau đó bấm vào học tập để mở `app.html`.
4. Thử các thao tác:

- **Học bài:** mở cây thư mục Chương 1 → Chương 4 và chuyển qua lại giữa các bài 1–13.
- **Công cụ:** vào `Công cụ` để thử Phép chiếu/OLS, SVD/A⁺ và Đối xứng/Cholesky/Chuẩn.
- **Luyện tập & Tiến độ:** làm thử các câu hỏi và kiểm tra thanh tiến độ tự cập nhật ở góc dưới trái.
- **Tìm kiếm & Giao diện:** nhấn `Ctrl+K` để tìm nhanh khái niệm và bật/tắt chế độ Sáng/Tối.

## Thiết kế và trình bày

- Kho mã nguồn chính: https://github.com/duongquynh16042007-cell/MathHelp
- Nhánh gốc tham chiếu: https://github.com/duongquynh16042007-cell/MathHelp/tree/DuongQuynh
- Nhánh `MathHelp1`: https://github.com/duongquynh16042007-cell/MathHelp/tree/MathHelp1
- Phiên bản đối chiếu độc lập 1 tệp (`MathHelp2`): https://github.com/duongquynh16042007-cell/MathHelp/tree/MathHelp2

## Giới hạn bản demo

Đây là bản mẫu giáo dục tĩnh chạy hoàn toàn phía trình duyệt. Các tài khoản đăng nhập/đăng ký, hồ sơ học tập, cài đặt và tiến độ làm bài chỉ lưu cục bộ trong `localStorage` của thiết bị hiện tại; dữ liệu đó **không** đồng bộ với backend hay máy chủ.
