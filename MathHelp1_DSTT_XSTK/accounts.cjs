'use strict';
// Máy chủ nội bộ. Mọi truy vấn lớp đều giới hạn theo phiên, không dùng vai trò do giao diện gửi.
const { DatabaseSync } = require('node:sqlite');
const { randomBytes, scrypt, timingSafeEqual, createHash } = require('node:crypto');
const derive = require('node:util').promisify(scrypt);
require('./js/course-registry.js');
const Courses = global.MathHelpCourses;
const token = n => randomBytes(n).toString('hex');
const digest = value => createHash('sha256').update(value).digest('hex');
const text = (v, max) => typeof v === 'string' ? v.trim().slice(0, max) : '';
const record = v => !!v && typeof v === 'object' && !Array.isArray(v);
const lifetime = 7 * 86400;
const secret = async (password, salt) => derive(password, salt, 64, { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 });
const validPassword = pw => typeof pw === 'string' && pw.length >= 8 && pw.length <= 256;
const profile = u => ({id:u.id, fullName:u.name, email:u.email, username:u.email.split('@')[0],
  role:u.role, goal:u.goal, photo:u.photo, createdAt:u.created});
const sessionId = req => digest((req.headers.cookie || '').match(/(?:^|;\s*)mh_sid=([a-f0-9]{64})(?:;|$)/)?.[1] || '');

