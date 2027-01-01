'use strict';
// Bản tĩnh: phục vụ tệp thuần, không có máy chủ tài khoản. Kèm trường hợp mở thẳng tệp bằng file://.
const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { launch } = require('./browser.cjs');
const root = path.join(__dirname, '../..');
const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.jpg': 'image/jpeg' };

test('Bản tĩnh dùng thử được cả hai môn, lưu trong trình duyệt và cảnh báo khi bộ nhớ đầy', async t => {
  const browser = await launch();
  t.after(() => browser.close());
  const server = http.createServer((req, res) => {
    const name = path.normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^[\\/]+/, '');
    const type = types[path.extname(name)];
    if (!type || name.includes('..') || !fs.existsSync(path.join(root, name))) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': type + '; charset=utf-8' });
    res.end(fs.readFileSync(path.join(root, name)));
  });
  await new Promise(ok => server.listen(0, '127.0.0.1', ok));
  t.after(() => { server.closeAllConnections(); server.close(); });
  for (const base of ['http://127.0.0.1:' + server.address().port, pathToFileURL(root).href]) {
    const page = await (await browser.context()).page();
    await page.goto(base + '/login.html');
    await page.click('[data-quick-demo=student]');
    await page.until(() => /index\.html$/.test(location.pathname) && document.querySelector('#study-choice').open);
    await page.click('[data-study=xstk]');
    await page.until(() => location.hash === '#/xstk/lesson/1' && document.querySelector('#lesson-lab')?.childElementCount > 0);
    await page.click('[data-set-status=completed]');
    await page.until(() => document.querySelector('#side-progress-mini').textContent === '1/14');
    assert.deepEqual(await page.eval(() => ['side-role-name', 'side-role-kind'].map(id => document.getElementById(id).textContent)), ['Minh Anh — K65 CNTT', 'Sinh viên']);
    await page.goto(base + '/settings.html');
    assert.equal(await page.eval(() => MathHelpStorage.getLessonStatus(1, 'xstk')), 'completed');
    assert.equal(await page.eval(() => typeof window.MathHelpSession), 'undefined');
    await page.goto(base + '/app.html#/lesson/2');
    await page.until(() => /Bài 2/.test(document.querySelector('#app-content').textContent) && !document.querySelector('#app-content').hasAttribute('aria-busy'));
    await page.eval(() => { Storage.prototype.setItem = () => { throw new DOMException('đầy', 'QuotaExceededError'); }; });
    await page.click('[data-set-status=completed]');
    await page.visible('#session-error');
    assert.deepEqual(page.errors, []);
  }
});
