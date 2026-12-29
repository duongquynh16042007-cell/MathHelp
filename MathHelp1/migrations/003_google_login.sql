-- Đăng nhập bằng Google: tài khoản tạo qua Google không có mật khẩu.
-- google_sub là mã định danh cố định Google cấp cho mỗi người (email có thể đổi, mã này thì không).
ALTER TABLE users ALTER COLUMN password_hash DROP NOT NULL;
ALTER TABLE users ADD COLUMN google_sub TEXT CONSTRAINT users_google_sub_key UNIQUE;
ALTER TABLE users ADD CONSTRAINT users_login_method_check CHECK (num_nonnulls(password_hash, google_sub) >= 1);
