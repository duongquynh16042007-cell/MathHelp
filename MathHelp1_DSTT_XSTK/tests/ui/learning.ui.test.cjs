'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { launch, serve, wait } = require('./browser.cjs');

let browser;
test.before(async () => { browser = await launch(); });
test.after(() => browser.close());

async function demo(t, hash, size = [1440, 900]) {
  const server = await serve(t);
  const ctx = await browser.context(), page = await ctx.page();
  t.after(() => ctx.close());
  await page.viewport(...size, size[0] < 700);
  await page.goto(server.origin + '/login.html?next=' + encodeURIComponent(hash));
  await page.click('[data-quick-demo=student]');
  await settled(page, hash);
  return { ...server, page };
}
// Địa chỉ có thể đổi trước khi giao diện cũ được thay bằng nội dung đích.
const settled = (page, hash) => page.until(h => location.pathname === '/app.html' && (!h || location.hash === h) &&
  document.querySelector('#app-content')?.dataset.route === location.hash &&
  !!document.querySelector('#app-content h1') && !document.querySelector('#app-content').hasAttribute('aria-busy'), hash);
const open = async (page, origin, hash) => { await page.goto(origin + '/app.html' + hash); await settled(page, hash); };
const status = (page, course, id) => page.eval((c, i) => MathLearning.report(c).rows.find(r => r.lesson.id === i).status, course, id);

test('Bấm nút không tạo ra thành thạo, làm bài đúng mới có, sai lại thì mất', async t => {
  const { page, origin } = await demo(t, '#/lesson/3');
  await page.click('[data-set-status=completed]');
  await page.until(() => document.querySelector('#lesson-status-badge').textContent === 'Đọc xong');
  for (let i = 0; i < 3; i++) await page.click('[data-set-status=completed]');
  assert.equal(await status(page, 'dstt', 3), 'Đọc xong');
  assert.match(await page.eval(() => [...document.querySelectorAll('.lesson-source')].map(e => e.textContent).join(' ')), /Thành thạo: đọc xong/);

  await page.eval(() => MathHelpStorage.recordCheck(3, true, 'dstt'));
  const quizzes = await page.eval(() => MathHelpCourses.data('dstt').quizzes.filter(q => q.lessonId === 3).map(q => ({ id: q.id, type: q.type, answer: q.answer, right: q.options?.find(o => o.correct).id, wrong: q.options?.find(o => !o.correct).id })));
  assert.equal(quizzes.length, 6);
  await open(page, origin, '#/practice?lesson=3');
  const answer = async (q, ok) => {
    if (q.type === 'mcq') await page.click('input[name="qz-' + q.id + '"][value="' + (ok ? q.right : q.wrong) + '"]');
    else await page.fill('#qzin-' + q.id, String(ok ? q.answer : q.answer + 1).replace('.', ','));
    await page.click('[data-qz-check="' + q.id + '"]');
    await page.until((id, good) => !!document.querySelector('#qzfb-' + id + (good ? ' .callout-ok' : ' .callout-err')), q.id, ok);
  };
  for (const q of quizzes) await answer(q, true);
  assert.equal(await status(page, 'dstt', 3), 'Thành thạo');
  await answer(quizzes[0], false);
  assert.notEqual(await status(page, 'dstt', 3), 'Thành thạo');
  // Lời giải nằm trong phần gập, gợi ý hiện trước.
  assert.equal(await page.eval(id => document.querySelector('#qzfb-' + id + ' details').open, quizzes[0].id), false);
  await answer(quizzes[0], true);
  assert.notEqual(await status(page, 'dstt', 3), 'Thành thạo', 'sửa ngay sau khi xem lời giải chưa tính');

  await open(page, origin, '#/home');
  assert.match(await page.eval(() => document.querySelector('.study-insights').textContent), /3 bài|1 bài đạt tự kiểm tra/);
  await page.click('.study-insights details summary');
  await page.click('.study-insights a[aria-label="Luyện bài 3"]');
  await settled(page, '#/practice?lesson=3');
  assert.equal(await page.eval(() => document.querySelectorAll('[data-qcard]').length), 6);
  assert.deepEqual(page.errors, []);
});

