# Kịch bản demo 5 phút

**Chuẩn bị:** chạy ứng dụng, mở sẵn một cửa sổ thường và một cửa sổ ẩn danh. Đăng ký trước tài khoản B ở cửa sổ ẩn danh.

| Thời gian | Thao tác | Lời nói gợi ý |
|---|---|---|
| 0:00 – 0:30 | Mở trang chủ, kéo mô hình 3D | "MathHelp giúp học Đại số tuyến tính, Xác suất thống kê và Giải tích bằng hình ảnh. Tính toán và 3D chạy trên trình duyệt; tài khoản, tiến độ và chấm bài chạy trên máy chủ." |
| 0:30 – 1:15 | Đăng ký tài khoản A | "Mật khẩu được băm bằng Argon2id. Trình duyệt chỉ giữ mã phiên trong cookie HttpOnly." |
| 1:15 – 2:00 | Mở Bài 9, bấm **Hoàn thành**, nhấn F5 | "Tiến độ là 1/54, tức 2%, và còn nguyên sau khi tải lại vì nằm trong PostgreSQL." |
| 2:00 – 3:15 | Vào Luyện tập. Câu 2: nhập `7`, rồi `6,0`, rồi `5` | "Ba lần làm, nhưng vẫn tính là đã giải vì từng đúng. Trình duyệt chỉ gửi câu trả lời, máy chủ mới chấm." |
| 3:15 – 3:45 | F12 → Network → `quizzes` → Response | "Danh sách câu hỏi không có đáp án hay lời giải." |
| 3:45 – 4:15 | Chuyển sang cửa sổ ẩn danh của B | "B vẫn 0/54. Máy chủ lấy người dùng từ phiên, không nhận ID từ trình duyệt." |
| 4:15 – 4:40 | Gửi góp ý `<b>thử</b>` | "Nội dung hiện như văn bản, không chạy thành HTML." |
| 4:40 – 5:00 | Mở công cụ SVD, kết luận | "Giới hạn hiện tại: chưa có quên mật khẩu và chưa có trang quản trị." |

## Câu hỏi có thể gặp

- **Vì sao dùng PostgreSQL thay vì localStorage?** Dữ liệu theo tài khoản chứ không theo máy, có ràng buộc và người dùng không tự sửa điểm được.
- **SQL injection thì sao?** Giá trị đi qua tham số `$1, $2`, không ghép vào chuỗi SQL. Tên cột lấy từ danh sách cố định.
- **Transaction dùng ở đâu?** Đăng ký, cập nhật tiến độ, đặt lại, nhập sao lưu: những thao tác ghi nhiều bảng.
- **Nếu máy chủ tắt giữa chừng?** Tắt `npm start` rồi bấm Hoàn thành: trang báo chưa lưu được và có nút Thử lại.
- **Vì sao không mở bằng link GitHub?** GitHub chỉ phục vụ tệp tĩnh, không chạy Node.js và PostgreSQL.
