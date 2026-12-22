# MathHelp — Nền tảng học Đại số tuyến tính Full-Stack

Ứng dụng học **Đại số tuyến tính** gồm **4 chương, 13 bài học** (trọng tâm Bài 9, 10, 11, 13), **29 câu hỏi chấm trên máy chủ** (13 câu tự kiểm tra nhanh trong bài + 16 câu luyện tập riêng), **3 công cụ tính toán tương tác kèm kiểm chứng NumPy/SciPy/SymPy**, và hệ thống tài khoản/tiến độ/cài đặt/góp ý đồng bộ đa thiết bị.

## Mở trang web trực tuyến (bấm vào xem ngay, không cần tải về)

### 1. Bản xem thử giao diện tĩnh trực tuyến (chạy ngay trên trình duyệt)
- **Trang giới thiệu (`index.html`):** https://raw.githack.com/duongquynh16042007-cell/MathHelp/MathHelp1/index.html
- **Không gian học tập 13 bài + 3 công cụ 3D + luyện tập (`app.html`):** https://raw.githack.com/duongquynh16042007-cell/MathHelp/MathHelp1/app.html
- **Link dự phòng (HTMLPreview):** https://htmlpreview.github.io/?https://github.com/duongquynh16042007-cell/MathHelp/blob/MathHelp1/index.html

> *Lưu ý:* Các link trên mở trực tiếp bản giao diện tĩnh từ nhánh `MathHelp1` (chạy hoàn toàn trên trình duyệt bằng `localStorage`, không cần cài đặt).

### 2. Bản Full-Stack (`MathHelpDQ` — Backend FastAPI + PostgreSQL thật)
- **Trạng thái deploy công khai:** Chưa cấp phát URL máy chủ backend công khai *(Raw.Githack và GitHub Pages chỉ phục vụ file tĩnh, **không chạy được backend FastAPI/PostgreSQL**)*.
- **Cách có link bấm vào chạy đủ Full-Stack (đăng nhập thật, chấm bài máy chủ, đồng bộ DB):** Triển khai lên **Render** bằng [render.yaml](render.yaml) (Staging) hoặc [render.production.yaml](render.production.yaml) (Production), sau đó điền URL thật (dạng `https://mathhelp-staging.onrender.com`) ngay tại mục này.

## Kiến trúc hệ thống (Modular Monolith — Same Origin)

```text
Frontend (HTML/CSS/Vanilla JS, giữ nguyên các route MathHelp1)
   └── /api/v1 (FastAPI + Pydantic v2 + Argon2id + HttpOnly Session Cookie + CSRF)
         ├── Services (Auth, Profile/Settings, Content, Grading, Progress, Feedback, Migration, Admin)
         ├── Math Verification Engine (NumPy + SciPy + SymPy, giới hạn kích thước & timeout worker)
         └── SQLAlchemy 2.x + Alembic Migrations ──> PostgreSQL 16
```

### Giữ nguyên toàn bộ trang & hash routes của `MathHelp1`
- `/` hoặc `/index.html`: Trang giới thiệu, mô hình 3D trực quan, lộ trình 13 bài và biểu mẫu góp ý (`POST /api/v1/feedback`).
- `/app.html#/overview`: Tổng quan tiến độ đọc (tự đánh dấu) & điểm bài tập (chấm máy chủ).
- `/app.html#/lesson/{1..13}`: Đọc bài từng bước (3D đẳng cự) / toàn bài + câu kiểm tra nhanh cuối bài (`qc-1..qc-13`).
- `/app.html#/practice`: Ngân hàng 16 câu luyện tập trắc nghiệm & nhập số/phân số (`q9-1..q13-4`) — không lộ đáp án ở API lấy đề.
- `/app.html#/tools/projection`, `/app.html#/tools/svd`, `/app.html#/tools/symmetric`: 3 công cụ tính tức thì trên client + nút kiểm chứng độc lập trên máy chủ.
- `/login.html`, `/register.html`, `/create-account.html`, `/settings.html`: Đăng nhập, quên/đặt lại mật khẩu, hai luồng đăng ký chung 1 nghiệp vụ backend, quản lý hồ sơ, đổi mật khẩu, cài đặt đồng bộ, nhập dữ liệu local cũ có kiểm soát và xuất/xóa dữ liệu cá nhân.

## Chạy nhanh bằng Docker Compose (PostgreSQL 16 + Mailpit + App)

```bash
cp .env.example .env
docker compose up --build
```
- Ứng dụng: `http://localhost:8000`
- Hộp thư sandbox local (Mailpit): `http://localhost:8025`
- Health probes: `/api/v1/health/live` và `/api/v1/health/ready`

## Chạy local trên Windows PowerShell (Python 3.13)

