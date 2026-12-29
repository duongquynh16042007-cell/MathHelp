-- Ảnh đại diện do người học tải lên (JPEG 256×256, trình duyệt đã cắt vuông và thu nhỏ trước khi gửi).
-- Để ảnh ở bảng riêng vì users được đọc ở mọi yêu cầu; avatar_photo_at vừa cho biết có ảnh, vừa là số phiên bản của ảnh.
ALTER TABLE users ADD COLUMN avatar_photo_at TIMESTAMPTZ;
CREATE TABLE user_avatars (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  image   BYTEA NOT NULL CHECK (octet_length(image) BETWEEN 4 AND 204800)
);
