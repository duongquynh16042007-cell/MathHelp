'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const vm = require('node:vm');
const { DatabaseSync } = require('node:sqlite');
const { createServer } = require('../server.cjs');

// Cơ sở dữ liệu nằm trong thư mục tạm riêng của kiểm thử, không đụng tới ~/.mathhelp.
function temporary(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mathhelp-db-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }));
  return path.join(dir, 'thu.sqlite');
}
async function start(database) {
  const server = createServer(() => ({ key: '' }), () => { throw new Error('không gọi ra ngoài'); }, database);
  await new Promise(ok => server.listen(0, '127.0.0.1', ok));
  const origin = 'http://127.0.0.1:' + server.address().port;
  return { origin, stop: () => { server.closeAllConnections(); return new Promise(ok => server.close(ok)); } };
}
function client(origin) {
  let cookie = '', owner;
  return async (action, values = {}, headers = {}) => {
    const response = await fetch(origin + '/api/account/' + action, { method: 'POST',
      headers: { 'Content-Type': 'application/json', origin, cookie, ...headers }, body: JSON.stringify({ owner, ...values }) });
    if (response.headers.has('set-cookie')) cookie = response.headers.get('set-cookie').split(';')[0];
    const data = { status: response.status, ...await response.json() };
    if (data.user) owner = data.user.id;
    return data;
  };
}
const person = (name, role) => ({ email: name + '@example.test', password: 'mat-khau-gia-' + name, fullName: 'Người ' + name, role });
const state = { lastCourseId: 'dstt', settings: {}, feedbackNotes: [{ message: 'ghi chú kín' }], progressByCourse: { dstt: { lessonStatus: { 1: 'completed' }, quizResults: {} } } };

test('Chỉ giảng viên tạo lớp được khóa lời mời, xem và đưa sinh viên ra khỏi lớp', async t => {
  const { origin, stop } = await start();
  t.after(stop);
  const [teacher, rival, student, late, guest] = Array.from({ length: 5 }, () => client(origin));
  await teacher('register', person('lan', 'instructor'));
  await rival('register', person('nam', 'instructor'));
  await student('register', person('chi', 'student'));
  await late('register', person('dung', 'student'));
  await student('save', { state, revision: 0 });
  const { code } = (await teacher('create', { title: 'Lớp A', courseId: 'dstt' })).classes[0];
  assert.ok((await student('join', { code, consent: true })).ok);
  const member = (await teacher('classes')).classes[0].members[0];
  assert.equal(member.read, 1);
  assert.deepEqual(Object.keys(member).sort(), ['checks', 'id', 'name', 'read', 'solved']);

  const progress=structuredClone(state);
  for (const [index,result] of [{correct:true},{correct:true,latest:false},{correct:true,latest:true}].entries()) {
    progress.progressByCourse.dstt.quizResults['q1-1']=result;
    assert.ok((await student('save',{state:progress,revision:index+1})).ok);
    assert.equal((await teacher('classes')).classes[0].members[0].solved,index===1?0:1);
  }

  for (const [who, name] of [[rival, 'giảng viên khác'], [student, 'sinh viên']]) {
    assert.equal((await who('invite', { code, open: false })).ok, false, name);
    assert.equal((await who('remove', { code, member: member.id })).ok, false, name);
  }
  assert.equal((await guest('classes')).status, 401);
  assert.equal((await teacher('classes', {}, { origin: 'http://127.0.0.1:1' })).status, 403, 'trang khác nguồn bị từ chối');
  assert.equal((await teacher('classes')).classes[0].members.length, 1);

  assert.equal((await teacher('invite', { code, open: false })).classes[0].open, 0);
  assert.equal((await late('join', { code, consent: true })).status, 403);
  assert.equal((await teacher('remove', { code, member: member.id })).classes[0].members.length, 0);
  assert.equal((await student('classes')).classes.length, 0);
  await teacher('invite', { code, open: true });
  assert.ok((await late('join', { code, consent: true })).ok);
});

