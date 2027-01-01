'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {createServer}=require('../server.cjs');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const open=memory=>{
  const ctx=vm.createContext({localStorage:{getItem:k=>memory.get(k),setItem:(k,v)=>memory.set(k,v)}});
  ctx.window=ctx;
  for (const name of ['course-registry','storage']) vm.runInContext(fs.readFileSync(path.join(__dirname,'../js',name+'.js'),'utf8'),ctx);
  return ctx.MathHelpStorage;
};
test('Hồ sơ mẫu, khách và người dùng cũ có không gian độc lập',()=>{
  const mem=new Map(),s=open(mem);
  s.addFeedback({name:'guest',message:'guest note'});
  s.loginQuickDemo('student');
  assert.equal(s.getState().feedbackNotes.length,0);
  s.touchLesson(3,'dstt'); s.addFeedback({message:'private note'});
  s.updateSettings({theme:'dark'});
  s.loginQuickDemo('instructor');
  assert.equal(s.getSummary('dstt').started,false);
  assert.equal(s.getSettings().theme,'light');
  assert.doesNotMatch(s.exportAllData(),/private note|guest note|accounts|passwordHash/);
  s.logoutAccount();
  assert.equal(s.getState().feedbackNotes[0].message,'guest note');
  s.loginQuickDemo('student');
  assert.equal(open(mem).getState().feedbackNotes[0].message,'private note');
  assert.equal(open(mem).getProgress('dstt').lastLessonId,3);
});

test('Tài khoản máy chủ, đồng bộ hai phiên, lớp theo lời mời và quyền riêng tư',async t=>{
  const server=createServer(()=>({key:''}));
  await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
  t.after(()=>server.close());
  const origin='http://127.0.0.1:'+server.address().port;
  function client() {
    let cookie='', owner;
    const call=async (action,values={})=>{
      const response=await fetch(origin+'/api/account/'+action,{method:'POST',headers:{'Content-Type':'application/json',origin,cookie},body:JSON.stringify({owner,...values})});
      const data=await response.json();
      if(response.headers.has('set-cookie')) cookie=response.headers.get('set-cookie').split(';')[0];
      if(data.user) owner=data.user.id;
      return data;
    };
    call.state=async()=>{
      const html=await (await fetch(origin+'/',{headers:{cookie}})).text();
      return JSON.parse(html.match(/id="mh-session">(.+?)<\/script>/)[1]);
    };
    return call;
  }
  const a=client(),b=client(),other=client(),teacher=client();
  const info={email:'student@example.test',password:'fake-training-password',role:'student',fullName:'Student'};
  const enrolled=await a('register',info);
  assert.ok(enrolled.ok);
  assert.ok((await teacher('register',{...info,email:'teacher@example.test',role:'instructor'})).ok);
  assert.ok((await other('register',{...info,email:'other@example.test',role:'instructor'})).ok);
  assert.equal((await a('create',{title:'Lớp',courseId:'dstt'})).ok,false);
  const code=(await teacher('create',{title:'Lớp',courseId:'dstt'})).classes[0].code;
  assert.equal((await a('join',{code})).ok,false);
  assert.ok((await a('join',{code,consent:true})).ok);
  const state={lastCourseId:'dstt',settings:{theme:'dark'},feedbackNotes:[{message:'Nội dung riêng </script>'}],progressByCourse:{dstt:{lessonStatus:{1:'completed'},quizResults:{'q9-1':{correct:true}}}}};
  state.progressByCourse.dstt.checks={1:{correct:true,latest:false},2:{correct:true,latest:true}};
  assert.ok((await a('save',{state,revision:0})).ok);
  assert.equal((await a('save',{state,revision:0})).revision,1,'gửi lại đúng bản đã lưu không báo xung đột');
  const stale=await a('save',{state:{...state,lastCourseId:'xstk'},revision:0});
  assert.equal(stale.ok,false);
  assert.equal(stale.conflict,true);
  assert.equal((await other('save',{owner:enrolled.user.id,state,revision:0})).ok,false);
  assert.ok((await b('login',info)).ok);
  assert.deepEqual((await b.state()).state,state);
  assert.equal((await other('classes')).classes.length,0);
  const result=await teacher('classes');
  assert.equal(result.classes[0].members[0].solved,1);
  assert.equal(result.classes[0].members[0].checks,1);
  assert.doesNotMatch(JSON.stringify(result),/riêng|example.test|cookie|salt/);
  assert.ok((await a('leave',{code})).ok);
  assert.equal((await teacher('classes')).classes[0].members.length,0);
  assert.ok((await a('password',{currentPassword:info.password,newPassword:'second-training-password'})).ok);
  assert.equal((await b.state()).user,undefined);
  assert.equal((await b('login',info)).ok,false);
  assert.ok((await b('login',{...info,password:'second-training-password'})).ok);
  assert.ok((await a('logout')).ok);
  assert.equal((await a.state()).user,undefined);
  assert.equal((await a('classes')).ok,false);
});
