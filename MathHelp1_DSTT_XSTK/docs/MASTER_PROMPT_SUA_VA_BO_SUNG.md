# Sửa lỗi và bổ sung MathHelp 1 sau lần dùng thử ngày 01/01/2027

Bạn là kỹ sư phụ trách MathHelp, trang học Đại số tuyến tính và Xác suất thống kê cho sinh viên Việt Nam. Hãy đọc mã trong thư mục MathHelp1, rồi làm các mục dưới đây theo đúng thứ tự. Làm xong và kiểm thử xong phần A mới sang phần B.

Trước khi sửa mỗi lỗi, hãy mở trang và tái hiện lỗi. Số dòng ghi bên dưới là lúc viết tài liệu này và có thể đã thay đổi.

## Giữ nguyên

- Nền giấy kem, màu nhấn đỏ đất, kiểu chữ, giao diện tối và màu tùy chỉnh.
- Khung bên phải của trang giới thiệu chỉ có đồ thị, đổi sau mỗi 5 giây. Giữ thao tác vuốt, bàn phím và chế độ giảm chuyển động.
- Nhấn logo thì về trang giới thiệu. Không đặt lại hàng nút chọn môn.
- Bấm thẻ môn ở Trang chủ thì mở lộ trình của môn đó, giống nhau ở cả hai môn.
- ID bài học, ID câu hỏi và toàn bộ dữ liệu người dùng đã lưu.

## Phần A. Sửa trước

### 1. “Đọc toàn bài” làm mất mô phỏng

**Hiện tại:** khi chuyển từ “Từng bước” sang “Đọc toàn bài”, đồ thị và thanh kéo biến mất. Đã thấy ở Xác suất bài 1 và Đại số bài 2. Lời bài vẫn bảo người học kéo thanh trên mô hình.

**Cần làm:** hiện mô phỏng của bài trong chế độ này, đặt gần phần nội dung nhắc tới nó. Xem `js/app.js`, các đoạn dùng `lessonReadMode` (khoảng dòng 784–925).

**Đạt khi:** cả 27 bài có mô phỏng dùng được ở cả hai chế độ. Chuyển qua lại không làm mất vị trí đọc và không tạo mô phỏng trùng.

### 2. Xác suất bài 1: mô hình không khớp câu hỏi

**Hiện tại:** bài hỏi xác suất tổng hai xúc xắc nhỏ hơn 8 và bảo kéo “ngưỡng s”. Thanh kéo lại tên “Tổng s” và chỉ tính tổng đúng bằng s.

**Cần làm:** cho mô hình tính được cả “tổng bằng s” và “tổng nhỏ hơn s”. Khi mở bài, chọn sẵn “nhỏ hơn 8”. Dùng cùng một tên gọi trong lời bài và trên mô hình. Xem `js/xstk-lab.js` (khoảng dòng 35–46) và `js/xstk-lessons.js` (dòng 41).

**Đạt khi:** tổng nhỏ hơn 8 cho 21/36 ≈ 0,5833, tổng bằng 7 cho 6/36 ≈ 0,1667, và các ô được tô khớp với kết quả. Đọc lại 26 bài còn lại để chắc rằng lời hướng dẫn khớp với mô hình.

### 3. Điện thoại và máy tính bảng thiếu menu chính

**Hiện tại:** ở chiều rộng từ 900 px trở xuống, bốn mục Trang chủ, Lộ trình, Luyện tập, Công cụ bị ẩn (`.al-nav` trong `css/app.css`). Danh mục mở bằng mũi tên bên trái không có mục Lộ trình.

**Cần làm:** đưa đủ bốn mục vào nơi dễ thấy trên màn hình nhỏ, ví dụ thanh dưới cùng. Thanh này không được che nút “Trước” và “Phần tiếp theo” trong bài học.

**Đạt khi:** ở 320, 375, 768 và 900 px, từ mọi trang học đều tới được bốn mục bằng một lần chạm, đúng môn đang học, có đánh dấu mục hiện tại và dùng được bằng bàn phím.

### 4. Số liệu tiến độ không khớp nhau

**Hiện tại:** một câu làm đúng rồi làm sai lại được tính là 1/42 ở Trang chủ và ở lớp của giảng viên, nhưng là 0/3 trong bài. Bấm kiểm tra nhiều lần với cùng một câu đã đúng cũng cộng thêm lượt đúng và làm đẹp xu hướng.

**Cần làm:**
- Dùng một cách đếm ở mọi nơi: câu được tính là đạt khi lần trả lời gần nhất đúng. Dữ liệu cũ chưa ghi lần gần nhất thì dùng kết quả đã lưu. Xem `js/storage.js` (dòng 273–294 và 609), `js/learning.js` (dòng 27–43), `accounts.cjs` (dòng 152).
- Sau khi trả lời đúng, kiểm tra lại câu đó trong vòng 10 phút thì không cộng thêm lượt đúng. Làm lại sau 10 phút vẫn được tính, để giữ quy tắc thành thạo hiện có. Trả lời sai luôn được ghi.

**Đạt khi:** Trang chủ, trang luyện tập, trang bài học và lớp của giảng viên cho cùng một con số sau các chuỗi đúng–sai, sai–đúng và đúng–đúng.

### 5. Giảng viên chưa có trang riêng

