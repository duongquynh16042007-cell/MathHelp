'use strict';
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

/** Mã nhận diện phần mã máy chủ đang có trên đĩa: sửa bất kỳ tệp nào trong server/ hay migrations/ thì mã đổi. */
function codeVersion() {
  const hash = crypto.createHash('sha256');
  for (const name of ['server', 'migrations']) {
    const dir = path.join(__dirname, '..', name);
    const files = fs.readdirSync(dir, { recursive: true }).filter((file) => /\.(js|sql)$/.test(file)).sort();
    for (const file of files) hash.update(file).update('\0').update(fs.readFileSync(path.join(dir, file))).update('\0');
  }
  return hash.digest('hex').slice(0, 12);
}

module.exports = { codeVersion };
