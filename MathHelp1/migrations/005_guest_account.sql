-- Tài khoản khách dùng chung cho người xem thử và giáo viên: chỉ đọc được một bài (GUEST_LESSON_ID trong server/constants.js).
-- Tài khoản do "npm run db:seed" tạo. Chỉ mục duy nhất dưới đây bảo đảm cả hệ thống có nhiều nhất một tài khoản khách.
ALTER TABLE users ADD COLUMN is_guest BOOLEAN NOT NULL DEFAULT FALSE;
CREATE UNIQUE INDEX users_single_guest_idx ON users (is_guest) WHERE is_guest;
