# Tài liệu Vận hành, Bảo mật, Lưu trữ & Triển khai — MathHelp1

> Tài liệu này áp dụng riêng cho dự án **MathHelp1** (Website học Đại số tuyến tính, 4 chương, 13 bài, 29 câu hỏi, 3 công cụ toán). Không áp dụng cho nhánh `Tiqi` hay `MathHelp2`.

---

## 1. Chính sách Dữ liệu Cá nhân & Quyền riêng tư (Mục 13)

| Hạng mục | Chi tiết thực tế |
|---|---|
| **Dữ liệu thu thập** | Email chuẩn hóa, tên đăng nhập, họ tên hiển thị, mật khẩu đã băm bằng **Argon2id** (`pwdlib`), avatar preset, mục tiêu học, `focus_lesson_ids`, chế độ hiển thị ghi chú (`study_track`), cài đặt giao diện (`user_settings`), trạng thái tự đánh dấu đọc (`lesson_progress`), lịch sử nộp câu trả lời (`quiz_attempts`), phiên đăng nhập (chỉ lưu hash SHA-256), và góp ý (`feedback`). |
| **Mục đích sử dụng** | Xác thực đa thiết bị, chấm bài phía máy chủ, đồng bộ cài đặt và tiến độ học tập, tiếp nhận góp ý cải thiện học liệu. |
| **Lưu ý về Góp ý (`feedback`)** | Nếu người dùng nhập tên thật hoặc gửi khi đang đăng nhập (`user_id` được gắn), góp ý **không phải là dữ liệu ẩn danh**. Hệ thống hiển thị rõ cảnh báo và ô xác nhận `consent_public_name` ngay tại biểu mẫu. |
| **Thời hạn lưu giữ** | Dữ liệu tài khoản được giữ cho tới khi người dùng tự xóa tài khoản. Phiên hết hạn sau 7 ngày (`SESSION_TTL_HOURS=168`), token xác minh email hết hạn sau 24 giờ, token đặt lại mật khẩu dùng 1 lần và hết hạn sau 30 phút. |
| **Xuất & Xóa dữ liệu** | Người dùng đã đăng nhập có thể tự xuất JSON chỉ chứa dữ liệu của riêng mình (`GET /api/v1/me/export`, không có mật khẩu/hash/token/người khác) hoặc xóa tài khoản và dữ liệu học tập trực thuộc (`DELETE /api/v1/me/account`, có xác nhận mật khẩu) ngay trong `settings.html`. Góp ý được giữ lại với `user_id` rỗng, nội dung và tên đã nhập có thể vẫn nhận diện người gửi. Bản sao lưu hết hạn theo chính sách của từng kho. |

---

## 2. Chạy Local Development (Windows & Linux)

### Yêu cầu Runtime đã kiểm tra
- **Python 3.13** (đã kiểm thử thực tế trên `Python 3.13.5`)
- **PostgreSQL 16** (khuyên dùng qua Docker Compose)
- **Docker + Docker Compose** (cho môi trường đồng bộ app + PostgreSQL 16 + Mailpit sandbox)

### Phương án A — Docker Compose (Khuyên dùng, dùng PostgreSQL 16 + Mailpit thật)
```bash
cp .env.example .env
# Sửa SECRET_KEY và POSTGRES_PASSWORD trong .env
docker compose up --build
```
- Website & API cùng origin: `http://localhost:8000`
- Swagger OpenAPI (chỉ bật ở dev/staging): `http://localhost:8000/api/v1/docs`
- Mailpit hộp thư sandbox (xem email xác minh & đặt lại mật khẩu): `http://localhost:8025`
- Dữ liệu PostgreSQL lưu bền vững trong Docker volume `mathhelp_pgdata`.

### Phương án B — Chạy trực tiếp trên Windows PowerShell (không dùng Docker)
```powershell
cd backend
py -3.13 -m venv .venv
.\.venv\Scripts\pip.exe install -r requirements-dev.txt

# Cấu hình biến môi trường tới PostgreSQL local (hoặc PostgreSQL dev riêng)
$env:DATABASE_URL="postgresql+psycopg://mathhelp:YOUR_LOCAL_PW@localhost:5432/mathhelp"
$env:SECRET_KEY="CHANGE_ME_AT_LEAST_32_CHARS_LOCAL_DEV"
$env:EMAIL_TRANSPORT="sandbox_memory"

# Chạy migration và seed (idempotent)
.\.venv\Scripts\alembic.exe upgrade head
.\.venv\Scripts\python.exe -m app.cli seed

# Khởi chạy ứng dụng (cùng origin frontend + /api/v1)
.\.venv\Scripts\uvicorn.exe app.main:app --host 127.0.0.1 --port 8000 --reload
```

