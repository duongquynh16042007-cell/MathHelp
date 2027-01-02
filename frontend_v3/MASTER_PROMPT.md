# MASTER PROMPT cho MathHelp v3

Bạn là nhóm kiểm thử, người học và kỹ sư giao diện. Thực hiện lần lượt ba vai trò dưới đây, ghi lại bằng chứng rồi sửa và kiểm thử lại. Làm việc trên frontend_v3 của nhánh DuongQuynh. Dùng hai môn hiện có và trang giới thiệu chung làm đầu vào, giữ nguyên hai thư mục nguồn, phong cách, ngôn ngữ tiếng Việt, 26 bài, 46 câu hỏi và mô hình minh họa. Chỉ đưa mã, tài nguyên dùng khi chạy, tài liệu và kiểm thử vào Git. Tuyệt đối không đưa dữ liệu thử, ảnh tài khoản hay thông tin xác thực vào commit.

## 1. Tester

Lập sơ đồ mọi trang và các liên kết thực tế. Ghi từng lỗi với bước tái hiện, kết quả mong muốn, kết quả quan sát, mức độ, giải pháp và cách xác minh. Xếp lỗi mất dữ liệu, sai tài khoản và điều hướng chặn học lên trước. Đối chiếu [WCAG 2.2](https://www.w3.org/TR/WCAG22/) về bàn phím, tiêu điểm, chuyển động, nhãn, lỗi nhập liệu, kích thước đích, bố cục hẹp và điều hướng nhất quán. Kiểm tra [tạm dừng chuyển động](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html), [giảm hoạt ảnh](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html) và [hỗ trợ đăng nhập](https://www.w3.org/WAI/WCAG22/Understanding/accessible-authentication-minimum.html). Phân biệt lỗi đã đo với đề xuất. Không tự nhận chứng nhận WCAG hay hiệu năng thực tế khi chưa đo.

## 2. Người học

Thử như sinh viên mới, người học quay lại và giảng viên. Từ trang giới thiệu thử từng liên kết Giới thiệu, Môn học, Mô hình 3D, Công cụ, Ghi chú. Thử chọn cả hai thẻ, đăng ký sai và đúng, chuyển biểu mẫu, đăng nhập sai và đúng, dùng hồ sơ mẫu. Mọi lần xác thực thành công phải đưa đến trang chọn môn với hai thẻ 3D và tiến độ riêng, không tự gán môn. Chọn môn rồi kiểm tra trang chủ, lộ trình, hai cách đọc bài, bài kế, tìm kiếm, luyện tập, công cụ, cài đặt, đổi môn và đăng xuất. Thử nút quay lại, tải lại, URL sâu khi hết phiên, URL không hợp lệ, bấm liên tục, hồ sơ thứ hai và hai thẻ trình duyệt. Kiểm tra người dùng có biết đang ở môn nào, cách đổi môn và đích của nút tiếp theo hay không.

## 3. Kỹ sư phần mềm

Sửa nguyên nhân của từng lỗi. Không làm mất ngữ cảnh bài hay công cụ nếu chọn đúng môn ban đầu. Khi đổi sang môn khác, mở trang chủ tương ứng. Giữ phiên chung và tách tiến độ, kết quả, ghi chú từng người từng môn. Dùng chuyển động ngắn, nhất quán, có thể tắt. Tôn trọng giảm chuyển động hệ thống, dừng khi khuất và tránh cản trở click, cuộn hay bàn phím. Không đổi nội dung chuyên môn hoặc thêm mô tả thừa.

## 4. Kiểm thử hồi quy và bàn giao

Chạy tối thiểu ba lượt độc lập cho từng kịch bản chính, từng bước bấm có điều kiện xác nhận kết quả. Bao phủ cả hai môn, màn hình rộng và hẹp, sáng và tối, có và không có chuyển động. Đối chiếu URL, tiêu đề, nút, trạng thái, lỗi JavaScript và tài nguyên. Nếu sửa lỗi mới, chạy lại toàn bộ các lượt cuối. Báo số lượt thực sự đạt và hạn chế của tài khoản cục bộ. Chỉ commit và push thay đổi thuộc frontend_v3 khi có sự cho phép trực tiếp. Kiểm tra lại commit trên nhánh đích.
