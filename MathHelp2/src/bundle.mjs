// Ghép mã giao diện và học liệu. Cùng một nguồn tạo ra bản HTML độc lập và bản chạy với máy chủ.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SRC = path.dirname(fileURLToPath(import.meta.url));
const read = (...p) => readFileSync(path.join(SRC, ...p), 'utf8').replace(/\r\n/g, '\n');
const json = (f) => JSON.parse(read('..', 'content', f));

const COMMON = ['10-math.js', '20-sims.js', '25-dialog.js', '30-views.js', '40-practice.js', '45-results.js', '50-guide.js', '60-modals.js'];
const SERVER_ONLY = ['70-sync.js', '80-account.js', '85-admin.js'];
const LOCAL_ONLY = ['70-local.js'];

/** Bọc mô-đun dùng chung (ESM) thành hàm để chạy trong thẻ script thường. */
function wrapShared(file, name) {
  const code = read('shared', file);
  const names = [...code.matchAll(/^export (?:function|const|class) (\w+)/gm)].map((m) => m[1]);
  return `const ${name} = (function () {\n${code.replace(/^export /gm, '')}\nreturn { ${names.join(', ')} };\n})();\n`;
}
/** JSON an toàn khi đặt trong thẻ script. */
export const scriptJson = (value, space) => JSON.stringify(value, null, space)
  .replace(/<\/(script)/gi, '<\\/$1').replace(/<!--/g, '\\u003c!--').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');

function bundle(mode) {
  const standalone = mode === 'standalone';
  const content = { chapters: json('chapters.json'), ...json('extras.json') };
  if (standalone) content.questions = json('questions.json');
  return [
    '(function () {', "'use strict';",
    `const MODE = '${mode}';`,
    `const CONTENT = ${scriptJson(content, standalone ? 1 : 0)};`,
    wrapShared('matrix.js', 'Matrix'), wrapShared('results.js', 'Results'), wrapShared('hints.js', 'Hints'),
    read('client', '00-state.js'),
    ...COMMON.map((f) => read('client', f)),
    ...(standalone ? LOCAL_ONLY : SERVER_ONLY).map((f) => read('client', f)),
    read('client', '90-boot.js'),
    '})();', ''
  ].join('\n');
}
const fill = (template, values) => template.replace(/\{\{(\w+)\}\}/g, (_, k) => values[k]);

export function buildStandalone() {
  return fill(read('client', 'template.html'), {
    EDITION: ' (1 tệp HTML độc lập)',
    STORAGE_NOTE: 'Tiến độ học chỉ lưu cục bộ trên trình duyệt bằng <span class="mono">localStorage</span> — không thu thập dữ liệu cá nhân, không kết nối máy chủ.',
    STYLE: `<style>\n${read('client', 'styles.css')}</style>`,
    SCRIPT: `<script>\n${bundle('standalone')}</script>`
  });
}
export function buildServerAssets() {
  return { js: bundle('server'), css: read('client', 'styles.css') };
}
/** questions: danh sách câu hỏi đã bỏ đáp án. */
export function buildServerPage(questions, tag) {
  return fill(read('client', 'template.html'), {
    EDITION: '',
    STORAGE_NOTE: 'Chưa đăng nhập: tiến độ chỉ lưu trên trình duyệt này. Đã đăng nhập: tiến độ và kết quả lưu trên máy chủ MathHelp.',
    STYLE: `<link rel="stylesheet" href="/assets/app.css?v=${tag}">`,
    SCRIPT: `<script type="application/json" id="mh-questions">${scriptJson(questions)}</script>\n<script src="/assets/app.js?v=${tag}" defer></script>`
  });
}
