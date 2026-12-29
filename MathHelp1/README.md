# MathHelp1: học Toán đại cương bằng lời dễ hiểu và hình minh họa

## 👉 [Bấm vào đây để mở trang web](https://htmlpreview.github.io/?https://github.com/duongquynh16042007-cell/MathHelp/blob/Tiqi/MathHelp1/index.html)

Xem trang chính không cần cài đặt hay đăng nhập. Trang mở sau vài giây.
Link trên không mở được thì dùng [link dự phòng](https://raw.githack.com/duongquynh16042007-cell/MathHelp/Tiqi/MathHelp1/index.html); nếu hiện trang "One more step", bấm **Open the page** để vào.

## Trong web có gì

| Môn | Số bài |
|---|---|
| Giải tích một biến | 13 |
| Giải tích nhiều biến | 14 |
| Đại số tuyến tính | 13 |
| Xác suất thống kê | 14 |

- Mỗi bài mở đầu bằng khung **Hiểu nhanh**, rồi tới lý thuyết ngắn, ví dụ giải từng bước, lỗi thường gặp và câu tự kiểm tra.
- 107 câu luyện tập có gợi ý, lọc theo môn và theo bài.
- Mô hình 3D xoay được và ba công cụ tính: phép chiếu, SVD, ma trận đối xứng.
- 41 đồ thị chỉnh được tham số bằng thanh kéo hoặc ô nhập số, cho hai môn Giải tích và Xác suất thống kê.

> Link trên là **bản xem trước, chỉ có trang chính**. Muốn đọc bài, dùng công cụ và làm bài tập thì phải đăng nhập.
> **Không đăng ký hay đăng nhập được ở đây**, vì link tĩnh chỉ gửi được HTML/CSS/JS, còn các phần đó cần Node.js và PostgreSQL.
> Muốn dùng đầy đủ, hãy chạy trên máy theo mục 1.

## Công nghệ

- **Giao diện:** HTML, CSS, JavaScript thuần (thư mục `public/`)
- **Máy chủ:** Node.js + Express 5 (thư mục `server/`)
- **Cơ sở dữ liệu:** PostgreSQL 16 (thư mục `migrations/`)

## 1. Mở trang trên Windows: cách nhanh nhất

1. Cài **Node.js LTS** (bản 22 trở lên) từ <https://nodejs.org/>, bấm Next tới hết.
2. Tải mã nguồn (nút **Code > Download ZIP** trên GitHub), giải nén rồi chép thư mục `MathHelp1` vào đường dẫn **ngắn, không dấu**, ví dụ `C:\MathHelp1`. Tránh thư mục OneDrive và tên như `Đồ án`.
3. Bấm đúp **`MO-MATHHELP.bat`**.

Lần đầu cần mạng để tải thư viện. Sau đó trình duyệt tự mở <http://127.0.0.1:8780/>.
Giữ cửa sổ đen mở khi đang dùng; nhấn `Ctrl+C` để tắt. Lần sau bấm đúp lại tệp đó, dữ liệu vẫn còn.
**Sau khi cập nhật mã nguồn**, phải tắt cửa sổ đen đang mở rồi bấm đúp lại tệp đó thì bản mới mới chạy.

Tệp này chạy `npm run quickstart`: tạo `.env`, bật PostgreSQL trong thư mục `.pgdata`, tạo bảng, nạp 54 bài và 107 câu, mở web.

## 2. Chạy từng bước bằng PowerShell

Nên biết cách này để giải thích khi bảo vệ.

```powershell
cd C:\MathHelp1
npm ci                 # cài đúng phiên bản thư viện trong package-lock.json
npm run setup          # tạo .env với mật khẩu DB và SESSION_SECRET ngẫu nhiên
```

Nếu PowerShell báo *running scripts is disabled*, dùng `npm.cmd` thay cho `npm` (ví dụ `npm.cmd ci`).

**Bật PostgreSQL, chọn một trong ba:**

| Cách | Lệnh | Khi nào dùng |
|---|---|---|
| A. Đi kèm dự án | `npm run db:local` (giữ cửa sổ mở) | Không muốn cài thêm gì |
| B. Docker Desktop | `docker compose up -d --wait` | Đã có Docker |
| C. PostgreSQL cài sẵn | Tạo 3 DB như bên dưới, sửa các URL trong `.env` | Đã cài PostgreSQL |

Với cách C, mở `psql` bằng tài khoản quản trị:

```sql
CREATE ROLE mathhelp LOGIN PASSWORD 'mat-khau-cua-ban';
CREATE DATABASE mathhelp OWNER mathhelp;
CREATE DATABASE mathhelp_test OWNER mathhelp;
CREATE DATABASE mathhelp_e2e_test OWNER mathhelp;
```

Rồi đổi mật khẩu và cổng (thường là `5432`) trong `DATABASE_URL`, `TEST_DATABASE_URL`, `E2E_DATABASE_URL`.

**Tạo bảng, nạp dữ liệu, chạy web** (mở cửa sổ PowerShell thứ hai nếu dùng cách A):

```powershell
npm run db:migrate     # tạo bảng; chạy lại không sao
npm run db:seed        # nạp 54 bài, 107 câu; chạy lại không trùng
npm start              # hoặc: npm run dev (tự khởi động lại khi sửa mã server)
```

Mở <http://127.0.0.1:8780/>. Kiểm tra máy chủ: <http://127.0.0.1:8780/api/v1/health>.

**Dừng:** `Ctrl+C` ở cửa sổ web. Cách A: `Ctrl+C` ở cửa sổ DB. Cách B: `docker compose stop`.
Đừng dùng `docker compose down -v` trừ khi muốn xóa hết dữ liệu.

## 3. Bật đăng nhập bằng Google

Nút "Tiếp tục với Google" chỉ chạy sau khi có hai khóa miễn phí do chính bạn tạo:

1. Chạy `MO-MATHHELP.bat` một lần để có tệp `.env`, rồi tắt.
2. Mở <https://console.cloud.google.com/auth/clients>, tạo dự án và điền thông tin ứng dụng nếu được hỏi (chọn đối tượng **External**).
3. Bấm **Create client**, chọn loại **Web application**.
4. Ở **Authorized redirect URIs**, thêm đúng dòng này: `http://127.0.0.1:8780/api/v1/auth/google/callback`
5. Bấm **Create**, chép ngay **Client ID** và **Client secret** (secret chỉ hiện một lần) vào `.env`:

   ```
   GOOGLE_CLIENT_ID=...apps.googleusercontent.com
   GOOGLE_CLIENT_SECRET=...
   ```

6. Mở lại `MO-MATHHELP.bat`.

Khi ứng dụng trên Google còn ở trạng thái **Testing**, có thể chỉ email trong danh sách **Test users** (mục Audience) đăng nhập được; bấm **Publish app** để mở cho mọi người.
Lỗi `redirect_uri_mismatch`: địa chỉ ở bước 4 chưa khớp từng ký tự, hoặc Google chưa cập nhật xong (có thể mất từ vài phút đến vài giờ).
Email đã đăng ký bằng mật khẩu thì vẫn đăng nhập bằng mật khẩu; hệ thống không tự gộp để tránh bị chiếm tài khoản.
Client secret là mật khẩu: không gửi cho ai và không commit `.env`.

## 4. Tài khoản khách (cho người xem thử và giáo viên)

Ở trang Đăng nhập, bấm **Vào xem bằng tài khoản khách**. Không cần đăng ký hay mật khẩu. Muốn gõ tay thì dùng:

| Email | Mật khẩu |
|---|---|
| `khach@mathhelp.local` | `khach123` |

- Khách **chỉ đọc được Bài 1 của Giải tích một biến**. Bấm bài khác, Luyện tập hay Tiện ích thì góc màn hình báo phải đăng nhập.
- Tài khoản này dùng chung nên không lưu tiến độ, không đổi được mật khẩu hay hồ sơ. Mật khẩu để công khai vì máy chủ không cho khách ghi gì.
- Tài khoản được tạo tự động khi mở `MO-MATHHELP.bat` hoặc chạy `npm run db:migrate` rồi `npm run db:seed`.
- Đây là khóa ở giao diện và API, **không phải giữ bí mật nội dung**: chữ của các bài nằm trong tệp `public/js/data-lessons*.js` mà trình duyệt nào cũng tải được.

## 5. Chạy kiểm thử

PostgreSQL phải đang chạy. Test chỉ dùng DB có tên kết thúc bằng `_test` và **xóa sạch** các DB đó, không đụng DB thật.

```powershell
npm test                          # test đơn vị + API
npx playwright install chromium   # chỉ lần đầu
npm run test:e2e                  # test trên trình duyệt thật
```

Sau khi sửa tệp trong `public/`, chạy `npm run build:preview` để cập nhật `index.html` của bản xem trước. Lệnh `npm test` sẽ báo nếu bạn quên.

## 6. Lỗi thường gặp

| Hiện tượng | Cách xử lý |
|---|---|
| `Cổng 8780 đang được dùng` | Đổi `PORT` trong `.env`, hoặc tắt cửa sổ MathHelp cũ |
| `Không kết nối được PostgreSQL (ECONNREFUSED)` | DB chưa bật, hoặc sai cổng trong `DATABASE_URL` |
| `password authentication failed` | Mật khẩu trong `.env` khác lúc tạo DB. Dùng lại đúng `.env` cũ |
| `DB chưa có bảng` | Chạy `npm run db:migrate`, rồi `npm run db:seed` |
| `Thiếu DATABASE_URL` hoặc `SESSION_SECRET` | Chạy `npm run setup` |
| PostgreSQL cục bộ không tạo được | Chuyển dự án sang đường dẫn không dấu; không chạy bằng quyền Administrator |
| Trang báo "Không kết nối được máy chủ" | Bạn đang mở tệp tĩnh, hoặc `npm start` đã tắt |

## 7. Cấu trúc thư mục

```
public/        Phần DUY NHẤT trình duyệt tải được: 6 trang HTML, css, js, ảnh
  js/api.js      nơi duy nhất gọi máy chủ
  js/storage.js  cache trong bộ nhớ, giữ tên MathHelpStorage như bản gốc
index.html     bản xem trước cho hai link ở đầu trang, được TẠO TỰ ĐỘNG, đừng sửa tay
preview/       khung và phần thay máy chủ của bản xem trước
server/
  index.js, app.js   mở cổng; ghép các phần lại
  config.js, db.js   biến môi trường; kết nối và transaction
  validation.js      kiểm tra mọi dữ liệu gửi lên (Zod)
  middleware/        CSRF, đăng nhập, giới hạn tần suất, xử lý lỗi
  routes/            nhận yêu cầu, gọi service, trả JSON
  services/          nghiệp vụ và câu lệnh SQL
  data/quiz-bank.js  107 câu (16 câu gốc, 91 câu trong quiz-bank-more.js) KÈM ĐÁP ÁN: trang web không gửi tệp này, nhưng ai xem mã nguồn đều đọc được
migrations/    lược đồ DB có phiên bản
scripts/       setup, migrate, seed, quickstart, build-preview
tests/         unit, api, e2e
docs/          tài liệu để học và bảo vệ
```

## 8. Tài liệu

- [docs/giai-thich.md](docs/giai-thich.md): giải thích từng giai đoạn, sơ đồ ERD, đường đi của cú nhấp "Kiểm tra đáp án"
- [docs/api.md](docs/api.md): toàn bộ API kèm ví dụ
- [docs/integration.md](docs/integration.md): bảng nối giao diện với API và ca kiểm thử
- [docs/kich-ban-demo.md](docs/kich-ban-demo.md): kịch bản trình bày 5 phút

## 9. Đưa lên mạng với HTTPS (khi cần)

Chưa triển khai sẵn. Các bước chung cho mọi nhà cung cấp:

1. Tạo PostgreSQL 16 và một máy chủ Node.js 22 trở lên.
2. Đặt biến môi trường trên trang quản trị, không đưa `.env` lên Git:

   | Biến | Giá trị |
   |---|---|
   | `NODE_ENV` | `production` |
   | `HOST` | `0.0.0.0` nếu nhà cung cấp yêu cầu; `127.0.0.1` nếu Nginx/Caddy cùng máy |
   | `PORT` | theo nhà cung cấp |
   | `DATABASE_URL` | chuỗi kết nối được cấp |
   | `DATABASE_SSL` | `true` nếu DB ở máy khác và hỗ trợ SSL với chứng chỉ hợp lệ |
   | `SESSION_SECRET` | khóa ngẫu nhiên mới, không dùng lại khóa ở máy cá nhân |
   | `PUBLIC_URL` | `https://ten-mien-cua-ban`; thêm `https://ten-mien-cua-ban/api/v1/auth/google/callback` vào Google |
   | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | hai khóa ở mục 3 |
   | `TRUST_PROXY` | số lớp proxy, thường là `1`. Sai giá trị thì cookie không có cờ Secure và giới hạn tần suất tính nhầm IP |

3. Cài và cập nhật DB **trước** khi chạy bản mới: `npm ci --omit=dev --omit=optional`, `npm run db:migrate`, `npm run db:seed`, rồi `npm start`.
4. Đặt HTTPS ở proxy và chuyển hướng HTTP sang HTTPS. Ví dụ `Caddyfile` (Caddy tự xin chứng chỉ):

   ```
   mathhelp.example.vn {
       reverse_proxy 127.0.0.1:8780
   }
   ```

5. Đăng nhập thử và kiểm tra cookie `mathhelp.sid` có cờ `Secure`. Bật sao lưu DB định kỳ (`pg_dump`).

## 9. Giới hạn hiện tại

- Chưa có quên mật khẩu, xác minh email hay xóa tài khoản.
- Khách bị chặn ở trang học, còn câu hỏi, chấm bài và tiến độ do máy chủ chặn. Riêng nội dung bài học nằm trong tệp tĩnh `public/js/data-lessons*.js`, người rành kỹ thuật vẫn mở trực tiếp được.
- Chế độ Giảng viên chỉ đổi cách hiển thị, không có quyền quản trị.
- Bộ đếm giới hạn tần suất nằm trong RAM: mất khi khởi động lại và chỉ đúng khi chạy một tiến trình.
- Trong ngân hàng câu hỏi gốc, cả 9 câu trắc nghiệm đều có đáp án đúng là phương án đầu tiên. Dữ liệu được giữ nguyên theo yêu cầu; nút "Trộn câu hỏi & phương án" đổi thứ tự hiển thị.

## Phiên bản đã thử

Node.js 22.24, PostgreSQL 16 (cài sẵn, Docker và bản đi kèm) và Chromium, trên Linux. Danh sách thư viện chính xác nằm trong `package-lock.json`.
`MO-MATHHELP.bat` chưa được chạy trên máy Windows thật; phần `quickstart` bên trong đã chạy trên Linux.
