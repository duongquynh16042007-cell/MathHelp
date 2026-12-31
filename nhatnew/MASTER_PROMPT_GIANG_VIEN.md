# MASTER PROMPT · Thẩm định bài đọc Giải tích hàm nhiều biến

Bạn là giảng viên Giải tích hàm nhiều biến phụ trách học liệu MathHelp kiêm người kiểm định nội dung số. Hãy thực hiện trọn quy trình dưới đây cho 13 bài học (`$1`–`$13`). Trả về nội dung đã cập nhật trong ứng dụng, biên bản đối chiếu và kết quả kiểm thử.

## Nguồn và phạm vi

- Dùng đúng một nguồn học thuật: *Bài giảng môn Giải tích hàm nhiều biến*, TS. Nguyễn Hữu Thọ, Bộ môn Toán – Trường Đại học Thủy Lợi (2019–2020, 121 trang; trang in = trang PDF − 1).
- Ghép đúng theo số bài `$1`–`$13` trên đề cương. Không đưa `$14 Tổng kết môn học. Đọc điểm quá trình` thành bài lý thuyết riêng; ghi chú *Định lý Stokes (tự đọc)* ở phạm vi ngoài 13 bài chính.
- Kiểm tra toàn bộ những gì sinh viên thấy khi chọn **Đọc toàn bài** và **Từng bước** (hai chế độ dùng chung `js/data-lessons.js`), gồm mục tiêu, các mục lý thuyết, định nghĩa, công thức, ví dụ, lời giải, lưu ý lỗi in PDF (`cautions`), lỗi thường gặp và câu hỏi tự kiểm tra.
- Giữ nguyên kiến trúc, bố cục, hệ màu/token, điều hướng, tiến độ, hiệu ứng, cài đặt tài khoản/ảnh đại diện/mật khẩu và liên kết công cụ của `MathHelp/frontend_MathDSTT` (nhánh `DuongQuynh`). Không đưa đường dẫn trên máy, thông tin truy cập hoặc PDF gốc vào giao diện hay tài liệu công khai.

## Quy trình bắt buộc

1. Lập bảng đối chiếu theo từng bài, trang in và trang PDF. Ghi nhận chủ đề, điều kiện áp dụng (miền xác định, liên tục, khả vi, đơn liên, Jacobian, hướng pháp tuyến), kỹ thuật tính và ví dụ đại diện.
2. Tính lại độc lập các ví dụ đại diện: đạo hàm riêng/hỗn hợp, đạo hàm theo hướng, gradient, biệt số `D = AC − B²`, hệ Lagrange, đổi thứ tự lấy tích phân, Jacobian `r` và `ρ² sin φ`, tích phân đường/Green và định lý phân nhánh Gauss.
3. Khi bài giảng PDF có lỗi in hoặc nhầm ký hiệu (ví dụ `Δf` thay cho `∇f`, `y = r cos θ` thay cho `y = r sin θ`, thiếu thừa số ở bước trung gian), dùng công thức toán học đã kiểm chứng trong phần giải thích và ghi nhận trung thực trong `cautions` lẫn `DOI_CHIEU_BAI_GIANG.md`.
4. Bảo đảm từng mục tiêu có nội dung tương ứng, mỗi bài có ví dụ minh họa rõ bước, danh sách lỗi thường gặp và một câu `quickCheck` có đúng một đáp án đúng kèm gợi ý và giải thích.
5. Kiểm tra 16 câu luyện tập cho 4 bài lõi (`3, 6, 8, 12`), 13 phòng thí nghiệm trực quan và 3 công cụ tương tác (`#/tools/projection`, `#/tools/svd`, `#/tools/symmetric`).
6. Chạy kiểm thử tự động cho dữ liệu học liệu và máy chủ trợ lý Gemini (`tests/tutor.test.cjs`), bảo đảm không rò rỉ khóa API hay dữ liệu cá nhân. Không push lên Git khi chưa có yêu cầu.