test('Dữ liệu và phiên còn nguyên sau khi mở lại máy chủ, mật khẩu không lưu dạng đọc được', async t => {
  let run;
  t.after(() => run.stop()); // Đóng máy chủ trước khi xóa thư mục tạm.
  const file = temporary(t), info = person('chi', 'student');
  run = await start(file);
  const first = client(run.origin);
  await first('register', info);
  assert.equal((await first('save', { state, revision: 0 })).revision, 1);
  await run.stop();
  const bytes = fs.readFileSync(file).toString('latin1') + (fs.existsSync(file + '-wal') ? fs.readFileSync(file + '-wal', 'latin1') : '');
  assert.equal(bytes.includes(info.password), false);
  run = await start(file);
  const again = client(run.origin);
  assert.equal((await again('login', { ...info, password: 'sai-mat-khau' })).status, 401);
  assert.ok((await again('login', info)).ok);
  assert.equal((await again('save', { state, revision: 0 })).revision, 1);
  const conflict = await again('save', { state: { ...state, lastCourseId: 'xstk' }, revision: 0 });
  assert.equal(conflict.status, 409);
  assert.deepEqual(conflict.state, state, 'chỉ trả bản của chính người gửi');
});

test('Cơ sở dữ liệu tạo trước khi có nút khóa lời mời vẫn dùng được', async t => {
  let run;
  t.after(() => run.stop());
  const file = temporary(t);
  const old = new DatabaseSync(file);
  old.exec("CREATE TABLE users(id TEXT PRIMARY KEY,email TEXT UNIQUE,name TEXT,role TEXT,salt TEXT,pw BLOB,created TEXT,goal TEXT DEFAULT '',photo TEXT DEFAULT '',revision INTEGER DEFAULT 0,state TEXT DEFAULT '{}');" +
    "CREATE TABLE classes(code TEXT PRIMARY KEY,teacher TEXT REFERENCES users,title TEXT,course TEXT);" +
    "INSERT INTO users(id,email,name,role) VALUES('gv','cu@example.test','Cũ','instructor'); INSERT INTO classes VALUES('ABCDEF123456','gv','Lớp cũ','dstt')");
  old.close();
  run = await start(file);
  const student = client(run.origin);
  await student('register', person('chi', 'student'));
  assert.equal((await student('join', { code: 'ABCDEF123456', consent: true })).classes[0].title, 'Lớp cũ');
});

test('Báo lỗi khi bộ nhớ đầy và tính đúng xu hướng theo chủ đề', () => {
  const memory = new Map(), events = [];
  let full = false;
  const ctx = vm.createContext({ console, URLSearchParams, CustomEvent: class { constructor(type) { this.type = type; } }, dispatchEvent: e => events.push(e.type),
    localStorage: { getItem: k => memory.get(k) ?? null, setItem: (k, v) => { if (full) throw new Error('QuotaExceededError'); memory.set(k, v); } } });
  ctx.window = ctx;
  for (const name of ['course-registry', 'storage', 'math-render', 'data-lessons', 'data-quizzes', 'learning']) vm.runInContext(fs.readFileSync(path.join(__dirname, '../js', name + '.js'), 'utf8'), ctx);
  const store = ctx.MathHelpStorage, trend = marks => ctx.MathLearning.trendOf([...marks].map(m => ({ ok: m === '1' }))).kind;
  assert.ok(store.touchLesson(1, 'dstt') !== false);
  full = true;
  assert.ok(!store.setLessonStatus(1, 'completed', 'dstt'));
  assert.ok(events.includes('mathhelp:savefailed'));
  assert.deepEqual(['', '101', '0000011111', '1111100000', '1010110101', '110011'].map(trend), ['none', 'few', 'up', 'down', 'flat', 'few']);
});