```powershell
cd backend
py -3.13 -m venv .venv
.\.venv\Scripts\pip.exe install -r requirements-dev.txt
$env:DATABASE_URL="postgresql+psycopg://mathhelp:YOUR_LOCAL_PW@localhost:5432/mathhelp"
$env:SECRET_KEY="CHANGE_ME_AT_LEAST_32_CHARS_LOCAL_DEV"
.\.venv\Scripts\alembic.exe upgrade head
.\.venv\Scripts\python.exe -m app.cli seed
.\.venv\Scripts\uvicorn.exe app.main:app --host 127.0.0.1 --port 8000 --reload
```

## Chạy Kiểm thử tự động và diễn tập PostgreSQL (Giai đoạn 6–8)

```powershell
# Khởi chạy nhanh máy chủ local (Windows, không bị chặn ExecutionPolicy):
.\backend\.venv\Scripts\python.exe run_local.py

# Kiểm thử tự động toàn phần:
cd backend
.\.venv\Scripts\ruff.exe check app content tests scripts
.\.venv\Scripts\pytest.exe -m "not e2e"
.\.venv\Scripts\pytest.exe tests/e2e/test_playwright_e2e.py
$env:PYTHONPATH = (Get-Location).Path
.\.venv\Scripts\python.exe tests/perf_benchmark.py

# Hai cụm PostgreSQL mới, HTTPS và hộp thư SMTP local. Cần PostgreSQL tools và OpenSSL trên PATH.
.\.venv\Scripts\python.exe scripts/verify_local_pg.py

# Preflight & Smoke Test (chạy được cho cả local lẫn URL Staging HTTPS):
.\.venv\Scripts\python.exe -m app.cli preflight
.\.venv\Scripts\python.exe scripts/smoke_test_staging.py --base-url http://127.0.0.1:8000 --mode full
```

- Khi có PostgreSQL test DB: đặt `$env:TEST_POSTGRES_URL="postgresql+psycopg://..."` để chạy luôn các test đánh dấu `@pytest.mark.postgres`.
- CI GitHub Actions (`.github/workflows/ci.yml`) chạy đầy đủ cả PostgreSQL 16 service, migration/seed/preflight, backup & restore biệt lập (`backup_restore_pg.sh`), `node --check js/*.js`, Ruff, Pytest, Playwright E2E và Docker build.
- Giả lập Staging cục bộ với Docker Compose (PostgreSQL 16 + Mailpit + `APP_ENV=staging`): `docker compose -f docker-compose.staging.yml up --build`.

## Kết quả kiểm tra local ngày 22/12/2026

[45 test đạt](docs/evidence/2026-12-22-tests.txt), không bỏ qua, một cảnh báo tương thích TestClient. [Smoke 13/13](docs/evidence/2026-12-22-smoke.json) và [hai lần phục hồi PostgreSQL 16.16](docs/evidence/2026-12-22-drill.txt) khớp 7/7 bảng. Dùng DB riêng có quyền tạo schema khi đặt `TEST_POSTGRES_URL`.

[Staging](render.yaml) và [Production](render.production.yaml) là hai mẫu Render riêng có phí, tắt tự deploy. Chưa chạy GitHub Actions, Docker, triển khai công khai, DNS hoặc UAT trên thiết bị thật. Xem [báo cáo và 13 tiêu chí](docs/BAO_CAO_TIEN_DO_VA_VIEC_LAM_CUOI.md).

## Tài liệu vận hành & kiểm thử
- [docs/BAO_CAO_TIEN_DO_VA_VIEC_LAM_CUOI.md](docs/BAO_CAO_TIEN_DO_VA_VIEC_LAM_CUOI.md): Báo cáo tiến độ tổng hợp 9 giai đoạn, bằng chứng kiểm thử và danh sách việc làm cuối để chốt đề tài.
- [docs/DEPLOYMENT_OPERATIONS_HOSTING.md](docs/DEPLOYMENT_OPERATIONS_HOSTING.md): Quyền riêng tư, hướng dẫn Windows/Linux, phân tích giá & giới hạn hosting/DB/email/domain, Staging vs Production, backup/restore và rollback.
- [docs/STAGE_7_STAGING_SIGN_OFF.md](docs/STAGE_7_STAGING_SIGN_OFF.md): Biên bản hoàn tất kỹ thuật Giai đoạn 7 (Staging, Smoke Test & Backup/Restore).
- [docs/STAGE_8_PRODUCTION_PROMPT.md](docs/STAGE_8_PRODUCTION_PROMPT.md): Master Prompt triển khai Giai đoạn 8 (Production & Custom Domain).
- [docs/MANUAL_TEST_UAT_CHECKLIST.md](docs/MANUAL_TEST_UAT_CHECKLIST.md): Checklist kiểm thử thủ công 18 mục và kịch bản UAT cho sinh viên.
