'use strict';
// Các giá trị hợp lệ dùng chung. Phải khớp CHECK trong migrations và lựa chọn trên giao diện.
module.exports = {
  TOTAL_LESSONS: 54,
  CORE_LESSON_IDS: [9, 10, 11, 13],
  DEFAULT_LAST_LESSON_ID: 9,
  GUEST_LESSON_ID: 28, // bài duy nhất tài khoản khách được đọc: Giải tích một biến, Bài 1 (khớp storage.js và app.css)
  LESSON_STATUSES: ['not_started', 'in_progress', 'completed'],
  AVATARS: ['coral-stack', 'cyan-prism', 'ink-matrix', 'emerald-vec', 'amber-sigma', 'violet-lambda'],
  MAX_AVATAR_BYTES: 200 * 1024,
  VIEW_MODES: ['student', 'instructor'],
  THEMES: ['light', 'dark', 'system'],
  ACCENTS: ['coral', 'blue', 'cyan', 'violet', 'emerald'],
  FEEDBACK_TOPICS: [
    'Đối chiếu công thức / tài liệu',
    'Đề xuất thêm ví dụ / bài tập',
    'Phản hồi công cụ tính toán',
    'Góp ý giao diện & trải nghiệm'
  ],
  BACKUP_SCHEMA_VERSION: 2,
  MAX_BACKUP_ATTEMPTS: 4000
};