**Hiện tại:** đăng ký xong, giảng viên vẫn bị hỏi “Bạn muốn học môn nào?”. Phần quản lý lớp nằm trong Cài đặt. Tên sinh viên đầu tiên dính vào nút “Khóa lời mời”.

**Cần làm:** tạo trang “Lớp của tôi” cho giảng viên và đưa họ tới đó sau khi đăng ký hoặc đăng nhập. Giảng viên vẫn mở được bài học của cả hai môn. Sửa khoảng cách trong danh sách. Xem `js/classroom.js` và `js/landing.js`.

**Đạt khi:** giảng viên mới tạo được lớp đầu tiên mà không cần vào Cài đặt. Sinh viên không mở được trang này và máy chủ vẫn tự kiểm tra quyền.

### 6. “AI chấm bài giải” báo thiếu kết nối quá muộn

**Hiện tại:** khi chưa có Gemini, sinh viên viết xong bài và bấm “Chấm bài” mới biết không dùng được.

**Cần làm:** kiểm tra kết nối ngay khi mở hộp thoại, cho cả “AI chấm bài giải” và “AI tạo câu hỏi”. Nếu chưa kết nối, báo ngay và đưa ra lời giải từng bước hoặc câu trong ngân hàng. Xem `js/ai-practice.js` và `js/tutor.js` (dòng 30).

**Đạt khi:** không có khóa thì thông báo hiện trước khi người học nhập gì. Nếu kết nối hỏng giữa chừng, bài đang viết vẫn còn.

## Phần B. Bổ sung sau khi xong phần A

### 7. Đề thi thử

- Cho chọn môn, chương, số câu và thời gian. Lấy câu từ ngân hàng, chia theo ba mức nhận biết, thông hiểu, vận dụng.
- Trong lúc thi không hiện gợi ý hoặc đáp án. Tải lại trang không mất bài và không được thêm giờ.
- Nộp bài xong thì hiện điểm, lời giải từng câu và các bài cần ôn. Lưu lịch sử điểm theo từng môn.
- Bổ sung câu hỏi để mỗi bài có ít nhất 6 câu, đủ ba mức. Đáp án phải được kiểm tra bằng phép tính độc lập.
- Ghi rõ đây là điểm tự luyện, không dùng làm điểm chính thức.

### 8. Học thử không cần đăng nhập

- Khách mở được bài 1 và một công cụ của mỗi môn. Các bài khác mời đăng ký.
- Tiến độ của khách chỉ lưu trên trình duyệt. Khi đăng ký, hỏi trước rồi mới chuyển vào tài khoản mới.

### 9. Quên mật khẩu và xóa tài khoản

- Máy chủ cục bộ không gửi email, nên cấp mã khôi phục dùng một lần khi đăng ký và chỉ lưu bản băm. Người đã có tài khoản tạo được mã trong Cài đặt sau khi nhập mật khẩu.
- Đặt lại mật khẩu thì hủy mọi phiên cũ. Giới hạn số lần thử. Thông báo không để lộ email nào đã đăng ký.
- Muốn xóa tài khoản phải nhập mật khẩu và được mời tải bản sao trước. Nói rõ điều gì sẽ mất, kể cả lớp của giảng viên. Chỉ chủ tài khoản xóa được tài khoản của mình.

### 10. Công cụ cho giảng viên

- Giao bài theo bài học hoặc đề thi thử, có hạn nộp. Sinh viên thấy việc được giao ở Trang chủ.
- Xem câu cả lớp hay sai và bài nhiều người chưa đạt.
- Đổi tên và xóa lớp, có bước xác nhận. Xóa lớp không xóa tiến độ của sinh viên.
- Nếu chia sẻ thêm loại dữ liệu mới, phải hỏi lại sự đồng ý của sinh viên đã vào lớp.

## Phạm vi và an toàn

- Chỉ làm và kiểm thử trên máy, trong thư mục MathHelp1. Không triển khai và không mở dịch vụ ra mạng.
- Không commit hoặc push khi chưa được yêu cầu. Khi được yêu cầu, chỉ dùng tài khoản `tiqi-ship-it` và nhánh `tiqi`.
- Không mở, in ra hoặc đổi `.env.local`. Không gửi câu hỏi thật tới Gemini. Kiểm thử AI bằng câu trả lời giả lập.
- Không dùng cổng 8781 và tệp `C:\Users\Admin\.mathhelp\accounts.sqlite` khi kiểm thử. Dùng cổng khác, cơ sở dữ liệu tạm và tài khoản giả.
- Khi đổi cấu trúc dữ liệu, tài khoản và tiến độ cũ phải còn nguyên. Thử việc này trên một cơ sở dữ liệu giả theo cấu trúc cũ.

## Kiểm thử và bàn giao

1. Thêm kiểm thử tự động cho từng mục, rồi chạy lại toàn bộ:

   ```
   node --test tests/*.test.cjs
   node --test --test-concurrency=1 tests/ui/*.test.cjs
   ```

2. Tự mở trang và đi hết ba vai: sinh viên mới, sinh viên quay lại, giảng viên. Thử ở 375, 768 và 1440 px, cả sáng và tối.
3. Cập nhật `BAO_CAO_HOAN_THIEN.md`: mục nào xong, bằng chứng, mục nào chưa xong và lý do. Không ghi “đạt” cho phần chưa chạy thử.
