# Báo cáo hoàn thiện MathHelp1

## Đợt 2: sửa lỗi và bổ sung sau lần dùng thử (01/01/2027)

Thực hiện theo [masterprompt sửa và bổ sung](MASTER_PROMPT_SUA_VA_BO_SUNG.md). ChatGPT làm phần lớn mã rồi dừng vì hết lượt. Claude kiểm tra lại, làm nốt các chỗ còn thiếu và viết phần này. Chưa commit, push hoặc triển khai.

**Kiểm thử:** 47/47 kiểm thử logic và 22/22 kịch bản giao diện đạt trên Chrome chạy ẩn. Các kiểm thử dùng dữ liệu giả và không gọi Gemini thật.

| Mục | Kết quả | Bằng chứng |
|---|---|---|
| 1. Đọc toàn bài | Cả 27 bài có mô phỏng ở hai chế độ đọc | `learning.ui.test` |
| 2. Xác suất bài 1 | Tính được “bằng s” và “nhỏ hơn s”. Nhỏ hơn 8 cho 21/36, bằng 7 cho 6/36 | `learning.ui.test` |
| 3. Menu màn hình nhỏ | Thanh dưới có Trang chủ, Lộ trình, Luyện tập, Công cụ | `learning.ui.test` |
| 4. Số liệu tiến độ | Mọi nơi tính theo lần trả lời gần nhất. Kiểm tra lại câu đã đúng trong 10 phút không cộng lượt | `learning.test`, `classes.test` |
| 5. Trang giảng viên | Trang “Lớp của tôi”, mở ngay sau khi đăng ký hoặc đăng nhập | `accounts.ui.test` |
| 6. AI thiếu kết nối | Báo ngay khi mở hộp thoại, giữ bài đang viết khi kết nối hỏng | `learning.ui.test` |
| 7. Thi thử | Đề theo ba mức, giữ hạn khi tải lại, tự nộp, lịch sử điểm. Mỗi bài có 6 câu | `learning.ui.test`, `algebra-answers.test`, `xstk-content.test` |
| 8. Học thử | Bài 1 và một công cụ mỗi môn, hỏi trước khi chuyển tiến độ | `accounts.ui.test` |
| 9. Mật khẩu, xóa tài khoản | Mã khôi phục dùng một lần, xóa tài khoản phải nhập mật khẩu | `accounts.ui.test`, `classes.test` |
| 10. Công cụ giảng viên | Giao bài, bỏ bài đã giao, thống kê câu hay sai, đổi tên và xóa lớp | `classes.test`, `accounts.ui.test` |

Claude bổ sung sau khi ChatGPT dừng: nút bỏ bài đã giao, tên bài trong ô giao bài, tiêu đề “Bài đã giao”, thứ tự bài cần ôn và chữ “Chưa trả lời” sau khi thi, tên trang thi bị lặp, gợi ý độ dài mật khẩu mới. Lời giải của 81 câu có số thứ tự 4–6 đã được đọc lại từng câu.

Đã mở thử trên một cơ sở dữ liệu giả tạo bằng phiên bản trước: tài khoản, lớp và tiến độ vẫn còn. Đã xem bằng mắt một số trang của khách, sinh viên và giảng viên ở 375, 768 và 1440 px, sáng và tối, nhưng không đủ mọi tổ hợp.

**Cần biết khi dùng**

- Mỗi bài tăng lên 6 câu, nên bài từng thành thạo sẽ trở về mức thấp hơn cho tới khi làm đúng các câu mới. Số câu đạt cũng có thể giảm vì nay tính theo lần gần nhất.
- Sinh viên đã vào lớp từ trước chưa có trong thống kê câu hay sai cho tới khi tự bật chia sẻ.
- Trang Bài được giao chưa cho biết ai đã làm xong hoặc đã nộp.
- Đồng hồ và điểm thi chạy trên trình duyệt của người học, nên không dùng làm điểm chính thức.
- Mất cả mật khẩu lẫn mã khôi phục thì không tự lấy lại được tài khoản.

Tài nguyên đo lại sau đợt 2, cùng điều kiện với bảng ở đợt 1:

| Trang | Dung lượng JS (KB) | Tải xong JS (ms) |
|---|---|---|
| Trang chủ Đại số | 651 → 321 | 4261 → 2663 |
| Bài 9 Đại số | 651 → 358 | 4261 → 2857 |
| Luyện tập Đại số | 651 → 310 | 4254 → 2612 |
| Trang chủ Xác suất | 651 → 317 | 4261 → 2650 |
| Bài 7 Xác suất | 651 → 361 | 4257 → 2949 |

Tệp mới: `classes.html`, `js/exam.js`, `js/account-security.js`.

## Đợt 1: mười mục hoàn thiện

Các số liệu dưới đây là của đợt 1, trước khi có những thay đổi ở trên.

Ngày 01/01/2027 theo đồng hồ máy kiểm thử. Mọi thay đổi và kiểm thử đều ở máy cục bộ. Chưa commit, push hoặc triển khai.

