-- MathHelp1: lược đồ ban đầu. Mọi mốc thời gian dùng TIMESTAMPTZ (PostgreSQL lưu theo UTC).

-- ===== Tài khoản =====
CREATE TABLE users (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  -- email và username luôn được chuẩn hóa về chữ thường ở server; CHECK là lớp chặn thứ hai.
  email          TEXT NOT NULL CONSTRAINT users_email_key UNIQUE
                 CHECK (email = lower(email) AND char_length(email) BETWEEN 3 AND 254),
  username       TEXT NOT NULL CONSTRAINT users_username_key UNIQUE
                 CHECK (username ~ '^[a-z0-9][a-z0-9._-]{2,39}$'),
  password_hash  TEXT NOT NULL,
  full_name      TEXT NOT NULL CHECK (char_length(full_name) BETWEEN 2 AND 80),
  -- Quyền hệ thống. Bản này chỉ có student; không API nào cho phép sửa cột này.
  role           TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('student')),
  -- Tùy chọn HIỂN THỊ (xem trước góc nhìn giảng viên), không cấp quyền gì.
  view_mode      TEXT NOT NULL DEFAULT 'student' CHECK (view_mode IN ('student', 'instructor')),
  avatar         TEXT NOT NULL DEFAULT 'cyan-prism'
                 CHECK (avatar IN ('coral-stack','cyan-prism','ink-matrix','emerald-vec','amber-sigma','violet-lambda')),
  goal           TEXT NOT NULL DEFAULT 'Nắm vững trọng tâm Bài 9, 10, 11, 13'
                 CHECK (char_length(goal) <= 200),
  -- Tên cũ là "chapters" nhưng giá trị thật là ID BÀI trọng tâm.
  focus_chapters SMALLINT[] NOT NULL DEFAULT '{9,10,11,13}'
                 CHECK (cardinality(focus_chapters) BETWEEN 1 AND 4
                        AND focus_chapters <@ ARRAY[9,10,11,13]::SMALLINT[]),
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Bảng phiên theo đúng cấu trúc thư viện connect-pg-simple yêu cầu.
-- userId nằm trong cột sess (JSON) nên bảng này không có khóa ngoại tới users.
CREATE TABLE sessions (
  sid    VARCHAR PRIMARY KEY,
  sess   JSON NOT NULL,
  expire TIMESTAMPTZ NOT NULL
);
CREATE INDEX sessions_expire_idx ON sessions (expire);

CREATE TABLE user_settings (
  user_id          UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  theme            TEXT NOT NULL DEFAULT 'light' CHECK (theme IN ('light','dark','system')),
  accent           TEXT NOT NULL DEFAULT 'coral'
                   CHECK (accent IN ('coral','blue','cyan','violet','emerald')),
  animations       BOOLEAN NOT NULL DEFAULT TRUE,
  motion3d         BOOLEAN NOT NULL DEFAULT TRUE,
  tilt_hover       BOOLEAN NOT NULL DEFAULT TRUE,
  particles        BOOLEAN NOT NULL DEFAULT TRUE,
  rotation_speed   DOUBLE PRECISION NOT NULL DEFAULT 1.0 CHECK (rotation_speed BETWEEN 0.2 AND 2.4),
  font_scale       TEXT NOT NULL DEFAULT 'md' CHECK (font_scale IN ('sm','md','lg')),
  reading_width    TEXT NOT NULL DEFAULT 'standard'
                   CHECK (reading_width IN ('compact','standard','wide')),
  show_slide_notes BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ===== Học tập =====
CREATE TABLE lessons (
  id      SMALLINT PRIMARY KEY CHECK (id BETWEEN 1 AND 13),
  code    TEXT NOT NULL UNIQUE,
  title   TEXT NOT NULL,
  is_core BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE lesson_progress (
  user_id      UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  lesson_id    SMALLINT NOT NULL REFERENCES lessons(id),
  status       TEXT NOT NULL CHECK (status IN ('not_started','in_progress','completed')),
  completed_at TIMESTAMPTZ,
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, lesson_id),
  CHECK ((status = 'completed') = (completed_at IS NOT NULL))
);

CREATE TABLE learning_state (
  user_id        UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  last_lesson_id SMALLINT NOT NULL DEFAULT 9 REFERENCES lessons(id),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ===== Luyện tập =====
-- Bảng này chỉ là danh mục để ràng buộc khóa ngoại.
-- Đáp án và lời giải nằm ở server/data/quiz-bank.js, không bao giờ ở thư mục public.
CREATE TABLE quizzes (
  id        TEXT PRIMARY KEY,
  lesson_id SMALLINT NOT NULL REFERENCES lessons(id),
  type      TEXT NOT NULL CHECK (type IN ('mcq','numeric')),
  title     TEXT NOT NULL,
  position  SMALLINT NOT NULL
);
CREATE INDEX quizzes_lesson_idx ON quizzes (lesson_id);

CREATE TABLE quiz_attempts (
  id               BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id          UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  quiz_id          TEXT NOT NULL REFERENCES quizzes(id),
  -- Mã do trình duyệt sinh cho mỗi lần bấm nộp. UNIQUE giúp gửi lại không tạo thêm lần làm.
  submission_id    UUID NOT NULL,
  answer_option_id TEXT,
  answer_value     DOUBLE PRECISION,
  is_correct       BOOLEAN NOT NULL,
  submitted_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT quiz_attempts_submission_key UNIQUE (user_id, submission_id),
  -- Mỗi lần nộp có đúng một kiểu câu trả lời.
  CHECK (num_nonnulls(answer_option_id, answer_value) = 1)
);
CREATE INDEX quiz_attempts_user_quiz_idx ON quiz_attempts (user_id, quiz_id);

-- ===== Góp ý =====
CREATE TABLE feedback (
  id         BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id    UUID REFERENCES users(id) ON DELETE SET NULL,  -- NULL = khách gửi
  name       TEXT NOT NULL CHECK (char_length(name) BETWEEN 1 AND 80),
  topic      TEXT NOT NULL CHECK (char_length(topic) BETWEEN 1 AND 80),
  message    TEXT NOT NULL CHECK (char_length(message) BETWEEN 6 AND 2000),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX feedback_user_created_idx ON feedback (user_id, created_at DESC);
