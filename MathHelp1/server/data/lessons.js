'use strict';
// Nội dung bài học là các tệp tĩnh public/js/data-lessons*.js (nguồn chuẩn duy nhất).
// Hàm này chạy các tệp đó với một "window" giả để lấy danh mục đưa vào bảng lessons.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const MathRender = require('../../public/js/math-render.js');

// Cùng thứ tự với thẻ <script> trong app.html.
const FILES = ['lesson-kit.js', 'data-lessons.js', 'data-lessons-xstk.js', 'data-lessons-gt1.js', 'data-lessons-gt2.js', 'data-course.js'];

function runLessonFiles() {
  const sandbox = { window: { MathRender } };
  vm.createContext(sandbox);
  for (const name of FILES) {
    const file = path.join(__dirname, '../../public/js', name);
    vm.runInContext(fs.readFileSync(file, 'utf8'), sandbox, { filename: file });
  }
  return sandbox.window;
}

function readLessonCatalog() {
  return Array.from(runLessonFiles().MATHHELP_LESSONS, ({ id, code, title, isCore }) => ({ id, code, title, isCore }));
}
module.exports = { FILES, runLessonFiles, readLessonCatalog };
