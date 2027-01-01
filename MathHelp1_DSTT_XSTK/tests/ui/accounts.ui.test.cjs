'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { launch, serve, wait } = require('./browser.cjs');

const password = 'mat-khau-gia-de-thu';
let browser;
test.before(async () => { browser = await launch(); });
test.after(() => browser.close());

async function register(page, origin, name, role = 'student', from = '/register.html') {
  await page.goto(origin + from);
  await page.fill('#reg-name', name);
  await page.fill('#reg-email', name.toLowerCase().replace(/\s/g, '') + '@example.test');
  await page.set('#reg-role', role);
  await page.fill('#reg-pw', password);
  await page.fill('#reg-pw2', password);
  await page.click('#reg-agree');
  await page.click('#register-form [type=submit]');
  await page.click('#continue-after-register');
}
const login = async (page, origin, name) => {
  await page.goto(origin + '/login.html');
  await page.fill('#login-id', name + '@example.test');
  await page.fill('#login-pw', password);
  await page.click('#login-form [type=submit]');
};
const ready = page => page.until(() => location.pathname === '/app.html' && !!document.querySelector('#app-content h1') && !document.querySelector('#app-content').hasAttribute('aria-busy'));
const saved = page => page.eval(() => MathHelpSession.flush());

test('Người mới chọn môn, học, chuyển trang giữa lúc lưu và học tiếp ở trình duyệt khác', async t => {
  const { origin, calls } = await serve(t);
  const one = await browser.context(), two = await browser.context();
  const page = await one.page();
  await register(page, origin, 'An');
  await page.until(() => document.querySelector('#study-choice')?.open === true);
  assert.equal(await page.eval(() => location.pathname), '/index.html');
  await page.click('[data-study=xstk]');
  await ready(page);
  assert.equal(await page.eval(() => location.hash), '#/xstk/lesson/1');
  await saved(page);

  // Giữ yêu cầu lưu lại, bấm tiếp hai thay đổi rồi rời trang ngay.
  const held = [];
  await page.intercept('*/api/account/save', p => held.push(p));
  await page.click('[data-set-status=completed]');
  await page.until(() => document.querySelector('#lesson-status-badge').textContent === 'Đọc xong');
  await page.eval(() => MathHelpStorage.addFeedback({ name:'An', topic:'t', message:'ghi chú giả' }));
  await page.goto(origin + '/settings.html');
  await page.intercept();
  assert.ok(held.length >= 1);
  assert.equal(await saved(page), true);
  assert.equal(await page.eval(() => !!document.querySelector('#session-error')), false);

  const other = await two.page();
  await login(other, origin, 'an');
  await ready(other);
  assert.equal(await other.eval(() => location.hash), '#/xstk/home', 'người cũ vào thẳng môn đang học');
  assert.match(await other.eval(() => document.querySelector('.continue-banner .btn-primary').textContent), /Học tiếp/);
  assert.equal(await other.eval(() => MathHelpStorage.getLessonStatus(1, 'xstk')), 'completed');
  assert.equal(await other.eval(() => MathHelpStorage.getState().feedbackNotes[0].message), 'ghi chú giả');
  assert.equal(await other.eval(() => MathHelpStorage.getSummary('dstt').started), false);

  // Hai tab cùng trình duyệt không báo xung đột. Hai trình duyệt sửa cùng lúc thì có cảnh báo.
  const tab = await two.page();
  await tab.goto(origin + '/app.html#/xstk/lesson/2');
  await ready(tab);
  await saved(tab);
  await wait(150);
  await other.goto(origin + '/app.html#/xstk/lesson/3');
  await other.until(() => MathHelpSession.state.progressByCourse.xstk.lastLessonId === 3);
  assert.equal(await saved(other), true);
  await page.goto(origin + '/app.html#/lesson/1');
  await ready(page);
  await page.until(() => MathHelpSession.state.progressByCourse.dstt.lessonStatus[1]);
  await saved(page);
  await other.goto(origin + '/app.html#/xstk/lesson/4');
  await other.until(() => /phiên khác/.test(document.querySelector('#session-error')?.textContent || ''));
  await other.click('#session-error button');
  await other.until(() => !document.querySelector('#session-error') && window.MathHelpStorage?.getSummary('dstt').started === true);
  assert.equal(calls.length, 0);
  assert.deepEqual([...page.errors, ...other.errors, ...tab.errors], []);
  await one.close(); await two.close();
});

