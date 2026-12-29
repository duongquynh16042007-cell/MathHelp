import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Script,runInNewContext} from 'node:vm';

const html = readFileSync(new URL('./index.html', import.meta.url), 'utf8');
const code = html.split('<script>')[1].split('</script>')[0];
new Script(code);
function section(start,end) {
  const a = code.indexOf(start), b = code.indexOf(end,a);
  assert.ok(a >= 0 && b > a, start);
  return code.slice(a,b);
}
const defaultState = () => ({completed:{}, currentChapter:1, step:0, started:false, quizCorrect:{}});
const appState = defaultState();
const data = runInNewContext([
  section('  function esc(', '  let activeCleanups'),
  section('  function eigenPreview(', '  function setPlayLabel('),
  section('  function courseState(', '  function renderView('),
  section('  function chapterArt(', '  function mountSurface('),
  section('  function chapterButtons(', '  function wireChapters('),
  section('  function learningTarget()', '  function renderRoadmap('),
  section('  function normalizeQuery(', '  function renderSearchResults('),
  section('  const aliases=', '  function addMessage('),
  'function sidebar(ch) {', section('    const sidebarItems =', '    const timelineNodes ='), 'return sidebarItems; }',
  '({CHAPTERS,COMPREHENSIVE_EXAM,learningTarget,localAnswer,getChapterSliderConfig,getChapterTelemetry,chapterButtons,sidebar,courseState,solvedCount,chapterFrame,eigenAngle,eigenPreview,matrixFacts,matrixFrame,svd2x2,fitLineOLS,PRESETS_2D,PRESETS_3D})'
].join('\n'), {appState,defaultState});
const {CHAPTERS,COMPREHENSIVE_EXAM,learningTarget,localAnswer,getChapterSliderConfig,
  getChapterTelemetry,chapterButtons,sidebar,courseState,solvedCount} = data;
const questions = [...CHAPTERS.flatMap(c=>c.quizzes),...COMPREHENSIVE_EXAM];

test('Lộ trình, thanh điều hướng và trợ lý cùng dùng 13 chương', () => {
  const ids = Array.from({length:13},(_,i)=>i+1);
  assert.deepEqual(Array.from(CHAPTERS,c=>c.id),ids);
  assert.equal(CHAPTERS[0].title,'Véc tơ – Ma trận');
  assert.equal(CHAPTERS[12].title,'Chéo hóa và ma trận giả nghịch đảo');
  assert.deepEqual(Array.from(chapterButtons(CHAPTERS).matchAll(/data-ch="(\d+)"/g),m=>+m[1]),ids);
  assert.deepEqual(Array.from(sidebar(CHAPTERS[0]).matchAll(/data-chid="(\d+)"/g),m=>+m[1]),ids);
  for(const ch of CHAPTERS) {
    assert.equal(localAnswer('Tóm tắt chương '+ch.id).topic,ch.id);
    assert.equal(ch.quizzes.map(q=>q.id).join(','),'c'+ch.id+'q1,c'+ch.id+'q2');
  }
});

test('26 câu theo chương và 10 câu tổng hợp có đúng một đáp án được chọn làm đáp án đúng', () => {
  assert.equal(COMPREHENSIVE_EXAM.length,10);
  assert.equal(questions.length,36);
  assert.equal(new Set(questions.map(q=>q.id)).size,36);
  for(const q of questions) {
    assert.ok(q.exp?.trim(),q.id);
    assert.equal(q.opts.filter(o=>o.ok).length,1,q.id);
    assert.equal(new Set(q.opts.map(o=>o.id)).size,q.opts.length);
  }
});

test('Mô phỏng của từng chương có dữ liệu tại hai biên và giá trị mặc định', () => {
  for(const ch of CHAPTERS) {
    const {min,max,def} = getChapterSliderConfig(ch);
    assert.ok(min <= def && def <= max,ch.title);
    for(const p of [min,def,max]) {
      const items = getChapterTelemetry(ch,1,p);
      assert.equal(items.length,4,ch.title);
      for(const item of items) assert.doesNotMatch(item.v,/NaN|undefined|Infinity/);
    }
  }
});

test('Lộ trình đề xuất đúng thứ tự và đạt 100% sau chương 13', () => {
  Object.assign(appState,defaultState());
  for(const ch of CHAPTERS) {
    assert.equal(learningTarget().next,ch.id);
    appState.completed[ch.id]=true;
  }
  assert.equal(learningTarget().pct,100);
  assert.equal(learningTarget().startLabel,'Ôn lại bài học');
  const resume = courseState({currentChapter:12,step:4,started:true});
  assert.equal(resume.currentChapter,12);
  assert.equal(resume.step,4);
});

