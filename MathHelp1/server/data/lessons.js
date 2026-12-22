'use strict';
// Nội dung 13 bài vẫn là tệp tĩnh public/js/data-lessons.js (nguồn chuẩn duy nhất).
// Hàm này chạy tệp đó với một "window" giả để lấy danh mục đưa vào bảng lessons.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const MathRender = require('../../public/js/math-render.js');

function readLessonCatalog() {
  const file = path.join(__dirname, '../../public/js/data-lessons.js');
  const sandbox = { window: { MathRender } };
  vm.runInNewContext(fs.readFileSync(file, 'utf8'), sandbox, { filename: file });
  return Array.from(sandbox.window.MATHHELP_LESSONS, ({ id, code, title, isCore }) => ({ id, code, title, isCore }));
}
module.exports = { readLessonCatalog };