test('Mất máy chủ thì cảnh báo, thử lại được và không mất bài', async t => {
  const { origin } = await serve(t);
  const ctx = await browser.context(), page = await ctx.page();
  await register(page, origin, 'Binh', 'student', '/register.html?next=' + encodeURIComponent('#/lesson/2'));
  await ready(page);
  assert.equal(await page.eval(() => location.hash), '#/lesson/2');
  await saved(page);
  await page.intercept('*/api/account/save', p => page.call('Fetch.failRequest', { requestId: p.requestId, errorReason: 'ConnectionRefused' }));
  await page.click('[data-set-status=completed]');
  await page.until(() => /Chưa lưu/.test(document.querySelector('#session-error')?.textContent || ''));
  await page.intercept();
  await page.click('#session-error button');
  await page.until(() => !document.querySelector('#session-error'));
  assert.equal(await saved(page), true);
  await page.goto(origin + '/app.html#/home');
  await ready(page);
  assert.equal(await page.eval(() => MathHelpSession.state.progressByCourse.dstt.lessonStatus[2]), 'completed');
  await ctx.close();
});

test('Lớp học: mời, đồng ý, khóa lời mời, đưa ra khỏi lớp và chỉ thấy lớp mình', async t => {
  const { origin } = await serve(t);
  const contexts = await Promise.all([1, 2, 3].map(() => browser.context()));
  const [teacher, stranger, student] = await Promise.all(contexts.map(c => c.page()));
  await register(teacher, origin, 'Co Lan', 'instructor', '/register.html?next=%23%2Fhome');
  await register(stranger, origin, 'Thay Nam', 'instructor', '/register.html?next=%23%2Fhome');
  await register(student, origin, 'Chi', 'student', '/register.html?next=' + encodeURIComponent('#/lesson/1'));
  await ready(student);
  assert.equal(await student.eval(async () => (await fetch('/classes.html')).status),403);
  await student.click('[data-set-status=completed]');
  await saved(student);
  for (const p of [teacher, stranger]) { await p.visible('#classroom [name=title]'); assert.equal(await p.eval(()=>location.pathname), '/classes.html'); }
  await teacher.fill('#classroom [name=title]', 'Lớp thử');
  await teacher.click('#classroom form button');
  await teacher.until(() => /Mã lớp/.test(document.querySelector('#classroom article')?.textContent || ''));
  const code = await teacher.eval(() => document.querySelector('#classroom article').textContent.match(/Mã lớp ([A-F0-9]+)/)[1]);

  await student.goto(origin + '/settings.html#classroom');
  await student.fill('#classroom [name=code]', code);
  await student.click('#classroom form button');
  await wait(200);
  assert.equal(await student.eval(() => document.querySelectorAll('#classroom article').length), 0, 'chưa đồng ý thì chưa vào lớp');
  await student.click('#classroom [name=consent]');
  await student.click('#classroom form button');
  await student.until(() => document.querySelectorAll('#classroom article').length === 1);

  await teacher.click('#classroom [data-refresh]');
  await teacher.until(() => /Chi.*Đọc xong 1\/13/s.test(document.querySelector('#classroom article')?.textContent || ''));
  assert.ok(await teacher.eval(()=>{const n=document.querySelector('#classroom article strong');return n.getBoundingClientRect().top>n.previousElementSibling.getBoundingClientRect().bottom;}));
  await stranger.click('#classroom [data-refresh]');
  await stranger.until(() => /chưa tạo lớp/.test(document.querySelector('#classroom > [role=status]').textContent));
  await teacher.click('#classroom article > button');
  await teacher.until(() => /khóa lời mời/.test(document.querySelector('#classroom article')?.textContent || ''));
  await teacher.click('#classroom article button[aria-label="Đưa Chi ra khỏi lớp"]');
  await teacher.until(() => /Gửi mã lớp/.test(document.querySelector('#classroom article')?.textContent || ''));
  await student.click('#classroom [data-refresh]');
  await student.until(() => /chưa tham gia/.test(document.querySelector('#classroom > [role=status]').textContent));
  await student.fill('#classroom [name=code]', code);
  await student.click('#classroom [name=consent]');
  await student.click('#classroom form button');
  await student.until(() => /khóa lời mời/.test(document.querySelector('#classroom > [role=status]').textContent));
  await Promise.all(contexts.map(c => c.close()));
});

