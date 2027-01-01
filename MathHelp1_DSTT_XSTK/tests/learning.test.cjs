'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function open() {
  const memory = new Map();
  const ctx = vm.createContext({
    console, URLSearchParams, CustomEvent: class {}, dispatchEvent() {},
    localStorage: { getItem:k=>memory.get(k) ?? null, setItem:(k,v)=>memory.set(k,v) }
  });
  ctx.window = ctx;
  for (const name of ['course-registry','storage','math-render','data-lessons','data-quizzes','xstk-lessons','xstk-quizzes','learning']) {
    vm.runInContext(fs.readFileSync(path.join(__dirname,'../js',name+'.js'),'utf8'),ctx,{filename:name});
  }
  const wait=ms=>vm.runInContext('{const at=Date.now()+'+ms+';Date.now=()=>at}',ctx);
  return {wait, courses:ctx.MathHelpCourses, store:ctx.MathHelpStorage, learning:ctx.MathLearning};
}

test('Hai môn có đủ bài luyện, mức độ Đại số và đường dẫn theo chương', () => {
  const {courses}=open();
  for (const id of ['dstt','xstk']) {
    const course=courses.get(id);
    const {lessons,quizzes}=courses.data(id);
    assert.equal(quizzes.length,id==='dstt'?78:84);
    assert.deepEqual(Array.from(quizzes,q=>q.id).sort(), Array.from(course.quizIds).sort());
    for (const chapter of course.chapters)
      assert.ok(courses.parse(courses.href(id,'/practice?chapter='+chapter.id)).valid);
    for (const lesson of lessons) {
      assert.equal(lesson.quickCheck.options.filter(o=>o.correct).length,1);
      const list=quizzes.filter(q=>q.lessonId===lesson.id);
      assert.equal(list.length,6);
      assert.deepEqual(new Set(list.map(q=>q.level)),new Set(['Nhận biết','Thông hiểu','Vận dụng']));
      for (const q of list) {
        assert.ok(q.hint && q.solutionHTML);
        if(q.type==='mcq')assert.equal(q.options.filter(o=>o.correct).length,1);
        else assert.ok(Number.isFinite(q.answer));
      }
    }
  }
});

test('Đáp án 18 câu nhập số Đại số mới khớp phép tính', () => {
  const {courses}=open();
  const expected = {1:[2-4+6,4*(2*5+3*8)],2:[(5+4)/3,(2*5-7)/3],3:[3*4+2,Math.abs(2-3*4)],
    4:[-2*3,6-3],5:[7-4,5*3],6:[3+1,(7-1)/2],7:[2-3+5,3*2**4],8:[3/Math.hypot(3,4),1-(3+1)/2],12:[2-2,(4+2+2)/2]};
  for(const [id,pair] of Object.entries(expected)){
    const results=courses.data('dstt').quizzes.filter(q=>q.lessonId===Number(id) && q.type==='numeric' && !q.supplemental);
    assert.deepEqual(Array.from(results,q=>q.answer),pair);
  }
});

test('Đọc xong, kiểm tra, sửa lỗi và mất trạng thái thành thạo khi sai lại',()=>{
  const {learning,store,wait}=open();
  const row=()=>learning.report('dstt').rows[0];
  assert.equal(row().status,'Chưa xem');
  store.touchLesson(1,'dstt');
  assert.equal(row().status,'Đã xem');
  store.setLessonStatus(1,'completed','dstt');
  assert.equal(row().status,'Đọc xong');
  store.recordCheck(1,true,'dstt');
  assert.equal(row().status,'Đạt tự kiểm tra');
  for(let i=0;i<2;i++)store.recordQuizResult('q1-2',false,'dstt');
  assert.equal(row().repeated.length,1);
  assert.match(learning.diagnose(row().missed[0],'-4'),/dấu/);
  store.touchLesson(2,'dstt');
  assert.equal(learning.report('dstt').next.lesson.id,1);
  for(const id of Array.from({length:6},(_,i)=>'q1-'+(i+1)))store.recordQuizResult(id,true,'dstt');
  assert.equal(row().status,'Đạt tự kiểm tra','đúng ngay sau khi vừa sai chưa phải thành thạo');
  assert.equal(row().complete,true);
  assert.match(learning.guidance(row()),/10 phút/);
  assert.equal(learning.report('dstt').next.lesson.id,2);
  wait(9*60000);
  store.recordQuizResult('q1-2',true,'dstt');
  assert.equal(row().mastered,false);
  wait(2*60000);
  assert.equal(learning.report('dstt').next.lesson.id,1);
  assert.match(learning.guidance(row()),/Đã đến lúc.*Tích vô hướng/);
  store.recordQuizResult('q1-2',true,'dstt');
  assert.equal(row().status,'Thành thạo');
  assert.equal(learning.report('dstt').next.lesson.id,2);
  store.recordQuizResult('q1-1',false,'dstt');
  assert.equal(row().mastered,false);
  assert.equal(row().solved,5);
  assert.equal(learning.report('xstk').history.length,0);
  store.recordCheck(1,false,'dstt');
  assert.equal(row().passed,false);
  assert.equal(row().weak,2);
});