test('MathHelpAI dùng được khi không có dịch vụ ngoài, gợi ý trước, tạo câu theo lỗi, không tự gửi gì', async t => {
  const { page, origin, calls } = await demo(t, '#/practice?lesson=2');
  await page.eval(() => { for (const id of ['q2-2', 'q2-2']) MathHelpStorage.recordQuizResult(id, false, 'dstt'); MathHelpStorage.recordQuizResult('q5-1', false, 'dstt'); });
  await open(page, origin, '#/practice?lesson=2');
  await page.eval(() => MathTutor.open({ quizId: 'q2-2' }));
  await page.until(() => /Chưa kết nối Gemini/.test(document.querySelector('.tutor-status')?.textContent || ''));
  const intro = await page.eval(() => document.querySelector('.tutor-log').innerText);
  assert.match(intro, /Gợi ý/);
  assert.equal(await page.eval(() => document.querySelector('.tutor form').hidden), true);
  await page.eval(() => [...document.querySelectorAll('.tutor-actions button')].find(b => b.textContent === 'Ôn tập').click());
  assert.match(await page.eval(() => document.querySelector('.tutor-log').innerText), /Câu đã sai nhiều lần[\s\S]*Bài khác cần ôn[\s\S]*Bài 5/);
  await page.click('.tutor .modal-close');
  await page.click('#btn-ai-quiz');
  await page.visible('dialog[open]');
  await wait(400);
  const text = await page.eval(() => document.querySelector('dialog[open]').innerText);
  assert.match(text, /ngân hàng|nội bộ|học liệu/i, text);
  await page.click('.ai-practice form [type=submit]');
  await page.visible('.ai-result input.input');
  assert.match(await page.eval(() => document.querySelector('.ai-result').innerText), /x \+ y = 5/);
  await page.fill('.ai-result input.input', '6/2');
  await page.click('.ai-result .btn-primary');
  await page.visible('.ai-result .callout-ok');
  assert.equal(await page.eval(() => MathHelpStorage.getProgress('dstt').quizResults['q2-2'].attempts), 2);
  assert.equal(calls.length, 0);
  assert.equal([...page.requests.values()].filter(r => r.url.startsWith('http') && !r.url.startsWith(origin)).length, 0);
  assert.deepEqual(page.errors, []);
});

test('Đổi môn nhanh chỉ giữ trang cuối, lỗi tải có nút thử lại', async t => {
  const { page, origin } = await demo(t, '#/home');
  await page.eval(() => { for (const h of ['#/xstk/home', '#/lesson/9', '#/xstk/tools', '#/home', '#/xstk/lesson/7']) location.hash = h; });
  await settled(page, '#/xstk/lesson/7');
  await wait(400);
  assert.match(await page.eval(() => document.querySelector('#app-content').innerText), /chuẩn/i);
  assert.equal(await page.eval(() => document.querySelectorAll('#lesson-lab').length), 1);

  const fresh = await demo(t, '#/home');
  await fresh.page.intercept('*xstk*', p => fresh.page.call('Fetch.failRequest', { requestId: p.requestId, errorReason: 'Failed' }));
  await fresh.page.eval(() => { location.hash = '#/xstk/lesson/1'; });
  await fresh.page.until(() => [...document.querySelectorAll('#app-content button')].some(b => b.textContent === 'Tải lại'));
  await fresh.page.intercept();
  await fresh.page.eval(() => [...document.querySelectorAll('#app-content button')].find(b => b.textContent === 'Tải lại').click());
  await fresh.page.until(() => document.querySelector('#lesson-lab')?.childElementCount > 0);
  assert.deepEqual(page.errors, []);
});

