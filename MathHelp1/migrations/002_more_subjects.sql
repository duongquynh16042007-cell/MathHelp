-- Mở rộng danh mục từ 13 bài (Đại số tuyến tính) lên 54 bài, thêm Xác suất thống kê (14–27),
-- Giải tích một biến (28–40) và Giải tích nhiều biến (41–54).
-- Chỉ nới điều kiện của cột id, không đụng tới tài khoản, tiến độ hay kết quả đã lưu.
-- Tên và mã của các bài mới do "npm run db:seed" nạp.
ALTER TABLE lessons DROP CONSTRAINT lessons_id_check;
ALTER TABLE lessons ADD CONSTRAINT lessons_id_check CHECK (id BETWEEN 1 AND 54);
