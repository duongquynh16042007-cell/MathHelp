'use strict';
// Đo tài nguyên mở trang: nạp hết học liệu hai môn ngay từ đầu so với nạp theo nhu cầu.
// Hai cách chạy trên cùng mã, cùng máy chủ, cùng Chrome, không bộ nhớ đệm, CPU chậm 4 lần, mạng 1,6 Mb/giây, trễ 150 ms.
// Chạy: node tests/ui/measure.cjs [số lượt]
const { launch, serve, wait } = require('./browser.cjs');
const rounds = Number(process.argv[2]) || 5;
const all = ['data-lessons', 'data-quizzes', 'xstk-lessons', 'xstk-quizzes', 'ai-practice', 'models-3d', 'math-engine', 'lesson-lab',
  'algebra-tools', 'xstk-engine', 'xstk-charts', 'xstk-lab', 'xstk-tools'].map(n => 'js/' + n + '.js');
const median = list => list.sort((a, b) => a - b)[Math.floor(list.length / 2)];

(async () => {
  const stops = [], browser = await launch(), { origin } = await serve({ after: fn => stops.push(fn) });
  const page = await (await browser.context()).page();
  await page.goto(origin + '/login.html?next=' + encodeURIComponent('#/home'));
  await page.click('[data-quick-demo=student]');
  await page.until(() => !!document.querySelector('.continue-banner'));
  await page.eval(() => MathHelpSession.flush());
  await page.call('Network.setCacheDisabled', { cacheDisabled: true });
  await page.call('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 200000, uploadThroughput: 200000 });
  await page.call('Emulation.setCPUThrottlingRate', { rate: 4 });
  const eager = p => page.call('Fetch.getResponseBody', { requestId: p.requestId }).then(({ body, base64Encoded }) => {
    const html = Buffer.from(body, base64Encoded ? 'base64' : 'utf8').toString().replace('<script src="js/app.js"></script>', all.map(src => '<script src="' + src + '"></script>').join('') +
      // Mọi thứ đã có sẵn, nên tắt phần nạp theo nhu cầu để không tải trùng.
      '<script>MathSubjects.route=async()=>{};MathSubjects.content=async id=>MathHelpCourses.get(id)</script><script src="js/app.js"></script>');
    return page.call('Fetch.fulfillRequest', { requestId: p.requestId, responseCode: 200, responseHeaders: p.responseHeaders.filter(h => !/content-length|content-encoding|security-policy/i.test(h.name)), body: Buffer.from(html).toString('base64') });
  }).catch(error => { console.error(error); process.exitCode = 1; });
  const rows = [];
  for (const route of ['#/home', '#/lesson/9', '#/practice', '#/xstk/home', '#/xstk/lesson/7']) {
    const got = { truoc: [], sau: [] };
    for (let i = 0; i < rounds; i++) for (const mode of i % 2 ? ['sau', 'truoc'] : ['truoc', 'sau']) {
      await page.intercept();
      await page.goto('about:blank');
      if (mode === 'truoc') {
        await page.intercept('*', eager);
        await page.call('Fetch.enable', { patterns: [{ urlPattern: '*/app.html*', requestStage: 'Response' }] });
      }
      page.requests.clear();
      await page.goto(origin + '/app.html' + route);
      await page.until(() => !!document.querySelector('#app-content h1') && !document.querySelector('#app-content').hasAttribute('aria-busy'));
      const ready = await page.eval(() => Math.max(...performance.getEntriesByType('resource').filter(e => /\.js/.test(e.name)).map(e => e.responseEnd)));
      await wait(300);
      const scripts = [...page.requests.values()].filter(r => /\.js(\?|$)/.test(r.url));
      await page.call('HeapProfiler.collectGarbage');
      const heap = (await page.call('Runtime.getHeapUsage')).usedSize;
      got[mode].push({ files: scripts.length, kb: scripts.reduce((s, r) => s + r.bytes, 0) / 1024, ready, heap: heap / 1048576 });
    }
    const pick = mode => Object.fromEntries(['files', 'kb', 'ready', 'heap'].map(k => [k, +median(got[mode].map(g => g[k])).toFixed(k === 'heap' ? 2 : 0)]));
    const a = pick('truoc'), b = pick('sau');
    rows.push({ route, 'tệp JS': a.files + ' → ' + b.files, 'KB JS': a.kb + ' → ' + b.kb, 'tải xong JS (ms)': a.ready + ' → ' + b.ready, 'bộ nhớ JS (MB)': a.heap + ' → ' + b.heap, 'giảm KB': Math.round(100 - 100 * b.kb / a.kb) + '%' });
  }
  console.table(rows);
  await browser.close();
  for (const stop of stops) await stop();
})();