test('Bản cũ không rõ chủ chỉ tải được, không tự vào hồ sơ mới', async t => {
  const { origin } = await serve(t);
  const ctx = await browser.context(), page = await ctx.page();
  await page.goto(origin + '/login.html');
  await page.eval(() => localStorage.setItem('mathhelp_demo_state_v1', JSON.stringify({
    accounts:[{ id:'cu', email:'cu@example.test', fullName:'Người cũ', passwordHash:'x', role:'student' }], currentUserId:null,
    lastLessonId:5, lessonStatus:{ 5:'completed' }, quizResults:{} })));
  await page.goto(origin + '/login.html');
  await page.click('[data-quick-demo=student]');
  await page.until(() => location.pathname === '/index.html' && document.querySelector('#study-choice').open);
  assert.equal(await page.eval(() => MathHelpStorage.getSummary('dstt').completed), 0);
  await page.goto(origin + '/settings.html');
  await page.click('#study-data summary');
  await page.visible('[data-legacy]');
  const copy = await page.eval(() => MathHelpStorage.getLegacy());
  assert.equal(JSON.parse(copy).progressByCourse.dstt.lessonStatus[5], 'completed');
  // Khôi phục qua ô chọn tệp như người dùng làm.
  const file = path.join(os.tmpdir(), 'mathhelp-ban-cu-' + process.pid + '.json');
  fs.writeFileSync(file, copy);
  t.after(() => fs.rmSync(file, { force: true }));
  const { root } = await page.call('DOM.getDocument');
  const { nodeId } = await page.call('DOM.querySelector', { nodeId: root.nodeId, selector: '#study-data input[type=file]' });
  await page.call('DOM.setFileInputFiles', { files: [file], nodeId });
  await page.until(() => document.readyState === 'complete' && window.MathHelpStorage?.getSummary('dstt').completed === 1);
  await ctx.close();
});

test('Học thử từng môn, chặn bài khác, chỉ chuyển tiến độ khi tích đồng ý',async t=>{
  const {origin}=await serve(t);
  for (const consent of [false,true]) {
    const page=await (await browser.context()).page();
    await page.goto(origin+'/');
    await page.click('#try-course');
    await page.visible('#app-content .exam');
    for(const path of ['lesson/1','tools/projection','xstk/tools/bayes','xstk/lesson/1']) {
      await page.goto(origin+'/app.html#/'+path);
      await page.until(hash=>document.querySelector('#app-content')?.dataset.route===hash,'#/'+path);
      await page.visible('.trial-notice');
    }
    await page.click('[data-set-status=completed]');
    await page.goto(origin+'/app.html#/xstk/lesson/2');
    await page.visible('.exam a[href^="register"]');
    assert.equal(await page.eval(()=>!!document.querySelector('#lesson-lab')),false);
    assert.equal([...page.requests.values()].filter(r=>r.url.endsWith('/api/account/save')).length,0);
    await page.click('.exam a[href^="register"]');
    await page.visible('#keep-trial');
    assert.equal(await page.eval(()=>document.querySelector('#keep-trial').checked),false);
    if (consent) await page.click('#keep-trial');
    await page.fill('#reg-name','Dùng thử');
    await page.fill('#reg-email','trial'+Number(consent)+'@example.test');
    await page.fill('#reg-pw',password);
    await page.fill('#reg-pw2',password);
    await page.click('#reg-agree');
    await page.click('#register-form [type=submit]');
    await page.click('#continue-after-register');
    await ready(page);
    await saved(page);
    assert.equal(await page.eval(()=>MathHelpStorage.getLessonStatus(1,'xstk')),consent?'completed':'not_started');
    assert.deepEqual(page.errors,[]);
  }
});

