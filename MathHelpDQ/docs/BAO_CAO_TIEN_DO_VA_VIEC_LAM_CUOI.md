# BÁO CÁO TIẾN ĐỘ & DANH SÁCH VIỆC LÀM CUỐI — ĐỀ TÀI MATHHELPDQ (`MathHelp1`)

- **Ngày cập nhật:** `2026-12-22`
- **Thư mục dự án:** `MathHelpDQ`
- **Repository / Nhánh chuẩn:** `duongquynh16042007-cell/MathHelp` — nhánh `MathHelp1` *(tách biệt hoàn toàn với nhánh `Tiqi` và `MathHelp2`)*
- **Kiến trúc:** Same-Origin Modular Monolith — Frontend HTML/CSS/Vanilla JS thuần + FastAPI (`/api/v1`) + SQLAlchemy 2.x + Alembic + PostgreSQL 16 + NumPy/SciPy/SymPy
- **Phạm vi học tập giữ nguyên 100%:**
  - 4 chương (`ch1..ch4`), 13 bài Đại số tuyến tính (trọng tâm Bài 9, 10, 11, 13).
  - 29 câu hỏi chấm trên máy chủ (13 câu tự kiểm tra nhanh `qc-1..qc-13` + 16 câu luyện tập `q9-1..q13-4`).
  - 3 công cụ tính tương tác kèm kiểm chứng độc lập phía máy chủ (Phép chiếu/OLS, SVD/$A^+$, Ma trận đối xứng/Cholesky/5 chuẩn).
  - Toàn bộ 6 trang HTML (`index.html`, `app.html`, `login.html`, `register.html`, `create-account.html`, `settings.html`) và các hash route gốc (`app.html#/overview`, `#/lesson/{1..13}`, `#/practice`, `#/tools/projection`, `#/tools/svd`, `#/tools/symmetric`).

---

## 1. Bảng Tiến độ theo 9 Giai đoạn (Giai đoạn 0 → Giai đoạn 8)

| Giai đoạn | Nội dung chính | Trạng thái | Kết quả thực tế đã hoàn thành |
|---|---|---|---|
| **GĐ 0** | Audit frontend `MathHelp1`, kiểm kê ID thật, chốt kiến trúc & API contract | **Hoàn thành** | Kiểm kê đủ 13 lesson IDs, 29 question IDs, chuẩn hóa `focusChapters` → `focus_lesson_ids`, chốt modular monolith same-origin `/api/v1`. |
| **GĐ 1** | Database (14 bảng), Alembic migration & seed 13 bài / 29 câu hỏi | **Hoàn thành** | 14 bảng chuẩn FK/UNIQUE/CHECK/Index/UTC (`backend/alembic/versions/20261222_0001_initial_schema.py`); seed chuẩn trích xuất nguyên vẹn (`backend/content/seed_data.json`) + idempotent seeder (`backend/app/seed.py`). |
| **GĐ 2** | Auth thật (Argon2id, HttpOnly cookie, CSRF), Profile, Settings, 3 trang tài khoản | **Hoàn thành** | Hợp nhất `register.html` & `create-account.html` về 1 nghiệp vụ `POST /api/v1/auth/register`; `login.html` có quên/đặt lại mật khẩu; `settings.html` có đổi mật khẩu, xác minh email, xuất/xóa dữ liệu; tách `js/api-client.js` & nâng cấp `js/storage.js`, `js/auth.js`, `js/settings.js`. |
| **GĐ 3** | Vertical slice: Đăng nhập → Bài 9 → chấm server → lưu DB → dashboard → reload | **Hoàn thành** | Chạy thông suốt từ UI tới DB, tách riêng tiến độ đọc tự đánh dấu (`lesson_progress`) và điểm bài tập do máy chủ chấm (`quiz_attempts`), kiểm chứng bằng API test & Playwright E2E. |
| **GĐ 4** | Đủ 13 bài, 29 câu hỏi (không lộ đáp án), progress, feedback, nhập dữ liệu local có kiểm soát | **Hoàn thành** | Gỡ `js/data-lessons.js` và `js/data-quizzes.js` khỏi toàn bộ HTML; API lấy đề không lộ đáp án; idempotency chống double-submit; import `localStorage` cũ gắn cờ chưa xác minh (`unverified_local`), không cộng vào điểm chính thức; góp ý có cảnh báo công khai tên thật. |
| **GĐ 5** | Kiểm chứng 3 công cụ toán (NumPy/SciPy/SymPy) & Admin tối thiểu | **Hoàn thành** | 3 endpoint `/api/v1/math/{projection,svd,symmetric}` có giới hạn kích thước + worker timeout + `credits_awarded=false`; Admin API (`/api/v1/admin/*`) lọc/cập nhật góp ý, sửa nội dung có `nh3` sanitize HTML, lưu `admin_audit_logs`; cấp quyền admin **chỉ qua CLI** (`python -m app.cli set-role`). |
| **GĐ 6** | Security hardening, Auto Test, Benchmark, Manual/UAT Checklist, Docker & CI | **Hoàn thành** | CSP (`script-src 'self'`), headers bảo mật, rate limit, giới hạn 1 MiB, allowlist file tĩnh (chặn `/.env`, `/backend/*`, `/.git/*`), JSON 404 cho `/api/*`, `Dockerfile` non-root, `docker-compose.yml`, `.github/workflows/ci.yml` (9+1 bước), `docs/MANUAL_TEST_UAT_CHECKLIST.md`. |
| **GĐ 7** | Staging, restart, backup và restore | **Đạt local · 7B BLOCKED** | Đã chạy PostgreSQL 16.16, phục hồi sang cụm thứ hai, đối chiếu 7 bảng có dữ liệu học tập. Chưa chạy trên hạ tầng công khai. |
| **GĐ 8** | Production, domain và UAT | **Đã diễn tập local · Go-live BLOCKED** | Có Blueprint riêng, kiểm tra cấu hình, HTTPS và SMTP nội bộ, smoke hai pha và hướng dẫn rollback. Chưa phát hành hoặc vận hành trên domain thật. |

