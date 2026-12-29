# API MathHelp

Địa chỉ gốc: `/api/v1`. Dữ liệu vào và ra đều là JSON.

## Quy ước chung

- **Phiên:** cookie `mathhelp.sid` (HttpOnly, SameSite=Lax, thêm Secure khi chạy HTTPS).
- **CSRF:** mọi `POST`, `PUT`, `PATCH`, `DELETE` cần header `X-CSRF-Token`, lấy từ `GET /auth/session`. Token đổi sau khi đăng ký và đăng nhập.
- **Người dùng:** máy chủ lấy `userId` từ phiên. Không API nào nhận `userId`.
- **Trường lạ:** bị từ chối bằng lỗi 400.

Mọi lỗi có cùng dạng:

```json
{ "error": { "code": "INVALID_INPUT", "message": "Dữ liệu chưa hợp lệ.", "fields": { "email": "Email chưa đúng định dạng." } } }
```

| HTTP | code | Ý nghĩa |
|---|---|---|
| 400 | `INVALID_INPUT`, `INVALID_JSON`, `INVALID_BACKUP`, `UNSUPPORTED_BACKUP_VERSION`, `BAD_REQUEST` | Dữ liệu gửi lên sai |
| 401 | `UNAUTHENTICATED`, `INVALID_CREDENTIALS` | Chưa đăng nhập; sai tài khoản hoặc mật khẩu |
| 403 | `CSRF_INVALID` | Thiếu token hoặc token của phiên cũ |
| 403 | `GUEST_READ_ONLY` | Tài khoản khách gọi phần cần tài khoản riêng |
| 404 | `NOT_FOUND`, `LESSON_NOT_FOUND`, `QUIZ_NOT_FOUND` | Không tồn tại |
| 409 | `EMAIL_TAKEN`, `SUBMISSION_CONFLICT` | Trùng email; dùng lại mã nộp cho câu trả lời khác |
| 413 | `PAYLOAD_TOO_LARGE` | Quá 32 KB (nhập sao lưu: 1 MB) |
| 429 | `RATE_LIMITED` | Thử quá nhiều lần |
| 500 | `INTERNAL_ERROR` | Lỗi máy chủ, chi tiết chỉ ghi ở log |

## Hệ thống và phiên

| Đường dẫn | Cần đăng nhập | Ghi chú |
|---|---|---|
| `GET /health` | Không | 200 `{"status":"ok","database":"ok","version":"..."}` (`version` đổi khi mã máy chủ đổi), hoặc 503 khi mất DB |
| `GET /auth/session` | Không | Trả `user` (hoặc `null`) và `csrfToken` |
| `POST /auth/register` | Không | 201. Lỗi: 400, 409, 429 |
| `POST /auth/login` | Không | 200. Lỗi: 400, 401, 429 |
| `POST /auth/guest` | Không | Vào bằng tài khoản khách dùng chung, không cần thân yêu cầu. 200 như đăng nhập. Lỗi: 429, 503 `GUEST_OFF` |
| `GET /auth/google` | Không | Chuyển sang trang chọn tài khoản Google. Nhận `next`, `remember=1` |
| `GET /auth/google/callback` | Không | Google gọi về: tạo phiên rồi chuyển tới `next`; lỗi thì về `login.html?error=google_...` |
| `POST /auth/logout` | Không bắt buộc | 200 `{"ok":true}`, hủy phiên trong DB |

`POST /auth/register`. Bắt buộc: `fullName`, `email`, `password`. Các trường còn lại tùy chọn:

```json
{
  "fullName": "Lan Anh", "email": "lananh@example.edu.vn", "password": "matkhau123",
  "viewMode": "student", "avatar": "cyan-prism", "goal": "Đạt điểm A",
  "focusChapters": [9, 11], "preferredTheme": "dark", "preferredAccent": "violet"
}
```

```json
{
  "user": {
    "id": "0b6f...", "fullName": "Lan Anh", "email": "lananh@example.edu.vn", "username": "lananh",
    "role": "student", "isGuest": false, "viewMode": "student", "avatar": "cyan-prism", "goal": "Đạt điểm A",
    "focusChapters": [9, 11], "createdAt": "2026-12-22T10:00:00.000Z"
  },
  "csrfToken": "9300..."
}
```

`POST /auth/login`: `{"identifier":"lananh","password":"matkhau123","remember":true}`. `identifier` là email hoặc username.
`remember: true` giữ đăng nhập 30 ngày; `false` thì cookie mất khi đóng trình duyệt và phiên hết hạn sau 12 giờ không dùng.

### Tài khoản khách

`user.isGuest` là `true`. Khách chỉ gọi được `GET /me`, `GET /me/settings`, `GET /me/progress`, `GET /me/feedback` (luôn rỗng) và `POST /feedback` (lưu như người chưa đăng nhập).
Mọi đường dẫn `/me` khác và toàn bộ `/quizzes` trả 403 `GUEST_READ_ONLY`.

## Hồ sơ và cài đặt (cần đăng nhập)

