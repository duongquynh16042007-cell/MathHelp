# MathHelp · Đại số tuyến tính và Xác suất thống kê

**[Mở giao diện MathHelp trực tuyến →](https://html-preview.github.io/?url=https://raw.githubusercontent.com/duongquynh16042007-cell/MathHelp/DuongQuynh/frontend_v2/MathHelp1/index.html)**

Liên kết mở thẳng MathHelp trên điện thoại và máy tính, không cần cài đặt hay đăng nhập GitHub. Bản xem tự cập nhật theo nhánh `DuongQuynh`. Nếu vừa đẩy mã mới mà vẫn thấy bản cũ, hãy đợi bộ nhớ đệm cập nhật rồi tải lại trang.

Để thử bài học, chọn **Bắt đầu học**, chọn môn rồi chọn hồ sơ mẫu **Sinh viên** hoặc **Giảng viên**. Nếu bạn đăng nhập trước khi chọn môn, MathHelp sẽ hỏi môn khi bạn học lần đầu. Lần sau, chọn **Học tiếp** để trở lại vị trí đã lưu.

Bản xem thử lưu dữ liệu trong trình duyệt trên tên miền dùng chung. Hãy dùng hồ sơ mẫu và tránh nhập mật khẩu thật hoặc thông tin cá nhân.

## MathHelpAI trên máy

Bản tĩnh hỗ trợ tra cứu ý chính, ví dụ và lỗi dễ nhầm từ học liệu. Khi chưa cấu hình Gemini, MathHelpAI có thể đưa ra câu hỏi ôn tập từ ngân hàng theo bài đang học. Câu thử trong hộp thoại không được tính vào tiến độ.

Để chạy máy chủ, dùng bản Node.js có sẵn `node:sqlite` và `util.parseEnv`. Bản đã kiểm thử là Node.js 26.15.1. Chỉ cần cấu hình Gemini khi muốn dùng thêm tính năng trò chuyện, chấm bài hoặc sinh câu hỏi mới.

1. Tạo khóa trên [Google AI Studio](https://aistudio.google.com/apikey).
2. Tạo tệp `.env.local` với một dòng `GEMINI_API_KEY=khóa_của_bạn`. Có thể đặt thêm `GEMINI_MODEL` theo mô hình được cấp cho dự án. Giữ tệp này trên máy.
3. Chạy `node server.cjs`, mở [MathHelp](http://localhost:8781/), đăng nhập rồi chọn **MathHelpAI** ở góc phải. Nếu máy chủ đã chạy, chỉ cần đóng và mở lại trợ lý sau khi thêm khóa.

Khi đã có khóa, Gemini được dùng ở bốn chỗ:

- Chọn **MathHelpAI** trên thanh đầu để hỏi về bài học, công cụ hoặc câu luyện tập đang mở.
- Chọn **Hỏi MathHelpAI vì sao mình sai** sau khi trả lời sai một câu trong Luyện tập.
- **AI chấm bài giải**: viết lời giải hoặc thêm ảnh bài viết tay, Gemini kiểm tra từng bước.
- **AI tạo câu hỏi**: soạn câu trắc nghiệm mới cho mọi bài của môn đang mở theo ba mức độ khó. Câu do AI tạo không tính vào tiến độ.

AI có thể trả lời sai, hãy đối chiếu với học liệu. Mô hình mặc định là `gemini-helium`. Ở bậc miễn phí, Google có thể dùng nội dung gửi lên để cải thiện sản phẩm.

Các nút tra cứu học liệu hoạt động tại chỗ. Khi bạn gửi câu hỏi, máy chủ chuyển câu hỏi, nội dung học liên quan và tối đa hai lượt trao đổi gần nhất tới Gemini. Khi chấm bài, máy chủ gửi đề, bài giải và ảnh bạn chọn. Tránh để thông tin cá nhân trong câu hỏi hoặc ảnh. Đóng hộp thoại để kết thúc cuộc trò chuyện.

## Tài khoản, lớp học và dữ liệu

Nhấp đúp `MO-MATHHELP.bat` hoặc chạy `node server.cjs` để dùng tài khoản lưu trên máy. Máy chủ chỉ nhận kết nối từ chính máy này (`127.0.0.1:8781`).

- Dữ liệu nằm ở `accounts.sqlite` trong thư mục `.mathhelp` của người dùng Windows, ngoài thư mục dự án. Để sao lưu toàn bộ, tắt máy chủ rồi chép cả thư mục `.mathhelp`.
- Đăng nhập cùng tài khoản ở trình duyệt khác trên máy này sẽ thấy lại tiến độ, ghi chú và thiết lập. Mỗi người và mỗi môn được lưu riêng.
- Giảng viên vào thẳng trang **Lớp của tôi** sau khi đăng nhập để tạo lớp, gửi mã, khóa lời mời, đổi tên hoặc xóa lớp, giao bài học hay đề thi thử có hạn nộp và bỏ bài đã giao. Sinh viên nhập mã trong **Cài đặt → Lớp học của tôi**, đánh dấu đồng ý và có thể tự rời lớp.
- Giảng viên thấy tên, số bài đọc xong, số bài đạt tự kiểm tra và số câu đúng của lớp mình. Câu làm sai và bài chưa thành thạo chỉ vào thống kê lớp khi sinh viên bật thêm lựa chọn chia sẻ. Email, ghi chú, thiết lập và điểm thi thử không được chia sẻ.
- Mã khôi phục hiện một lần khi đăng ký và dùng được một lần để đặt lại mật khẩu. Tài khoản cũ tạo mã trong **Cài đặt → Khôi phục hoặc xóa tài khoản**. Đổi mật khẩu sẽ hủy mã cũ.
- Khách học thử được bài 1 và một công cụ của mỗi môn. Tiến độ thử chỉ lưu trong trình duyệt và chỉ chuyển sang tài khoản mới khi người học đánh dấu đồng ý lúc đăng ký.
- Bản tĩnh (mở `index.html` không qua máy chủ) lưu trong trình duyệt và chỉ để dùng thử. Chuyển dữ liệu bằng **Cài đặt → Sao lưu và chuyển dữ liệu học**.
- Bản lưu cũ không xác định được chủ được giữ nguyên và có nút tải về. Bản này không tự chép vào tài khoản mới.

### Các mức tiến độ

| Mức | Điều kiện |
|---|---|
| Đã xem | Đã mở bài |
| Đọc xong | Đi hết các phần hoặc tự đánh dấu |
| Đạt tự kiểm tra | Lần trả lời gần nhất ở cuối bài là đúng |
| Thành thạo | Đọc xong, đạt tự kiểm tra và lần gần nhất đúng ở mọi câu luyện tập. Câu từng sai phải làm đúng lại sau ít nhất 10 phút |

Câu được tính là đạt khi lần trả lời gần nhất đúng. Kiểm tra lại một câu đã đúng trong vòng 10 phút không cộng thêm lượt. Trả lời sai lại sẽ làm mất mức thành thạo. Khi mở trang học, MathHelp ưu tiên lỗi chưa sửa rồi đến câu đã đủ thời gian ôn lại. Mục **Tiến bộ từng bài** cho biết kết quả theo chương. Khi đủ 10 lượt, hệ thống so sánh 5 lượt gần nhất với 5 lượt liền trước.

### Thi thử

Mở **Thi thử** từ Trang chủ hoặc Luyện tập, chọn môn, chương, số câu và thời gian. Tải lại trang vẫn giữ bài làm và hạn nộp. Hết giờ bài tự nộp. Đây là điểm tự luyện, không dùng làm điểm chính thức.

## Hai môn học

| Môn | Bài học | Tự kiểm tra | Luyện tập | Công cụ |
|---|---|---|---|---|
| Đại số tuyến tính | 13 | 13 | 78 | 3 |
| Xác suất thống kê | 14 | 14 | 84 | 4 |
| **Tổng** | **27** | **27** | **162** | **7** |

Nhấn logo MathHelp để về trang giới thiệu. Hai đồ thị tự chuyển sau mỗi 5 giây mà vẫn giữ nguyên môn học đã chọn. Đồ thị tạm dừng khi bạn rê chuột lên hình, kéo điểm b hoặc chọn hình bằng phím Tab. Sau khi bạn rời hình hoặc nhả tay, bộ đếm bắt đầu lại từ 5 giây. Nếu bạn tắt hiệu ứng trong Cài đặt hoặc bật chế độ giảm chuyển động trên thiết bị, đồ thị chỉ đổi khi bạn thao tác.

Bấm, vuốt ngang hoặc dùng phím ← và → trên đồ thị để chủ động đổi môn. Kéo điểm b để thay đổi vectơ. Trên đồ thị nhị thức, các chấm biểu thị tần suất trong 1.000 lượt mô phỏng và các cột biểu thị xác suất lý thuyết. Các cột màu cam ứng với ít nhất 6 lần thành công.

Trong không gian học, mở **Trang chủ → Môn học của bạn**, chọn môn để xem **Lộ trình** rồi chọn **Học tiếp** để về bài đang học dở. Trên điện thoại, mở danh mục bên trái để về **Trang chủ**. Mỗi môn có tiến độ, bài gần nhất và kết quả luyện tập riêng. Đổi môn trong không gian học sẽ xóa bộ lọc, kết quả công cụ và cuộc trò chuyện tạm thời.

Danh mục bài học mặc định thu gọn trên **Trang chủ**. Khi chọn môn trên màn hình rộng, danh mục của môn đó tự mở. Nhấn mũi tên **‹** ở mép phải danh mục, cạnh số bài học, để thu gọn. Nhấn **›** ở mép trái màn hình, ngay dưới thanh đầu trang, để mở lại. Trên điện thoại và máy tính bảng, hai mũi tên này mở và đóng danh mục dạng ngăn kéo.

Đường dẫn mẫu khi chạy trên máy:

- Đại số giữ đường dẫn cũ: `app.html#/lesson/9`, `app.html#/practice?lesson=9`, `app.html#/tools/projection`
- Xác suất thống kê: `app.html#/xstk/lesson/2`, `app.html#/xstk/practice?chapter=xs2`, `app.html#/xstk/tools/bayes?preset=loi_san_pham`
- Trang giới thiệu mở sẵn một môn: `index.html?mon=xstk`

### Tiến độ cũ

Bản lưu chỉ có một môn được chuyển vào Đại số. Dữ liệu cũ được giữ cho hồ sơ trình duyệt đang đăng nhập. Nếu còn danh sách tài khoản nhưng chưa xác định được chủ bản lưu, vào **Cài đặt** để tải bản cũ và khôi phục vào đúng hồ sơ. Trước khi nhập tệp, hãy tải bản sao dữ liệu hiện tại. Bản lưu bị hỏng được cất ở khóa `mathhelp_demo_state_v1_unreadable` trước khi ghi bản mới.

### Nhập số

Câu nhập số và công cụ nhận `0,25`, `0.25`, `1/4` và `25%`. Với bảng dữ liệu, mỗi dòng là một quan sát, hai cột ngăn bằng phím Tab hoặc dấu chấm phẩy.

## Nguồn học liệu Xác suất thống kê

Môn học theo thứ tự và ký hiệu của 14 tệp giáo án `1_1.pdf` đến `14_14.pdf` (Bộ môn Toán, Trường Đại học Thủy lợi). Mục “Kiến thức cần có và nguồn” ở đầu mỗi bài ghi tệp và trang. Cách chia bốn chương, câu hỏi và các phần ghi “bổ sung” do MathHelp biên soạn.

| Lộ trình 12 bài đề xuất | Bài theo giáo án |
|---|---|
| 1. Phép đếm, không gian mẫu | Bài 1 |
| 2. Biến cố, xác suất có điều kiện | Bài 1, 2 |
| 3. Xác suất toàn phần, Bayes | Bài 2 |
| 4. Phân phối và đặc trưng | Bài 3, 4 |
| Không có trong đề xuất | Bài 5. Biến ngẫu nhiên hai chiều, Bài 6. Hiệp phương sai và tương quan |
| 5. Bernoulli, nhị thức, Poisson | Bài 7 (Poisson là phần bổ sung) |
| 6. Phân phối đều, mũ, chuẩn | Bài 7 (đều và mũ là phần bổ sung) |
| 7. Thống kê mô tả | Bài 8 (tứ phân vị và ngoại lệ nằm trong công cụ Phân tích dữ liệu) |
| 8. Phân phối mẫu, giới hạn trung tâm | Bài 8 |
| 9. Ước lượng, khoảng tin cậy | Bài 9 (trung bình), Bài 10 (tỷ lệ) |
| 10. Kiểm định giả thuyết | Bài 11, 12 (p-value là phần bổ sung) |
| 11. So sánh hai nhóm | Bài 9 đến 12 (mẫu ghép cặp là phần bổ sung) |
| 12. Tương quan, hồi quy đơn | Bài 13, 14 (r, R² và nhân quả là phần bổ sung) |

### Cần giảng viên đối chiếu

- `9_9.pdf`, trang 19: đáp số in không khớp bảng điểm. Tính lại được khoảng tin cậy 97% là (−1,9983; 2,3316), giáo án ghi (−0,2080; 1,2080).
- `5_5.pdf`: trang bìa ghi “Bài 4”, và miền xác định trong Ví dụ 5 không nhất quán.
- `11_11.pdf`, trang 5: nhận xét về sai lầm loại I.
- N(x; μ, σ) trong giáo án dùng độ lệch chuẩn σ. Nhiều sách dùng phương sai σ².
- Giáo án dùng z khi n ≥ 30 và chưa biết σ. Công cụ dùng t và hiện thêm kết quả theo z.
- Khoảng tin cậy cho tỷ lệ: công cụ hiện cả khoảng Wilson và công thức giáo án.

## Kiểm thử

Chạy trong thư mục này:

```
node --test tests/*.test.cjs
```

- `tests/tutor.test.cjs`: máy chủ trợ lý với phản hồi mô phỏng, chỉ dẫn riêng theo môn.
- `tests/storage.test.cjs`: tách tiến độ, chuyển bản lưu cũ, nhập tệp sao lưu.
- `tests/xstk-content.test.cjs`: danh mục, đường dẫn, số bài, đáp án và liên kết của hai môn.
- `tests/xstk-engine.test.cjs`: phép tính xác suất thống kê theo các mốc độc lập.
- `tests/algebra-answers.test.cjs`: tính lại đáp án Đại số bằng phép khử Gauss viết riêng.
- `tests/accounts.test.cjs`, `tests/classes.test.cjs`: tài khoản, phiên, quyền của lớp, lưu bền và nâng cấp cơ sở dữ liệu.
- `tests/learning.test.cjs`: mức nắm bài, gợi ý ôn, xu hướng.

Kịch bản giao diện chạy trên Chrome hoặc Edge có sẵn, dùng cơ sở dữ liệu tạm và chặn mọi địa chỉ ngoài máy này:

```
node --test --test-concurrency=1 tests/ui/*.test.cjs
```

Đo tài nguyên tải trang: `node tests/ui/measure.cjs`.