### Phương án C — Chạy trực tiếp trên Linux / macOS
```bash
cd backend
python3.13 -m venv .venv
source .venv/bin/activate
pip install -r requirements-dev.txt
export DATABASE_URL="postgresql+psycopg://mathhelp:YOUR_LOCAL_PW@localhost:5432/mathhelp"
export SECRET_KEY="CHANGE_ME_AT_LEAST_32_CHARS_LOCAL_DEV"
alembic upgrade head
python -m app.cli seed
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

### Cấp quyền Quản trị viên (Chỉ qua CLI — không có API công khai)
```bash
python -m app.cli set-role --email admin@example.edu.vn --role admin
```

---

## 3. Chi phí và lựa chọn hạ tầng

Đối chiếu ngày **22/12/2026** theo USD. Đây là dự toán cho một ứng dụng và một DB chính, chưa gồm thuế, lưu trữ bản sao ngoài, giám sát, lưu lượng vượt gói hay môi trường thử. **Chưa đặt mua hoặc cấp phát dịch vụ nào.** Giữ frontend và API cùng origin để cookie và CSRF hoạt động trên cùng tên miền.

| Thành phần | Mức phí và giới hạn | Quyết định cần duyệt |
|---|---|---|
| Web trên [Render](https://render.com/hosting/web-apps) | Starter [tương đương `0.5c-512mb`](https://render.com/docs/compute-plans-update), 0,5 CPU, 512 MB, 7 USD/tháng, không ngủ do nhàn rỗi. [Hobby](https://render.com/articles/render-vs-aws-amplify-pricing-the-cost-of-an-always-on-worker) gồm 5 GB outbound/tháng, sau đó 0,15 USD/GB. | Cả hai Blueprint ghi rõ Starter. Cần đo RAM dưới tải thật trước khi mở rộng. Giới hạn Production ở một tác vụ toán đồng thời. |
| [Render Free](https://render.com/docs/free) | 750 giờ/workspace/tháng, ngủ sau 15 phút, khởi động lại khoảng một phút, chặn cổng SMTP 25/465/587. [Pre-deploy](https://render.com/docs/deploys) yêu cầu web trả phí. | Không thể dùng nguyên cấu hình 587 và `preDeployCommand` trên Free. Duy trì thêm Staging Starter cả tháng sẽ cộng khoảng 7 USD chỉ cho web. |
| [Supabase Free](https://supabase.com/pricing) | Hai project hoạt động, 500 MB DB, 5 GB egress, có thể tạm dừng sau một tuần không dùng. [Cần tự xuất bản sao](https://supabase.com/docs/guides/platform/backups). | Chỉ xem xét cho DB thử nghiệm riêng. Kiểm tra phiên bản PostgreSQL được cấp trước khi chọn client dump. |
| [Supabase Pro](https://supabase.com/pricing) | Từ 25 USD/tháng gồm 10 USD tín dụng compute, 8 GB đĩa/project, 250 GB egress. Micro có 60 kết nối trực tiếp, 200 qua pooler. Không tự tạm dừng do nhàn rỗi như Free. | Chọn PostgreSQL riêng cho Production. [Backup hằng ngày chỉ lưu 7 ngày](https://supabase.com/docs/guides/platform/backups), cần bản sao ngoài đủ 14 ngày. Dự án phụ có thể phát sinh phí compute. |
| [Resend giao dịch](https://resend.com/pricing?product=transactional) | Free 3.000 email/tháng, 100/ngày, 3 domain. Pro từ 20 USD/tháng cho 50.000 email, không giới hạn theo ngày. | Dùng Free nếu đủ hạn mức cho đăng ký và đặt lại mật khẩu. Dùng khóa riêng cho từng môi trường, kiểm tra hạn mức trước UAT. |
| [Cloudflare Registrar](https://pricing.registrar.cloudflare.com/) | [.com](https://pricing.registrar.cloudflare.com/?q=com) 11,17 USD đăng ký và 11,17 USD gia hạn. .dev giá chuẩn 12,20 USD, bảng giá hiển thị ưu đãi 8,20 USD năm đầu, gia hạn 12,20 USD. | Gợi ý `mathhelp-la.com` hoặc `mathhelp.dev`. Chưa tra cứu khả dụng, giá premium hoặc quyền mua. Chốt giá năm đầu và gia hạn tại checkout sau khi chọn tên. |

**Ngân sách cơ sở** là 32 USD/tháng với Resend Free hoặc 52 USD/tháng với Pro. Một năm dùng Free cho email và tên .com tiêu chuẩn dự kiến 395,17 USD trước các khoản phát sinh. Không tính bản thử local vào chi phí cloud.

### 3.1. Chạy diễn tập local trên Windows

Lệnh sau cần môi trường Python của dự án, `openssl` và thư mục `bin` của [PostgreSQL 16](https://www.enterprisedb.com/download-postgresql-binaries) trên PATH của phiên terminal. Có thể dùng bản ZIP đã kiểm tra SHA-256, không cần cài dịch vụ Windows. Với Linux, chạy bằng tài khoản thường có quyền dùng `initdb`.

```powershell
Set-Location backend
.\.venv\Scripts\python.exe -m pip install -r requirements-dev.txt
Get-Command postgres,initdb,createdb,pg_ctl,pg_dump,pg_restore,openssl
.\.venv\Scripts\python.exe scripts/verify_local_pg.py
```

[verify_local_pg.py](../backend/scripts/verify_local_pg.py) tạo hai cụm PostgreSQL ở thư mục tạm, giới hạn trên `127.0.0.1`. Mỗi cấu hình dùng DB, khóa ứng dụng và mật khẩu SMTP riêng. SMTP nhận nội bộ qua STARTTLS, không chuyển thư ra ngoài. Chứng chỉ HTTPS chỉ được tin trong tiến trình thử. Script kiểm tra link email, ngắt PostgreSQL để quan sát 503, bật lại DB, đổi tiến trình Uvicorn, kiểm tra lại dữ liệu và xóa tài khoản. Kết thúc thành công sẽ dọn cả hai cụm. Không dùng lệnh này làm bản sao lưu lâu dài.

Để chạy API/E2E với PostgreSQL, đặt `TEST_POSTGRES_URL` trong terminal dành cho **DB test riêng** có quyền tạo schema, kết nối trực tiếp. Mỗi lượt test dùng một schema tên ngẫu nhiên làm `search_path` và dọn riêng schema đó. Chỉ chạy với `APP_ENV=test` hoặc development. Không cung cấp URL Staging hay Production cho pytest. Nếu thiếu biến, test PostgreSQL được đánh dấu SKIPPED.

Phương án Docker có sẵn ở [docker-compose.staging.yml](../docker-compose.staging.yml). Chạy `docker compose -f docker-compose.staging.yml up --build -d` rồi dùng `http://127.0.0.1:8080` với `--expect-staging`. Giữa hai pha dùng `docker compose -f docker-compose.staging.yml restart app`. HTTP chỉ dùng cục bộ, cấu hình này tắt Secure cho loopback. Máy kiểm thử lần này không có Docker.