test('Danh mục tự thu ở Trang chủ, hiện đúng môn đã chọn và giữ lựa chọn ẩn khi chuyển bài', async t => {
  const { page, origin } = await demo(t, '#/home');
  const logoLeft = await page.eval(() => document.querySelector('.al-brand').getBoundingClientRect().left);
  assert.equal(await page.eval(() => document.querySelector('.al-topbar-left').firstElementChild.matches('.al-brand')), true);
  const check = async expanded => {
    assert.equal(await page.eval(() => document.querySelector('.al-brand').getBoundingClientRect().left), logoLeft);
    assert.equal(await page.eval(() => document.querySelector('#btn-menu-open').hidden), expanded);
    assert.equal(await page.eval(() => document.querySelector('#app-sidebar #btn-sidebar-close').getClientRects().length > 0), expanded);
    assert.equal(await page.eval(() => document.querySelector('.al-topbar [aria-controls="app-sidebar"]') === null), true);
    assert.equal(await page.eval(() => document.querySelector('#btn-menu-open').getAttribute('aria-expanded')), String(expanded));
    assert.equal(await page.eval(() => document.querySelector('#app-sidebar').getClientRects().length > 0), expanded);
    assert.equal(await page.eval(() => document.querySelector('#app-sidebar').inert), !expanded);
    assert.equal(await page.eval(() => document.querySelector('#app-content').getBoundingClientRect().left > 0), expanded);
    assert.equal(await page.eval(() => document.querySelector('#app-content').inert), false);
  };
  await check(false);
  await page.click('[data-course=xstk]');
  await settled(page, '#/xstk/roadmap');
  await check(true);
  assert.equal(await page.eval(() => document.querySelector('#side-course-name').textContent), 'Xác suất thống kê');
  await page.click('#btn-sidebar-close');
  await check(false);
  assert.equal(await page.eval(() => document.activeElement.id), 'btn-menu-open');
  await page.click('.roadmap-head .btn');
  await settled(page, '#/xstk/lesson/1');
  await check(false);
  await page.click('[data-top-tab=home]');
  await settled(page, '#/xstk/home');
  await check(false);
  await page.click('#btn-menu-open');
  await check(true);
  assert.equal(await page.eval(() => document.activeElement.id), 'btn-sidebar-close');
  await page.key('Enter');
  await check(false);
  await page.click('[data-course=dstt]');
  await settled(page, '#/roadmap');
  await check(true);
  assert.equal(await page.eval(() => document.querySelector('#side-course-name').textContent), 'Đại số tuyến tính');
  assert.equal(await page.eval(() => document.querySelectorAll('#sidebar-tree-root a[href*="/xstk/"]').length), 0);
  await open(page, origin, '#/home');
  await check(false);
  assert.deepEqual(page.errors, []);
});

test('Chọn môn trên Trang chủ, mở đúng lộ trình và tiếp tục đúng bài trên máy tính, máy tính bảng và điện thoại', async t => {
  for (const size of [[1440, 900], [820, 1180], [390, 844]]) {
    const { page, origin } = await demo(t, '#/lesson/3', size);
    if (size[0] <= 900) {
      await page.click('#btn-menu-open');
      await page.until(() => document.querySelector('#app-sidebar.open')?.getBoundingClientRect().left === 0);
      await page.click('#btn-sidebar-close');
      await page.until(() => !document.querySelector('#app-sidebar.open') && document.activeElement.id === 'btn-menu-open');
      assert.equal(await page.eval(() => document.querySelector('#app-content').inert), false);
    }
    const at = async (id, hash, button) => {
      assert.equal(await page.eval(() => document.querySelectorAll('.course-bar, [data-course]').length), 0);
      const home = await page.eval(() => document.querySelector('[data-top-tab=home]').hash);
      if (size[0] <= 900) {
        await page.click('#btn-menu-open');
        await page.until(() => document.querySelector('#app-sidebar.open')?.getBoundingClientRect().left === 0);
        await page.click('.al-side-home');
      } else await page.click('[data-top-tab=home]');
      await settled(page, home);
      if (size[0] <= 900) {
        assert.equal(await page.eval(() => getComputedStyle(document.querySelector('.tree-group.open .tree-item')).visibility), 'hidden');
      }
      assert.deepEqual(await page.eval(() => [...document.querySelectorAll('#app-content .home-courses [data-course]')].map(a => a.hash)), ['#/roadmap', '#/xstk/roadmap']);
      assert.equal(await page.eval(() => document.querySelectorAll('.course-bar, .al-sidebar [data-course]').length), 0);
      assert.equal(await page.eval(() => document.querySelectorAll('#sidebar-tree-root a:not([href*="/lesson/"])').length), 0);
      await page.click('.home-courses [data-course=' + id + ']');
      await settled(page, hash);
      assert.equal(await page.eval(() => document.querySelector('#btn-menu-open').getAttribute('aria-expanded')), String(size[0] >= 1260));
      assert.equal(await page.eval(() => document.querySelector('#side-course-name').textContent),
        id === 'xstk' ? 'Xác suất thống kê' : 'Đại số tuyến tính');
      assert.equal(await page.eval(() => document.querySelector('[data-top-tab][aria-current]').dataset.topTab), 'roadmap');
      assert.equal(await page.eval(() => document.querySelector('#app-content h1').textContent), 'Lộ trình học tập');
      assert.equal(await page.eval(() => document.querySelector('.roadmap-head .btn').textContent), button);
    };
    await at('xstk', '#/xstk/roadmap', 'Bắt đầu bài 1 →');
    await at('dstt', '#/roadmap', 'Học tiếp bài 3 →');
    await open(page, origin, '#/xstk/lesson/7');
    await at('dstt', '#/roadmap', 'Học tiếp bài 3 →');
    await at('xstk', '#/xstk/roadmap', 'Học tiếp bài 7 →');
    await page.click('.roadmap-head .btn');
    await settled(page, '#/xstk/lesson/7');
    assert.equal(await page.eval(() => document.querySelectorAll('.course-bar, [data-course]').length), 0);
    assert.deepEqual(page.errors, []);
  }
});

