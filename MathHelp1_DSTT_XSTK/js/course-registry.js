/* ==========================================================================
   MathHelp — Danh mục môn học và đường dẫn dùng chung cho mọi trang.
   Tệp này nhẹ, không chứa học liệu. Kiểm thử đối chiếu số bài và số câu ở đây
   với dữ liệu thật trong js/data-*.js và js/xstk-*.js.
   ========================================================================== */
(function (global) {
  'use strict';

  const range = n => Array.from({ length: n }, (_, i) => i + 1);
  const pad = n => String(n).padStart(2, '0');

  const COURSES = {
    dstt: {
      id: 'dstt',
      name: 'Đại số tuyến tính',
      prefix: '',
      lessonIds: range(13),
      coreIds: [9, 10, 11, 13],
      practiceIds: range(13),
      quizIds: range(13).flatMap(id => range(6).map(n => 'q' + id + '-' + n)),
      chapters: [
        { id: 'ch1', num: '01', label: 'Chương 1', title: 'Chương 1. Ma trận & Định thức', ids: [1, 2, 3] },
        { id: 'ch2', num: '02', label: 'Chương 2', title: 'Chương 2. Không gian véc tơ', ids: [4, 5, 6] },
        { id: 'ch3', num: '03', label: 'Chương 3', title: 'Chương 3. Trị riêng & Phép chiếu', ids: [7, 8, 9] },
        { id: 'ch4', num: '04', label: 'Chương 4', title: 'Chương 4. Đối xứng, SVD & A⁺', ids: [10, 11, 12, 13] }
      ],
      openFolders: ['ch3', 'ch4', 'tools'],
      tools: [
        { id: 'projection', tab: 'Phép chiếu', label: 'Phép chiếu & Bình phương TT', title: 'Phép chiếu & Bình phương tối thiểu', sub: 'Bài 9 · Hệ chuẩn tắc, cột trụ D & khớp parabol', lessonId: 9 },
        { id: 'svd', tab: 'SVD', label: 'SVD & Giả nghịch đảo A⁺', title: 'SVD & Giả nghịch đảo Moore–Penrose A⁺', sub: 'Bài 11 & 13 · 4 không gian cơ bản & 4 tiên đề', lessonId: 13 },
        { id: 'symmetric', tab: 'Đối xứng', label: 'Đối xứng, Cholesky & Chuẩn', title: 'Đối xứng, Cholesky & 5 Chuẩn ma trận', sub: 'Bài 10 · Xác định dương, LLᵀ & chuẩn phổ', lessonId: 10 }
      ],
      searchHint: 'Tìm bài giảng, phép chiếu, SVD, Cholesky, giả nghịch đảo...',
      searchSamples: '“phép chiếu”, “SVD”, “Cholesky”, “giả nghịch đảo”',
      scripts: ['js/data-lessons.js', 'js/data-quizzes.js']
    },
    xstk: {
      id: 'xstk',
      name: 'Xác suất thống kê',
      prefix: '/xstk',
      lessonIds: range(14),
      coreIds: [2, 7, 9, 11, 13],
      practiceIds: range(14),
      quizIds: range(14).flatMap(id => range(6).map(n => 'xstk-q' + pad(id) + '-' + pad(n))),
      chapters: [
        { id: 'xs1', num: '01', label: 'Chương 1', title: 'Chương 1. Xác suất của biến cố', ids: [1, 2] },
        { id: 'xs2', num: '02', label: 'Chương 2', title: 'Chương 2. Biến ngẫu nhiên', ids: [3, 4, 5, 6, 7] },
        { id: 'xs3', num: '03', label: 'Chương 3', title: 'Chương 3. Mẫu & Ước lượng', ids: [8, 9, 10] },
        { id: 'xs4', num: '04', label: 'Chương 4', title: 'Chương 4. Kiểm định & Hồi quy', ids: [11, 12, 13, 14] }
      ],
      openFolders: ['xs1', 'tools'],
      tools: [
        { id: 'bayes', tab: 'Bayes', label: 'Cây xác suất & Bayes', title: 'Cây xác suất và Bayes', sub: 'Bài 2 · Xác suất đầy đủ, đổi chiều điều kiện', lessonId: 2,
          presets: ['loi_san_pham', 'ty_le_nen_cao', 'chuyen_bay', 'mau_so_khong'] },
        { id: 'distributions', tab: 'Phân phối', label: 'Khám phá phân phối', title: 'Khám phá phân phối', sub: 'Bài 7 · Nhị thức, Poisson, chuẩn, mô phỏng', lessonId: 7,
          presets: ['benh_nhan', 'dong_xu', 'poisson_2', 'bong_den', 'chuan_tac'] },
        { id: 'descriptive', tab: 'Dữ liệu', label: 'Phân tích dữ liệu', title: 'Phân tích dữ liệu', sub: 'Bài 8, 13, 14 · Trung bình, tứ phân vị, hồi quy', lessonId: 8,
          presets: ['ca_ngu', 'trung_ga', 'day_mau', 'luong_mua'] },
        { id: 'inference', tab: 'Suy luận', label: 'Ước lượng & Kiểm định', title: 'Ước lượng và kiểm định', sub: 'Bài 9–12 · Khoảng tin cậy, z/t, p-value, miền bác bỏ', lessonId: 9,
          presets: ['ham_luong_kem', 'mau_nho', 'hbo', 'day_cau', 'may_hut_bui', 'thuoc_moi', 'mai_mon', 'cu_tri'] }
      ],
      searchHint: 'Tìm Bayes, kỳ vọng, khoảng tin cậy, hồi quy...',
      searchSamples: '“Bayes”, “kỳ vọng”, “khoảng tin cậy”, “hồi quy”',
      scripts: ['js/xstk-lessons.js', 'js/xstk-quizzes.js']
    }
  };
  const ids = Object.keys(COURSES);
  const get = id => (Object.hasOwn(COURSES, id) ? COURSES[id] : COURSES.dstt);

  function href(courseId, path) {
    return '#' + get(courseId).prefix + path;
  }

  // Đọc một đích học. valid = false khi mã bài, công cụ hoặc tham số không có trong môn.
  function validExam(course,{chapter,amount,minutes}) {
    const selected=course.chapters.find(ch=>ch.id===chapter);
    const max=chapter==='' ? course.quizIds.length : (selected?.ids.length || 0)*6;
    return Number.isInteger(amount) && amount>=3 && amount<=max && Number.isInteger(minutes) && minutes>=1 && minutes<=180;
  }

  function parse(hash) {
    const raw = String(hash || '');
    const [pathPart, query = '', extra] = raw.slice(1).split('?');
    const parts = pathPart.split('/');
    const course = parts[1] === 'xstk' ? COURSES.xstk : COURSES.dstt;
    if (course.prefix) parts.splice(1, 1);
    const result = { courseId: course.id, page: 'home', valid: false };
    if (!raw.startsWith('#/') || parts[0] !== '' || extra !== undefined) return result;
    const [, page, value, more] = parts;
    const only = (key, pattern) => {
      if (!query) return raw.includes('?') ? false : null;
      const found = query.match(new RegExp('^' + key + '=(' + pattern + ')$'));
      return found ? found[1] : false;
    };
    if (more !== undefined) return result;
    if ((['home','roadmap','exam'].includes(page)) && value === undefined && !raw.includes('?')) {
      return { ...result, page, valid: true };
    }
    if (page==='exam' && value===undefined) {
      const match=query.match(/^chapter=([a-z0-9]*)&count=(\d{1,2})&minutes=(\d{1,3})$/);
      if (!match) return result;
      const preset={chapter:match[1],amount:Number(match[2]),minutes:Number(match[3])};
      return {...result,page,preset,valid:validExam(course,preset)};
    }
    if (page === 'lesson' && /^[1-9]\d?$/.test(value || '') && !raw.includes('?')) {
      const lessonId = Number(value);
      return { ...result, page, lessonId, valid: course.lessonIds.includes(lessonId) };
    }
    if (page === 'practice' && value === undefined) {
      const lesson = only('lesson', '[1-9]\\d?');
      if (lesson === null) return { ...result, page, valid: true };
      if (lesson) return { ...result, page, lessonId: Number(lesson), valid: course.practiceIds.includes(Number(lesson)) };
      const chapter = only('chapter', '[a-z0-9]+');
      return { ...result, page, chapter: chapter || undefined, valid: Boolean(chapter) && course.chapters.some(ch => ch.id === chapter) };
    }
    if (page === 'tools') {
      const tool = course.tools.find(item => item.id === value);
      const preset = only('preset', '[a-z0-9_]+');
      const known = preset === null || (preset && (!tool?.presets || tool.presets.includes(preset)));
      return { ...result, page, tool: value, preset: preset || null, valid: Boolean(tool && known) };
    }
    return result;
  }

  // MathHelpAI và hướng dẫn theo môn đang xem, kể cả khi chỉ thử mô phỏng.
  function currentId() {
    if (/^#\//.test(global.location?.hash || '')) return parse(global.location.hash).courseId;
    const previewId = global.document?.body?.dataset?.courseId;
    if (ids.includes(previewId)) return previewId;
    return get(global.MathHelpStorage?.getState().lastCourseId).id;
  }

  // Học liệu chỉ được đọc lúc cần, vì trang Cài đặt nạp chúng sau khi mở trợ lý.
  function data(courseId) {
    return courseId === 'xstk'
      ? { lessons: global.XSTK_LESSONS || [], quizzes: global.XSTK_QUIZZES || [] }
      : { lessons: global.MATHHELP_LESSONS || [], quizzes: global.MATHHELP_QUIZZES || [] };
  }

  function normalizeVN(str) {
    return String(str || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
  }

  // Số thập phân dùng dấu chấm hoặc phẩy, phân số a/b, và phần trăm khi có ký hiệu %.
  function parseNumber(raw) {
    const text = String(raw).trim().replace(/−/g, '-').replace(/\s+/g, '');
    if (!text) return { ok: false, reason: 'empty' };
    const match = text.match(/^([+-]?(?:\d+(?:[.,]\d*)?|[.,]\d+))(?:\/([+-]?(?:\d+(?:[.,]\d*)?|[.,]\d+)))?(%?)$/);
    if (!match) return { ok: false, reason: 'nan' };
    const [top, bottom = 1] = [match[1], match[2]].filter(Boolean).map(part => Number(part.replace(',', '.')));
    if (bottom === 0) return { ok: false, reason: 'zero' };
    const value = top / bottom / (match[3] ? 100 : 1);
    if (Math.abs(value) > 1e9) return { ok: false, reason: 'range' };
    return { ok: true, value };
  }

  global.MathHelpCourses = { ids, get, href, parse, validExam, currentId, data, normalizeVN, parseNumber, isKnown: id => ids.includes(id) };
})(typeof window === 'undefined' ? globalThis : window);