**Kết luận ngày 22/12/2026.** Phạm vi được duyệt là làm và kiểm thử local trên `MathHelp1`. Mã đang nằm trong thư mục làm việc, chưa commit, push, gắn tag hoặc deploy. HEAD `d4f4c3ace2c38775878ea9a0ad76189994e7d0b3` là mốc frontend ban đầu. Các kết quả bên dưới áp dụng cho mã local sau chỉnh sửa. Việc đóng 7B và nghiệm thu Production vẫn chờ phê duyệt riêng.

## 2. Tệp đã cập nhật và thay đổi chính

| Phần đã làm | Tệp và bằng chứng |
|---|---|
| Cô lập mỗi test API, E2E và Alembic trong schema PostgreSQL tạm. Loại bỏ việc xóa bảng chung làm lệch revision và khiến CI dự kiến lỗi `UndefinedTable: local_import_logs`. | [Fixtures](../backend/tests/conftest.py), [migration và ràng buộc](../backend/tests/test_db_migrations_and_seed.py), [Playwright](../backend/tests/e2e/test_playwright_e2e.py), [CI](../.github/workflows/ci.yml) |
| Tách Staging và Production cho nhánh `MathHelp1`. Tắt tự deploy. Kiểm tra PostgreSQL, URL HTTPS, khóa riêng, SMTP mã hóa, cookie, cờ debug, preflight và điều kiện cấp admin trước khi vận hành. | [Staging](../render.yaml), [Production](../render.production.yaml), [cấu hình](../backend/app/config.py), [Alembic](../backend/alembic/env.py), [CLI](../backend/app/cli.py) |
| Chặn hai tệp JS cũ chứa đáp án khi chạy từ mã nguồn. Phản hồi quên mật khẩu giống nhau khi SMTP lỗi, không hứa đã gửi thư. Xác thực chứng chỉ khi gửi SMTP. Giữ giao diện, hash route và dữ liệu local đang có. | [Ứng dụng](../backend/app/main.py), [API tài khoản](../backend/app/routers/auth.py), [dịch vụ tài khoản](../backend/app/services/auth_service.py), [SMTP](../backend/app/services/email_service.py), [test mới](../backend/tests/test_production_readiness.py) |
| Kiểm tra đúng môi trường, phiên bản, cookie, CSRF, admin, robots và tài liệu API trước khi ghi dữ liệu. Đối chiếu ID từng câu và Bài 9 sau restart. | [Smoke](../backend/scripts/smoke_test_staging.py), [diễn tập local](../backend/scripts/verify_local_pg.py) |
| Dùng chung mã backup cho Bash và PowerShell. Dùng snapshot chỉ đọc, đích trống, một giao dịch và bỏ `--clean`. Sửa lỗi tạo lại schema `public` đã tồn tại trong DB trống. | [Backup và restore](../backend/scripts/backup_restore_pg.py), [PowerShell](../backend/scripts/backup_restore_pg.ps1), [Bash](../backend/scripts/backup_restore_pg.sh), [workflow thủ công](../.github/workflows/staging-backup-restore.yml) |

