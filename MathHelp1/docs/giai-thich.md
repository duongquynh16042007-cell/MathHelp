# Giải thích dự án theo từng giai đoạn

Mỗi giai đoạn trả lời ba câu: **đã làm gì, vì sao, dữ liệu đi thế nào.**

## Bức tranh chung

Bản gốc lưu mọi thứ trong `localStorage`: đổi máy là mất, ai cũng sửa được điểm trong DevTools, và đáp án nằm sẵn trong tệp JS.
Bản này chuyển phần cần tin cậy sang máy chủ.

```mermaid
flowchart LR
  A["6 trang HTML<br/>auth.js, app.js, settings.js..."] --> B["storage.js<br/>cache trong bộ nhớ"]
  B --> C["api.js<br/>fetch + CSRF"]
  C -- "HTTP + cookie" --> D["Express<br/>middleware → routes"]
  D --> E["services<br/>nghiệp vụ, SQL"]
  E --> F[(PostgreSQL)]
```

Ba phần có ba trách nhiệm: trình duyệt **hiển thị**, máy chủ **quyết định**, PostgreSQL **ghi nhớ và ràng buộc**.

## Giai đoạn 1: tách `public/` và dựng máy chủ

**Làm gì.** Chuyển 6 trang, `css/`, `js/`, `assets/` vào `public/`. `server/app.js` chỉ phục vụ thư mục này.

**Vì sao.** Nếu mở cả thư mục gốc, ai cũng tải được `.env` và tệp đáp án. Đặt ngoài `public/` thì không có đường dẫn nào trỏ tới.

**Thứ tự xử lý một yêu cầu API** (đọc `server/app.js` từ trên xuống):
Helmet (header bảo mật) → phiên → CSRF → đọc JSON → route → service → DB. Lỗi ở đâu cũng rơi về `error-handler.js`, nên mọi lỗi có cùng dạng JSON.

## Giai đoạn 2: cơ sở dữ liệu

```mermaid
erDiagram
  users ||--|| user_settings : "có"
  users ||--|| learning_state : "bài gần nhất"
  users ||--o{ lesson_progress : "học"
  users ||--o{ quiz_attempts : "nộp"
  users |o--o{ feedback : "gửi (khách: NULL)"
  lessons ||--o{ lesson_progress : ""
  lessons ||--o{ learning_state : ""
  lessons ||--o{ quizzes : "có"
  quizzes ||--o{ quiz_attempts : "được làm"

  users {
    uuid id PK
    text email UK
    text username UK
    text password_hash
    text full_name
    text role "chỉ student"
    text view_mode "student | instructor"
    text avatar
    text goal
    smallint_array focus_chapters
    timestamptz created_at
  }
  user_settings {
    uuid user_id PK, FK
    text theme
    text accent
    float rotation_speed
    text other_columns "7 cột còn lại"
  }
  learning_state {
    uuid user_id PK, FK
    smallint last_lesson_id FK
  }
  lessons {
    smallint id PK "1-13"
    text code
    text title
    boolean is_core
  }
  lesson_progress {
    uuid user_id PK, FK
    smallint lesson_id PK, FK
    text status
    timestamptz completed_at
  }
  quizzes {
    text id PK "q9-1..."
    smallint lesson_id FK
    text type
    smallint position
  }
  quiz_attempts {
    bigint id PK
    uuid user_id FK
    text quiz_id FK
    uuid submission_id "UNIQUE cùng user_id"
    text answer_option_id
    float answer_value
    boolean is_correct
    timestamptz submitted_at
  }
  feedback {
    bigint id PK
    uuid user_id FK
    text name
    text topic
    text message
  }
  sessions {
    varchar sid PK
    json sess "chứa userId, csrfToken"
    timestamptz expire
  }
```

**Vài quyết định đáng nói:**

