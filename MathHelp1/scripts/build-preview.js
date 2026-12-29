'use strict';
// Tạo index.html ở thư mục gốc: bản xem trước một tệp, không cần máy chủ, dùng cho link Raw.Githack và HTML Preview.
// Giao diện lấy nguyên từ public/. Không có máy chủ nên chỉ xem được trang chính; vào học thì bị đưa tới trang đăng nhập.
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const OUTPUT = path.join(ROOT, 'index.html');
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8').replaceAll('\r\n', '\n');

/** Thay đúng số chỗ mong đợi; mã gốc đổi mà quên sửa ở đây thì báo lỗi ngay. */
function swap(text, from, to, times = 1) {
  const parts = text.split(from);
  if (parts.length !== times + 1) throw new Error(`Cần ${times} chỗ, thấy ${parts.length - 1}: ${from}`);
  return parts.join(to);
}

const GO = 'window.MathHelpPreviewGo(';
const EDITS = {
  'js/app.js': (s) => swap(s, 'window.location.replace(Store.exitUrl());', GO + 'Store.exitUrl());'),
  'js/auth.js': (s) => swap(s, 'window.location.href = user.isGuest ? Store.GUEST_URL : Store.getNextUrl();',
    GO + 'user.isGuest ? Store.GUEST_URL : Store.getNextUrl());'),
  'js/landing.js': (s) => swap(s, "window.location.href = 'app.html#/overview';", GO + "'app.html#/overview');"),
  'js/ui-fx.js': (s) => swap(swap(swap(s,
    "toast(res.error, 'error', { label: 'Đăng nhập', onClick: goLogin });", "toast(res.error, 'info');"),
    'global.location.href = Store.loginUrl();', GO + 'Store.loginUrl());'),
    "global.location.href = 'login.html';", GO + "'login.html');")
};

function buildPreview() {
  const pages = {};
  const files = {};
  for (const name of fs.readdirSync(path.join(ROOT, 'public')).filter((f) => f.endsWith('.html')).sort()) {
    pages[name] = read('public/' + name);
    for (const [, file] of pages[name].matchAll(/(?:src|href)="((?:js|css)\/[^"]+)"/g)) {
      if (files[file]) continue;
      files[file] = file === 'js/api.js' ? read('preview/api-preview.js') : (EDITS[file] || String)(read('public/' + file));
    }
  }
  for (const [file, text] of Object.entries(files)) {
    if (/<\/(script|style)/i.test(text)) throw new Error(file + ' chứa thẻ đóng, không nhúng được.');
  }
  // Viết "<" thành \u003c để dữ liệu nhúng không bị trình duyệt hiểu là thẻ HTML.
  const data = JSON.stringify({ pages, files }).replaceAll('<', '\\u003c');
  return swap(read('preview/shell.html'), '/*DATA*/', data);
}

module.exports = { buildPreview, OUTPUT };

if (require.main === module) {
  fs.writeFileSync(OUTPUT, buildPreview());
  console.log('Đã tạo bản xem trước: ' + OUTPUT);
}
