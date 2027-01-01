'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { launch, serve, wait } = require('./browser.cjs');

let browser;
test.before(async () => { browser = await launch(); });
test.after(() => browser.close());
const graph = page => page.eval(() => document.querySelector('#preview-dstt').hidden ? 'xstk' : 'dstt');

test('Khung bên phải chỉ có đồ thị, tự đổi sau 5 giây, nhận chuột, vuốt và bàn phím', async t => {
  const { origin } = await serve(t);
  const ctx = await browser.context(), page = await ctx.page();
  await page.viewport(1440, 900);
  await page.goto(origin + '/index.html');
  assert.equal(await page.eval(() => document.querySelector('#preview-dstt').innerText.trim()), '');
  assert.equal(await page.eval(() => document.querySelectorAll('main button[data-tools], .hero [data-course]').length), 0, 'không có hàng nút chọn môn');
  await page.until(() => document.querySelector('#graph-tip').classList.contains('show'));
  assert.ok(await page.eval(() => document.querySelector('#graph-tip').getBoundingClientRect().top >= document.querySelector('#trai-nghiem').getBoundingClientRect().bottom));

  const times = await page.eval(() => new Promise(resolve => {
    const at = [], panel = document.querySelector('#preview-dstt');
    new MutationObserver(() => { at.push(performance.now()); if (at.length === 3) resolve(at); }).observe(panel, { attributes: true, attributeFilter: ['hidden'] });
  }));
  for (const gap of [times[1] - times[0], times[2] - times[1]]) assert.ok(Math.abs(gap - 5000) < 400, 'chu kỳ đo được ' + gap);

  // Rê chuột vào thì dừng.
  const [x, y] = await page.center('#trai-nghiem');
  await page.mouse('mouseMoved', x, y);
  const before = await graph(page);
  await wait(5600);
  assert.equal(await graph(page), before);
  await page.click('#trai-nghiem');
  assert.notEqual(await graph(page), before);
  assert.equal(await page.eval(() => document.querySelector('#graph-tip').classList.contains('show')), false);
  await page.key('ArrowRight');
  assert.equal(await graph(page), 'dstt' === before ? 'dstt' : 'xstk');
  if (await graph(page) === 'xstk') await page.key('ArrowLeft');

  // Kéo điểm b không đổi đồ thị, vuốt ngang thì đổi.
  const spot = () => page.eval(() => { const r = document.querySelector('.vector-handle').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; });
  const from = await spot();
  await page.mouse('mousePressed', ...from);
  await page.mouse('mouseMoved', from[0] - 70, from[1] + 30, { buttons: 1 });
  await page.mouse('mouseReleased', from[0] - 70, from[1] + 30);
  const to = await spot();
  assert.ok(Math.abs(to[0] - from[0] + 70) < 8, 'điểm b đi theo tay');
  assert.equal(await graph(page), 'dstt');
  await page.mouse('mousePressed', x + 120, y + 90);
  await page.mouse('mouseMoved', x - 40, y + 92, { buttons: 1 });
  await page.mouse('mouseReleased', x - 40, y + 92);
  assert.equal(await graph(page), 'xstk');
  assert.equal(await page.eval(() => new URLSearchParams(location.search).get('mon')), 'xstk');
  assert.match(await page.eval(() => document.querySelector('#btn-landing-register').href), /xstk/);

  await page.goto(origin + '/index.html');
  await wait(600);
  assert.equal(await page.eval(() => document.querySelector('#graph-tip').classList.contains('show')), false, 'hướng dẫn chỉ hiện một lần');
  assert.deepEqual(page.errors, []);
  await ctx.close();
});

test('Giảm chuyển động thì đồ thị đứng yên, logo mọi trang về trang giới thiệu', async t => {
  const { origin } = await serve(t);
  const ctx = await browser.context(), page = await ctx.page();
  await page.media({ 'prefers-reduced-motion': 'reduce' });
  await page.goto(origin + '/index.html');
  assert.equal(await page.eval(() => document.documentElement.classList.contains('reduce-motion')), true);
  const first = await graph(page);
  await wait(5600);
  assert.equal(await graph(page), first);
  await page.goto(origin + '/login.html');
  await page.click('[data-quick-demo=student]');
  await page.until(() => location.pathname === '/index.html');
  for (const [url, logo] of [['/app.html#/xstk/lesson/2', '.al-brand'], ['/settings.html', '.brand']]) {
    await page.goto(origin + url);
    await page.click(logo);
    await page.until(() => location.pathname === '/index.html' && location.hash === '#gioi-thieu');
  }
  await ctx.close();
});

test('Năm thử nghiệm xác suất tính lại đúng khi đổi số liệu', async t => {
  const { origin } = await serve(t);
  const ctx = await browser.context(), page = await ctx.page();
  await page.goto(origin + '/index.html');
  const fact = () => page.eval(() => document.querySelector('#probability-stage .lab-fact').textContent);
  const number = text => Number(text.replace(/[^\d,−-]/g, '').replace('−', '-').replace(',', '.'));
  const slide = (key, value) => page.set('#probability-stage [data-key=' + key + ']', value);
  const choose = async id => { await page.click('[data-prob="' + id + '"]'); await page.until(i => document.querySelector('#probability-lesson').hash === '#/xstk/lesson/' + (i || 1) && !document.querySelector('#probability-stage').hasAttribute('aria-busy'), id); };

  await choose(0);
  await slide('p', 1); await slide('n', 300);
  assert.match(await fact(), /Ngửa 300\/300 .* 100%/);
  await slide('p', 0);
  assert.match(await fact(), /Ngửa 0\/300/);

  await choose(7);
  for (const [key, value] of [['mu', 780], ['sigma', 20], ['a', 760], ['b', 800]]) await slide(key, value);
  assert.match(await fact(), /z₁ = −1 · z₂ = 1 · .*0,6827/);

  await choose(2);
  await page.click('#probability-stage [data-act=guess-17]');
  for (const [key, value] of [['rate', 10], ['hit', 80], ['wrong', 10]]) await slide(key, value);
  for (let i = 0; i < 4; i++) await page.click('#probability-stage [data-act=next]');
  assert.match(await fact(), /800\/1700 ≈ 47,06%/); // 0,1·0,8 / (0,1·0,8 + 0,9·0,1)

  await choose(13);
  const xs = [4.3, 4.5, 5.9, 5.6, 6.1, 5.2, 3.8, 2.1, 7.5], ys = [126, 121, 116, 118, 114, 118, 132, 141, 140];
  await slide('y', 140);
  await page.click('#probability-stage [data-act=best]');
  const mean = a => a.reduce((s, v) => s + v, 0) / a.length, mx = mean(xs), my = mean(ys);
  const slope = xs.reduce((s, v, i) => s + (v - mx) * (ys[i] - my), 0) / xs.reduce((s, v) => s + (v - mx) ** 2, 0);
  const sse = xs.reduce((s, v, i) => s + (ys[i] - my - slope * (v - mx)) ** 2, 0);
  const [now, least] = (await fact()).split('·').map(number);
  assert.ok(Math.abs(now - sse) < 0.01 && Math.abs(least - sse) < 0.01, await fact() + ' / ' + sse);

  await choose(9);
  await slide('n', 100); await slide('conf', 90);
  assert.match(await fact(), /\d+ \/ 40 khoảng chứa μ · độ rộng mỗi khoảng = 3,29/); // 2·1,6449·10/√100
  assert.equal(await page.eval(() => document.querySelectorAll('#cong-cu .tool-card').length), 7);
  assert.deepEqual(page.errors, []);
  await ctx.close();
});
