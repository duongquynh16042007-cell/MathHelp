// Lớp học theo lời mời và sao lưu riêng cho người đang dùng.
(function () {
  const store = window.MathHelpStorage;
  const session = window.MathHelpSession;
  const courses = window.MathHelpCourses;
  const block = document.getElementById('study-data');
  if (block) {
    const status = block.querySelector('[role=status]');
    function download(name, text) {
      const link = document.createElement('a');
      link.download = name;
      link.href = URL.createObjectURL(new Blob([text],{type:'application/json'}));
      link.click();
      setTimeout(()=>URL.revokeObjectURL(link.href),1000);
    }
    block.querySelector('[data-export]').onclick = () =>
      download('MathHelp-' + new Date().toISOString().slice(0,10) + '.json', store.exportAllData());
    block.querySelector('input[type=file]').onchange = async e => {
      const file = e.target.files[0];
      e.target.value = '';
      if (!file || !confirm('Thay tiến độ, cài đặt và ghi chú hiện có bằng dữ liệu trong tệp?')) return;
      try {
        if (file.size > 200000) throw Error();
        const result = store.importProgressAndSettings(await file.text());
        if (!result.ok) { status.textContent = result.error; return; }
        if (session?.user && !await session.flush()) return;
        location.reload();
      } catch { status.textContent = 'Hãy chọn tệp JSON của MathHelp, tối đa 200 KB.'; }
    };
    const old = store.getLegacy();
    if (old) {
      const box = document.createElement('div');
      const note = document.createElement('p');
      note.textContent = 'Trình duyệt này còn một bản học cũ chưa rõ thuộc về ai. Bản đó không tự vào hồ sơ nào. Nếu là của bạn, tải về rồi khôi phục ở ô phía trên.';
      const get = document.createElement('button');
      get.type = 'button';
      get.className = 'btn btn-secondary btn-sm';
      get.dataset.legacy = '';
      get.textContent = 'Tải bản học cũ';
      get.onclick = () => download('MathHelp-ban-cu.json', old);
      box.append(note, get);
      status.before(box);
    }
  }
  if (!session?.user) return;
  const teacher = session.user.role === 'instructor';
  const panel = document.getElementById('classroom');
  if (block && teacher) {
    if (location.hash === '#classroom') location.replace('classes.html');
    return;
  }
  if (!block && !teacher) return;
  if (teacher) document.getElementById('class-required').hidden = true;
  panel.hidden = false;
  if (location.hash==='#classroom') {
    panel.open=true;
    requestAnimationFrame(()=>panel.scrollIntoView({block:'start'}));
  }
  const form = panel.querySelector('form');
  const list = panel.querySelector('[data-groups]');
  const notice = panel.querySelector('[role=status]');
  form.innerHTML = teacher
    ? '<label class="field-group">Tên lớp<input name="title" class="input" maxlength="80" required></label><label class="field-group">Môn học<select name="courseId" class="select"><option value="dstt">Đại số tuyến tính</option><option value="xstk">Xác suất thống kê</option></select></label><button class="btn btn-primary btn-sm">Tạo lớp</button>'
    : '<label class="field-group">Mã lớp<input name="code" class="input" required maxlength="12" autocomplete="off"></label><label><input name="consent" type="checkbox" required> Đồng ý chia sẻ tên, số bài đã đọc, số bài đạt tự kiểm tra và số câu đã làm đúng của môn này với giảng viên.</label><button class="btn btn-primary btn-sm">Tham gia lớp</button>';

  function item(parent,tag,label) {
    const node=document.createElement(tag);
    node.textContent=label;
    parent.append(node);
    return node;
  }
  function management(box,group,course) {
    const {code,stats}=group;
    const rename=item(box,'button','Đổi tên');
    rename.className='btn btn-secondary btn-sm';
    rename.onclick=()=>{
      const title=prompt('Tên lớp mới',group.title)?.trim();
      if (title && title!==group.title && confirm('Đổi tên lớp thành “'+title+'”?')) refresh('rename',{code,title,confirm:true});
    };
    const remove=item(box,'button','Xóa lớp');
    remove.className='btn btn-danger-outline btn-sm';
    remove.onclick=()=>{
      if(confirm('Xóa lớp “'+group.title+'” và các bài đã giao? Tiến độ riêng của sinh viên vẫn còn.')) refresh('delete-class',{code,confirm:true});
    };
    const details=item(box,'details','');
    item(details,'summary','Giao bài');
    const task=item(details,'form','');
    task.className='profile-form task-form';
    task.innerHTML=`<label>Loại bài<select class="select" name="kind"><option value="lesson">Bài học</option><option value="exam">Đề thi thử</option></select></label>
      <label>Bài học<select class="select" name="lesson">${course.lessonIds.map(n=>'<option value="'+n+'">Bài '+n+'</option>').join('')}</select></label>
      <fieldset hidden disabled><legend>Đề tự luyện</legend>
        <label>Chương<select name="chapter" class="select"><option value="">Cả môn</option>${course.chapters.map(ch=>'<option value="'+ch.id+'">'+ch.title+'</option>').join('')}</select></label>
        <label>Số câu<input class="input" name="amount" type="number" required value="12" min="3"></label>
        <label>Số phút<input class="input" name="minutes" type="number" required value="20" min="1" max="180"></label>
      </fieldset>
      <label>Hạn nộp (giờ máy này)<input type="datetime-local" name="due" class="input" required></label>
      <button class="btn btn-primary btn-sm">Giao bài cho lớp</button>`;
    const fields=task.elements;
    // Tên bài nằm trong học liệu, chỉ tải khi giảng viên mở phần giao bài. Tải lỗi thì vẫn chọn theo số bài.
    details.ontoggle=()=>{
      if (!details.open) return;
      details.ontoggle=null;
      window.MathSubjects.content(course.id).then(()=>{
        for (const lesson of courses.data(course.id).lessons) {
          const option=[...fields.lesson.options].find(o=>o.value===String(lesson.id));
          if (option) option.textContent='Bài '+lesson.id+': '+lesson.shortTitle;
        }
      }).catch(()=>{});
    };
    fields.kind.onchange=()=>{
      const exam=fields.kind.value==='exam';
      const options=task.querySelector('fieldset');
      options.disabled=options.hidden=!exam;
      fields.lesson.parentElement.hidden=exam;
    };
    fields.chapter.onchange=()=>{
      const chapter=course.chapters.find(ch=>ch.id===fields.chapter.value);
      fields.amount.max=chapter?chapter.ids.length*6:course.quizIds.length;
    };
    fields.chapter.onchange();
    task.onsubmit=async e=>{
      e.preventDefault();
      const button=task.querySelector('button');
      button.disabled=true;
      await refresh('assign',{code,kind:fields.kind.value,lesson:+fields.lesson.value,chapter:fields.chapter.value,
        amount:+fields.amount.value,minutes:+fields.minutes.value,due:new Date(fields.due.value).getTime()});
      button.disabled=false;
    };
    const summary=item(box,'details','');
    item(summary,'summary','Nội dung cần ôn · '+stats.shared+' sinh viên đồng ý thống kê');
    const sorted=rows=>Object.entries(rows).sort((a,b)=>b[1]-a[1]);
    item(summary,'p','Câu có lần trả lời gần nhất sai · số sinh viên');
    for (const [id,count] of sorted(stats.wrong)) {
      const [,n,k]=id.match(/q(\d+)-(\d+)/);
      const a=item(summary,'a','Bài '+Number(n)+' · Câu '+Number(k)+' · '+count+' sinh viên');
      a.href='app.html'+courses.href(course.id,'/practice?lesson='+Number(n));
    }
    item(summary,'p','Bài đã bắt đầu nhưng chưa thành thạo · số sinh viên');
    for (const [id,count] of sorted(stats.lessons)) {
      const a=item(summary,'a','Bài '+id+' · '+count+' sinh viên');
      a.href='app.html'+courses.href(course.id,'/lesson/'+id);
    }
    if (!Object.keys(stats.lessons).length) item(summary,'p','Chưa có bài cần ôn trong dữ liệu được chia sẻ.');
  }
  async function refresh(action='classes', values={}) {
    notice.textContent='Đang cập nhật…';
    const result=await session.request(action,values);
    if (!result.ok) { notice.textContent=result.error; return; }
    list.replaceChildren();
    notice.textContent=result.classes.length ? '' : teacher ? 'Bạn chưa tạo lớp nào.' : 'Bạn chưa tham gia lớp nào.';
    for (const group of result.classes) {
      const box=item(list,'article','');
      const course=courses.get(group.course);
      item(box,'h3',group.title+' · '+course.name);
      item(box,'p','Mã lớp '+group.code+(teacher && !group.open ? ' · Đang khóa lời mời' : ''));
      if (teacher) {
        const invite=item(box,'button',group.open ? 'Khóa lời mời' : 'Mở lại lời mời');
        invite.className='btn btn-secondary btn-sm';
        invite.onclick=()=>refresh('invite',{code:group.code,open:!group.open});
        management(box,group,course);
        if (!group.members.length) item(box,'p','Gửi mã lớp cho sinh viên để bắt đầu.');
        for (const m of group.members) {
          item(box,'strong',m.name);
          item(box,'p','Đọc xong '+m.read+'/'+course.lessonIds.length+' bài · Đạt tự kiểm tra '+m.checks+' bài · Đúng '+m.solved+'/'+course.quizIds.length+' câu');
          const out=item(box,'button','Đưa ra khỏi lớp');
          out.className='btn btn-secondary btn-sm';
          out.setAttribute('aria-label','Đưa '+m.name+' ra khỏi lớp');
          out.onclick=()=>{ if(confirm('Đưa '+m.name+' ra khỏi lớp? Dữ liệu học của sinh viên vẫn được giữ.')) refresh('remove',{code:group.code,member:m.id}); };
        }
      } else {
        const optIn=item(box,'label','');
        const check=item(optIn,'input','');
        check.type='checkbox';
        check.checked=!!group.analytics;
        check.onchange=async()=>{
          check.disabled=true;
          await refresh('consent',{code:group.code,analytics:check.checked});
          if(check.isConnected) {check.checked=!!group.analytics;check.disabled=false;}
        };
        optIn.append(' Cho phép tính câu tôi làm sai và bài chưa thành thạo vào thống kê lớp. Tùy chọn này có thể tắt bất cứ lúc nào.');
        const leave=item(box,'button','Rời lớp');
        leave.className='btn btn-secondary btn-sm';
        leave.onclick=()=>{ if(confirm('Rời lớp và dừng chia sẻ tiến độ?')) refresh('leave',{code:group.code}); };
      }
      if (group.tasks.length) item(box,'strong','Bài đã giao');
      for (const task of group.tasks) {
        const row=item(box,'p',(task.lesson?'Bài '+task.lesson:'Thi thử · '+task.amount+' câu · '+task.minutes+' phút')+' · Hạn nộp '+new Date(task.due).toLocaleString('vi-VN'));
        if (!teacher) continue;
        const undo=item(row,'button','Bỏ giao');
        undo.className='btn btn-secondary btn-sm';
        undo.dataset.unassign=task.id;
        undo.setAttribute('aria-label','Bỏ giao '+(task.lesson?'bài '+task.lesson:'đề thi thử'));
        undo.onclick=()=>{ if(confirm('Bỏ bài này khỏi lớp? Kết quả học của sinh viên vẫn được giữ.')) refresh('unassign',{code:group.code,task:task.id}); };
      }
    }
    if(action==='create'||action==='join') form.reset();
  }
  form.onsubmit=async e=>{
    e.preventDefault();
    const button=form.querySelector('button');
    button.disabled=true;
    const data=new FormData(form);
    await refresh(teacher?'create':'join',{...Object.fromEntries(data),consent:data.has('consent')});
    button.disabled=false;
  };
  panel.querySelector('[data-refresh]').onclick=()=>refresh();
  refresh();
})();
