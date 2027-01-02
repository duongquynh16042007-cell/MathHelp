# MathHelp · Hai môn học

**[Mở MathHelp trực tuyến](https://pro-2684.codeberg.page/GitHub-Preview/?url=https%3A%2F%2Fraw.githubusercontent.com%2Fduongquynh16042007-cell%2FMathHelp%2FDuongQuynh%2Ffrontend_v3%2Findex.html&preview=1)**

Bản giao diện tiếng Việt cho **Đại số tuyến tính** và **Giải tích hàm một biến**. Mỗi môn có 13 bài, hai chế độ đọc, mô hình tương tác và ba công cụ. Đại số có 16 câu luyện tập, Giải tích có 30 câu.

Để thử ngay, chọn **Đăng nhập** rồi chọn một hồ sơ mẫu. Chỉ dùng dữ liệu thử trên trang xem trước.

Liên kết trên luôn trỏ tới `frontend_v3` trên nhánh `DuongQuynh`. Sau mỗi lần push, bản xem trước tự cập nhật và có thể trễ vài phút do bộ nhớ đệm. Nếu đang mở trang, hãy tải lại để xem thay đổi.

## Chạy trên máy

Mở terminal tại `frontend_v3` và chạy lệnh sau với Node.js 22 trở lên.

```sh
node server.cjs
```

Mở [MathHelp trên localhost](http://localhost:8813/). Có thể truyền cổng khác khi chạy, ví dụ `node server.cjs 9000`. Máy chủ xem thử chỉ lắng nghe tại 127.0.0.1. Giao diện không cần cài gói cho bước này.

## Trải nghiệm

- Trên trang Giới thiệu, chọn **Môn học** để xem trước từng môn. Thanh điều hướng cũng dẫn đến Mô hình 3D, Công cụ và Ghi chú.
- Mở **Đăng nhập** và chọn một hồ sơ mẫu, hoặc đăng ký bằng dữ liệu thử. Sau khi xác thực, chọn một trong hai thẻ môn học. Nếu trước đó đã mở một đường dẫn đến bài học hoặc công cụ, thẻ cùng môn sẽ dẫn về đúng nội dung đó.
- Chọn **Lộ trình học tập** từ trang chủ. Có thể đổi môn bằng liên kết tên môn hoặc từ menu tài khoản. Dùng nút tạm dừng ở đầu trang hoặc vào **Cài đặt → Chuyển động** để điều chỉnh hoạt ảnh.
- Thư mục `shared` chứa phần chọn môn, đồ họa, điều hướng dùng chung và lớp lưu dữ liệu. Hai thư mục môn chứa nội dung, trang và mô phỏng riêng. Các đường dẫn tương đối hỗ trợ phục vụ toàn bộ thư mục từ một đường dẫn con.

## Kiểm thử

Cần Chrome và các gói phát triển theo tệp khóa. Chạy lần lượt tại thư mục này.

```sh
npm ci
npm run test:unit
npm test -- --repeat-each=3 --workers=2
```

Playwright dùng các phiên riêng, trên cổng 8814. Bài kiểm thử không đăng ký tài khoản thật. Xem [kịch bản kiểm thử](tests/flows.spec.cjs), [báo cáo](QA_REPORT.md) và [MASTER PROMPT](MASTER_PROMPT.md).

## Giới hạn trước phát hành

Đây là phiên bản frontend dùng thử. Hồ sơ, ghi chú, phiên và kết quả học nằm trên trình duyệt theo địa chỉ trang. Dùng thông tin thử và mật khẩu riêng. Dữ liệu không tự đồng bộ giữa thiết bị, cổng hoặc bản xem thử cũ. Xóa dữ liệu trang sẽ xóa hồ sơ trên thiết bị đó. Không dùng hồ sơ mẫu để phân quyền thật.

Khi triển khai cho người dùng thật, cần xác thực và phân quyền ở máy chủ, quản lý phiên, khôi phục tài khoản, sao lưu, quy trình bảo vệ dữ liệu và kiểm thử vận hành. Xem [khuyến nghị lưu trữ của OWASP](https://cheatsheetseries.owasp.org/cheatsheets/HTML5_Security_Cheat_Sheet.html#local-storage). Tra cứu học liệu hoạt động cục bộ. Bản này không có khóa API hay dịch vụ hội thoại AI.

Khi đưa lên máy chủ tĩnh dùng HTTPS, chỉ phục vụ `index.html`, `shared/`, `dai-so-tuyen-tinh/` và `giai-tich-ham-mot-bien/`. Không công khai thư mục Git, công cụ kiểm thử hoặc dữ liệu trình duyệt.