## 3. Lựa chọn kỹ thuật và chi phí

Giữ một ứng dụng FastAPI phục vụ sáu trang và API cùng origin. Hai Blueprint riêng cho phép chuẩn bị từng môi trường độc lập. PostgreSQL chạy tạm qua bản ZIP chính thức của EDB đã đối chiếu SHA-256, không cần cài dịch vụ Windows hay chạm `backend/local_dev.db`. Hai cụm riêng giúp kiểm tra restore và ngắt DB thật. Các thư thử chỉ đến SMTP nội bộ trên loopback.

**Không phát sinh phí dịch vụ trong lượt làm local.** Dự toán tham khảo là 32 USD/tháng cho Render Starter, Supabase Pro và Resend Free hoặc 52 USD/tháng với Resend Pro, chưa gồm Staging, tên miền và dịch vụ phụ. [Bảng giá, nguồn chính thức và rủi ro](./DEPLOYMENT_OPERATIONS_HOSTING.md#3-chi-phí-và-lựa-chọn-hạ-tầng) giải thích hạn chế SMTP trên Render Free và vì sao backup 7 ngày của Supabase Pro cần bản sao ngoài.

## 4. Lệnh thực tế và điều kiện chạy lại

Windows 11, Intel Core i9-14900HX, 32 luồng, Python 3.13.5, Node 24.24.0, PostgreSQL 16.16. Lệnh dưới đây gom các lần lặp cùng mục đích. Khi chạy lại, cần `bin` của PostgreSQL và OpenSSL trong PATH, cấu hình `TEST_POSTGRES_URL` cho **DB thử riêng**. Không dùng DB có dữ liệu cần giữ. Bản ZIP PostgreSQL và các cụm kiểm thử chỉ dùng tạm.

```powershell
git status --short --branch
git remote -v
git log -1
git diff --stat
git diff --check
Get-ChildItem js -Filter *.js | ForEach-Object { node --check $_.FullName }
Set-Location backend
$py = '.\.venv\Scripts\python.exe'
& $py -m pip install aiosmtpd==1.4.6
& $py -m pip check
& $py -m ruff check app content tests scripts
# Baseline khi chưa đặt TEST_POSTGRES_URL
& $py -m pytest -q -rs
# Phần PostgreSQL dùng DB tạm đã tạo bằng initdb, pg_ctl và createdb
$env:APP_ENV = 'test'
$env:EMAIL_TRANSPORT = 'sandbox_memory'
$env:DATABASE_URL = $env:TEST_POSTGRES_URL
& $py -m alembic upgrade head
& $py -m app.cli seed
& $py -m app.cli seed
& $py -m app.cli preflight
& $py -m pytest -m "not e2e" -x --tb=short
& $py -m pytest tests/test_production_readiness.py tests/test_db_migrations_and_seed.py -m "not e2e" --tb=short
& $py -m pytest -q tests/test_production_readiness.py -k unhandled --tb=short
& $py -m pytest -vv --tb=short
& $py scripts/verify_local_pg.py
$env:PYTHONPATH = (Get-Location).Path
& $py tests/perf_benchmark.py
```

- Smoke độc lập đã chạy với `python -m uvicorn app.main:app --host 127.0.0.1 --port 59805` và `python scripts/smoke_test_staging.py --base-url http://127.0.0.1:59805 --mode full --json-report full.json`. Cổng này chỉ tồn tại trong lượt kiểm tra.
- [Lệnh diễn tập](../backend/scripts/verify_local_pg.py) chạy hai lần `alembic upgrade head` trên hai DB rỗng, seed hai lượt mỗi DB, preflight, Uvicorn HTTPS, `smoke_test_staging.py` với `--expect-staging` hoặc `--expect-production`, `--expect-release 1.0.0-rc.1` và `--mode pre-restart` rồi `post-restart`. Giữa hai pha có `python scripts/backup_restore_pg.py`, `pg_ctl stop` rồi `pg_ctl start`. [Quy trình chi tiết](./DEPLOYMENT_OPERATIONS_HOSTING.md).
- Đã chạy riêng `.\scripts\backup_restore_pg.ps1 -BackupDir "$work\backup"` và `bash ./scripts/backup_restore_pg.sh` với hai đích rỗng khác nhau, `bash -n scripts/backup_restore_pg.sh`, kiểm tra YAML bằng PyYAML và đối chiếu [JSON Schema của Render](https://render.com/schema/render.yaml.json) bằng jsonschema. Mật khẩu, URI và tệp trạng thái không nằm trong báo cáo.

## 5. Kết quả thực tế ngày 22/12/2026, giờ UTC

| Mốc UTC | Kết quả đã kiểm chứng | Bằng chứng |
|---|---|---|
| Trước khi sửa | Baseline 38 đạt, 1 bỏ qua. Lần đầu chạy PostgreSQL theo thứ tự CI có 12 đạt rồi lỗi migration. Sau khi tách schema, 34/34 ngoài E2E đạt và schema `public` vẫn còn 29 câu. | [Cách tách schema](../backend/tests/conftest.py) |
| 07:10:50–07:12:14 | **45 passed, 0 skipped, 1 warning**, 78,03 giây. Gồm 5 test Playwright, 15 tình huống, 4 viewport. Starlette cảnh báo về `httpx` trong TestClient. | [Ruff và pytest](./evidence/2026-12-22-tests.txt) |
| 07:11:10–07:11:14 | Ruff và pip check đạt, 12/12 tệp JS hợp lệ. Hai Blueprint đạt kiểm tra schema, 3 workflow và 2 Compose đọc được YAML. 14 bảng nghiệp vụ, Alembic `20261222_0001`, seed `4/13/29/29`. | [Kiểm tra tĩnh và preflight](./evidence/2026-12-22-checks.txt) |
| 07:11:26–07:11:39 | Staging local qua HTTPS, **10/10 trước + 10/10 sau**. Uvicorn PID 22092 → 32480. Restore lúc 07:11:29 khớp 7/7 bảng. | [Nhật ký diễn tập](./evidence/2026-12-22-drill.txt) |
| 07:11:52–07:12:05 | Production mô phỏng local qua HTTPS, **10/10 trước + 10/10 sau**. Uvicorn PID 7664 → 8608. Restore lúc 07:11:54 khớp 7/7 bảng, có 1 user, 1 tiến độ và 2 lượt chấm. DB dừng trả 503, sau restart trả 200. Hoàn tất dọn cụm tạm lúc 07:12:08. | [Nhật ký và mã HTTP](./evidence/2026-12-22-drill.txt) |
| 07:13:16–07:13:18 | **13/13** ở chế độ full với PostgreSQL local. Đăng ký 201, admin 401/403, CSRF 403, lưu Bài 9 và chấm hai câu 200, xóa tài khoản 200, đăng nhập lại 401. | [Báo cáo JSON](./evidence/2026-12-22-smoke.json) |
| 07:13:18–07:13:27 | Benchmark **SQLite tạm**, 4 yêu cầu đồng thời, 40 lượt/endpoint. Khởi động 4.292,57 ms. Bài 9 p50/p95 là 14,87/25,62 ms, SVD 8,35/27,12 ms. Chưa đo tải trên cloud. | [Số đo](./evidence/2026-12-22-checks.txt) |

Trong log cấu hình Production local, `grading_attempt_saved` ghi `qc-9` 10,13 ms và `q9-2` 2,95 ms. Lúc 07:11:59, `db_readiness_failed` và `http_5xx` cùng mã `b526882c28034f5db4fce58ff0e92ed4`. Xác minh email qua hộp thư nội bộ trả 200, link đặt lại đúng origin và đường dẫn. Thư đến hộp thư Internet và SPF/DKIM/DMARC chưa được kiểm tra.

## 6. Việc còn lại theo thứ tự

- [x] Rà soát nhánh, sửa lỗi dùng chung DB, chạy PostgreSQL thật, kiểm tra JS, Python, E2E, backup và restart local.
- [x] Chuẩn bị hai Blueprint riêng, smoke hai pha, chính sách sao lưu và quy trình rollback.
- [ ] **A · BLOCKED** theo phạm vi local. Chưa commit, push, gắn tag hoặc chạy GitHub Actions. Máy không có Docker nên chưa build image hay chạy Compose.
- [ ] **B · BLOCKED**. Chưa có Staging cloud được duyệt, URL, DB riêng, SMTP thật, workflow, restart Render, restore và bằng chứng 7B.
- [ ] **C · BLOCKED**. Chờ 7B, phê duyệt riêng ngân sách, tên miền, DNS, deployment và quyền admin. Chưa có SHA/digest phát hành, uptime monitor, cảnh báo, bản sao ngoài 14 ngày, restore từ Production thật hay UAT người dùng trên hai thiết bị. Không đánh dấu hoàn tất GĐ 8.

## 7. Cách tự kiểm tra và phục hồi

- Từ thư mục dự án, mở bản dev bằng `.\backend\.venv\Scripts\python.exe run_local.py` rồi truy cập `http://127.0.0.1:8000` trên máy đó. Đây là SQLite dev. Lệnh diễn tập PostgreSQL riêng ở mục 4 không chạm DB dev.
- Khi có URL HTTPS được phép dùng trên cả hai thiết bị, đăng ký trên máy tính, xác minh email, chọn tối và Emerald, hoàn thành Bài 9, giải `qc-9` và `q9-2`. Đăng nhập cùng tài khoản trên điện thoại, kiểm tra 1/13 bài, 1/16 câu và màu giao diện. Đổi cài đặt ở điện thoại rồi tải lại máy tính. Đổi sang tài khoản mới và kiểm tra không lẫn dữ liệu. Ghi kết quả thật vào [checklist 18 mục](./MANUAL_TEST_UAT_CHECKLIST.md).
- [Runbook vận hành](./DEPLOYMENT_OPERATIONS_HOSTING.md) có lệnh backup, kiểm tra 7 bảng, điều kiện quay lại đúng deploy ID và xử lý DB khi cần phục hồi. [Biên bản GĐ 7](./STAGE_7_STAGING_SIGN_OFF.md) và [phạm vi GĐ 8](./STAGE_8_PRODUCTION_PROMPT.md) ghi các cổng nghiệm thu riêng.

## 8. Đối chiếu 13 tiêu chí hoàn thành

Bảng dùng trạng thái của **toàn tiêu chí**. Mục cần bằng chứng môi trường thật vẫn ghi chưa đạt dù đã qua thử nghiệm local.

| # | Tiêu chí | Trạng thái | Căn cứ |
|---|---|---|---|
| 1 | Giao diện và route MathHelp1 | **Đạt** | Giữ 6 trang, 13 route bài và 3 công cụ. [Playwright](./evidence/2026-12-22-tests.txt) đã mở các route và kiểm tra 4 viewport. |
| 2 | Đăng nhập trên thiết bị khác | **Chưa đạt** | Hai context độc lập, gồm mô phỏng cảm ứng 390×844, đã đồng bộ. Cần hai thiết bị vật lý. |
| 3 | Phân quyền do server quyết định | **Đạt** | [Smoke](./evidence/2026-12-22-smoke.json) có 401/403. [Test CLI](../backend/tests/test_production_readiness.py) từ chối admin chưa xác minh, ghi audit sau xác minh. |
| 4 | Đủ 13 bài, 29 câu | **Đạt** | [Preflight](./evidence/2026-12-22-checks.txt) 4/13/29/29, nạp lại không tăng bản ghi. |
| 5 | Chấm và lưu trên server | **Đạt** | `qc-9`, `q9-2` lưu đúng, chống gửi trùng, kiểm tra rollback khi DB lỗi. |
| 6 | Không lẫn tài khoản | **Đạt** | `test_user_a_and_user_b_strict_data_isolation` và E2E đổi tài khoản. |
| 7 | Đồng bộ cài đặt, phân biệt đọc với điểm | **Đạt** | Hai context thấy cùng tiến độ. Nhập local hai lần không cộng điểm chính thức. |
| 8 | Ba công cụ toán | **Đạt** | [Test toán và E2E](./evidence/2026-12-22-tests.txt) cùng ba POST HTTP 200. |
| 9 | API lấy đề không lộ đáp án | **Đạt** | Kiểm tra 29 câu, chặn hai tệp dữ liệu JS và seed bằng 404 khi phục vụ qua FastAPI. |
| 10 | Migration, seed, test và CI | **Chưa đạt** | Local đạt, có YAML nhưng thiếu lượt CI xanh và Docker build. |
| 11 | Restart bản triển khai không mất dữ liệu | **Chưa đạt** | [Đã restart DB và Uvicorn local](./evidence/2026-12-22-drill.txt), chưa có restart trên Render. |
| 12 | Backup và thử restore | **Đạt local** | Hai lần PostgreSQL thật khớp 7/7 trên cụm tách biệt. Phần diễn tập bắt buộc với nguồn Production vẫn **BLOCKED**. |
| 13 | Tuyên bố có bằng chứng | **Đạt** | [Bốn tệp bằng chứng](./evidence/) có UTC, kết quả và giới hạn môi trường. |

**Tổng hợp** có 10/13 tiêu chí đã có bằng chứng trong phạm vi local, 3 tiêu chí chưa khép lại là 2, 10 và 11. Kết quả này không phải biên bản phát hành Production.