| Đường dẫn | Body | Kết quả |
|---|---|---|
| `GET /me` | | `{"user":{...}}` |
| `PATCH /me` | Một hoặc nhiều: `fullName`, `viewMode`, `avatar`, `goal`, `focusChapters` | `{"user":{...}}` |
| `POST /me/password` | `currentPassword`, `newPassword` | `{"ok":true}`; các phiên khác bị đăng xuất. Lỗi: 400 `WRONG_PASSWORD`, 409 `NO_PASSWORD` (tài khoản Google), 429 |
| `PUT /me/avatar` | Ảnh JPEG, tối đa 200 KB | `{"user":{...}}` có `avatarUrl` |
| `GET /me/avatar` | | Ảnh của chính mình, hoặc 404 |
| `GET /me/settings` | | `{"settings":{...}}` |
| `PATCH /me/settings` | Một phần cài đặt | `{"settings":{...}}` |
| `DELETE /me/settings` | | Cài đặt mặc định |

```json
{
  "theme": "light", "accent": "coral", "animations": true, "motion3d": true, "tiltHover": true,
  "particles": true, "rotationSpeed": 1, "fontScale": "md", "readingWidth": "standard", "showSlideNotes": true
}
```

`rotationSpeed` nhận 0.2 đến 2.4. Thanh trượt trên giao diện dùng 0.4 đến 2.2.

## Tiến độ (cần đăng nhập)

| Đường dẫn | Body |
|---|---|
| `GET /me/progress` | |
| `PUT /me/progress/lessons/:id` | `{"action":"open"}` hoặc `{"action":"set_status","status":"completed"}` |
| `DELETE /me/progress` | Xóa trạng thái bài và mọi lần làm bài, không đụng cài đặt |

Cả ba trả cùng một dạng:

```json
{
  "lastLessonId": 9,
  "lessonStatus": { "9": "completed" },
  "quizResults": { "q9-2": { "correct": true, "attempts": 3 } },
  "summary": {
    "completed": 1, "inProgress": 0, "totalLessons": 54, "pct": 2,
    "coreCompleted": 1, "coreTotal": 4, "quizSolved": 1, "totalQuizzes": 16
  }
}
```

`quizResults[id].correct` nghĩa là *đã từng đúng*, không phải kết quả lần gần nhất.

## Luyện tập

| Đường dẫn | Cần đăng nhập | Kết quả |
|---|---|---|
| `GET /quizzes` | Có | 107 câu, không có đáp án, sai số, gợi ý, lời giải |
| `GET /quizzes/:id/hint` | Có | `{"hint":"..."}` |
| `POST /quizzes/:id/attempts` | Có | Chấm và lưu; khách nhận 401 |

Yêu cầu nộp bài có đúng một trong hai `optionId` (trắc nghiệm) hoặc `value` (số, nhận cả `"6,0"`):

```json
{ "submissionId": "3f1c9a52-6f0e-4f0e-9a43-0f5b1d2c7e11", "value": "6,0" }
```

```json
{
  "quizId": "q9-2", "correct": true, "solutionHTML": "Ta có e = b − p ...",
  "saved": true, "replayed": false,
  "result": { "correct": true, "attempts": 2 },
  "progress": { "lastLessonId": 9, "lessonStatus": {}, "quizResults": {}, "summary": {} }
}
```

- `correct` ở ngoài là lần này; `result.correct` là đã từng đúng.
- Gửi lại cùng `submissionId` và cùng đáp án: `replayed: true`, không tăng `attempts`.

## Góp ý

| Đường dẫn | Cần đăng nhập | Ghi chú |
|---|---|---|
| `POST /feedback` | Không | `{"name":"Lan","topic":"Phản hồi công cụ tính toán","message":"..."}`, trả 201 `{"item":{...}}` |
| `GET /me/feedback` | Có | `{"items":[...]}`, tối đa 15 mục mới nhất của chính mình |

`topic` phải là một trong bốn chủ đề trên biểu mẫu. `message` dài 6 đến 2000 ký tự.

## Sao lưu (cần đăng nhập)

`GET /me/export`:

```json
{
  "app": "MathHelp", "schemaVersion": 2, "exportedAt": "2026-12-22T10:00:00.000Z", "attemptsTruncated": false,
  "lastLessonId": 9, "lessonStatus": { "9": "completed" }, "settings": { "theme": "dark" },
  "quizAttempts": [ { "submissionId": "3f1c...", "quizId": "q9-2", "value": 6, "submittedAt": "2026-12-22T09:00:00.000Z" } ]
}
```

Tệp không chứa email, mật khẩu hay phiên. Xuất tối đa 4000 lần làm mới nhất; nếu bị cắt thì `attemptsTruncated` là `true`.

`POST /me/import`: `{"mode":"preview","data":{...tệp...}}` để xem trước, đổi `mode` thành `"apply"` để ghi.

```json
{
  "applied": false,
  "report": { "lessons": 2, "lastLessonId": 4, "settings": 10, "attemptsNew": 3, "attemptsDuplicate": 0, "skipped": [] }
}
```

- Bài và cài đặt có trong tệp sẽ ghi đè; bài không có trong tệp giữ nguyên.
- Lần làm bài được máy chủ chấm lại; lần đã có thì bỏ qua.
- Tệp demo cũ (không có `schemaVersion`) chỉ nhập được trạng thái bài và cài đặt. Phần bị bỏ nằm trong `skipped`.