## Kết quả

Đã triển khai 10 mục trong [masterprompt](MASTER_PROMPT_HOAN_THIEN_MATHHELP.md). MathHelp có 27 bài học, 27 câu tự kiểm tra, 85 câu luyện tập và 7 công cụ. Trang giới thiệu giữ nền kem, màu đỏ đất, kiểu chữ và khung đồ thị hiện có.

- 42/42 kiểm thử logic, dữ liệu và phân quyền đạt.
- 15/15 kịch bản giao diện đạt trên Chrome chạy ẩn, gồm kiểm tra thu gọn danh mục và chuyển môn. Đã kiểm tra cú pháp 44 tệp JavaScript và CommonJS.
- Đã thử MathHelpAI khi thiếu khóa và khi nhận câu trả lời giả lập. Các kiểm thử dùng cơ sở dữ liệu riêng và không gọi Gemini thật.

**Mở bản cục bộ** bằng `MO-MATHHELP.bat` hoặc chạy `node server.cjs` trong MathHelp1 rồi mở [MathHelp](http://localhost:8781/). Máy chủ kiểm thử dùng cổng tạm riêng. Mở trực tiếp `index.html` chỉ dùng được chế độ thử trên trình duyệt.

## Từng mục

Các tệp bằng chứng dưới đây nằm trong `tests/` và `tests/ui/`.

| Mục | Bổ sung hoặc sửa | Bằng chứng |
|---|---|---|
| 1. Tài khoản, lớp | Lưu không mất bài khi chuyển trang nhanh hoặc mất máy chủ. Hai tab không báo xung đột giả. Khóa lời mời, đưa sinh viên ra khỏi lớp. Tải bản cũ không rõ chủ | `accounts.test`, `classes.test`, `accounts.ui.test`, `static.ui.test` |
| 2. Chọn môn | Danh mục thu gọn khi vào Trang chủ. Chọn thẻ môn học để mở đúng lộ trình và danh mục trên màn hình rộng. Mũi tên ở mép danh mục cho phép thu gọn và mở lại mà vẫn giữ nguyên vị trí logo | `accounts.ui.test`, `landing.ui.test`, `learning.ui.test` |
| 3. Câu hỏi Đại số | Thêm 27 câu ở ba mức cho 9 bài còn thiếu. Kiểm tra lại đáp án bằng phép tính độc lập. Bổ sung kiến thức cần có cho 13 bài | `algebra-answers.test`, `learning.test` |
| 4. Mức nắm bài | Năm trạng thái thống nhất. Câu vừa sai phải đúng lại sau ít nhất 10 phút mới tính thành thạo. Tiêu chí hiện trong bài | `learning.test`, `learning.ui.test` |
| 5. Trang giới thiệu | Thêm thanh chỉnh μ, σ, tỷ lệ phát hiện, tỷ lệ báo nhầm và điểm dữ liệu hồi quy | `landing.ui.test` so với giá trị tính riêng |
| 6. Điện thoại | Mô phỏng gọn hơn, mục lục một dòng, giữ lựa chọn thu gọn khi sang bài | `learning.ui.test` ở 390 px |
| 7. MathHelpAI | Gợi ý trước lời giải, chỉ ra lỗi lặp lại và đề xuất bài ôn. Khi thiếu dịch vụ, giữ nguyên công thức và dạng nhập số của câu trong ngân hàng. Câu thử không cộng vào tiến độ | `learning.ui.test`, `tutor.test` |
| 8. Tải theo nhu cầu | Quá 20 giây coi là lỗi và cho tải lại | `learning.ui.test`, bảng đo bên dưới |
| 9. Tiến bộ | Xu hướng theo chương, so 5 lượt gần nhất với 5 lượt trước. Khi mở trang học, hệ thống ưu tiên lỗi chưa sửa rồi đến câu đã đủ 10 phút để ôn lại | `classes.test`, `learning.test`, `learning.ui.test` |
| 10. Dễ dùng | Bổ sung tên thanh trượt, cải thiện độ tương phản và kiểm tra bố cục | `learning.ui.test` kiểm tra 14 trang ở 390, 820 và 1440 px, sáng và tối |

Đã thử chu kỳ 5 giây, vuốt, kéo điểm b, phím mũi tên, giảm chuyển động và nút logo về trang giới thiệu. Chuyển đồ thị tự động giữ nguyên môn học.

Đã kiểm tra thêm trên Edge với 20 trang và trạng thái ở 320, 375, 390, 768, 1024, 1280 và 1440 px. Ở ba cỡ nhỏ nhất, các nút số cuối của mục lục nằm trong vùng cuộn riêng. Khi di chuyển bằng mũi tên, nút đang chọn luôn nằm trong vùng nhìn thấy ở hai bài đã thử. Cả 27 bài mở được ở 375 px với chữ lớn và nền tối. Hai phiên giảng viên và sinh viên đã thử tạo lớp, đồng ý chia sẻ, đối chiếu số liệu và tự rời lớp.

## Lỗi tìm ra nhờ chạy thật và đã sửa

- Bản lưu của trang cũ tới muộn làm trang mới báo xung đột giả.
- Mọi bài Đại số hiện chữ “Cần biết trước: undefined”.
- Thanh trượt Xác suất không có tên cho trình đọc màn hình.
- Chữ trong ảnh đại diện ở chế độ tối chỉ có độ tương phản 2,02.
- Thanh cuộn của danh mục bài học màu trắng trong chế độ tối.
- Khi dùng cỡ chữ lớn ở một số chiều rộng laptop, ô tìm kiếm lấn sang nút Công cụ. Đã chỉnh độ rộng ô tìm kiếm và kiểm tra lại thanh đầu trang ở 19 chiều rộng với 3 cỡ chữ.
- Bộ kiểm thử từng đếm câu hỏi khi địa chỉ đã đổi nhưng trang cũ vẫn còn. Trình điều hướng giờ ghi nhận đường dẫn sau khi hiển thị đúng nội dung. Kiểm thử chờ dấu hiệu này rồi đối chiếu đủ số câu. Khi mất kết nối với Chrome, bộ kiểm thử thông báo lỗi và giới hạn thời gian chờ.

## Tài nguyên trước và sau

Trung vị 3 lượt, không bộ nhớ đệm, CPU chậm 4 lần, mạng 1,6 Mb/giây, trễ 150 ms.

| Trang | Tệp JS | Dung lượng JS (KB) | Tải xong JS (ms) | Bộ nhớ JS (MB) |
|---|---|---|---|---|
| Trang chủ Đại số | 23 → 13 | 621 → 302 | 4081 → 2541 | 1,28 → 1,03 |
| Bài 9 Đại số | 23 → 15 | 621 → 338 | 4083 → 2726 | 1,36 → 1,12 |
| Luyện tập Đại số | 23 → 13 | 622 → 290 | 4099 → 2478 | 1,19 → 0,94 |
| Trang chủ Xác suất | 23 → 14 | 622 → 298 | 4089 → 2537 | 1,21 → 0,95 |
| Bài 7 Xác suất | 23 → 16 | 622 → 340 | 4105 → 2882 | 1,32 → 1,04 |

Mốc so sánh là cùng phiên bản khi nạp sẵn toàn bộ học liệu hai môn. Tải theo nhu cầu giảm 45–53% dung lượng JavaScript trong năm trường hợp này. Thời gian ghi trong bảng tính đến khi tải xong tệp JavaScript cuối cùng. Kết quả thực tế còn tùy thiết bị và kết nối.

## Giới hạn

- Kết quả học do trình duyệt của sinh viên gửi lên. Số liệu lớp phù hợp để theo dõi tự học, không dùng làm điểm thi.
- Người đăng ký tự chọn vai trò giảng viên. Chưa có bước xác minh.
- Máy chủ chỉ phục vụ máy này, nên “trình duyệt khác” nghĩa là trình duyệt khác trên cùng máy.
- Bản tĩnh chỉ để dùng thử, mật khẩu ở đó không được bảo vệ như bản có máy chủ.
- Chưa thử với Gemini thật, điện thoại thật, Firefox hay Safari.
- Phần chữ nằm trên ảnh hoặc nền chuyển màu không được đo tương phản tự động.
- `MO-MATHHELP.bat` đã được cập nhật để kiểm tra khả năng dùng SQLite và nhận diện máy chủ bằng tệp tĩnh. Đã thử hai bước kiểm tra riêng. Chưa chạy toàn bộ tệp mở nhanh để tránh ảnh hưởng phiên máy chủ của người dùng.
- Các thay đổi chưa có trong git.

## Tệp quan trọng

Thư mục gốc: `C:\Users\Admin\OneDrive\Desktop\code\THIETKEAI\MathHelp1`

- Máy chủ, tài khoản và lớp: `server.cjs`, `accounts.cjs`, `js/session.js`, `js/classroom.js`
- Lưu và tính tiến độ: `js/storage.js`, `js/learning.js`
- Học liệu Đại số: `js/data-lessons.js`, `js/data-quizzes.js`
- Tải theo nhu cầu và trình đọc: `js/subjects.js`, `js/reader.js`
- Trang giới thiệu và thử nghiệm xác suất: `index.html`, `js/landing.js`, `js/probability-preview.js`, `js/xstk-lab.js`
- Kiểm thử: `tests/`, `tests/ui/`. Đo tài nguyên: `tests/ui/measure.cjs`
- Cơ sở dữ liệu thật khi chạy bản mới: `C:\Users\Admin\.mathhelp\accounts.sqlite`. Kiểm thử không dùng tệp này.

## Chạy lại kiểm thử

```
node --test tests/*.test.cjs
node --test --test-concurrency=1 tests/ui/*.test.cjs
node tests/ui/measure.cjs 3
```
