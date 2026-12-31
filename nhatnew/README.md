# MathHelp · Giải tích hàm nhiều biến

[Mở website trên GitHub Pages](https://ducnhatnguyen18-svg.github.io/AICHALLENGEnew/)

GitHub Pages phục vụ giao diện tĩnh. Để dùng trợ lý AI, chạy `node server.cjs` trong thư mục này và mở http://localhost:8781/.


Ứng dụng học tập tương tác môn **Giải tích hàm nhiều biến** giữ nguyên toàn bộ kiến trúc, bố cục, hệ màu/token, điều hướng, chế độ đọc kép, mô hình 3D và cơ chế trợ lý AI bảo mật của kho `MathHelp/frontend_MathDSTT` (nhánh `DuongQuynh`).

Nguồn học thuật duy nhất: *Bài giảng môn Giải tích hàm nhiều biến*, TS. Nguyễn Hữu Thọ, Bộ môn Toán – Trường Đại học Thủy Lợi (2019–2020, 121 trang; trang in = trang PDF − 1). Không đính kèm tệp PDF gốc hoặc đường dẫn trên máy trong gói công khai.

Để thử 13 bài học, phòng thí nghiệm tương tác và 3 công cụ tính toán, chọn **Bắt đầu học** → **Sinh viên** hoặc **Giảng viên** trong phần hồ sơ mẫu → **Lộ trình học tập**.

Bản xem thử lưu dữ liệu tài khoản và tiến độ trong trình duyệt. Hãy dùng hồ sơ mẫu và tránh nhập mật khẩu thật hoặc thông tin cá nhân.

## Đọc toàn bài và Từng bước

Mở một bài trong lộ trình và chuyển giữa **Đọc toàn bài** và **Từng bước** (hai chế độ dùng chung một nguồn dữ liệu `js/data-lessons.js`) để xem mục tiêu, lý thuyết, ví dụ có lời giải, lưu ý đối chiếu PDF, lỗi thường gặp và câu tự kiểm tra.

- [MASTER PROMPT thẩm định bài đọc](MASTER_PROMPT_GIANG_VIEN.md)
- [Biên bản đối chiếu 13 bài với bài giảng và ghi nhận lỗi in](DOI_CHIEU_BAI_GIANG.md)

## Các mô hình và công cụ tương tác

- **Bài 3 · Đạo hàm riêng, Gradient & Tiếp diện** (`#/tools/projection`): bản đồ đường mức, hướng `∇f`, đạo hàm theo hướng `D_u f = ∇f · u` và mặt phẳng tiếp xúc 3D (`projection3d`).
- **Bài 7–10 · Tích phân bội & Đổi biến trụ/cầu** (`#/tools/svd`): so sánh tổng Riemann với giá trị giải tích, Jacobian `|J|` (`r` trong tọa độ cực/trụ, `ρ² sin φ` trong tọa độ cầu) và hình khối 3D (`svd3d`).
- **Bài 5–6 · Cực trị tự do & Nhân tử Lagrange** (`#/tools/symmetric`): phân loại điểm dừng theo biệt số `D = AC − B²`, minh họa tiếp xúc đường mức với đường ràng buộc `x² + y² = r²` và mặt yên ngựa/paraboloid 3D (`quadratic3d`).

## Trợ lý học tập trên máy

Các nút tra cứu học liệu hoạt động hoàn toàn tại chỗ. Để trò chuyện với Gemini qua máy chủ riêng:

1. Tạo khóa API trên [Google AI Studio](https://aistudio.google.com/apikey).
2. Đặt `GEMINI_API_KEY=khóa_của_bạn` trong `.env.local` (tùy chọn đặt thêm `GEMINI_MODEL`, mặc định `gemini-helium`). Giữ tệp `.env.local` ở phía máy chủ và không đưa lên Git.
3. Chạy `node server.cjs` (mặc định `http://localhost:8781/`) hoặc `npm run dev` (`http://localhost:3000/`), đăng nhập rồi chọn **Trợ lý AI** ở góc phải.

Khi gửi câu hỏi, máy chủ chỉ chuyển câu hỏi, ngữ cảnh bài/công cụ hiện tại và tối đa 2 lượt trao đổi gần nhất tới Gemini (không gửi tên, ảnh đại diện, tài khoản hay tiến độ học). Đóng hộp thoại để kết thúc cuộc trò chuyện.

Chạy kiểm thử máy chủ trợ lý với phản hồi mô phỏng bằng lệnh:

```bash
node --test tests/tutor.test.cjs
```