test('Hồ sơ từng học bài 14 có thể tiếp tục học mà vẫn giữ kết quả cũ', () => {
  const profile = {started:true,currentChapter:14,step:5,completed:{1:true,14:true},
    quizCorrect:{c14q1:true,c14q2:true,ex1:true}};
  Object.assign(appState,courseState(profile));
  assert.equal(learningTarget().next,2);
  assert.equal(learningTarget().done,1);
  assert.equal(appState.step,0);
  assert.equal(solvedCount(),1);
  assert.equal(appState.quizCorrect.c14q1,true);
  assert.equal(profile.currentChapter,14);
  const completed = Object.fromEntries(CHAPTERS.map(c=>[c.id,true]));
  const quizCorrect = Object.fromEntries(questions.map(q=>[q.id,true]));
  Object.assign(appState,courseState({...profile,completed,quizCorrect:{...profile.quizCorrect,...quizCorrect}}));
  assert.equal(learningTarget().next,13);
  assert.equal(learningTarget().pct,100);
  assert.equal(solvedCount(),36);
  assert.equal(appState.quizCorrect.c14q2,true);
});

const {matrixFacts,matrixFrame,svd2x2,fitLineOLS,PRESETS_2D,PRESETS_3D,eigenPreview,eigenAngle,chapterFrame} = data;
const dot = (a,b) => a.reduce((s,x,j)=>s+x*b[j],0);
const apply = (A,x) => A.map(row=>dot(row,x));
const transpose = A => A[0].map((_,i)=>A.map(row=>row[i]));
const multiply = (A,B) => A.map(row => transpose(B).map(col=>dot(row,col)));
const scaled = (c,v) => v.map(x=>c*x);
const add = (x,y) => x.map((z,j)=>z+y[j]);
const I = [[1,0],[0,1]];
function near(actual,expected,tol=1e-10) {
  if(Array.isArray(expected)){
    assert.equal(actual.length,expected.length);
    expected.forEach((n,i)=>near(actual[i],n,tol));
  } else assert.ok(Math.abs(actual-expected) <= tol,actual+' ≠ '+expected);
}

test('Đối chiếu nội dung đáp án của 36 câu với kết quả giải độc lập', () => {
  // Text, not radio positions or option IDs. The order below is by stable ID.
  const solutions = [
    ['AB xác định và có cỡ 2×4','(5, 1)ᵀ'],
    ['x₁ + t(x₂ − x₁)','[[7, −3], [−2, 1]]'],
    ['−8','det(A) = −1'],
    ['b₁ ≤ b₂ ≤ b₃','C(A) ⊆ ℝ³ và N(A) ⊆ ℝ⁵'],
    ['2 biến tự do','Không thể'],
    ['5, 5, 4, 2','PTTT vì tổng'],
    ['1, 1/2, 1/3','−8v'],
    ['c = 3','Q⁻¹ = Qᵀ'],
    ['P² = P','p = (1, 2, 3, 0)ᵀ'],
    ['[[1, 10], [10, 101]]','5, √5, 1'],
    ['Có đồng dạng','U cỡ 2×2, Σ cỡ 2×3, V cỡ 3×3'],
    ['T(x, y) = (0, 1)','[[2, 0, −1], [1, −1, 3]]'],
    ['(1/50) [[1, 3], [2, 6]]','A⁺ = (AᵀA)⁻¹Aᵀ'],
  ];
  const exam = ['(5 + t, 2 + t, t)','[[−5, 2], [3, −1]]','(8, 2)','(2, 3, 2, 1)',
    '−2 ≠ 0','λ₁ = 5 và λ₂ = −1','u và v trực giao','(5/3, 5/3, 5/3)ᵀ',
    'Xác định dương vì','σ₁ = 3, σ₂ = 2 và r(A) = 2'];
  function verify(q, answer) {
    const matching = q.opts.filter(o=>o.t.includes(answer));
    assert.equal(matching.length,1,q.id+' · '+answer);
    assert.equal(matching[0].ok,true,q.id);
  }
  for (const ch of CHAPTERS) ch.quizzes.forEach((q,i)=>verify(q,solutions[ch.id-1][i]));
  for (const q of COMPREHENSIVE_EXAM) verify(q,exam[Number(q.id.slice(2))-1]);
  assert.match(COMPREHENSIVE_EXAM.find(q=>q.id==='ex8').q,/gốc tọa độ/);
  assert.match(CHAPTERS[10].quizzes[1].q,/đầy đủ/);
});