- **Khóa chính kép** `(user_id, lesson_id)` ở `lesson_progress`: mỗi người chỉ có một dòng cho mỗi bài, DB tự bảo đảm.
- **Không lưu số câu đúng.** `quiz_attempts` lưu từng lần nộp, số lần làm và "đã từng đúng" được tính bằng `count(*)` và `bool_or(is_correct)`. Lưu thêm một cột tổng thì có ngày hai nơi lệch nhau.
- **Migration** là tệp SQL đánh số. Bảng `schema_migrations` nhớ tệp nào đã chạy, nên chạy lại an toàn. Muốn đổi bảng thì thêm `002_...sql`, không sửa tệp cũ.
- **Seed** dùng `ON CONFLICT ... DO UPDATE` trên bảng danh mục, không đụng bảng của học viên.
- **Đáp án không nằm trong DB** mà ở `server/data/quiz-bank.js`, để sửa câu hỏi thì xem được lịch sử bằng Git.

## Giai đoạn 3: tài khoản và phiên

**Dữ liệu khi đăng ký:** form → `auth.js` → `storage.registerAccount` → `POST /auth/register` → Zod kiểm tra → Argon2id băm mật khẩu → một transaction ghi `users`, `user_settings`, `learning_state` → đổi ID phiên → trả hồ sơ đã lọc.

| Khái niệm | Giải thích ngắn | Ở đâu |
|---|---|---|
| Băm Argon2id | Biến mật khẩu thành chuỗi không đảo ngược được, cố ý chậm và tốn RAM để khó dò | `services/users.js` |
| Phiên | Trình duyệt chỉ giữ một mã ngẫu nhiên trong cookie; "mã này là ai" nằm trong bảng `sessions` | `session.js` |
| HttpOnly | JavaScript không đọc được cookie, nên lỗi XSS khó lấy phiên | `session.js` |
| Đổi ID phiên khi đăng nhập | Mã mà kẻ xấu cài sẵn trước đó trở thành vô dụng | `routes/auth.js` |
| CSRF token | Trang lạ khiến trình duyệt gửi cookie được, nhưng không biết token | `middleware/csrf.js` |
| Thông báo chung khi sai | Không cho biết email nào đã đăng ký qua trang đăng nhập | `services/users.js` |

**Hai người đăng ký cùng email cùng lúc?** Nếu chỉ `SELECT` kiểm tra rồi `INSERT`, cả hai có thể cùng thấy "chưa có". Ở đây `UNIQUE` của PostgreSQL quyết định, người thua nhận 409.

**Vì sao chọn "Giảng viên" không có quyền gì?** Giá trị do trình duyệt gửi thì ai cũng sửa được. `view_mode` chỉ đổi cách hiển thị. `role` luôn là `student` và không API nào sửa được.

## Giai đoạn 4: tiến độ

- **Mở bài** dùng `INSERT ... ON CONFLICT DO NOTHING`: chưa có dòng thì thêm `in_progress`, có rồi thì giữ nguyên. Nhờ vậy xem lại bài đã xong không bị hạ.
- **Bấm nút trạng thái** dùng `ON CONFLICT DO UPDATE`: người học chủ động đổi thì luôn theo.
- **Phần trăm** là `Math.round(completed / 13 * 100)`, nên 1 bài là 8%.
- Mọi API tiến độ trả về **toàn bộ** tiến độ mới, nên sidebar, tổng quan và cài đặt cùng lấy một nguồn.

## Giai đoạn 5: đường đi của cú nhấp "Kiểm tra đáp án"

Ví dụ câu `q9-2`, người học nhập `6,0`.

