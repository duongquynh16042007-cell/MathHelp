/* ==========================================================================
   MathHelp — Bản đồ môn học: môn → chương → bài. Dùng chung cho trang chủ và trang học.
   ========================================================================== */
(function (global) {
  'use strict';

  const range = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => from + i);
  const chapter = (id, number, title, ids) => ({
    id, num: String(number).padStart(2, '0'), label: 'Chương ' + number, title: 'Chương ' + number + '. ' + title, ids
  });

  // Thứ tự ở đây là lộ trình học: sidebar, tổng quan, luyện tập và nút bài trước/bài tiếp đều đi theo.
  const SUBJECTS = [
    {
      id: 'gt1', name: 'Giải tích một biến',
      chapters: [
        chapter('g1a', 1, 'Giới hạn & Liên tục', [28, 29]),
        chapter('g1b', 2, 'Đạo hàm & Ứng dụng', [30, 31, 32]),
        chapter('g1c', 3, 'Tích phân & Ứng dụng', range(33, 38)),
        chapter('g1d', 4, 'Chuỗi', [39, 40])
      ]
    },
    {
      id: 'gt2', name: 'Giải tích nhiều biến',
      chapters: [
        chapter('g2a', 1, 'Véc tơ & Đạo hàm riêng', range(41, 44)),
        chapter('g2b', 2, 'Cực trị', [45, 46]),
        chapter('g2c', 3, 'Tích phân bội', range(47, 50)),
        chapter('g2d', 4, 'Giải tích véc tơ', range(51, 54))
      ]
    },
    {
      id: 'dstt', name: 'Đại số tuyến tính',
      chapters: [
        chapter('ch1', 1, 'Ma trận & Định thức', [1, 2, 3]),
        chapter('ch2', 2, 'Không gian véc tơ', [4, 5, 6]),
        chapter('ch3', 3, 'Trị riêng & Phép chiếu', [7, 8, 9]),
        chapter('ch4', 4, 'Đối xứng, SVD & A⁺', [10, 11, 12, 13])
      ]
    },
    {
      id: 'xstk', name: 'Xác suất thống kê',
      chapters: [
        chapter('xs1', 1, 'Xác suất', [14, 15]),
        chapter('xs2', 2, 'Biến ngẫu nhiên', range(16, 20)),
        chapter('xs3', 3, 'Mẫu & Ước lượng', [21, 22, 23]),
        chapter('xs4', 4, 'Kiểm định & Hồi quy', range(24, 27))
      ]
    }
  ];
  SUBJECTS.forEach((subject) => { subject.ids = subject.chapters.flatMap((ch) => ch.ids); });

  // Các tệp data-lessons*.js nạp theo số bài (id); xếp lại theo lộ trình. id giữ nguyên nên tiến độ đã lưu không đổi.
  const path = SUBJECTS.flatMap((subject) => subject.ids);
  (global.MATHHELP_LESSONS || []).sort((a, b) => path.indexOf(a.id) - path.indexOf(b.id));

  const subjectOf = (lessonId) => SUBJECTS.find((s) => s.ids.includes(Number(lessonId))) || SUBJECTS[0];
  const chapterOf = (lessonId) => {
    const chapters = subjectOf(lessonId).chapters;
    return chapters.find((ch) => ch.ids.includes(Number(lessonId))) || chapters[0];
  };

  global.MATHHELP_COURSE = { SUBJECTS, subjectOf, chapterOf };
})(window);
