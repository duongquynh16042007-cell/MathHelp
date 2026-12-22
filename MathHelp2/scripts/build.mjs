// Tạo index.html độc lập từ src/ và content/. Thêm --check để chỉ kiểm tra tệp hiện có đã mới nhất chưa.
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { ROOT } from '../server/config.mjs';
import { buildStandalone } from '../src/bundle.mjs';

const file = path.join(ROOT, 'index.html');
const html = buildStandalone();
if (process.argv.includes('--check')) {
  if (readFileSync(file, 'utf8').replace(/\r\n/g, '\n') !== html) {
    console.error('index.html chưa khớp với src/ và content/. Hãy chạy "npm run build".');
    process.exit(1);
  }
  console.log('index.html đã khớp với mã nguồn.');
} else {
  writeFileSync(file, html);
  console.log(`Đã tạo index.html (${Math.round(Buffer.byteLength(html) / 1024)} KB).`);
}
