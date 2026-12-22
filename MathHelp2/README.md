# MathHelp: nhìn thấy Toán, hiểu được bản chất

Ứng dụng web tự học **Đại số tuyến tính** bằng tiếng Việt: 13 chương theo nhịp 6 bước, mô phỏng 3D/2D, 36 câu luyện tập. MathHelp là bản mẫu giáo dục độc lập, không đại diện website chính thức của trường đại học nào. Nội dung cần giảng viên rà soát trước khi dùng làm tài liệu chính thức.

## Xem trang web ngay

Bấm là mở, không cần cài đặt hay đăng nhập:

- **Raw.Githack (link chính):** https://raw.githack.com/duongquynh16042007-cell/MathHelp/DuongQuynh/MathHelp2/index.html
- **HTML Preview (dự phòng):** https://htmlpreview.github.io/?https://github.com/duongquynh16042007-cell/MathHelp/blob/DuongQuynh/MathHelp2/index.html

Hai link mở bản tự học: tiến độ chỉ lưu trên trình duyệt đang dùng và riêng cho từng link. Tài khoản, đồng bộ và quản trị câu hỏi cần [chạy máy chủ](#chạy-lần-đầu).

## Hai cách dùng

Có hai cách dùng, dựng từ cùng một mã nguồn:

| | Mở `index.html` trực tiếp | Chạy máy chủ |
| --- | --- | --- |
| Cài đặt | Không cần | Node.js 22.13 trở lên |
| Bài học, mô phỏng, luyện tập, gợi ý có sẵn | Có | Có |
| Tiến độ và kết quả | Chỉ trên trình duyệt đang dùng | Lưu theo tài khoản, học tiếp trên thiết bị khác |
| Chấm bài | Trong trình duyệt, đáp án nằm trong tệp | Máy chủ chấm, trang không chứa đáp án |
| Quản trị câu hỏi, gia sư AI (tùy chọn) | Không | Có |

## Chạy lần đầu

1. Cài [Node.js](https://nodejs.org) bản LTS (từ 22.13). Kiểm tra bằng `node -v`.
2. Mở Terminal (Windows: PowerShell) **trong thư mục `MathHelp2`**, tức thư mục có tệp `server.mjs`.
3. Chạy:

   ```
   npm start
   ```

4. Mở http://127.0.0.1:8790. Dừng máy chủ bằng `Ctrl + C`.

Cơ sở dữ liệu tự tạo ở `data/mathhelp.sqlite`. Không cần `npm install` để chạy; lệnh đó chỉ cần khi chạy kiểm thử trình duyệt hoặc bật gia sư AI. Dòng `ExperimentalWarning: SQLite` (nếu có) là thông báo của Node, không phải lỗi. Nếu PowerShell chặn `npm`, dùng `npm.cmd start`.

Để đổi cổng hoặc cấu hình khác, sao chép `.env.example` thành `.env` rồi sửa.

## Các lệnh

| Lệnh | Tác dụng |
| --- | --- |
| `npm start` | Chạy máy chủ |
| `npm run health` | Hỏi máy chủ đang chạy có hoạt động không |
| `npm run migrate` | Sao lưu, kiểm tra bản sao rồi nâng cấp cơ sở dữ liệu |
| `npm run backup` | Sao lưu vào `data/backups/`, chạy được khi máy chủ đang mở |
| `npm run restore -- <tệp bản sao>` | Phục hồi. Dữ liệu hiện tại được giữ lại thành một bản sao |
| `npm run admin -- grant <tên>` | Cấp quyền quản trị học liệu (`revoke`: thu hồi, `list`: liệt kê) |
| `npm run build` | Dựng lại `index.html` sau khi sửa `src/` hoặc `content/` |
| `npm run content:export` | Xuất câu hỏi đang dùng ra `content/questions.json` và dựng lại `index.html` |
| `npm test` | Kiểm thử máy chủ, dữ liệu, nâng cấp |
| `npm run test:e2e` | Kiểm thử bằng trình duyệt thật |

## Nâng cấp từ bản có tài khoản cũ

1. Dừng máy chủ cũ. Tự chép tệp SQLite cũ sang nơi an toàn.
2. Đặt **một bản chép** vào `data/mathhelp.sqlite`, hoặc đặt `DB_PATH` trong `.env`.
3. Chạy `npm run migrate`. Lệnh này sao lưu và kiểm tra bản sao trước khi đổi bất cứ thứ gì; nếu lỗi, toàn bộ thay đổi được hoàn tác.
4. Chạy `npm start`, đăng nhập thử một tài khoản và kiểm tra tiến độ.
5. Nếu không ổn, dừng máy chủ và chạy `npm run restore -- data/backups/truoc-nang-cap-....sqlite`, rồi dùng lại mã cũ.

Tài khoản, mật khẩu và chương đã xong được giữ. Mọi người phải đăng nhập lại. Câu "đã giải" của bản cũ được ghi là *chưa xác minh* và không tính vào tỷ lệ đúng.

> Bước nâng cấp mới được thử với cơ sở dữ liệu giả dựng theo mô tả cấu trúc cũ, vì kho mã không có mã hay dữ liệu backend cũ. Hãy thử trên bản chép trước khi dùng dữ liệu thật.

Với phần khách: dữ liệu `localStorage` của bản HTML cũ được đọc tiếp khi mở trên cùng địa chỉ.

## Sao lưu và phục hồi

Chạy `npm run backup` định kỳ và chép tệp trong `data/backups/` sang ổ khác. Bản sao chứa tên đăng nhập và mã băm mật khẩu, vì vậy đừng gửi công khai hoặc đưa lên Git. Để phục hồi: dừng máy chủ, chạy `npm run restore -- <đường dẫn>`, rồi chạy lại máy chủ.

## Quy tắc tính điểm

- Mỗi câu đúng được 1 điểm. Đề tổng hợp có 10 câu, câu bỏ trống được 0 điểm.
- **Câu đã giải đúng**: mỗi câu chỉ tính một lần dù làm bao nhiêu lượt.
- **Tỷ lệ đúng** = số lượt đúng / số lượt trả lời. Câu trống không phải là một lượt trả lời. Sai rồi làm lại đúng là 1/2.
- Được làm lại không giới hạn. Gửi lại vì mất mạng không tạo thêm lượt.
- **Đặt lại tiến độ** và **Xóa lịch sử làm bài** là hai việc riêng, mỗi việc có xác nhận.
- Câu làm trong Demo 3 phút không vào lịch sử.

## Quy tắc lưu và đồng bộ

- Mỗi thay đổi được gửi thành một thao tác nhỏ, nên hai thiết bị đánh dấu hai chương khác nhau đều được giữ.
- Khi hai thiết bị đặt cùng một chương ngược nhau, trang hỏi người học chọn, không tự ghi đè.
- Vị trí học và giao diện sáng/tối: lần thao tác sau cùng được giữ.
- Sau khi đặt lại tiến độ, tab cũ không thể khôi phục dữ liệu trước đó.
- Khi mất mạng hoặc hết phiên, thay đổi chờ được giữ trong trình duyệt và gửi lại sau. Trên **máy dùng chung**, hãy đợi "Đã lưu" rồi đăng xuất.
- Câu đang chọn dở trong đề tổng hợp được giữ khi tải lại trang, riêng cho từng tài khoản và chỉ trong tab đó. Đóng tab hoặc đăng xuất thì mất.
- Tiến độ khách chỉ vào tài khoản khi người học đồng ý; bản khách vẫn ở lại trình duyệt.

## Quản trị học liệu

1. Đăng ký tài khoản trên trang web.
2. Trên máy chủ: `npm run admin -- grant <tên đăng nhập>`, rồi tải lại trang để thấy tab **Quản trị**.
3. Chọn câu, tạo bản nháp, sửa, rồi *Gửi duyệt → Duyệt → Xuất bản*.

Phiên bản đã xuất bản không sửa được, nên kết quả cũ của học viên không bị đổi. Mọi thao tác có trong nhật ký. Một quản trị viên có thể tự duyệt bài của mình. Hiện chỉ sửa được 36 câu sẵn có, chưa thêm câu mới.

Câu sửa trên web chưa tự vào bản `index.html` độc lập. Muốn cập nhật, chạy `npm run content:export` (tự dựng lại `index.html`).

## Gia sư

Mặc định dùng gợi ý biên soạn sẵn cùng bộ tính ma trận bằng phân số chính xác, **không gửi gì ra ngoài**. Bộ tính chỉ kiểm tra các đẳng thức nó đọc được, không chấm phần lập luận.

Để bật AI (**có thể phát sinh chi phí**): chạy `npm install`, đặt `TUTOR_ENABLED=1` và `TUTOR_API_KEY=...` trong `.env`, rồi khởi động lại. AI chỉ chạy khi người học đã đăng nhập và tự đánh dấu chọn. Khi đó phần làm, câu hỏi và ngữ cảnh bài được gửi đến Anthropic, không gửi tên đăng nhập. Mỗi người có `TUTOR_DAILY_LIMIT` lượt một ngày. Nếu dịch vụ lỗi hoặc chậm, trang quay về gợi ý có sẵn.

## Dùng trên điện thoại cùng mạng Wi‑Fi

Mặc định chỉ máy đang chạy truy cập được. Để mở trong mạng nội bộ tin cậy, đặt trong `.env` (thay bằng địa chỉ IP của máy):

```
HOST=0.0.0.0
ALLOWED_ORIGINS=http://192.168.1.10:8790
```

Kết nối này không mã hóa, vì vậy đừng dùng mật khẩu quan trọng và đừng mở cổng ra Internet.

## Đưa lên Internet

Phải đặt sau reverse proxy có HTTPS; giữ `HOST=127.0.0.1`. Ví dụ Caddy (tự cấp chứng chỉ):

```
mathhelp.example.edu.vn {
    reverse_proxy 127.0.0.1:8790
}
```

Hoặc trong khối `server` HTTPS của Nginx:

```
location / {
    proxy_pass http://127.0.0.1:8790;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-For $remote_addr;
}
```

Trong `.env`:

```
PUBLIC_ORIGIN=https://mathhelp.example.edu.vn
TRUST_PROXY=1
```

Cookie khi đó có cờ `Secure`. Chỉ chạy một tiến trình máy chủ cho mỗi cơ sở dữ liệu; đặt `data/` trên ổ đĩa cục bộ, không đặt trong OneDrive hay ổ mạng.

## Kiểm thử

```
npm install
npx playwright install chromium
npm test
npm run test:e2e
```

Có thể dùng Chrome/Edge sẵn có thay cho bước tải Chromium bằng cách đặt biến `CHROME_PATH` trỏ tới tệp chạy của trình duyệt. Kiểm thử dùng cơ sở dữ liệu tạm và dịch vụ AI giả lập, không động đến `data/`.

## Cấu trúc

| Đường dẫn | Nội dung |
| --- | --- |
| `index.html` | Bản độc lập, **được dựng tự động**, đừng sửa tay |
| `content/` | 13 chương và 36 câu hỏi |
| `src/client/` | Giao diện; `src/shared/`: phần dùng chung cho trình duyệt và máy chủ |
| `server.mjs`, `server/` | Máy chủ, API, migration |
| `scripts/` | Các lệnh ở trên |
| `test/` | Kiểm thử |
| `docs/API.md` | Bảng API, quyền và mã lỗi |

## Hạn chế

- **Chưa có khôi phục mật khẩu.** Muốn có cần email đã xác minh, dịch vụ gửi thư và mã dùng một lần có hạn. Quản trị viên cũng không đặt lại mật khẩu hộ được.
- Gia sư AI mới thử với máy chủ giả lập, chưa gọi dịch vụ thật.
- Giới hạn tần suất nằm trong bộ nhớ, mất khi khởi động lại.
- Bản `index.html` độc lập chứa đáp án, chỉ phù hợp tự luyện.
