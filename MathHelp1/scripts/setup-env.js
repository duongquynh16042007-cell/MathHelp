'use strict';
// Tạo .env từ .env.example với mật khẩu DB và SESSION_SECRET ngẫu nhiên. Không ghi đè .env đã có.
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const target = path.join(root, '.env');

function setupEnv() {
  if (fs.existsSync(target)) {
    console.log('.env đã tồn tại, giữ nguyên.');
    return;
  }
  const dbPassword = crypto.randomBytes(18).toString('hex');
  const content = fs.readFileSync(path.join(root, '.env.example'), 'utf8')
    .replaceAll('doi-mat-khau-nay', dbPassword)
    .replace(/^SESSION_SECRET=.*$/m, 'SESSION_SECRET=' + crypto.randomBytes(48).toString('hex'));
  fs.writeFileSync(target, content, { mode: 0o600, flag: 'wx' });
  console.log('Đã tạo .env với mật khẩu và khóa ngẫu nhiên.');
}

module.exports = { setupEnv };
if (require.main === module) setupEnv();