test('Mã khôi phục trong Cài đặt, quên mật khẩu, lời mời sao lưu và xóa chính tài khoản',async t=>{
  const {origin}=await serve(t);
  const page=await (await browser.context()).page();
  await register(page,origin,'Minh','student','/register.html?next=%23%2Fhome');
  await ready(page);
  await page.goto(origin+'/settings.html');
  await page.click('#account-security summary');
  await page.fill('[data-action=new-recovery] input',password);
  await page.click('[data-action=new-recovery] button');
  await page.until(()=>document.querySelector('.recovery-code').textContent.length===44);
  const recovery=await page.eval(()=>document.querySelector('.recovery-code').textContent);
  await page.eval(()=>MathHelpSession.signOut());
  await page.goto(origin+'/login.html');
  await page.click('#recover-account summary');
  await page.fill('#recover-account [name=email]','minh@example.test');
  await page.fill('#recover-account [name=recovery]',recovery);
  await page.fill('#recover-account [name=newPassword]',password+'1');
  await page.click('#recover-account button');
  await page.until(()=>document.querySelector('#recover-account [role=status]').textContent.includes('Đã đặt'));
  await page.fill('#login-id','minh@example.test');
  await page.fill('#login-pw',password+'1');
  await page.click('#login-form [type=submit]');
  await page.until(()=>document.querySelector('#study-choice')?.open);
  await page.goto(origin+'/settings.html');
  await page.click('#account-security summary');
  await page.visible('[data-backup]');
  await page.fill('[data-action=delete-account] input',password+'1');
  await page.click('[data-action=delete-account] button');
  await page.until(()=>location.pathname==='/login.html' && !MathHelpSession.user);
  assert.deepEqual(page.errors,[]);
});

test('Giảng viên giao bài và đề có hạn, học viên mở từ Trang chủ đúng môn và chọn chia sẻ',async t=>{
  const {origin}=await serve(t);
  const teacher=await (await browser.context()).page();
  const student=await (await browser.context()).page();
  await register(teacher,origin,'Hoa','instructor');
  await teacher.fill('#classroom [name=title]','Xác suất A');
  await teacher.set('#classroom [name=courseId]','xstk');
  await teacher.click('#classroom form button');
  await teacher.visible('#classroom article details summary');
  const code=await teacher.eval(()=>document.querySelector('#classroom article p').textContent.split(' ').pop());
  await register(student,origin,'Mai','student','/register.html?next=%23%2Fhome');
  await ready(student);
  await student.goto(origin+'/settings.html#classroom');
  await student.fill('#classroom [name=code]',code);
  await student.click('#classroom [name=consent]');
  await student.click('#classroom form button');
  await student.visible('#classroom article label input');
  assert.equal(await student.eval(()=>document.querySelector('#classroom article label input').checked),false);
  await student.click('#classroom article label input');
  await student.until(()=>document.querySelector('#classroom article label input:checked:not(:disabled)'));
  for(const kind of ['lesson','exam']) {
    await teacher.click('#classroom article details summary');
    await teacher.set('.task-form [name=kind]',kind);
    if(kind==='lesson') await teacher.set('.task-form [name=lesson]','5');
    else {
      await teacher.set('.task-form [name=chapter]','xs2');
      await teacher.set('.task-form [name=amount]','9');
      await teacher.set('.task-form [name=minutes]','25');
    }
    await teacher.set('.task-form [name=due]','2099-01-01T15:00');
    await teacher.click('.task-form button');
    await teacher.until(n=>document.querySelectorAll('#classroom article > p').length===n,kind==='lesson'?3:4);
  }
  await student.goto(origin+'/app.html#/home');
  await student.visible('#class-tasks a[href*="lesson/5"]');
  await student.click('#class-tasks a[href*="exam"]');
  await student.visible('.exam-form');
  assert.equal(await student.eval(()=>document.title),'Thi thử · Xác suất thống kê · MathHelp');
  assert.deepEqual(await student.eval(()=>['subject','chapter','count','minutes'].map(k=>document.querySelector('.exam-form').elements[k].value)),['xstk','xs2','9','25']);
  await teacher.click('#classroom article details summary');
  await teacher.until(()=>/^Bài 5: ./.test(document.querySelector('.task-form [name=lesson]').options[4].textContent));
  await teacher.eval(()=>{ window.confirm=()=>true; });
  await teacher.click('#classroom [data-unassign]');
  await teacher.until(()=>document.querySelectorAll('#classroom [data-unassign]').length===1);
  await student.goto(origin+'/app.html#/home');
  await student.visible('#class-tasks a[href*="exam"]');
  assert.equal(await student.eval(()=>document.querySelectorAll('#class-tasks a').length),1);
  assert.deepEqual(teacher.errors.concat(student.errors),[]);
});