test('Chương 1–6 và 12 · phép nhân, nghiệm đầy đủ, định thức, cơ sở và ánh xạ',()=>{
  const A=[[1,2],[0,0]], B=[[1,0],[3,0]];
  near(multiply(A,B),[[7,0],[0,0]]);
  near(multiply(B,A),[[1,2],[3,6]]);
  near(add(scaled(3,[2,1]),[-1,-2]),[5,1]);
  near(multiply([[2,1],[4,3]],[[1.5,-.5],[-2,1]]),I);
  near(multiply([[1,3],[2,7]],[[7,-3],[-2,1]]),I);
  near(multiply([[1,2],[3,5]],[[-5,2],[3,-1]]),I);
  const M=[[1,3,1,2],[2,6,4,8],[0,0,2,4]];
  near(apply(M,[.5,0,.5,0]),[1,3,1]);
  for(const x of [[-3,1,0,0],[0,0,-2,1]]) near(apply(M,x),[0,0,0]);
  for(const t of [-10,0,.75,1,5]) {
    near(apply([[1,-2,1],[2,-3,1],[3,-5,2]],[5+t,2+t,t]),[1,4,5]);
    near(apply([[1,-1],[-1,1]],[1+t,t]),[1,-1]);
    near(matrixFacts([[2,0,4],[1,1,2],[3,1,t]]).det,2*t-12);
  }
  near(matrixFacts([[1,1,0],[1,0,1],[0,1,1]]).det,-2);
  near(matrixFacts([[2,0,4],[1,1,2],[3,1,6]]).rank,2);
  near(apply([[2,-4],[1,2],[0,1]],[1,1]),[-2,3,1]);
  near(apply([[1,2,0],[0,0,1]],[-2,1,0]),[0,0]);
  near(add(add([1,-3,2],[2,1,-3]),[-3,2,1]),[0,0,0]);
});

test('Chương 7–10 · trực giao, phần dư, bình phương tối thiểu và trị riêng',()=>{
  near(dot([1,2,0],[-.4,.2,2]),0);
  near(dot([1,1],add([1,5],scaled(-3,[1,1]))),0);
  near(dot([1,2,-1],[2,-1,0]),0);
  const a=[1,1,1], b=[1,2,2], p=scaled(dot(a,b)/dot(a,a),a);
  near(p,[5/3,5/3,5/3]);
  near(dot(a,add(b,scaled(-1,p))),0);
  for(let i=-10;i<=30;i++) {
    const pts=[[-2,.3],[-1,.9],[0,.9+i/20],[1,2.3],[2,2.8]];
    const {C,D,sse} = fitLineOLS(pts);
    const residuals = pts.map(([t,y])=>y-C-D*t);
    near(C,1.44+i/100);
    near(D,.64);
    near(dot(residuals,[1,1,1,1,1]),0);
    near(dot(residuals,[-2,-1,0,1,2]),0);
    near(sse,dot(residuals,residuals));
  }
  const repeated=fitLineOLS([[2,1],[2,3]]);
  assert.equal(repeated.unique,false);
  near([repeated.C+2*repeated.D,repeated.sse],[2,2]);
  assert.throws(()=>fitLineOLS([]));
  for (const [v,lambda] of [[[1,1],5],[[-2,1],-1]]) {
    near(apply([[1,4],[2,3]],v),scaled(lambda,v));
  }
  for (const deg of [45,225]) assert.equal(eigenPreview(deg).eigenvalue,5);
  assert.equal(eigenPreview(0).eigenvalue,null);
  near(matrixFacts([[2,-1,0],[-1,2,-1],[0,-1,2]]).det,4);
  for(const b of [-2.8,-2,0,2,2.5]) {
    const M=[[2,b],[b,2]];
    near(apply(M,[1,1]),scaled(2+b,[1,1]));
    near(apply(M,[1,-1]),scaled(2-b,[1,-1]));
  }
});

