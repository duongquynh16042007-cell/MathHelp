# MASTER PROMPT — Cài đặt và trợ lý học tập MathHelp

Bạn là kỹ sư giao diện kiêm kiểm thử viên. Chỉ làm việc trong `frontend_v2/MathHelp1` của nhánh `DuongQuynh`. Đọc mã đang chạy, giữ các thay đổi liên quan đã có và thực hiện lần lượt các yêu cầu dưới đây. Giữ ngôn ngữ tiếng Việt và hệ thống màu, kiểu chữ, khoảng cách của MathHelp.

## Giao diện và điều hướng

1. Đặt Tài khoản ở đầu danh mục và nội dung Cài đặt. Theo sau là Giao diện, Chuyển động và Đọc bài. Kiểm tra các liên kết đến từng mục, kể cả khi mở trực tiếp hoặc dùng nút quay lại.
2. Thay bộ biểu tượng 3D bằng ảnh đại diện. Cho chọn tệp, kiểm tra định dạng và dung lượng, xem trước, thay hoặc gỡ ảnh, lưu theo tài khoản rồi đồng bộ với đầu trang và thanh bên. Hiển thị chữ cái khi chưa có ảnh. Giữ tên, vai trò và mục tiêu học tập.
3. Thêm đổi mật khẩu với mật khẩu hiện tại, mật khẩu mới, xác nhận và thông báo lỗi cụ thể. Dùng cơ chế tài khoản hiện có, kiểm tra kết quả ghi, không hiển thị hoặc ghi nhật ký mật khẩu.
4. Chuyển lựa chọn sáng, tối và theo hệ thống vào Cài đặt. Bỏ nút sáng tối trên thanh đầu, khung xem trước tốc độ xoay và thanh chỉnh tốc độ. Giữ công tắc tự xoay. Bỏ mục Dữ liệu và tiến độ trong Cài đặt, bảo toàn dữ liệu và màn hình theo dõi tiến độ học.
5. Ở Cài đặt, bấm logo về trang giới thiệu. Bỏ liên kết Trang giới thiệu lặp lại. Khi đã đăng nhập, dùng cụm Trợ lý AI, ảnh đại diện, tên và menu với thông tin người dùng, Cài đặt, Hướng dẫn học và Đăng xuất. Khi chưa đăng nhập, cung cấp đường vào đăng nhập và đăng ký.
6. Gỡ hai dòng Trang chủ và Lộ trình học tập trong cây học phần bên trái. Duy trì đường dẫn tới hai trang này và kiểm tra cả màn hình hẹp.

## Trợ lý học tập

Kết nối Gemini từ máy chủ bằng khóa do chủ dự án cấu hình. Không đưa khóa vào trình duyệt, nhật ký hay Git. Lấy ngữ cảnh của bài, mô hình, bài tập hoặc công cụ hiện tại để gợi ý theo bước, giải thích, giúp tự kiểm tra và hỗ trợ hỏi tiếp. Chỉ gửi khi người dùng chủ động yêu cầu. Loại tên, ảnh, tài khoản, ghi chú và tiến độ khỏi dữ liệu gửi đi. Thông báo rõ khi trợ lý chưa có khóa hoặc bị lỗi và cho phép tra cứu bài học tại chỗ.

## Kiểm thử và bàn giao

Kiểm tra máy tính và điện thoại, sáng và tối, bàn phím, đăng nhập và đăng xuất, ảnh hợp lệ và lỗi, mật khẩu sai và đúng, lưu sau tải lại, menu và luồng vào học. Kiểm tra phản hồi Gemini, mất mạng và thiếu cấu hình. Phân biệt kiểm thử mô phỏng với gọi dịch vụ thật. Sửa lỗi rồi chạy lại. Chỉ commit thay đổi thuộc phạm vi đã cho phép, loại tệp bí mật, phụ thuộc và dữ liệu thử. Báo mã commit và các giới hạn còn lại.
