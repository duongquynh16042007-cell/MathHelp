'use strict';
// Toàn bộ quy tắc kiểm tra dữ liệu đầu vào. Không tin bất kỳ giá trị nào từ trình duyệt.
const { z } = require('zod');
const { AppError } = require('./errors');
const C = require('./constants');

/** Chuỗi đã cắt khoảng trắng, đếm theo ký tự thật (khớp char_length của PostgreSQL), cấm ký tự NUL. */
const text = (min, max, message) =>
  z.string({ error: message })
    .transform((s) => s.normalize('NFC').trim())
    .refine((s) => {
      const length = [...s].length;
      return length >= min && length <= max && !s.includes('\u0000');
    }, message);

const email = z.string({ error: 'Email chưa đúng định dạng.' })
  .transform((s) => s.trim().toLowerCase())
  .refine((s) => s.length <= 254 && /^[\x21-\x7e]+$/.test(s) && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s),
    'Email chưa đúng định dạng.');

const oneOf = (values, message) => z.enum(values, { error: message });
const lessonId = z.int({ error: 'ID bài học không hợp lệ.' }).min(1).max(C.TOTAL_LESSONS);
const fullName = text(2, 80, 'Họ và tên cần từ 2 đến 80 ký tự.');
const goal = text(0, 200, 'Mục tiêu tối đa 200 ký tự.');
const viewMode = oneOf(C.VIEW_MODES, 'Chế độ hiển thị không hợp lệ.');
const avatar = oneOf(C.AVATARS, 'Avatar không nằm trong danh sách có sẵn.');
const focusChapters = z.array(z.int(), { error: 'Bài ưu tiên không hợp lệ.' })
  .min(1, 'Hãy chọn ít nhất một bài ưu tiên.').max(4)
  .refine((ids) => new Set(ids).size === ids.length && ids.every((id) => C.CORE_LESSON_IDS.includes(id)),
    'Bài ưu tiên chỉ gồm 9, 10, 11, 13 và không trùng.');
const lessonStatus = oneOf(C.LESSON_STATUSES, 'Trạng thái bài học không hợp lệ.');

const newPassword = z.string({ error: 'Vui lòng nhập mật khẩu.' })
  .min(6, 'Mật khẩu cần tối thiểu 6 ký tự.').max(128, 'Mật khẩu tối đa 128 ký tự.');

const register = z.strictObject({
  fullName,
  email,
  password: newPassword,
  viewMode: viewMode.optional(),
  avatar: avatar.optional(),
  goal: goal.optional(),
  focusChapters: focusChapters.optional(),
  preferredTheme: oneOf(C.THEMES, 'Chủ đề không hợp lệ.').optional(),
  preferredAccent: oneOf(C.ACCENTS, 'Màu nhấn không hợp lệ.').optional()
});

const login = z.strictObject({
  identifier: z.string({ error: 'Vui lòng nhập email hoặc tên đăng nhập.' }).trim()
    .min(1, 'Vui lòng nhập email hoặc tên đăng nhập.').max(254, 'Tên đăng nhập quá dài.'),
  password: z.string({ error: 'Vui lòng nhập mật khẩu.' })
    .min(1, 'Vui lòng nhập mật khẩu.').max(128, 'Mật khẩu tối đa 128 ký tự.'),
  remember: z.boolean().default(false)
});

const passwordChange = z.strictObject({
  currentPassword: z.string({ error: 'Vui lòng nhập mật khẩu cũ.' })
    .min(1, 'Vui lòng nhập mật khẩu cũ.').max(128, 'Mật khẩu tối đa 128 ký tự.'),
  newPassword
}).refine((p) => p.currentPassword !== p.newPassword,
  { path: ['newPassword'], message: 'Mật khẩu mới phải khác mật khẩu cũ.' });

const notEmpty = (obj) => Object.keys(obj).length > 0;
const profilePatch = z.strictObject({ fullName, viewMode, avatar, goal, focusChapters }).partial()
  .refine(notEmpty, 'Không có thay đổi nào để lưu.');