test('Chương 11 và 13 · tái tạo SVD và bốn đẳng thức Moore–Penrose',()=>{
  const matrices=[[[0,0],[0,0]], I, [[1,2],[3,6]], [[1,-1],[2,2]], [[1,2],[2,1]],
    [[1e-12,0],[0,1]], [[3,0],[0,-2]], [[1,1],[1,1.000000001]]];
  for(let k=-15;k<=22;k++) matrices.push([[1.5,k/10],[.4,1.1]]);
  for(const A of matrices) {
    const {s1,s2,u1,u2,v1,v2,rank} = svd2x2(A);
    assert.ok(s1>=s2 && s2>=0);
    assert.equal(rank,Number(s1>0)+Number(s2>0));
    near([dot(u1,u1),dot(u2,u2),dot(u1,u2),dot(v1,v1),dot(v2,v2),dot(v1,v2)],[1,1,0,1,1,0]);
    near(multiply(transpose([scaled(s1,u1),scaled(s2,u2)]),[v1,v2]),A);
    near(s1*s2,Math.abs(A[0][0]*A[1][1]-A[0][1]*A[1][0]));
  }
  const A=[[1,2],[3,6]], P=[[.02,.06],[.04,.12]];
  const AP=multiply(A,P), PA=multiply(P,A);
  near(multiply(AP,A),A); near(multiply(PA,P),P);
  near(AP,transpose(AP)); near(PA,transpose(PA));
  near(apply(P,[2.2,1.4]),[.128,.256]);
  near(apply(AP,[2.2,1.4]),[.64,1.92]);
  near(multiply([[3,3],[-1,1]],[[1/6,-.5],[1/6,.5]]),I);
  const S = [[1,-2],[1,1]];
  near(multiply([[1,4],[2,3]],S),multiply(S,[[5,0],[0,-1]]));
});

test('Phòng 2D và 3D · 12 mẫu và toàn bộ 101 vị trí thanh trượt của từng mẫu',()=>{
  assert.equal(matrixFrame([[0,-1],[1,0]],[1,1],0.5).Av[0],0);
  assert.equal(matrixFacts([[0.1,2],[1,0.2]]).trace,0.3);
  const presets = [...PRESETS_2D,...PRESETS_3D];
  const expected = [[1,2],[1,2],[1.2,2],[-1,2],[0,1],[1,3],[1.792,3],[1,3],[1,3],[-1,3],[0,2],[0,1]];
  assert.equal(presets.length,12);
  presets.forEach(({A,M,v,id},i)=>{
    const target = A || M;
    for(let step=0;step<=100;step++){
      const t=step/100;
      const frame = matrixFrame(target,v,t);
      near(frame.Av,apply(frame.A,v));
      if(!step) near(frame.Av,v);
      if(step===100){
        near([frame.det,frame.rank],expected[i]);
        near(frame.A,target);
      }
      if(id==='rot90'||id==='rotZ'){
        near(dot(v,v),dot(frame.Av,frame.Av));
        near(frame.det,1);
        if(t===.5) near(frame.A[0][0],Math.SQRT1_2);
      } else {
        near(frame.Av,add(scaled(1-t,v),scaled(t,apply(target,v))));
        if(id==='refX'||id==='reflect') {
          near(frame.det,1-2*t);
          assert.equal(frame.rank,target.length-Number(step===50));
        }
      }
    }
  });
});

test('Không đồng nhất ma trận nhỏ với ma trận suy biến',()=>{
  for(const A of [[[0,0],[0,0]],[[0,0,0],[0,0,0],[0,0,0]]]) assert.equal(matrixFacts(A).rank,0);
  assert.equal(matrixFacts([[.1,.2],[.3,.6]]).rank,1);
  assert.equal(matrixFacts([[1e-10,0],[0,-1e-10]]).det,-1e-20);
  assert.equal(matrixFacts([[1,0,0],[0,1e-9,0],[0,0,1e-10]]).rank,3);
  assert.equal(matrixFacts([[1,0,0],[0,1e-9,0],[0,0,1e-10]]).det,1e-19);
  assert.equal(matrixFacts([[.01,.02,.03],[.02,.04,.06],[.001,.002,.003]]).rank,1);
  assert.equal(matrixFacts([[0,0,0],[0,.01,.02],[0,.02,.03]]).rank,2);
  assert.equal(matrixFacts([[1,1],[1,1.00000000000001]]).det,1e-14);
  assert.equal(matrixFacts([[1e-85,0,0],[0,1e-85,0],[0,0,1e-85]]).det,1e-255);
});

