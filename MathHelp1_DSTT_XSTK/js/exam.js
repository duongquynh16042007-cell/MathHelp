// Thi thử dùng ngân hàng của môn đang mở. Chỉ lưu mã câu, bài làm và hạn tuyệt đối.
(function (global) {
  const C=MathHelpCourses, S=MathHelpStorage, esc=MathRender.escapeHTML;
  const levels=['Nhận biết','Thông hiểu','Vận dụng'];
  function shuffle(items) {
    const list=items.slice();
    for(let i=list.length-1;i>0;i--) {
      const j=Math.floor(Math.random()*(i+1));
      [list[i],list[j]]=[list[j],list[i]];
    }
    return list;
  }
  function generate(bank,count) {
    const pools=levels.map(level=>shuffle(bank.filter(q=>q.level===level)));
    const ids=[];
    while(ids.length<count && pools.some(pool=>pool.length)) {
      for(const pool of pools) if(pool.length && ids.length<count) ids.push(pool.pop().id);
    }
    return ids;
  }
  function correct(q,value) {
    if(q.type==='mcq') return !!q.options.find(o=>o.id===value)?.correct;
    const number=C.parseNumber(value||'');
    return number.ok && Math.abs(number.value-q.answer)<=(q.tolerance||1e-3);
  }
  function mount(root,course) {
    const id=course.id, bank=C.data(id).quizzes;
    const byId=new Map(bank.map(q=>[q.id,q]));
    const get=s=>root.querySelector(s);
    const progress=()=>S.getProgress(id);
    const mark=(right,total)=>(10*right/total).toLocaleString('vi-VN',{maximumFractionDigits:2})+'/10';
    const header=`<h1>Thi thử · ${course.name}</h1><p>Điểm tự luyện, không dùng làm điểm chính thức.</p>`;
    let exam=progress().exam, timer;
    function setup() {
      const history=progress().scores.slice().reverse();
      root.innerHTML=`<div class="al-page-wrap exam">${header}
        <form class="card exam-form">
          <label>Môn học<select class="select" name="subject">${C.ids.map(k=>`<option value="${k}" ${id===k?'selected':''}>${C.get(k).name}</option>`).join('')}</select></label>
          <label>Chương<select class="select" name="chapter"><option value="">Tất cả các chương</option>${course.chapters.map(ch=>`<option value="${ch.id}">${ch.title}</option>`).join('')}</select></label>
          <label>Số câu<input class="input" type="number" name="count" min="3" max="${bank.length}" value="12" required></label>
          <label>Thời gian (phút)<input class="input" type="number" name="minutes" min="1" max="180" value="20" required></label>
          <p data-range></p><button class="btn btn-primary">Bắt đầu thi</button>
        </form>
        <h2>Lịch sử điểm</h2>${history.length?history.map(h=>`<p>${new Date(h.at).toLocaleString('vi-VN')} · ${h.right}/${h.total} câu · <strong>${mark(h.right,h.total)}</strong></p>`).join(''):'<p>Chưa nộp đề nào ở môn này.</p>'}</div>`;
      const form=get('form'), fields=form.elements;
      fields.subject.onchange=()=>location.hash=C.href(fields.subject.value,'/exam');
      let pool;
      fields.chapter.onchange=()=>{
        const chapter=course.chapters.find(ch=>ch.id===fields.chapter.value);
        pool=chapter?bank.filter(q=>chapter.ids.includes(q.lessonId)):bank;
        fields.count.max=pool.length;
        if(+fields.count.value>pool.length) fields.count.value=pool.length;
        get('[data-range]').textContent='Chọn từ 3 đến '+pool.length+' câu, chia đều nhất có thể cho ba mức nhận biết, thông hiểu và vận dụng. Hết giờ bài tự nộp.';
      };
      const preset=C.parse(location.hash).preset;
      if(preset) {
        fields.chapter.value=preset.chapter;
        fields.count.value=preset.amount;
        fields.minutes.value=preset.minutes;
      }
      fields.chapter.onchange();
      form.onsubmit=e=>{
        e.preventDefault();
        const start=Date.now();
        exam={ids:generate(pool,+fields.count.value),start,end:start+60000*fields.minutes.value,answers:{}};
        if(!S.saveExam(id,exam)) { get('[data-range]').textContent='Không lưu được đề. Hãy kiểm tra dung lượng trình duyệt.'; return; }
        run();
      };
    }
    function question(q,i) {
      const input=q.type==='mcq'?shuffle(q.options).map(o=>`<label class="quiz-opt"><input type="radio" name="${q.id}" value="${o.id}" ${exam.answers[q.id]===o.id?'checked':''}>${esc(o.text)}</label>`).join(''):
        `<input class="input" type="text" name="${q.id}" maxlength="80" autocomplete="off" aria-label="Kết quả câu ${i+1}" placeholder="Số hoặc phân số" value="${esc(exam.answers[q.id]||'')}">`;
      return `<fieldset class="card" data-question="${q.id}"><legend>Câu ${i+1} · ${q.level}</legend><div class="math-scroll">${q.questionHTML}</div>${input}</fieldset>`;
    }
    function run() {
      if(exam.end<=Date.now()) return finish(true);
      document.body.classList.add('taking-exam');
      root.innerHTML=`<div class="al-page-wrap exam">${header}
        <div class="exam-bar"><strong role="timer"></strong><span data-count></span><button class="btn btn-primary btn-sm" data-submit>Nộp bài</button></div>
        <p role="status"></p>${exam.ids.map((key,i)=>question(byId.get(key),i)).join('')}</div>`;
      get('.exam').oninput=e=>{
        if(!exam.ids.includes(e.target.name)) return;
        if(Date.now()>=exam.end) return finish(true);
        exam.answers[e.target.name]=e.target.value;
        get('[role=status]').textContent=S.saveExam(id,exam)?'':'Chưa lưu được bài làm.';
        tick();
      };
      get('[data-submit]').onclick=()=>{if(confirm('Nộp bài và xem lời giải ngay?')) finish(false);};
      timer=setInterval(tick,500);
      tick();
      root.scrollIntoView({block:'start'});
    }
    function tick() {
      const left=Math.ceil((exam.end-Date.now())/1000);
      if(left<=0) return finish(true);
      get('[role=timer]').textContent=Math.floor(left/60)+':'+String(left%60).padStart(2,'0');
      get('[data-count]').textContent=Object.values(exam.answers).filter(a=>a.trim()).length+'/'+exam.ids.length+' câu';
    }
    function stop() {
      clearInterval(timer);
      document.body.classList.remove('taking-exam');
    }
    function finish(expired) {
      stop();
      const rows=exam.ids.map(key=>byId.get(key));
      const missed=rows.filter(q=>!correct(q,exam.answers[q.id]));
      const total=rows.length,right=total-missed.length;
      const saved=S.saveExam(id,null,{right,total,at:Math.min(Date.now(),exam.end)});
      const review=[...new Set(missed.map(q=>q.lessonId))].sort((a,b)=>a-b);
      root.innerHTML=`<div class="al-page-wrap exam">${header}
        <h2 data-score>${expired?'Hết giờ · ':''}${mark(right,total)} · ${right}/${total} câu đúng</h2>
        ${saved?'':'<p role="alert">Chưa lưu được điểm.</p>'}
        <p>${review.length?'Cần ôn '+review.map(n=>`<a href="${C.href(id,'/lesson/'+n)}">Bài ${n}</a>`).join(' · '):'Bạn làm đúng toàn bộ đề.'}</p>
        <button class="btn btn-secondary" data-again>Chọn đề khác và xem lịch sử</button>
        ${rows.map((q,i)=>{
          const text=v=>q.options?.find(o=>o.id===v)?.text || v;
          const answer=q.options?.find(o=>o.correct)?.text ?? Number(q.answer.toFixed(6)).toLocaleString('vi-VN',{maximumFractionDigits:6});
          return `<article class="card"><h3>Câu ${i+1} · ${missed.includes(q)?'Cần ôn':'Đúng'}</h3>
            <div class="math-scroll">${q.questionHTML}</div><p>${exam.answers[q.id]?'Bạn chọn '+esc(text(exam.answers[q.id])):'Chưa trả lời'} · Đáp án ${esc(String(answer))}</p>
            <div class="math-scroll">${q.solutionHTML}</div></article>`;
        }).join('')}</div>`;
      get('[data-again]').onclick=setup;
      root.scrollIntoView({block:'start'});
    }
    if(exam) run(); else setup();
    return stop;
  }
  global.MathExam={mount,generate,correct};
})(window);