test('Bản sao giữ vị trí và lịch sử giới hạn theo môn',()=>{
  const {store,wait}=open();
  store.savePosition('xstk',1,{mode:'full',step:4,section:'sec-1'});
  for(let i=0;i<151;i++){wait(600000); store.recordCheck(1,i>0,'xstk');}
  const copy=open().store;
  assert.ok(copy.importProgressAndSettings(store.exportAllData()).ok);
  const p=copy.getProgress('xstk');
  assert.equal(p.history.length,150);
  assert.ok(p.history.every(e=>e.ok));
  assert.equal(p.checks[1].wrong,1);
  assert.equal(p.reader[1].section,'sec-1');
  assert.equal(copy.getProgress('dstt').reader[1],undefined);
});

test('Lần gần nhất quyết định số đạt, điểm đúng lặp lại trong 10 phút không làm tăng xu hướng',()=>{
  for(const id of ['dstt','xstk']) {
    const {store,learning,courses,wait}=open();
    const q=courses.get(id).quizIds[0];
    const attempt=ok=>store.recordQuizResult(q,ok,id);
    function check(score,count) {
      const p=store.getProgress(id);
      assert.equal(store.getSummary(id).quizSolved,score);
      assert.equal(learning.report(id).rows[0].solved,score);
      assert.equal(p.quizResults[q].attempts,count);
      assert.equal(p.history.length,count);
    }
    wait(0); attempt(true); attempt(true); check(1,1);
    attempt(false); check(0,2); attempt(false); check(0,3);
    wait(599999); attempt(true); check(1,3);
    wait(1); attempt(true); check(1,4);
  }
});

test('Tính độc lập 77 đáp án bổ sung và kiểm tra cân bằng ba mức',()=>{
  const {courses}=open();
  const dot=(u,v)=>u.reduce((s,x,i)=>s+x*v[i],0);
  const det=(a,b,c,d)=>a*d-b*c;
  const range=n=>Array.from({length:n},(_,i)=>i+1);
  const pairs=range(6).flatMap(a=>range(6).map(b=>a+b));
  const expected={
    dstt:[
      [3*5,dot([2,-3],[4,5]),dot([3,2],[4,6])+dot([1,5],[4,6])],
      [2/det(2,0,0,8),(11-3*12/4)/2,det(1,8,3,9)/det(1,2,3,1)],
      [3*(-2)*4,-(-5)*3,Math.abs(det(2,1,1,3))*6],
      [7,Number(det(1,2,2,4)===0 && det(1,2,-1,-2)===0),det(5,1,7,2)/det(1,1,1,2)],
      [5-2,9-4,3-2],[4+1,det(7,1,3,1)/det(1,1,0,1),8-(4-1)],
      [Math.max(-4,2,3),8-3,3*(-2)**3],
      [dot([1,2],[-2,1]),12/Math.hypot(5,12),4-dot([4,2],[1,1])/2],
      [dot([-2,7],[1,0])*0,[2,4,9].reduce((s,n)=>s+n,0)/3],
      [[[-1,-6],[-6,7]][1][0],dot([2,-1],[2*2,3*(-1)])],
      [Math.sqrt(Math.max((-7)**2,3**2)),Math.hypot(4,3)],
      [Math.hypot(0,0),dot([2,4],[3,-1]),dot([2,3],[-1,4])],
      [0,range(12).sort((a,b)=>Math.hypot(a,12-a)-Math.hypot(b,12-b))[0]]
    ],
    xstk:[
      [2**3,1-.18,pairs.filter(x=>x>=11).length/pairs.length],
      [.4*.5,.12/.3,.5*.06/(.5*.02+.5*.06)],
      [1-.7,.85-.2,1/(4*4/2)],
      [(9-9)**2,(3*2+10)/4,3**2*5],
      [.12+.28,1-(.1+.25+.35),3/6*2/5+2/6*3/5],
      [0,-3/(2*3),4+9+2*2],[20*.3,(44-50)/4,3*.1*.9**2+3*.1**2*.9+.1**3],
      [[9,1,4,7,2].sort((a,b)=>a-b)[2],((2-4)**2+(6-4)**2)/2,Math.sqrt(144/64)],
      [(12+18)/2,(11.5-8.5)/2,30+1.96*Math.sqrt(25/25)],
      [36/80,Math.sqrt(.5*(1-.5)/100),range(500).find(n=>1.96*Math.sqrt(.25/n)<=.05)],
      [.05/2,(103-100)/2,(18-20)*Math.sqrt(16)/4],
      [150*.2,62/100-.55,(60-50)/Math.sqrt(100*.5*.5)],
      [(14-3*1)-14,20-22,11-2*3],[17-2,Math.sqrt(32/(10-2)),40-2.1*3]
    ]
  };
  for (const [id,rows] of Object.entries(expected)) rows.forEach((answers,i)=>{
    const bank=courses.data(id).quizzes.filter(q=>q.lessonId===i+1);
    for(const level of ['Nhận biết','Thông hiểu','Vận dụng'])assert.equal(bank.filter(q=>q.level===level).length,2);
    const added=bank.filter(q=>q.supplemental);
    assert.equal(added.length,answers.length);
    added.forEach((q,j)=>assert.ok(Math.abs(q.answer-answers[j])<1e-10,q.id));
  });
});
