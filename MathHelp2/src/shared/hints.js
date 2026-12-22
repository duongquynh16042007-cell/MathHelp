// Gợi ý biên soạn sẵn của gia sư: hoạt động không cần khóa API, cả trên máy chủ lẫn ngoại tuyến.

const STEP_QUESTIONS = [
  'Bạn đoán điều gì sẽ xảy ra, và vì sao? Hãy ghi lại một câu trước khi xem mô hình.',
  'Khi kéo thanh trượt, đại lượng nào thay đổi và đại lượng nào giữ nguyên?',
  'Bạn có thể nói lại ý chính bằng một câu của riêng mình, không dùng ký hiệu không?',
  'Công thức này cần điều kiện gì về cỡ hoặc hạng của ma trận trước khi áp dụng?',
  'Đề bài cho dữ kiện nào và hỏi đại lượng nào? Hãy viết hai điều đó ra trước.',
  'Giả định nào của mô hình có thể không đúng trong tình huống bạn quan tâm?'
];

export const HINT_LABELS = {
  light: 'Mức 1 — Gợi ý nhẹ',
  next: 'Mức 2 — Gợi ý tiếp',
  full: 'Mức 3 — Giải thích từng bước & Câu kiểm tra'
};

/** Ghép gợi ý theo chương, bước, bài tập và mức. Không tiết lộ đáp án. */
export function builtinHint({ chapter, step, level, questionText }) {
  const parts = [];
  if (questionText) parts.push('Bài đang xét: ' + questionText);
  if (level === 'light') parts.push(STEP_QUESTIONS[step] || STEP_QUESTIONS[0]);
  parts.push(chapter.tutor[level]);
  return parts.join('\n\n');
}
