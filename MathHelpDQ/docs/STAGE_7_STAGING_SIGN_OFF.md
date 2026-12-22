# Biên bản Giai đoạn 7 của MathHelp1

**Ngày 22/12/2026 · 7A đạt trên máy local với PostgreSQL 16.16 · 7B công khai BLOCKED.** Theo phạm vi đã duyệt, không commit, push hoặc triển khai. Đọc [báo cáo tiến độ](./BAO_CAO_TIEN_DO_VA_VIEC_LAM_CUOI.md) để xem đủ 13 tiêu chí.

## 1. Bằng chứng kỹ thuật local

| Hạng mục | Kết quả ngày 22/12/2026 UTC |
|---|---|
| Migration và seed | Revision `20261222_0001`, 14 bảng nghiệp vụ, bốn chương, 13 bài, 29 câu và 29 đáp án. Lần seed thứ hai không thêm bản ghi. Kiểm tra FK, UNIQUE và CHECK trên PostgreSQL trong schema riêng. |
| PostgreSQL, API và trình duyệt | [45 test đạt](./evidence/2026-12-22-tests.txt), 0 bỏ qua, 1 cảnh báo tương thích TestClient. Playwright thử 15 tình huống và 4 kích thước màn hình. |
| Smoke đầy đủ | [13/13](./evidence/2026-12-22-smoke.json) trên HTTP local, gồm chặn tệp nhạy cảm, 401/403, lưu Bài 9, chấm bài và xóa tài khoản. |
| Staging mô phỏng | HTTPS `127.0.0.1`, HSTS, `noindex, nofollow` và `Disallow: /`. Lúc 07:11:27 đạt 10/10 trước restart. Sau khi bật lại PostgreSQL và Uvicorn, 07:11:39 đạt 10/10 và xác nhận dọn dữ liệu thử. |
| Restore PostgreSQL | Lúc 07:11:29, [7/7 bảng](./evidence/2026-12-22-drill.txt) khớp giữa `mh_staging_local` và `mh_staging_local_restore_verify` trên cụm thứ hai, gồm 1 user, 1 tiến độ, 2 lần nộp. Đích đã có bảng và URL khác trỏ về nguồn bị từ chối. |
| Vận hành | Tắt nguồn PostgreSQL tạo 503 lúc 07:11:34. Hai log `db_readiness_failed` và `http_5xx` có ID `72c340f782a4440b91760ff2e3b80a02`. Bật lại DB và Uvicorn trả 200 lúc 07:11:38. |
| Cấu hình | [Render, Compose và workflow](./evidence/2026-12-22-checks.txt) đã kiểm tra tĩnh. Không có Docker trên máy, chưa chạy image hay Compose. |

Chạy lại bằng `python scripts/verify_local_pg.py` trong môi trường Python của `backend` có PostgreSQL tools và OpenSSL trên PATH. Xem [hướng dẫn vận hành](./DEPLOYMENT_OPERATIONS_HOSTING.md) để biết các điều kiện và lệnh chi tiết.

## 2. Phần chờ trên Cloud

| Điều kiện đóng 7B | Trạng thái | Bằng chứng còn thiếu |
|---|---|---|
| CI đúng SHA trên `MathHelp1` | BLOCKED | URL run, kết quả PostgreSQL và Docker build. |
| Web, DB, SMTP thử nghiệm riêng | BLOCKED | URL HTTPS, deploy ID, preflight và thư đến hộp thư kiểm soát được. Render Starter có phí. |
| Smoke và restart Render | BLOCKED | Báo cáo trước và sau cùng tài khoản, log restart, xác nhận xóa. |
| Restore từ Staging cloud | BLOCKED | Bảy số đếm trên DB nguồn và đích, UTC, chính sách dọn bản thử và biên bản vận hành. |

## 3. Điều kiện chuyển Giai đoạn 8

Đã thử cấu hình Production trên loopback. Chỉ xem xét [triển khai thật](./STAGE_8_PRODUCTION_PROMPT.md) sau khi có đủ bằng chứng 7B và phê duyệt từng bước. Chưa có tên miền, tài khoản admin thật, backup hay dịch vụ Production được tạo trong đợt này.