test('Điện thoại: mô phỏng gọn, toàn màn hình, chuyển bước, nhớ vị trí đọc, dùng được bàn phím', async t => {
  const { page, origin } = await demo(t, '#/lesson/9', [390, 844]);
  await page.visible('#lesson-lab canvas');
  const lab = await page.eval(() => document.querySelector('#lesson-lab').getBoundingClientRect().height);
  assert.ok(lab < 560, 'mô phỏng cao ' + lab);
  await page.click('[data-expand]');
  await page.until(() => document.querySelector('.reader-screen').open && !!document.querySelector('.reader-screen #lesson-lab'));
  await page.key('Escape');
  await page.until(() => !document.querySelector('.reader-screen').open && !!document.querySelector('.al-main-content #lesson-lab, #app-content #lesson-lab'));
  assert.equal(await page.eval(() => document.activeElement.hasAttribute('data-expand')), true);
  await page.click('[data-fold]');
  assert.equal(await page.eval(() => document.querySelector('#lesson-lab').hidden), true);
  await page.click('[data-fold]');

  await page.click('#al-next-arrow');
  await page.until(() => /Phần 2/.test(document.querySelector('#al-step-counter').textContent));
  await page.key('ArrowRight');
  await page.until(() => /Phần 3/.test(document.querySelector('#al-step-counter').textContent));
  await open(page, origin, '#/lesson/10');
  assert.match(await page.eval(() => document.querySelector('#al-step-counter').textContent), /Phần 1/);
  await open(page, origin, '#/lesson/9');
  assert.match(await page.eval(() => document.querySelector('#al-step-counter').textContent), /Phần 3/);
  assert.deepEqual(page.errors, []);
});

test('Không tràn ngang, không lỗi và đủ tương phản ở ba cỡ màn hình, sáng và tối', async t => {
  const { page, origin } = await demo(t, '#/home');
  const routes = ['/index.html', '/login.html', '/register.html', '/settings.html', '/app.html#/home', '/app.html#/roadmap', '/app.html#/xstk/roadmap', '/app.html#/lesson/9', '/app.html#/practice', '/app.html#/tools',
    '/app.html#/xstk/home', '/app.html#/xstk/lesson/7', '/app.html#/xstk/practice', '/app.html#/xstk/tools'];
  const problems = [];
  for (const theme of ['light', 'dark']) {
    await page.goto(origin + '/settings.html');
    await page.eval(mode => MathHelpStorage.updateSettings({ theme: mode }), theme);
    await page.eval(() => window.MathHelpSession.flush());
    for (const width of [390, 820, 1440]) {
      await page.viewport(width, 900, width < 700);
      for (const route of routes) {
        await page.goto('about:blank');
        await page.goto(origin + route);
        if (route.startsWith('/app')) await settled(page);
        await page.eval(() => { for (const a of document.getAnimations()) { try { a.finish(); } catch {} } });
        const found = await page.eval(audit);
        for (const item of found) problems.push([theme, width, route, item].join(' | '));
      }
    }
  }
  assert.deepEqual([...new Set(problems)], []);
  assert.deepEqual(page.errors, []);
});

