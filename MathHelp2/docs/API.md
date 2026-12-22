# API MathHelp

Mọi đường dẫn trả JSON. Lỗi luôn có dạng `{"error": {"code": "...", "message": "thông báo tiếng Việt"}}`.

- **Phiên:** cookie HttpOnly do đăng ký/đăng nhập đặt.
- **Yêu cầu ghi** (POST, PUT, DELETE) phải có `Content-Type: application/json` và `Origin` được phép. Nội dung tối đa 64 KB.
- **`X-MathHelp-User`** (tùy chọn): mã tài khoản mà tab đang hiển thị. Khác với phiên hiện tại thì trả `ACCOUNT_CHANGED`.
- **`requestId`, `client`:** 16–64 ký tự `A-Z a-z 0-9 _ -`. Gửi lại cùng `requestId` nhận kết quả cũ, không ghi thêm.

Quyền: **Mở** (không cần đăng nhập), **HV** (đã đăng nhập), **QT** (quản trị học liệu).

## Tài khoản

| Phương thức, đường dẫn | Quyền | Vào | Ra | Lỗi riêng |
| --- | --- | --- | --- | --- |
| GET `/api/health` | Mở | | `status, schema, questions` | |
| GET `/api/me` | Mở | | `user` (hoặc null), `progress`, `tutor` | |
| POST `/api/register` | Mở | `username` (3–32), `password` (8–128) | 201, như `/api/me` | `USERNAME_TAKEN` |
| POST `/api/login` | Mở | `username, password` | như `/api/me` | `BAD_CREDENTIALS` |
| POST `/api/logout` | Mở | `{}` | `ok` | |
| POST `/api/logout-all` | HV | `{}` | `ok` | |
| POST `/api/password` | HV | `currentPassword, newPassword` | `ok`; thiết bị khác bị đăng xuất | `WRONG_PASSWORD`, `PASSWORD_CHANGED` |

## Tiến độ

`progress` = `{version, epoch, state: {currentChapter, currentStep, started, theme, reduceMotion, completed, legacySolved}}`.

| Phương thức, đường dẫn | Quyền | Vào | Ra | Lỗi riêng |
| --- | --- | --- | --- | --- |
| GET `/api/progress` | HV | | `progress` | |
| PUT `/api/progress` | HV | `ops` (1–60 thao tác) | `progress` và `conflicts: [{chapter, yours, server}]` | `PROGRESS_WAS_RESET`, `RESET_CONFLICT` (kèm `progress`) |
| POST `/api/guest-import` | HV | `action` (`preview`, `import`, `decline`), `completed`, `solved`, `position?` | Phần sẽ thêm; kèm `progress` nếu không phải `preview` | |

Mỗi thao tác có `type, base` (version đã biết), `epoch, client, age` (mili giây từ lúc thao tác), cộng với:

| `type` | Trường thêm |
| --- | --- |
| `position` | `chapter` (1–13), `step` (0–5) |
| `complete` | `chapter`, `value` (true/false) |
| `prefs` | `theme` (`light`, `dark`), `reduceMotion` |
| `reset` | `id` |

## Luyện tập

Máy chủ tự chấm theo `questionId`, `version`, `option` (mã phương án); mọi trường điểm do trình duyệt gửi đều bị bỏ qua.

| Phương thức, đường dẫn | Quyền | Vào | Ra | Lỗi riêng |
| --- | --- | --- | --- | --- |
| POST `/api/check` | Mở | `questionId, version, option` | `correct, exp`...; không lưu | |
| POST `/api/attempts` | HV | như trên và `requestId` | như trên và `at, repeated` | `REQUEST_ID_REUSED` |
| POST `/api/exams` | HV | `requestId, answers` (đủ 10 câu, `option: null` là trống) | `id, correct, blank, total, answers, repeated` | `REQUEST_ID_REUSED` |
| GET `/api/exams/:id` | HV | | Bài đã nộp của chính mình | |
| GET `/api/results` | HV | | Thống kê, câu cần ôn, gợi ý, lịch sử đề | |
| DELETE `/api/results` | HV | `confirm: "XOA_LICH_SU"` | `deletedExams, progress` | |

## Gia sư

| Phương thức, đường dẫn | Quyền | Vào | Ra | Lỗi riêng |
| --- | --- | --- | --- | --- |
| POST `/api/tutor` | Mở; cần HV khi `useAi` | `chapter, step, level, work?` (≤1000), `question?` (≤500), `questionId?, version?, useAi?` | `mode` (`builtin`, `ai`), `text, notice, check` | `LOGIN_REQUIRED` |

`level` nhận `light`, `next` hoặc `full`. AI lỗi, quá giờ hoặc hết lượt vẫn trả 200 với `mode: "builtin"` và lý do ở `notice`.

## Quản trị

`updatedAt` là giá trị nhận được khi đọc phiên bản, dùng để tránh ghi đè thay đổi của người khác.

| Phương thức, đường dẫn | Quyền | Vào | Lỗi riêng |
| --- | --- | --- | --- |
| GET `/api/admin/questions` | QT | | |
| GET `/api/admin/questions/:id` | QT | | |
| POST `/api/admin/questions/:id/drafts` | QT | `fromVersion` (trả 201) | `DRAFT_EXISTS` |
| PUT `/api/admin/questions/:id/versions/:v` | QT | `q, options` (2–6 chuỗi), `correct` (số thứ tự từ 0), `exp, src?, updatedAt` | `NOT_EDITABLE`, `VERSION_CHANGED` |
| POST `/api/admin/questions/:id/versions/:v/transition` | QT | `action` (`submit`, `approve`, `reject`, `publish`, `archive`), `updatedAt` | `BAD_TRANSITION`, `VERSION_CHANGED` |
| GET `/api/admin/audit` | QT | | |

## Mã lỗi chung

| HTTP | Mã |
| --- | --- |
| 400 | `INVALID_INPUT`, `INVALID_JSON` |
| 401 | `SESSION_EXPIRED`, `LOGIN_REQUIRED`, `BAD_CREDENTIALS` |
| 403 | `FORBIDDEN`, `BAD_ORIGIN`, `WRONG_PASSWORD` |
| 404 / 405 | `NOT_FOUND` / `METHOD_NOT_ALLOWED` |
| 409 | `ACCOUNT_CHANGED` và các mã xung đột ở trên |
| 413 / 415 | `TOO_LARGE` / `BAD_CONTENT_TYPE` |
| 421 | `BAD_HOST` |
| 429 | `TOO_MANY_REQUESTS` (kèm `retryAfter` giây) |
| 500 | `INTERNAL` |