const bool = z.boolean({ error: 'Giá trị phải là bật hoặc tắt.' });
const settingsPatch = z.strictObject({
  theme: oneOf(C.THEMES, 'Chủ đề không hợp lệ.'),
  accent: oneOf(C.ACCENTS, 'Màu nhấn không hợp lệ.'),
  animations: bool,
  motion3d: bool,
  tiltHover: bool,
  particles: bool,
  // Thanh trượt cho 0.4–2.2; server nhận 0.2–2.4 đúng như normalizeSettings của bản gốc.
  rotationSpeed: z.number({ error: 'Tốc độ xoay không hợp lệ.' }).min(0.2, 'Tối thiểu 0.2.').max(2.4, 'Tối đa 2.4.'),
  fontScale: oneOf(['sm', 'md', 'lg'], 'Cỡ chữ không hợp lệ.'),
  readingWidth: oneOf(['compact', 'standard', 'wide'], 'Độ rộng đọc không hợp lệ.'),
  showSlideNotes: bool
}).partial();
const settingsPatchRequest = settingsPatch.refine(notEmpty, 'Không có thay đổi nào để lưu.');

const lessonAction = z.discriminatedUnion('action', [
  z.strictObject({ action: z.literal('open') }),
  z.strictObject({ action: z.literal('set_status'), status: lessonStatus })
], { error: 'action phải là "open" hoặc "set_status".' });

const answerShape = {
  submissionId: z.uuid('submissionId phải là UUID.'),
  optionId: z.string().min(1).max(8).optional(),
  value: z.union([z.string().max(40), z.number()]).optional()
};
const attempt = z.strictObject(answerShape)
  .refine((a) => (a.optionId === undefined) !== (a.value === undefined), 'Cần đúng một trong hai: optionId hoặc value.');

const feedback = z.strictObject({
  name: text(1, 80, 'Vui lòng nhập tên hoặc biệt danh (tối đa 80 ký tự).'),
  topic: oneOf(C.FEEDBACK_TOPICS, 'Chủ đề góp ý không hợp lệ.'),
  message: text(6, 2000, 'Nội dung cần từ 6 đến 2000 ký tự.')
});

/* ----- Tệp sao lưu ----- */
const lessonStatusMap = z.record(
  z.string().regex(/^[1-9]\d?$/, 'ID bài học không hợp lệ.')
    .refine((id) => Number(id) <= C.TOTAL_LESSONS, 'ID bài học không hợp lệ.'), lessonStatus);

const backupV2 = z.strictObject({
  app: z.literal('MathHelp', { error: 'Đây không phải tệp sao lưu MathHelp.' }),
  schemaVersion: z.literal(C.BACKUP_SCHEMA_VERSION),
  exportedAt: z.string().max(40).optional(),
  attemptsTruncated: z.boolean().optional(),
  lastLessonId: lessonId.optional(),
  lessonStatus: lessonStatusMap.optional(),
  settings: settingsPatch.optional(),
  quizAttempts: z.array(z.strictObject({
    ...answerShape,
    quizId: z.string().max(20),
    submittedAt: z.iso.datetime({ offset: true, error: 'Thời gian nộp bài không hợp lệ.' })
  }).refine((a) => (a.optionId === undefined) !== (a.value === undefined), 'Câu trả lời không hợp lệ.'))
    .max(C.MAX_BACKUP_ATTEMPTS).optional()
});

// Bản demo cũ (không có schemaVersion): chỉ lấy ba trường này, các trường khác bị bỏ qua.
const backupLegacy = z.object({
  lastLessonId: lessonId.optional(),
  lessonStatus: lessonStatusMap.optional(),
  settings: z.object(settingsPatch.shape).partial().optional()
});

const importRequest = z.strictObject({
  mode: oneOf(['preview', 'apply'], 'mode phải là "preview" hoặc "apply".'),
  data: z.record(z.string(), z.unknown(), { error: 'Tệp sao lưu phải là một đối tượng JSON.' })
});

/** Kiểm tra dữ liệu; nếu sai thì ném lỗi 400 kèm thông báo theo từng trường. */
function parse(schema, data) {
  const result = schema.safeParse(data);
  if (result.success) return result.data;
  const fields = {};
  for (const issue of result.error.issues) {
    const key = issue.path.join('.') || (issue.keys ? issue.keys[0] : '_');
    if (!fields[key]) {
      fields[key] = issue.code === 'unrecognized_keys' ? 'Trường này không được phép.' : issue.message;
    }
  }
  throw new AppError(400, 'INVALID_INPUT', 'Dữ liệu chưa hợp lệ.', fields);
}

module.exports = {
  parse, register, login, passwordChange, profilePatch, settingsPatchRequest, lessonAction, lessonId, attempt,
  feedback, backupV2, backupLegacy, importRequest
};