// Chạy trong trang: tràn ngang, nút không tên, chữ dưới mức tương phản WCAG AA.
function audit() {
  const out = [];
  if (document.documentElement.scrollWidth > innerWidth + 1) out.push('tràn ngang ' + document.documentElement.scrollWidth);
  const seen = el => el.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && el.getClientRects().length;
  for (const el of document.querySelectorAll('button,a[href],input,select,textarea')) {
    if (!seen(el) || el.type === 'hidden') continue;
    const name = el.getAttribute('aria-label') || el.getAttribute('aria-labelledby') || el.textContent.trim() || el.title || el.labels?.length || el.placeholder || el.querySelector('img')?.alt;
    if (!name) out.push('không có tên: ' + el.outerHTML.slice(0, 90));
  }
  const paint = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  paint.canvas.width = paint.canvas.height = 1;
  const rgba = color => { paint.clearRect(0, 0, 1, 1); paint.fillStyle = color; paint.fillRect(0, 0, 1, 1); const d = paint.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
  const over = (top, under) => [0, 1, 2].map(i => top[i] * top[3] + under[i] * (1 - top[3]));
  const lum = c => c.slice(0, 3).map(v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((s, v, i) => s + v * [.2126, .7152, .0722][i], 0);
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const done = new Set();
  while (walker.nextNode()) {
    const el = walker.currentNode.parentElement;
    if (!walker.currentNode.data.trim() || done.has(el) || !seen(el) || el.closest('svg,script,style,:disabled')) continue;
    done.add(el);
    const chain = []; let image = false;
    for (let n = el; n; n = n.parentElement) { const s = getComputedStyle(n); if (s.backgroundImage !== 'none') image = true; const c = rgba(s.backgroundColor); chain.push(c); if (c[3] === 1) break; }
    if (image) continue;
    const back = chain.reverse().reduce((under, c) => over(c, under), [255, 255, 255]);
    const style = getComputedStyle(el), fore = over(rgba(style.color), back);
    const [hi, lo] = [lum(fore), lum(back)].sort((a, b) => b - a), ratio = (hi + .05) / (lo + .05);
    const size = parseFloat(style.fontSize), large = size >= 24 || (size >= 18.66 && style.fontWeight >= 700);
    if (ratio < (large ? 3 : 4.5)) out.push('tương phản ' + ratio.toFixed(2) + ' .' + (el.className || el.tagName) + ' “' + el.textContent.trim().slice(0, 30) + '”');
  }
  return [...new Set(out)];
}


test('27 mô hình dùng được ở cả hai chế độ đọc, tô đúng hai biến cố xúc xắc', async t => {
  const {page,origin}=await demo(t,'#/xstk/lesson/1');
  const grid=()=>page.eval(()=>[document.querySelectorAll('#lesson-lab rect.hot').length,document.querySelector('.lab-fact').innerText]);
  await page.visible('#lesson-lab rect.hot');
  assert.deepEqual(await grid(),[21,'Có 21 trong 36 kết quả cho tổng nhỏ hơn 8 · P = 21/36 ≈ 0,5833']);
  await page.set('#lesson-lab select','1');
  await page.set('#lesson-lab [data-key=s]','7');
  await page.until(()=>document.querySelectorAll('#lesson-lab rect.hot').length===6);
  assert.match((await grid())[1],/bằng 7 .*6\/36 ≈ 0,1667/);
  for (const prefix of ['', 'xstk/']) for(let i=1;i<=(prefix?14:13);i++) {
    const hash='#/'+prefix+'lesson/'+i;
    await page.eval(h=>location.hash=h,hash);
    await settled(page,hash);
    for (const mode of ['steps','full','steps']) {
      const result=await page.eval(m=>{
        document.querySelector('[data-read-mode='+m+']').click();
        document.querySelector('#lesson-lab [data-act^=guess]')?.click();
        const slider=document.querySelector('#lesson-lab input[type=range]');
        const output=slider.closest('label').querySelector('output');
        const before=output.value;
        slider.value=slider.value===slider.min?slider.max:slider.min;
        slider.dispatchEvent(new Event('input',{bubbles:true}));
        return [document.querySelectorAll('#lesson-lab .math-lab').length,document.querySelectorAll('.reader-screen').length,!!slider.offsetHeight,!!document.querySelector('#lesson-lab canvas, #lesson-lab svg'),before!==output.value];
      },mode);
      assert.deepEqual(result,[1,1,true,true,true],hash+' '+mode+' '+result);
    }
  }
  await page.click('#al-next-arrow');
  await page.click('[data-read-mode=full]');
  await wait(200);
  await page.eval(()=>document.querySelector('[data-read-mode=steps]').click());
  assert.match(await page.eval(()=>document.querySelector('#al-step-counter').textContent),/Phần 2/);
  assert.deepEqual(page.errors,[]);
});

test('Thanh dưới điều hướng đúng môn và nằm dưới nút chuyển bước',async t=>{
  const {page,origin}=await demo(t,'#/home');
  for (const w of [320,375,768,900]) {
    await page.viewport(w,820,true);
    for(const prefix of ['','xstk/']) {
      await open(page,origin,'#/'+prefix+'lesson/1');
      assert.ok(await page.eval(()=>{
        for (const animation of document.getAnimations()) { try { animation.finish(); } catch {} }
        const nav=document.querySelector('.al-nav'), step=document.querySelector('.al-step-nav');
        step.scrollIntoView({block:'end',behavior:'instant'});
        return step.getBoundingClientRect().bottom<=nav.getBoundingClientRect().top+1 && nav.querySelectorAll('a').length===4 && nav.querySelector('[aria-current=page]').dataset.topTab==='roadmap';
      }),w+' '+prefix);
      for(const tab of ['practice','tools','home','roadmap']){
        const sel='[data-top-tab='+tab+']';
        const dest=await page.eval(s=>document.querySelector(s).hash,sel);
        assert.ok(dest.startsWith('#/'+prefix+tab), dest);
        if(w===768) {await page.eval(s=>document.querySelector(s).focus(),sel);await page.key('Enter');}
        else await page.click(sel);
        await settled(page,dest);
        assert.equal(await page.eval(()=>document.querySelector('.al-nav [aria-current=page]').dataset.topTab),tab);
      }
    }
  }
  assert.deepEqual(page.errors,[]);
});

test('AI kiểm tra trước khi nhập, còn bản nháp khi máy chủ giả lập ngắt giữa chừng',async t=>{
  const {page,origin}=await demo(t,'#/practice');
  await page.click('[data-qz-grade]');
  await page.visible('.ai-result details');
  assert.ok(await page.eval(()=>document.querySelector('.ai-practice textarea').disabled && /Chưa kết nối/.test(document.querySelector('.ai-status').textContent)));
  await page.key('Escape');
  await page.click('#btn-ai-quiz');
  await page.visible('.ai-result button');
  assert.match(await page.eval(()=>document.querySelector('.ai-status').textContent),/Chưa kết nối.*ngân hàng/);
  const live=await serve(t,{key:'fake',request:async()=>{throw Error('offline')}});
  await page.goto(live.origin+'/login.html?next='+encodeURIComponent('#/practice'));
  await page.click('[data-quick-demo=student]');
  await settled(page,'#/practice');
  await page.click('[data-qz-grade]');
  await page.visible('.ai-practice form:not([inert]) textarea');
  await page.fill('.ai-practice textarea','Bản nháp giả lập');
  await page.click('.ai-practice [type=submit]');
  await page.visible('.ai-result details');
  assert.equal(await page.eval(()=>document.querySelector('.ai-practice textarea').value),'Bản nháp giả lập');
  assert.equal(live.calls.length,1);
});

test('Thi thử hai môn giữ hạn và đáp án khi tải lại, nộp tay và tự nộp, điểm riêng từng môn',async t=>{
  const {page,origin}=await demo(t,'#/exam');
  await page.set('[name=subject]','xstk');
  await settled(page,'#/xstk/exam');
  await page.set('[name=chapter]','xs1');
  await page.set('[name=count]','12');
  await page.set('[name=minutes]','10');
  await page.click('.exam-form button');
  const initial=await page.eval(()=>{
    const exam=MathHelpStorage.getProgress('xstk').exam;
    return [exam.ids.length,exam.ids.every(id=>/^xstk-q0[12]/.test(id)),exam.end-exam.start,exam.end,
      document.querySelectorAll('.exam details, .exam .hint-box, .exam .callout-ok, .exam [data-score]').length];
  });
  assert.deepEqual(initial.slice(0,3),[12,true,600000]);
  assert.equal(initial[4],0);
  await page.fill('.exam input[type=text]','1/4');
  await page.click('.exam input[type=radio]');
  await page.goto('about:blank');
  await open(page,origin,'#/xstk/exam');
  assert.deepEqual(await page.eval(()=>[MathHelpStorage.getProgress('xstk').exam.end,document.querySelector('.exam input[type=text]').value,document.querySelectorAll('.exam input:checked').length]),[initial[3],'1/4',1]);
  await page.click('[data-submit]');
  await page.visible('[data-score]');
  assert.equal(await page.eval(()=>document.querySelectorAll('.exam article').length),12);
  assert.ok(await page.eval(()=>!!document.querySelector('.exam a[href*="/lesson/"]')));
  await open(page,origin,'#/exam');
  await page.click('.exam-form button');
  await page.eval(()=>{const now=Date.now();Date.now=()=>now+181*60000;});
  await page.visible('[data-score]');
  assert.match(await page.eval(()=>document.querySelector('[data-score]').textContent),/Hết giờ/);
  assert.deepEqual(await page.eval(()=>['dstt','xstk'].map(id=>MathHelpStorage.getProgress(id).scores.length)),[1,1]);
  assert.deepEqual(page.errors,[]);
});
