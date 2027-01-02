const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const root = path.join(__dirname,'..');
const read = p => fs.readFileSync(path.join(root,p),'utf8');
const folders = {dstt:'dai-so-tuyen-tinh', gthmb:'giai-tich-ham-mot-bien'};
function reader(course,db) {
  const ctx = {document:{documentElement:{dataset:{course}}},crypto:globalThis.crypto,btoa,TextEncoder,
    localStorage:{getItem:k=>db.get(k),setItem:(k,v)=>db.set(k,v)}};
  ctx.window=ctx;
  vm.createContext(ctx);
  vm.runInContext(read('shared/storage.js'),ctx);
  return ctx;
}

test('both subjects load every lesson, both reading modes and all quiz questions',()=>{
  for(const [course,dir] of Object.entries(folders)) {
    const ctx=reader(course,new Map());
    for(const name of ['math-render',...(course==='dstt'?['math-engine','data-lessons','data-quizzes']:['data-lessons']),'lesson-reader']){
      vm.runInContext(read(dir+'/js/'+name+'.js'),ctx,{filename:name});
    }
    assert.equal(ctx.MATHHELP_LESSONS.length,13);
    assert.equal(ctx.MATHHELP_QUIZZES.length,course==='dstt'?16:30);
    const seen=new Set();
    for(const lesson of ctx.MATHHELP_LESSONS){
      assert(!seen.has(lesson.id));
      seen.add(lesson.id);
      const steps=ctx.MathLessonReader.buildSteps(lesson,true);
      assert(steps.length>3);
      assert(lesson.quickCheck);
      assert(steps.every(step=>ctx.MathLessonReader.sectionHTML(step,true).includes(step.html)));
    }
  }
});

test('all static assets, links, known fragment IDs and script syntax',()=>{
  for(const dir of Object.values(folders)){
    for(const entry of ['index','app','settings','register','login','choose']){
      const html = read(dir+'/'+entry+'.html');
      const ids = Array.from(html.matchAll(/\sid="([^"]+)"/g),m=>m[1]);
      assert.equal(ids.length,new Set(ids).size,entry+' has duplicate ids');
      for(const m of html.matchAll(/\s(href|src)="([^"]+)"/g)){
        const url = new URL(m[2],'http://localhost/'+dir+'/'+entry+'.html');
        const file = url.pathname.slice(1);
        assert(fs.existsSync(path.join(root,file)),entry+' '+file);
        if(file.endsWith('.js')) new vm.Script(read(file),{filename:file});
        if(url.hash&&!url.hash.startsWith('#/')){
          const fragment=url.hash.slice(1);
          if(file.endsWith('settings.html')) assert(read(file).includes('id="sec-'+fragment+'"')||read(file).includes('id="'+fragment+'"'),m[2]);
          else assert(read(file).includes('id="'+fragment+'"'),m[2]);
        }
      }
    }
  }
});

test('progress, notes, correct answers and goals are isolated for two courses and two users',async()=>{
  const db=new Map();
  const a=reader('dstt',db).MathHelpStorage,b=reader('gthmb',db).MathHelpStorage;
  const profile={fullName:'Test local',email:'test@example.test',password:'Synthetic8!'};
  assert((await a.registerAccount(profile)).ok);
  assert.equal(a.getCurrentUser().id,b.getCurrentUser().id);
  const id=a.getCurrentUser().id;
  a.setLessonStatus(7,'completed');
  a.recordQuizResult('sample',true);
  a.addFeedback({name:'Test',topic:'Toán',message:'Ghi chú kiểm thử'});
  b.touchLesson(3);
  b.updateProfile({goal:'Ôn tích phân'});
  b.updateSettings({theme:'dark'});
  assert.equal(a.getSettings().theme,'dark');
  assert.equal(b.getLessonStatus(7),'not_started');
  assert.equal(b.getState().feedbackNotes.length,0);
  assert.equal(b.getState().lastLessonId,3);
  assert.notEqual(a.getCurrentUser().goal,b.getCurrentUser().goal);
  assert.equal(a.getCourseProgress('dstt').completed,1);
  assert(!b.importProgressAndSettings(a.exportAllData()).ok);
  assert(!a.exportAllData().includes('passwordHash'));
  assert(a.logoutAccount());
  assert.equal(b.getCurrentUser(),null);
  assert.equal(b.getCourseProgress('dstt').completed,0);
  assert(b.loginQuickDemo('student').ok);
  assert.equal(a.getLessonStatus(7),'not_started');
  assert.equal(a.getState().feedbackNotes.length,0);
  assert.equal(Object.keys(a.getState().quizResults).length,0);
  assert(!a.updateProfile({fullName:' '}).ok);
  b.logoutAccount();
  assert(!(await b.registerAccount(profile)).ok);
  assert((await b.loginAccount({identifier:profile.email,password:profile.password})).ok);
  assert.equal(a.getCurrentUser().id,id);
  assert(a.getState().quizResults.sample.correct);
  assert.equal(a.getState().feedbackNotes.length,1);
  assert.equal(a.getLessonStatus(7),'completed');
  assert((await a.changePassword(profile.password,'Synthetic9!')).ok);
  a.logoutAccount();
  assert(!(await b.loginAccount({identifier:profile.email,password:profile.password})).ok);
  assert((await b.loginAccount({identifier:profile.email,password:'Synthetic9!'})).ok);
  assert(![...db.values()].join('').includes('Synthetic'));
});
