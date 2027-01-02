'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = __dirname;
const read = name=>fs.readFileSync(path.join(root,name),'utf8');
const store=new Map();
const app = { localStorage: {getItem:key=>store.get(key),setItem:(key,value)=>store.set(key,value)} };
app.window=app;
vm.createContext(app);
for(const f of ['math-render','storage','data-lessons','lesson-reader','models-3d','lesson-lab']){
  vm.runInContext(read('js/'+f+'.js'),app,{filename:f});
}
const {MATHHELP_LESSONS:lessons,MATHHELP_QUIZZES:quiz,MathHelpStorage:state,MathLessonReader:reader,MathLab:lab}=app;
assert.equal(lessons.length,13);
assert.equal(quiz.length,30);
assert.equal(new Set(quiz.map(q=>q.id)).size,quiz.length);
assert.equal(new Set(quiz.filter(q=>q.exam).map(q=>q.exam)).size,4);
for (const q of [...quiz,...lessons.map(l=>l.quickCheck)]){
  assert.ok(q.questionHTML&&q.hint&&q.explanation);
  assert.equal(new Set(q.options.map(o=>o.text)).size,4,q.questionHTML);
  assert.equal(q.options.filter(o=>o.correct).length,1);
}
let pg=2;
lessons.forEach((l,i)=>{
  assert.equal(l.id,i+1);
  const range=l.pages.split('–').map(Number);
  assert.equal(range[0],pg);
  pg=range[1]+1;
  assert.ok(l.sections.length>=3);
  assert.equal(l.examples.length,2);
  assert.ok(l.examples.every(e=>e.stepsHTML.length>=2&&e.statementHTML));
  assert.ok(quiz.filter(q=>q.lessonId===l.id).length>=2);
  assert.ok(l.relatedTools[0].route.endsWith('?preset='+l.id));
  for(const notes of [true,false]){
    const parts=reader.buildSteps(l,notes);
    assert.equal(parts.length,new Set(parts.map(p=>p.id)).size);
    assert.equal(parts.some(p=>p.id==='sec-cautions'),notes);
    for(const step of parts){
      for(const full of [false,true]){
        const html=reader.sectionHTML(step,full);
        assert.ok(html.includes(step.html));
        assert.doesNotMatch(html,/undefined|NaN|\[object Object\]/);
      }
    }
    for(const s of l.sections){
      assert.ok(reader.formulas(l).some(r=>r.text===s.formula&&r.targets.includes(s.id)));
    }
  }
  assert.doesNotMatch(lab.evaluate(l.id,1),/undefined|NaN/);
});
assert.equal(pg,101);
assert.match(lab.evaluate(3,1),/2x − 1/);
assert.match(lab.evaluate(7,8),/3.1875/);
assert.match(lab.evaluate(10,2),/10.66667/);
assert.match(lab.evaluate(11,0),/3.14159/);
assert.match(lab.evaluate(12,9),/0.9/);
assert.ok(Math.abs(lab.taylor(2,9)-Math.sin(2))<1e-10);
assert.equal(state.getCurrentUser(),null);
const testAccount={email:'math@example.invalid',fullName:'Kiểm thử',password:'demo-MathHelp'};
assert.ok(state.registerAccount(testAccount).ok);
state.logoutAccount();
assert.ok(state.loginAccount(testAccount).ok);
state.updateSettings({theme:'dark'});
assert.equal(state.getSettings().theme,'dark');
state.setLessonStatus(8,'completed');
assert.equal(state.getLessonStatus(8),'completed');
assert.deepEqual([...store.keys()],['mathhelp_calculus_v1']);
console.log('OK · 13 bài, '+lessons.reduce((n,l)=>n+l.sections.length,0)+' mục lý thuyết, 26 ví dụ, 13 tự kiểm tra, 30 câu luyện tập, 4 đề chọn lọc, hồ sơ và cài đặt.');
for(const f of fs.readdirSync(path.join(root,'js'))){
  const src=read('js/'+f);
  new vm.Script(src,{filename:f});
  assert.doesNotMatch(src,/https?:\/\/|fetch\(|XMLHttpRequest|Gemini|Đại số tuyến tính|SVD|Cholesky/i);
}
async function checkServer(){
  const server=require('./server.cjs');
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  try{
    const origin='http://127.0.0.1:'+server.address().port+'/';
    const assets=new Set(['assets/images/hero-3d-crystal.jpg']);
    for(const f of ['index','login','register','settings','app']){
      const html=read(f+'.html');
      assets.add(f+'.html');
      for(const [,ref] of html.matchAll(/(?:src|href)="([^"#?]+)/g))assets.add(ref);
    }
    for(const f of assets){
      assert.match(f,/^[\w./-]+$/);
      const r=await fetch(origin+f);
      assert.equal(r.status,200,f);
      assert.ok((await r.arrayBuffer()).byteLength>0);
    }
    for(const f of ['server.cjs','test.cjs','MASTER_PROMPT_GIAI_TICH.md'])assert.equal((await fetch(origin+f)).status,404);
    console.log('OK · '+assets.size+' tài nguyên giao diện cục bộ, không công khai mã máy chủ và tài liệu soạn bài.');
  } finally {server.close()}
}
checkServer().catch(err=>{console.error(err);process.exitCode=1});