```mermaid
sequenceDiagram
  actor U as Người học
  participant A as app.js
  participant S as storage.js / api.js
  participant R as Express
  participant Q as services/quizzes.js
  participant D as PostgreSQL
  U->>A: Nhập 6,0 rồi bấm Kiểm tra đáp án
  A->>A: Kiểm tra là số, khóa nút, sinh submissionId
  A->>S: submitQuizAnswer("q9-2", id, {value: "6,0"})
  S->>R: POST /quizzes/q9-2/attempts + cookie + X-CSRF-Token
  R->>R: Kiểm tra phiên, CSRF, định dạng (Zod)
  R->>Q: userId lấy từ PHIÊN, không từ body
  Q->>Q: "6,0" → 6, so |6 − đáp án| ≤ 0.001
  Q->>D: INSERT quiz_attempts ON CONFLICT DO NOTHING
  Q->>D: SELECT tổng hợp tiến độ
  D-->>Q: attempts, đã từng đúng, trạng thái bài
  Q-->>S: correct, solutionHTML, result, progress
  S->>S: Cập nhật cache, phát mathhelp:statechange
  S-->>A: ok: true
  A->>U: "Chính xác!", số lần làm, sidebar cập nhật
```

**Bốn câu hỏi thường gặp:**

1. *Sửa JavaScript để tự báo đúng được không?* Trình duyệt chỉ gửi câu trả lời. Gửi kèm `correct: true` bị từ chối 400.
2. *Nhấp đúp thì sao?* Nút bị khóa ngay. Nếu vẫn lọt, `UNIQUE (user_id, submission_id)` chặn ở DB.
3. *Mạng đứt sau khi máy chủ đã lưu?* Bấm lại cùng đáp án sẽ dùng lại `submissionId` cũ, máy chủ nhận ra và không tính thêm lần.
4. *Trộn phương án có chấm sai không?* Không. Máy chủ chấm theo ID phương án, không theo vị trí A, B, C, D.

## Giai đoạn 6: nối giao diện

**Vấn đề.** Mã cũ gọi `Store.getSettings()` và nhận kết quả ngay. Gọi mạng thì phải chờ.

**Cách giải quyết** trong `public/js/storage.js`:

- Khi mở trang, tải phiên, cài đặt, tiến độ vào bộ nhớ. `Store.ready` báo khi xong.
- Hàm **đọc** vẫn đồng bộ, đọc từ bộ nhớ, nên phần lớn mã vẽ giao diện không phải sửa.
- Hàm **ghi** trả `Promise` có `ok`. Chỉ khi `ok: true` mới đổi cache và báo thành công.
- Đổi xong thì phát sự kiện `mathhelp:statechange`, nơi nào quan tâm tự vẽ lại.

**Ba bẫy đã tránh:**

- *Vòng lặp vô hạn:* vẽ bài → ghi "đã mở" → sự kiện → vẽ bài... Lệnh ghi được chuyển sang bộ định tuyến, còn sự kiện chỉ cập nhật nhãn.
- *Phản hồi cũ đè giá trị mới:* các lệnh ghi xếp hàng lần lượt. Kéo thanh trượt được gộp, chờ 350 ms yên rồi gửi một lần.
- *Đổi tài khoản ở tab khác:* tab cũ được báo để tải lại. Nếu lỡ ghi, token của phiên cũ bị từ chối nên không ghi nhầm người.

## Giai đoạn 7: sao lưu

Nhập tệp gồm hai bước: `preview` kiểm tra và đếm, `apply` mới ghi. Khi ghi, tất cả nằm trong một **transaction**: hỏng một dòng thì `ROLLBACK` hết.
Tệp chứa câu trả lời, không chứa điểm, và máy chủ chấm lại. Tệp demo cũ chỉ có "đúng 1 lần" mà không có câu trả lời, nên phần đó bị bỏ và có thông báo.

## Giai đoạn 8: kiểm thử

| Loại | Trả lời câu hỏi | Lệnh |
|---|---|---|
| Đơn vị | Hàm chấm có đúng không? Đáp án số được tính lại từ đề, không chép từ ngân hàng | `npm test` |
| API | Máy chủ cùng DB thật có giữ đúng quy tắc không? | `npm test` |
| Trình duyệt | Người dùng bấm thật thì có chạy không? | `npm run test:e2e` |

`tests/helpers/test-db.js` từ chối chạy nếu tên DB không kết thúc bằng `_test`, vì test xóa sạch DB.