### 3.2. Staging 7B và Production sau phê duyệt

1. Chỉ sau khi được phép push, kiểm tra CI cho đúng SHA nhánh `MathHelp1`. Kiểm tra cả build Docker, migration, restore và Playwright. Hai workflow thủ công chỉ có thể bấm chạy khi GitHub nhận diện chúng trên nhánh mặc định. Chọn ref `MathHelp1`. Không tự sửa nhánh khác.
2. Khi đã duyệt chi phí Staging, chỉ chọn [render.yaml](../render.yaml) cho `mathhelp-staging`. Chỉ sau 7B và phê duyệt riêng mới tạo `mathhelp-production` từ [render.production.yaml](../render.production.yaml). Cả hai khai báo `autoDeploy: false` và [`autoDeployTrigger: off`](https://render.com/docs/blueprint-spec). Tắt đồng bộ tự động Blueprint trong Dashboard nếu cần kiểm soát từng lần áp dụng. Tạo dịch vụ có thể khởi động lần deploy đầu và tính phí ngay.
3. Trong Dashboard, chọn project PostgreSQL mới cho mỗi môi trường, dùng Direct hoặc Session Pooler, TLS và tài khoản riêng. So sánh project ID và tên DB trước khi áp dụng. Không chuyển tài khoản, góp ý hay kết quả thử sang Production. Chỉ seed học liệu. Không dùng SQLite, filesystem tạm, GitHub Pages, HTMLPreview hoặc Raw.Githack làm backend.
4. Điền các giá trị `sync: false` ở Dashboard. Dùng `SECRET_KEY` ngẫu nhiên riêng ít nhất 48 ký tự cho Production, `PUBLIC_BASE_URL` đúng origin HTTPS, `SMTP_FROM_EMAIL` đã xác minh và `SMTP_PASSWORD` riêng. [Resend SMTP](https://resend.com/docs/send-with-smtp) dùng `smtp.resend.com`, 587, STARTTLS, username `resend`. Không ghi giá trị bí mật vào chat, báo cáo, workflow hoặc tệp Git.
5. Kiểm tra bản sao trước triển khai. Lệnh trước deploy từ `/app/backend` là `alembic upgrade head && python -m app.cli seed && python -m app.cli preflight`. Revision duy nhất `20261222_0001` tạo 14 bảng và chỉ mục khi DB rỗng. Chưa có revision cũ để kiểm tra tương thích nâng cấp. Không ép ghi đè nội dung đã sửa.
6. Khi cần quản trị viên thật, chủ tài khoản đăng ký và xác minh email. Trong shell dịch vụ, sau phê duyệt, chạy `python -m app.cli set-role --email "$ADMIN_EMAIL" --role admin`. Kiểm tra audit `cli.set_role`. Không cấp quyền qua API đăng ký.
7. Chạy smoke hai pha và restore trên Staging trước. [Workflow smoke](../.github/workflows/staging-smoke.yml) chỉ chạy `full` một lần, không chứng minh restart. [Workflow restore](../.github/workflows/staging-backup-restore.yml) chỉ nhận hai secret `STAGING_SOURCE_PG_URL` và `STAGING_RESTORE_TEST_PG_URL` trong Environment `staging`. Giới hạn quyền và nhánh cho environment đó. Không đưa bí mật Production vào CI.

### 3.3. DNS, HTTPS và email sau khi có tên miền được duyệt

- Thêm duy nhất host chính vào Render. [Render tự thêm host đối ứng](https://render.com/docs/custom-domains) giữa apex và `www`. Với [Cloudflare](https://render.com/docs/configure-cloudflare-dns), dùng CNAME `@` có flattening và CNAME `www` trỏ về hostname `onrender.com` mà Dashboard cấp, đặt DNS only để xác minh và cấp chứng chỉ. Với [DNS khác](https://render.com/docs/configure-other-dns), dùng ALIAS/ANAME cho apex hoặc bản ghi A `216.24.57.1` nếu Dashboard vẫn chỉ định giá trị này. Không tạo các bản ghi trùng xung đột.
- Trong [Resend Domains](https://resend.com/docs/guides/dns/cloudflare), dùng chính xác MX và TXT SPF cho host gửi, TXT DKIM đúng selector, ưu tiên và nội dung nhà cung cấp hiển thị. Không ghi đè MX nhận thư của apex. Xem [DMARC](https://resend.com/docs/dashboard/domains/dmarc) tại TXT `_dmarc`, cân nhắc `v=DMARC1; p=none;` cho giai đoạn theo dõi nếu chưa có chính sách. Xác nhận Verified và kiểm tra `Authentication-Results` trong thư thật.
- Đặt `PUBLIC_BASE_URL` theo host chính, kiểm tra chứng chỉ cả hai host, mixed content và chuỗi chuyển hướng bằng `curl -sS -D - -o /dev/null "http://$HOST_CHINH/"` và `curl -sSIL "https://$HOST_PHU/"`. Kiểm tra lại bằng GET nếu server không hỗ trợ HEAD. Phải quan sát 301 HTTP sang HTTPS và host cuối đúng yêu cầu trước khi đánh dấu đạt. Không dùng `-k`. Kiểm tra hai loại thư, cookie và đăng nhập lại sau khi chuyển host.

### 3.4. Smoke hai pha

Chỉ chạy trên URL được phép vì script tạo tài khoản và gửi thư xác minh. Dùng domain hộp thư thử do nhóm kiểm soát có địa chỉ catch-all. Từ `backend`, trong Bash với môi trường ảo đã kích hoạt, chọn `--expect-staging` cho Staging hoặc `--expect-production` cho Production đã duyệt. Chạy hai lệnh ở hai thời điểm, giữ nguyên tệp trạng thái trên cùng máy.

```bash
umask 077
STATE_DIR="$(mktemp -d)"
MODE=--expect-staging
export SMOKE_EMAIL_DOMAIN="$TEST_MAIL_DOMAIN"
python scripts/smoke_test_staging.py --base-url "$BASE_URL" "$MODE" --expect-release 1.0.0-rc.1 \
  --mode pre-restart --state-file "$STATE_DIR/smoke_state.json" --json-report pre.json
# Dừng ở đây. Restart dịch vụ đã duyệt, ghi deploy ID và đợi /api/v1/health/ready trả 200.
python scripts/smoke_test_staging.py --base-url "$BASE_URL" "$MODE" --expect-release 1.0.0-rc.1 \
  --mode post-restart --state-file "$STATE_DIR/smoke_state.json" --json-report post.json
```

Không chia sẻ tệp trạng thái vì có mật khẩu thử. Chỉ lưu báo cáo đã rà soát. Nếu pha sau bị gián đoạn, kiểm tra host và chạy lại với đúng tệp. Nếu phải hủy thử, dùng thông tin tạm trên máy để đăng nhập, xóa tài khoản qua Cài đặt và xóa tệp sau xác nhận. Lượt thành công phải có DELETE 200 và đăng nhập lại 401.

---

## 4. Giám sát, sao lưu và quay lại bản trước

### 4.1. Giám sát

- Khi được phép triển khai, đặt monitor bên ngoài gọi GET `/api/v1/health/ready` qua HTTPS mỗi 2 phút, không tự theo chuyển hướng. Cảnh báo khi mã khác 200, timeout, chứng chỉ lỗi hoặc `database` khác `ok`. Xác nhận cảnh báo và thông báo phục hồi bằng môi trường thử được duyệt. `/health/live` chỉ cho biết tiến trình sống.
- Tra log theo `X-Request-ID`. Với `http_5xx`, tìm `unhandled_exception` hoặc `db_readiness_failed` cùng ID. Kiểm tra `grading_attempt_saved.latency_ms`, `email_smtp_failed` và `password_reset_delivery_failed`. Không xuất nội dung thư, giá trị cookie, URL kết nối hoặc link có token. Kiểm tra lại log của proxy và nền tảng sau deploy.
- [Nhật ký local](./evidence/2026-12-22-drill.txt) ghi nhận `503` thật khi dừng DB. Test `test_unhandled_failure_logging_and_request_id` gây lỗi 500 có kiểm soát trong TestClient. Monitor và kênh cảnh báo bên ngoài **BLOCKED**.

### 4.2. Backup và restore biệt lập

[Script Python](../backend/scripts/backup_restore_pg.py) được dùng chung bởi [PowerShell](../backend/scripts/backup_restore_pg.ps1) và [Bash](../backend/scripts/backup_restore_pg.sh). Dùng môi trường Python đã cài psycopg và công cụ PostgreSQL tương thích phiên bản nguồn. Chọn kết nối trực tiếp hoặc session pooler hỗ trợ snapshot. Chỉ sao lưu schema ứng dụng `public`, bao gồm bảng phiên bản Alembic. Cấu hình hệ thống, roles, kho đối tượng và schema do nhà cung cấp quản lý nằm ngoài bản dump.

1. Kiểm tra danh tính máy chủ và DB. Dùng tài khoản nguồn chỉ đọc và một DB trống riêng trên cụm khác để restore. Tài khoản đích không được có quyền ghi lên nguồn. Không dùng DB thật làm đích. Không ghi đè lần thử cũ. Dữ liệu khôi phục vẫn nhạy cảm, phải cô lập, giới hạn truy cập và hủy sau khi đối soát được phê duyệt.
2. Nạp `SOURCE_PG_URL` và `RESTORE_TEST_PG_URL` từ kho bí mật trong phiên riêng, không gõ giá trị vào lệnh lưu lịch sử. Chọn thư mục backup ngoài repo, ngoài OneDrive, chỉ tài khoản vận hành có quyền truy cập. Trên Windows đặt ACL cho thư mục trước khi chạy. Từ thư mục gốc, chọn **một** lệnh tương ứng.
   
   ```powershell
   .\backend\scripts\backup_restore_pg.ps1 -BackupDir $env:BACKUP_DIR -RetentionDays 14
   ```
   ```bash
   RETENTION_DAYS=14 bash backend/scripts/backup_restore_pg.sh
   ```

3. Script so sánh bảy bảng nguồn với đích trên cùng [snapshot nhất quán](https://www.postgresql.org/docs/16/app-pgdump.html). `pg_restore` dùng `--schema=public --single-transaction --exit-on-error`, không dùng `--clean`. Nếu đích có bảng thì dừng. Kiểm tra lại preflight và vài bản ghi mẫu theo quyền truy cập, vì khớp số dòng chưa chứng minh nội dung từng dòng giống hệt. Không đăng dump vào Git, log hoặc artifact.
4. Lịch đề xuất sau phê duyệt là 02:00 UTC hằng ngày. Dùng job riêng chạy `pg_dump --format=custom --no-owner --no-acl --schema=public` bằng tài khoản chỉ đọc. Mã hóa trước khi chuyển sang kho khác nhà cung cấp, giới hạn IAM, lưu checksum và tối thiểu 14 ngày. Kiểm tra bản gần nhất mỗi ngày, cảnh báo nếu quá 26 giờ hoặc upload lỗi. Hằng tháng tải một bản từ kho ngoài, xác minh checksum, phục hồi trên DB trống riêng và đối chiếu. Script diễn tập không tự lập lịch hoặc tải bản sao lên kho ngoài. Chính sách dọn tệp cục bộ chỉ áp dụng cho các dump mang tên chuẩn trong thư mục riêng.

| Thời điểm UTC ngày 22/12/2026 | Nguồn | Đích | Kết quả |
|---|---|---|---|
| 06:13 | SQLite dev, biên bản trước | SQLite tạm | Kiểm tra toàn vẹn đạt, chỉ áp dụng dev. |
| 07:02:17 và 07:08:53 | PostgreSQL 16.16 local, PowerShell rồi Git Bash | Hai DB trống khác nhau trên cụm test | 7/7 khớp, chưa có tài khoản. |
| 07:11:29 | `mh_staging_local` | `mh_staging_local_restore_verify` trên cụm thứ hai | **PASS local**. 4 chương, 13 bài, 29 câu, 29 đáp án, 1 tài khoản, 1 tiến độ, 2 lần nộp. |
| 07:11:54 | `mh_production_local` | `mh_production_local_restore_verify` trên cụm thứ hai | **PASS local**. Cùng số liệu 7/7, [log](./evidence/2026-12-22-drill.txt) xác nhận từ chối đích đã có dữ liệu và URL khác trỏ về nguồn. |
| Chưa chạy | Staging cloud | DB thử biệt lập | **BLOCKED** do phạm vi local. |
| Chưa chạy | Production thật | DB thử biệt lập | **BLOCKED**. Chưa có deployment, lịch backup hoặc bản sao ngoài để kiểm chứng. |

### 4.3. Quay lại bản trước

Bản ứng viên `1.0.0-rc.1` chỉ là nhãn cấu hình. Chưa có tag, digest hoặc bản full-stack đã triển khai để quay lại. Commit gốc `d4f4c3a` chỉ chứa frontend, không dùng làm bản phục hồi backend.

1. Trước lần phát hành được duyệt, ghi đầy đủ Git SHA đã qua CI, tag tương ứng, Render deploy ID hoặc image digest, phiên bản cấu hình, Alembic head, snapshot UTC và bản tốt liền trước. Dùng [Deploy a specific commit](https://render.com/docs/deploys) đúng SHA được duyệt. Xem lại `APP_RELEASE` trong cả hai health endpoint.
2. Nếu có lỗi sau phát hành, dừng thay đổi tiếp, ghi ID yêu cầu, số liệu lỗi và thời điểm bắt đầu. Khi schema còn tương thích, chọn [rollback trên Render](https://render.com/docs/rollbacks) về đúng deploy ID đã ghi hoặc triển khai lại SHA đã xác nhận. Kiểm tra lại biến môi trường và `APP_RELEASE` của bản đó, sau đó chạy health, smoke, đăng nhập và đối chiếu dữ liệu trước khi mở lại.
3. Dùng Expand & Contract cho revision sau. Thêm trường nullable, triển khai code tương thích hai phiên bản, chuyển dữ liệu và chỉ bỏ trường cũ sau khi hết thời hạn rollback. Không chạy `alembic downgrade` trên Production.
4. Nếu mất dữ liệu, schema không tương thích hoặc đây là phiên bản đầu tiên chưa có bản tốt, bật trang bảo trì và chặn ghi tại lớp vận hành. Giữ nguyên DB hiện tại, lưu bản điều tra, khôi phục snapshot vào DB mới và xác định các giao dịch sau snapshot. Chỉ chuyển kết nối khi đã đối chiếu, có phương án cho dữ liệu phát sinh và được duyệt riêng. Kiểm tra lại lần cuối, ghi thời điểm, kết quả và cửa sổ mất dữ liệu thực tế.