function openAccounts(filename) {
  const db = new DatabaseSync(filename);
  db.exec("PRAGMA foreign_keys=ON; PRAGMA busy_timeout=3000;" +
    "CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY,email TEXT UNIQUE,name TEXT,role TEXT,salt TEXT,pw BLOB,created TEXT,goal TEXT DEFAULT '',photo TEXT DEFAULT '',revision INTEGER DEFAULT 0,state TEXT DEFAULT '{}');" +
    "CREATE TABLE IF NOT EXISTS sessions(sid TEXT PRIMARY KEY,uid TEXT REFERENCES users,expires INTEGER);" +
    "CREATE TABLE IF NOT EXISTS classes(code TEXT PRIMARY KEY,teacher TEXT REFERENCES users,title TEXT,course TEXT);" +
    "CREATE TABLE IF NOT EXISTS members(code TEXT REFERENCES classes,uid TEXT REFERENCES users,PRIMARY KEY(code,uid));");
  // Cơ sở dữ liệu tạo trước khi có nút khóa lời mời được thêm cột, dữ liệu cũ giữ nguyên.
  if (!db.prepare('PRAGMA table_info(classes)').all().some(c => c.name === 'open')) db.exec('ALTER TABLE classes ADD COLUMN open INTEGER DEFAULT 1');
  if (!db.prepare('PRAGMA table_info(members)').all().some(c=>c.name==='analytics')) {
    db.exec('ALTER TABLE members ADD COLUMN analytics INTEGER NOT NULL DEFAULT 0');
  }
  db.exec('CREATE TABLE IF NOT EXISTS assignments(id INTEGER PRIMARY KEY,code TEXT REFERENCES classes ON DELETE CASCADE,lesson INTEGER,chapter TEXT,amount INTEGER,minutes INTEGER,due INTEGER NOT NULL)');
  const one = (sql,...args) => db.prepare(sql).get(...args);
  const all = (sql,...args) => db.prepare(sql).all(...args);
  const run = (sql,...args) => db.prepare(sql).run(...args);
  const current = req => one('SELECT u.* FROM users u JOIN sessions s ON u.id=s.uid WHERE s.sid=? AND expires>?',sessionId(req), Date.now());
  const getUser = id => one('SELECT * FROM users WHERE id=?',id);
  db.exec('CREATE TABLE IF NOT EXISTS recovery(uid TEXT PRIMARY KEY REFERENCES users ON DELETE CASCADE, hash TEXT NOT NULL)');
  function transaction(fn) {
    db.exec('BEGIN IMMEDIATE');
    try { const value=fn(); db.exec('COMMIT'); return value; }
    catch (error) { db.exec('ROLLBACK'); throw error; }
  }
  function issue(uid) {
    const code=token(20).toUpperCase();
    run('INSERT OR REPLACE INTO recovery(uid,hash) VALUES(?,?)',uid,digest(code));
    return code.match(/.{8}/g).join('-');
  }
  const resets=[];
  function resetLimit() {
    const now=Date.now();
    while (resets.length && resets[0]<=now-60000) resets.shift();
    if(resets.length>=5) return true;
    resets.push(now);
    return false;
  }
  const attempts = [];
  // Giới hạn chung cho mọi thao tác phải băm mật khẩu.
  function tooMany() {
    while (attempts.length && attempts[0]<Date.now()-60000) attempts.shift();
    return attempts.length>=24 || !attempts.push(Date.now());
  }
  function setCookie(res, id) {
    res.setHeader('Set-Cookie', 'mh_sid=' + id + '; Path=/; HttpOnly; SameSite=Strict; Max-Age=' + (id ? lifetime : 0));
  }
  function bootstrap(req) {
    const user = current(req);
    return user ? {user:profile(user), revision:user.revision, state:JSON.parse(user.state)} : {};
  }
  async function api(action,req,res,json) {
    const fail = (code, error) => json(code,{ok:false,error});
    const ok = (data={}) => json(200,{ok:true,...data});
    if (req.method !== 'POST' || req.headers.origin !== 'http://' + req.headers.host ||
        req.headers['content-type']?.split(';')[0] !== 'application/json') return fail(403,'Yêu cầu không hợp lệ.');
    let input;
    try {
      const chunks = [];
      let length=0;
      for await (const chunk of req) {
        length+=chunk.length;
        if (length>256000) return fail(413,'Dữ liệu vượt dung lượng cho phép.');
        chunks.push(chunk);
      }
      input=JSON.parse(Buffer.concat(chunks).toString());
      if (!record(input)) throw Error();
    } catch { return fail(400,'Không đọc được dữ liệu.'); }
    const {password,role,courseId}=input;
    const name=text(input.fullName,90);
    const user=current(req);
    const invalid = () => fail(400,'Kiểm tra lại dữ liệu đã nhập.');
    const denied = () => fail(403,'Bạn không có quyền thực hiện thao tác này.');
    if (action==='reset-password') {
      if (resetLimit() || tooMany()) return fail(429,'Vui lòng thử lại sau một phút.');
      if (!validPassword(input.newPassword)) return fail(400,'Mật khẩu mới cần từ 8 đến 256 ký tự.');
      const email=text(input.email,254).toLowerCase();
      const proof=digest(text(input.recovery,64).replaceAll('-','').toUpperCase());
      const salt=token(16), hash=await secret(input.newPassword,salt);
      // Xác thực và tiêu thụ mã trong cùng giao dịch, kể cả khi nhận hai yêu cầu cùng lúc.
      const changed=transaction(()=>{
        const account=one('SELECT uid FROM recovery r JOIN users u ON u.id=r.uid WHERE u.email=? AND r.hash=?',email,proof);
        if(!account) return false;
        run('DELETE FROM recovery WHERE uid=?',account.uid);
        run('UPDATE users SET salt=?,pw=? WHERE id=?',salt,hash,account.uid);
        run('DELETE FROM sessions WHERE uid=?',account.uid);
        return true;
      });
      return changed ? ok() : fail(400,'Thông tin khôi phục không hợp lệ hoặc mã đã hết hiệu lực.');
    }
    if (action==='login'||action==='register') {
      if (tooMany()) return fail(429,'Vui lòng thử lại sau một phút.');
      const email=text(input.email || input.identifier,254).toLowerCase();
      if (!email || typeof password!=='string'||password.length>256) return invalid();
      let account;
      if (action==='register') {
        if (name.length<2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !['student','instructor'].includes(role)) return invalid();
        if (!validPassword(password)) return fail(400,'Mật khẩu cần từ 8 đến 256 ký tự.');
        const salt=token(16), id=token(16), hash=await secret(password,salt);
        const result=run('INSERT OR IGNORE INTO users(id,email,name,role,salt,pw,created) VALUES(?,?,?,?,?,?,?)',id,email,name,role,salt,hash,new Date().toISOString());
        if (!result.changes) return fail(400,'Không thể tạo tài khoản với thông tin này. Kiểm tra dữ liệu hoặc dùng chức năng khôi phục.');
        account=getUser(id);
      } else {
        account=one('SELECT * FROM users WHERE email=?',email);
        const hash=await secret(password,account?.salt || token(16));
        if (!account || !timingSafeEqual(hash,account.pw) || getUser(account.id)?.salt!==account.salt) return fail(401,'Email hoặc mật khẩu không khớp.');
      }
      const id=token(32);
      run('DELETE FROM sessions WHERE sid=? OR expires<=?',sessionId(req),Date.now());
      run('INSERT INTO sessions VALUES(?,?,?)',digest(id),account.id,Date.now()+lifetime*1000);
      setCookie(res,id);
      return ok({user:profile(account),lastCourseId:JSON.parse(account.state).lastCourseId,
        ...(action==='register' && {recovery:issue(account.id)})});
    }
    if (!user) return fail(401,'Phiên đã hết hạn. Hãy đăng nhập lại.');
    if (input.owner!==user.id) return denied();
    if (action==='new-recovery' || action==='delete-account') {
      if (tooMany()) return fail(429,'Vui lòng thử lại sau một phút.');
      if (typeof password!=='string' || password.length>256 || !timingSafeEqual(await secret(password,user.salt),user.pw)) return fail(400,'Mật khẩu hiện tại không đúng.');
      if (current(req)?.salt!==user.salt) return denied();
      if (action==='new-recovery') return ok({recovery:issue(user.id)});
      if (input.confirm!==true) return invalid();
      transaction(()=>{
        run('DELETE FROM members WHERE uid=? OR code IN (SELECT code FROM classes WHERE teacher=?)',user.id,user.id);
        run('DELETE FROM classes WHERE teacher=?',user.id);
        run('DELETE FROM sessions WHERE uid=?',user.id);
        run('DELETE FROM users WHERE id=?',user.id);
      });
      setCookie(res,'');
      return ok();
    }
    if (action==='logout') {
      run('DELETE FROM sessions WHERE sid=?',sessionId(req));
      setCookie(res,'');
      return ok();
    }
    if (action==='save') {
      const s=input.state;
      if (!record(s)||!record(s.progressByCourse)||!record(s.settings)||!Array.isArray(s.feedbackNotes)||!Courses.isKnown(s.lastCourseId)) return invalid();
      const data=JSON.stringify({lastCourseId:s.lastCourseId, progressByCourse:s.progressByCourse, feedbackNotes:s.feedbackNotes.slice(0,15), settings:s.settings});
      // Trình duyệt gửi lại đúng bản đã nhận, ví dụ khi chuyển trang lúc đang lưu.
      if (data===user.state) return ok({revision:user.revision});
      if (user.revision!==input.revision) return json(409,{ok:false,conflict:true,revision:user.revision,state:JSON.parse(user.state),error:'Dữ liệu đã đổi ở phiên khác. Hãy tải lại để nhận bản mới.'});
      run('UPDATE users SET state=?,revision=revision+1 WHERE id=?', data,user.id);
      return ok({revision:user.revision+1});
    }
    if (action==='profile') {
      if (name.length<2 || (input.photo && (typeof input.photo!=='string'|| input.photo.length>100000 || !/^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(input.photo)))) return invalid();
      run('UPDATE users SET name=?, goal=?, photo=? WHERE id=?',name,text(input.goal,300),input.photo||'',user.id);
      return ok({user:profile(getUser(user.id))});
    }
    if (action==='password') {
      if (!validPassword(input.newPassword)||typeof input.currentPassword!=='string'||input.newPassword===input.currentPassword) return fail(400,'Dùng mật khẩu mới từ 8 đến 256 ký tự.');
      if (input.currentPassword.length>256) return invalid();
      if (tooMany()) return fail(429,'Vui lòng thử lại sau một phút.');
      if (!timingSafeEqual(await secret(input.currentPassword,user.salt),user.pw)) return fail(400,'Mật khẩu hiện tại không đúng.');
      const salt=token(16), hash=await secret(input.newPassword,salt);
      if (!current(req) || !run('UPDATE users SET salt=?,pw=? WHERE id=? AND salt=?',salt,hash,user.id,user.salt).changes) return denied();
      run('DELETE FROM recovery WHERE uid=?',user.id);
      run('DELETE FROM sessions WHERE uid=? AND sid<>?',user.id,sessionId(req));
      return ok();
    }
    const code=text(input.code,32).toUpperCase();
    const teacher=user.role==='instructor';
    if (action==='create') {
      const title=text(input.title,80);
      if (!teacher) return denied();
      if (!title || !Courses.isKnown(courseId)) return invalid();
      run('INSERT INTO classes(code,teacher,title,course) VALUES(?,?,?,?)',token(6).toUpperCase(),user.id,title,courseId);
    } else if (action==='join') {
      if (teacher||input.consent!==true) return denied();
      const group=one('SELECT open FROM classes WHERE code=?',code);
      if (!group) return fail(404,'Không tìm thấy mã lớp.');
      if (!group.open) return fail(403,'Lớp này đang khóa lời mời. Hãy hỏi giảng viên của bạn.');
      run('INSERT OR IGNORE INTO members(code,uid) VALUES(?,?)',code,user.id);
    } else if (action==='leave') {
      run('DELETE FROM members WHERE code=? AND uid=?',code,user.id);
    } else if (action==='consent') {
      if (teacher || typeof input.analytics!=='boolean') return denied();
      if (!run('UPDATE members SET analytics=? WHERE code=? AND uid=?',Number(input.analytics),code,user.id).changes) return denied();
    } else if (action==='unassign') {
      // Chỉ bỏ được bài đã giao trong lớp do chính giảng viên này tạo.
      if (!teacher || !Number.isSafeInteger(input.task) ||
          !run('DELETE FROM assignments WHERE id=? AND code IN (SELECT code FROM classes WHERE code=? AND teacher=?)',input.task,code,user.id).changes) return denied();
    } else if (['assign','rename','delete-class'].includes(action)) {
      const group=one('SELECT course FROM classes WHERE code=? AND teacher=?',code,user.id);
      if (!teacher || !group) return denied();
      if (action==='assign') {
        const course=Courses.get(group.course);
        if (!Number.isSafeInteger(input.due) || input.due<=Date.now() || input.due>8640000000000000) return fail(400,'Chọn hạn nộp trong tương lai.');
        if (input.kind==='lesson' && course.lessonIds.includes(input.lesson)) {
          run('INSERT INTO assignments(code,lesson,due) VALUES(?,?,?)',code,input.lesson,input.due);
        } else if (input.kind==='exam' && Courses.validExam(course,input)) {
          run('INSERT INTO assignments(code,chapter,amount,minutes,due) VALUES(?,?,?,?,?)',code,input.chapter,input.amount,input.minutes,input.due);
        } else return invalid();
      } else {
        if (input.confirm!==true) return invalid();
        if (action==='rename') {
          const title=text(input.title,80);
          if (!title) return invalid();
          run('UPDATE classes SET title=? WHERE code=?',title,code);
        } else transaction(()=>{
          run('DELETE FROM members WHERE code=?',code);
          run('DELETE FROM classes WHERE code=?',code);
        });
      }
    } else if (action==='invite'||action==='remove') {
      // Chỉ giảng viên tạo lớp được khóa lời mời hoặc đưa sinh viên ra khỏi lớp. Bài học của sinh viên không bị xóa.
      if (!teacher || !one('SELECT code FROM classes WHERE code=? AND teacher=?',code,user.id)) return denied();
      if (action==='invite') run('UPDATE classes SET open=? WHERE code=?',input.open===true?1:0,code);
      else run('DELETE FROM members WHERE code=? AND uid=?',code,text(input.member,64));
    } else if (action!=='classes') return fail(404,'Không có thao tác này.');
    const classes=teacher ? all('SELECT code,title,course,open FROM classes WHERE teacher=?',user.id)
      : all('SELECT c.title,c.course,c.code,m.analytics FROM classes c JOIN members m ON c.code=m.code WHERE m.uid=?',user.id);
    for (const group of classes) {
      group.tasks=all('SELECT id,lesson,chapter,amount,minutes,due FROM assignments WHERE code=? ORDER BY due',group.code);
      if (!teacher) continue;
      const course=Courses.get(group.course);
      const stats=group.stats={shared:0,wrong:{},lessons:{}};
      const last=r=>(r?.latest ?? r?.correct)===true;
      const firm=r=>last(r) && r.firm!==false;
      group.members=all('SELECT u.id,u.name,u.state,m.analytics FROM users u JOIN members m ON m.uid=u.id WHERE m.code=?',group.code).map(u=>{
        const state=JSON.parse(u.state);
        const p=state.progressByCourse?.[course.id] || (course.id==='dstt' ? state : {});
        if (u.analytics) {
          stats.shared++;
          for (const id of course.quizIds) {
            const row=p.quizResults?.[id];
            if (row && !last(row)) stats.wrong[id]=(stats.wrong[id]||0)+1;
          }
          for (const lesson of course.lessonIds) {
            const results=course.quizIds.filter(id=>Number(id.match(/q(\d+)-/)[1])===lesson).map(id=>p.quizResults?.[id]);
            const check=p.checks?.[lesson];
            if (!check && !p.lessonStatus?.[lesson] && !results.some(Boolean)) continue;
            if (!firm(check) || p.lessonStatus?.[lesson]!=='completed' || !results.every(firm)) {
              stats.lessons[lesson]=(stats.lessons[lesson]||0)+1;
            }
          }
        }
        return {id:u.id,name:u.name,read:course.lessonIds.filter(id=>p.lessonStatus?.[id]==='completed').length,
          checks:course.lessonIds.filter(id=>last(p.checks?.[id])).length,
          solved:course.quizIds.filter(id=>last(p.quizResults?.[id])).length};
      });
    }
    return ok({classes});
  }
  return {bootstrap,api,close:()=>db.close()};
}
module.exports={openAccounts};
