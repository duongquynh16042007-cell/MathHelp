# MathHelp · Đại số tuyến tính

**[Mở giao diện MathHelp trực tuyến →](https://html-preview.github.io/?url=https://raw.githubusercontent.com/duongquynh16042007-cell/MathHelp/DuongQuynh/frontend_MathDSTT/index.html)**

Liên kết mở thẳng MathHelp trên điện thoại và máy tính, không cần cài đặt hay đăng nhập GitHub. Bản xem tự cập nhật theo nhánh `DuongQuynh`. Nếu vừa đẩy mã mới mà vẫn thấy bản cũ, hãy đợi bộ nhớ đệm cập nhật rồi tải lại trang.

Để thử 13 bài học và các mô hình tương tác, chọn **Bắt đầu học** → **Sinh viên** hoặc **Giảng viên** trong phần hồ sơ mẫu → **Lộ trình học tập**.

Bản xem thử lưu dữ liệu trong trình duyệt trên tên miền dùng chung. Hãy dùng hồ sơ mẫu và tránh nhập mật khẩu thật hoặc thông tin cá nhân.

## Đọc toàn bài

Mở một bài trong lộ trình và chọn **Đọc toàn bài** cạnh **Từng bước** để xem lý thuyết, ví dụ có lời giải và câu tự kiểm tra.

- [MASTER PROMPT thẩm định bài đọc](MASTER_PROMPT_GIANG_VIEN.md)
- [Bảng đối chiếu 13 bài với bài giảng và kết quả kiểm thử](DOI_CHIEU_BAI_GIANG.md)

## Trợ lý học tập trên máy

Bản trực tuyến hỗ trợ tra cứu ý chính, ví dụ và lỗi dễ nhầm từ học liệu. Để trò chuyện với Gemini, dùng Node.js 22.9 trở lên trong thư mục này.

1. Tạo khóa trên [Google AI Studio](https://aistudio.google.com/apikey).
2. Tạo tệp `.env.local` với một dòng `GEMINI_API_KEY=khóa_của_bạn`. Có thể đặt thêm `GEMINI_MODEL` theo mô hình được cấp cho dự án. Giữ tệp này trên máy.
3. Chạy `node server.cjs`, mở [MathHelp](http://localhost:8781/), đăng nhập rồi chọn **Trợ lý AI** ở góc phải. Nếu máy chủ đã chạy, chỉ cần đóng và mở lại trợ lý sau khi thêm khóa.

Các nút tra cứu học liệu hoạt động tại chỗ. Khi bạn gửi câu hỏi, máy chủ chuyển câu hỏi, nội dung học liên quan và tối đa hai lượt trao đổi gần nhất tới Gemini. Tránh nhập thông tin cá nhân vào câu hỏi. Đóng hộp thoại để kết thúc cuộc trò chuyện.

Dùng `node --test tests/tutor.test.cjs` để chạy kiểm thử máy chủ với phản hồi mô phỏng.