test('Mã chỉ lưu băm, thay mã bằng mật khẩu, dùng một lần và thu hồi mọi phiên',async t=>{
  let shutdown;
  t.after(()=>shutdown?.());
  const file=temporary(t);
  const {origin,stop}=await start(file);
  shutdown=stop;
  const [a,b,guest]=Array.from({length:3},()=>client(origin));
  const info=person('khoi','student');
  const first=await a('register',info);
  assert.match(first.recovery,/^[A-F0-9]{8}(-[A-F0-9]{8}){4}$/);
  const db=new DatabaseSync(file);
  const stored=db.prepare('SELECT hash FROM recovery').get().hash;
  db.close();
  assert.equal(stored,require('node:crypto').createHash('sha256').update(first.recovery.replaceAll('-','')).digest('hex'));
  assert.equal((await a('new-recovery',{password:'khong-dung'})).ok,false);
  const next=await a('new-recovery',{password:info.password});
  assert.ok(next.recovery && next.recovery!==first.recovery);
  assert.ok((await b('login',info)).ok);
  const reset={email:info.email,recovery:first.recovery,newPassword:'test-password-moi'};
  const old=await guest('reset-password',reset);
  assert.equal(old.ok,false);
  assert.deepEqual(await guest('reset-password',{...reset,email:'unknown@example.test'}),old);
  reset.recovery=next.recovery;
  const pair=await Promise.all([guest('reset-password',reset),guest('reset-password',reset)]);
  assert.equal(pair.filter(r=>r.ok).length,1);
  assert.equal((await a('classes')).status,401);
  assert.equal((await b('classes')).status,401);
  assert.equal((await guest('reset-password',reset)).ok,false);
  assert.equal((await guest('reset-password',reset)).status,429);
  assert.equal((await a('login',info)).ok,false);
  assert.ok((await a('login',{...info,password:reset.newPassword})).ok);
});

test('Giao bài có hạn, chia sẻ chủ động, quyền đổi và xóa lớp, xóa tài khoản không mất dữ liệu người khác', async t=>{
  const {origin,stop}=await start();
  t.after(stop);
  const [teacher,rival,student]=Array.from({length:3},()=>client(origin));
  const owner=person('lan','instructor');
  const created=await teacher('register',owner);
  await rival('register',person('nom','instructor'));
  const learner=person('trang','student');
  await student('register',learner);
  const progress=structuredClone(state);
  progress.progressByCourse.dstt.quizResults['q1-2']={correct:true,latest:false,wrong:1};
  await student('save',{state:progress,revision:0});
  const {code}=(await teacher('create',{courseId:'dstt',title:'Lớp riêng'})).classes[0];
  await student('join',{code,consent:true});
  const group=async who=>(await who('classes')).classes[0];
  assert.deepEqual((await group(teacher)).stats,{shared:0,wrong:{},lessons:{}});
  await student('consent',{code,analytics:true});
  assert.deepEqual((await group(teacher)).stats,{shared:1,wrong:{'q1-2':1},lessons:{1:1}});
  await student('consent',{code,analytics:false});
  assert.equal((await group(teacher)).stats.shared,0);
  const lesson={code,kind:'lesson',lesson:2,due:Date.now()+3600000};
  const exam={code,kind:'exam',chapter:'ch1',amount:9,minutes:15,due:lesson.due+1000};
  for(const who of [rival,student]) {
    for (const action of ['assign','rename','delete-class']) assert.equal((await who(action,{...lesson,title:'Khác',confirm:true})).status,403);
  }
  for(const invalid of [{...lesson,due:Date.now()-1},{...lesson,lesson:14},{...exam,chapter:'xs1'},{...exam,amount:19}]) assert.equal((await teacher('assign',invalid)).status,400);
  for(const task of [lesson,exam]) assert.ok((await teacher('assign',task)).ok);
  assert.equal((await group(student)).tasks[1].minutes,15);
  const [first,kept]=(await group(student)).tasks;
  for(const who of [rival,student]) assert.equal((await who('unassign',{code,task:first.id})).status,403);
  assert.equal((await teacher('unassign',{code,task:'1 OR 1=1'})).status,403);
  assert.ok((await teacher('unassign',{code,task:first.id})).ok);
  assert.deepEqual((await group(student)).tasks.map(t=>t.id),[kept.id]);
  assert.ok(!(await teacher('rename',{code,title:'Tên mới'})).ok);
  await teacher('rename',{code,title:'Tên mới',confirm:true});
  assert.equal((await group(student)).title,'Tên mới');
  assert.ok(!(await teacher('delete-class',{code})).ok);
  await teacher('delete-class',{code,confirm:true});
  assert.equal((await student('classes')).classes.length,0);
  const second=(await teacher('create',{courseId:'dstt',title:'Lớp khác'})).classes[0];
  await student('join',{code:second.code,consent:true});
  await teacher('assign',{...lesson,code:second.code});
  const deletion={password:owner.password,confirm:true};
  assert.equal((await student('delete-account',{...deletion,owner:created.user.id})).status,403);
  assert.ok(!(await teacher('delete-account',{password:'sai-roi',confirm:true})).ok);
  assert.ok(!(await teacher('delete-account',{password:owner.password})).ok);
  assert.ok((await teacher('delete-account',deletion)).ok);
  assert.equal((await teacher('classes')).status,401);
  assert.equal((await teacher('login',owner)).ok,false);
  assert.equal((await student('classes')).classes.length,0);
  assert.deepEqual((await student('save',{revision:0,state})).state,progress);
  assert.ok((await student('delete-account',{password:learner.password,confirm:true})).ok);
});