test('Bài tập giữ mã cũ, phân bố vị trí và dẫn về đúng chương', () => {
  const slots = [0,0,0];
  for (const q of questions) {
    slots[q.opts.findIndex(o => o.ok)]++;
    assert.equal(q.opts.find(o => o.ok).id,'a');
    assert.equal(new Set(q.opts.map(o => o.t)).size,3);
  }
  assert.deepEqual(slots,[12,12,12]);
  assert.deepEqual(Array.from(COMPREHENSIVE_EXAM,q=>q.ch),[5,2,3,6,6,7,8,9,10,11]);
  for (const [query,id] of [['chéo hóa',13],['Gram Schmidt',8],['phép chiếu',9],['giả nghịch đảo',13],['SVD',11]]) {
    assert.equal(localAnswer(query).topic,id,query);
  }
});

test('13 mô hình · kiểm tra mọi nấc của thanh trượt và các vị trí đặc biệt', () => {
  const frame = (id,p,t=1) => chapterFrame(CHAPTERS[id-1],p,t);
  const read = (id,p,i) => getChapterTelemetry(CHAPTERS[id-1],1,p)[i].v;
  for (const ch of CHAPTERS) {
    const {min,max,step} = getChapterSliderConfig(ch);
    for (let n=0;n<=Math.round((max-min)/step);n++) {
      const p = Number((min+n*step).toFixed(5));
      const items = getChapterTelemetry(ch,1,p);
      assert.equal(items.length,4);
      assert.doesNotMatch(JSON.stringify(items),/NaN|Infinity|undefined|Sẵn sàng/);
      const f = frame(ch.id,ch.id===7 ? eigenAngle(p) : p);
      switch(ch.id) {
        case 2: case 5:
          if (p!==-1) near(apply([[1,-1],[p,1]],[f.ix,f.iy]), [1,ch.id===2 ? 3 : -1]);
          break;
        case 3: near(f.det,1.6*p); break;
        case 4: case 6:
          near(f.d,1.8*Math.hypot(1.8,.9)*Math.sin(p*Math.PI/180));
          assert.equal(f.dep,p%180===0); break;
        case 7:
          near(dot(f.v,f.v),1);
          if(f.eigenvalue!==null) near(f.Av,scaled(f.eigenvalue,f.v));
          break;
        case 8: near(f.product,2.9*(1-p)); break;
        case 9: near(f.normal,[0,0]); near([f.fit.C,f.fit.D],[1.44+0.1*p,.64]); break;
        case 11:
          near(f.sv.s1*f.sv.s2,Math.abs(1.65-.4*p));
          assert.equal(f.sv.rank,p===4.125 ? 1 : 2); break;
        case 12: near(f.degrees,p); break;
        case 13: near(f.cur,[2.2-1.56*p,1.4+.52*p]); break;
      }
    }
  }
  assert.equal(read(1,2,1),'(5, 4)ᵀ');
  assert.match(read(2,-1,2),/vô nghiệm/);
  assert.match(read(5,-1,2),/vô số nghiệm/);
  assert.equal(frame(3,0).rank,1);
  for (const mark of [153,333]) {
    assert.equal(frame(7,mark).eigenvalue,null);
    assert.equal(frame(7,eigenAngle(mark)).eigenvalue,-1);
  }
  for (const b of [-2,2]) assert.match(read(10,b,3),/hai đường song song/);
  assert.match(read(10,2.1,3),/Hyperbol/);
  assert.match(read(10,1.9,3),/Elip/);
  assert.match(read(11,4.125,3),/rank = 1/);
  assert.equal(read(12,90,1),'(0, 1)ᵀ');
  assert.equal(read(12,90,2),'(−1, 0)ᵀ');
  near(frame(13,1).x,[.128,.256]);
});

test('Chỉ số trong khi phát lại ứng với cùng trạng thái trên hình', () => {
  for(let i=0;i<=100;i++) {
    const t = i/100;
    const at = (id,p) => chapterFrame(CHAPTERS[id-1],p,t);
    near(at(3,-1).det,(1+.6*t)*(1-2*t));
    near(at(8,1).product,2.9*(1-t));
    const {sv,A} = at(11,4.125);
    near(multiply(transpose([scaled(sv.s1,sv.u1),scaled(sv.s2,sv.u2)]),[sv.v1,sv.v2]),A);
    near(at(12,90).degrees,90*t);
    near(at(13,1).cur,[2.2-1.56*t,1.4+.52*t]);
  }
});