test('Nâng cấp bản cũ còn đăng nhập được, bảo toàn tiến độ, mã lớp và mặc định từ chối phân tích',async t=>{
  let shutdown;
  t.after(()=>shutdown?.());
  const file=temporary(t);
  const db=new DatabaseSync(file);
  const info=person('truoc','student');
  db.exec("CREATE TABLE users(id TEXT PRIMARY KEY,email TEXT UNIQUE,name TEXT,role TEXT,salt TEXT,pw BLOB,created TEXT,goal TEXT DEFAULT '',photo TEXT DEFAULT '',revision INTEGER DEFAULT 0,state TEXT DEFAULT '{}');"+
    "CREATE TABLE classes(code TEXT PRIMARY KEY,teacher TEXT REFERENCES users,title TEXT,course TEXT);"+
    "CREATE TABLE members(code TEXT REFERENCES classes,uid TEXT REFERENCES users,PRIMARY KEY(code,uid));"+
    "INSERT INTO users(id,email,name,role) VALUES('t','teacher@example.test','Cô','instructor');INSERT INTO classes VALUES('ABCDEF123456','t','Giữ lớp','dstt');");
  const pw=require('node:crypto').scryptSync(info.password,'salt',64,{N:32768,r:8,p:3,maxmem:64*1024*1024});
  db.prepare('INSERT INTO users(id,email,name,role,salt,pw,revision,state) VALUES(?,?,?,?,?,?,?,?)').run('st',info.email,info.fullName,info.role,'salt',pw,17,JSON.stringify(state));
  db.exec("INSERT INTO members VALUES('ABCDEF123456','st')");
  db.close();
  const {origin,stop}=await start(file);
  shutdown=stop;
  const user=client(origin);
  assert.equal((await user('login',info)).user.id,'st');
  const group=(await user('classes')).classes[0];
  assert.equal(group.analytics,0);
  assert.equal(group.title,'Giữ lớp');
  const original=await user('save',{revision:1,state:{...state,lastCourseId:'xstk'}});
  assert.equal(original.revision,17);
  assert.deepEqual(original.state,state);
  assert.ok((await user('new-recovery',{password:info.password})).recovery);
});
