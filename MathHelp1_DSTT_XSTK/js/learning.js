// Các mức phản ánh hoạt động tự học trong MathHelp, không phải điểm thi.
(function (global) {
  'use strict';
  const last = result => result?.latest ?? result?.correct ?? false;
  // Đúng ngay sau khi vừa sai (đã thấy lời giải) chưa phải là nắm bài, storage.js đánh dấu firm = false.
  const firm = result => last(result) && result.firm !== false;
  const gap = Math.round(global.MathHelpStorage.REVIEW_GAP / 60000);
  const rule = 'Đã xem: đã mở bài. Đọc xong: đi hết các phần hoặc tự đánh dấu. Đạt tự kiểm tra: lần trả lời gần nhất ở cuối bài là đúng. ' +
    'Thành thạo: đọc xong, đạt tự kiểm tra và lần gần nhất đúng ở mọi câu luyện tập của bài. Câu từng sai phải làm đúng lại sau ít nhất ' + gap + ' phút. Sai lại thì mức thành thạo mất đi.';
  const levels = ['Chưa xem', 'Đã xem', 'Đọc xong', 'Đạt tự kiểm tra', 'Thành thạo'];
  // So 5 lượt gần nhất với 5 lượt ngay trước đó. Cần đủ hai nhóm mới kết luận xu hướng.
  function trendOf(items) {
    const right = list => list.filter(e => e.ok).length;
    const now = items.slice(-5), before = items.slice(-10, -5);
    if (!now.length) return { text:'Chưa có lượt làm bài', kind:'none' };
    const base = 'Đúng ' + right(now) + '/' + now.length + ' lượt gần nhất';
    if (before.length < 5) return { text:base + ', cần thêm lượt làm để thấy xu hướng', kind:'few' };
    const d = right(now) - right(before);
    return { text:(d > 0 ? '↑ Tiến bộ' : d < 0 ? '↓ Giảm' : '→ Giữ nguyên') + ' · ' + base + ', trước đó ' + right(before) + '/5', kind:d > 0 ? 'up' : d < 0 ? 'down' : 'flat' };
  }
  function report(id) {
    const courses = global.MathHelpCourses;
    const p = global.MathHelpStorage.getProgress(id);
    const {lessons,quizzes} = courses.data(id);
    const rows = lessons.map(l => {
      const qs = quizzes.filter(q => q.lessonId === l.id);
      const missed = qs.filter(q => p.quizResults[q.id] && !last(p.quizResults[q.id]));
      const solved = qs.filter(q => last(p.quizResults[q.id])).length;
      const check = p.checks[l.id];
      const passed = last(check);
      const read = p.lessonStatus[l.id] === 'completed';
      const seen = read || p.lessonStatus[l.id] === 'in_progress';
      const complete = read && passed && qs.length > 0 && solved === qs.length;
      // Đã đúng nhưng quá sát lần sai, cần làm lại sau thời gian chờ.
      const waiting = qs.filter(q => last(p.quizResults[q.id]) && !firm(p.quizResults[q.id]));
      const checkWaiting = passed && !firm(check);
      const due = result => Date.now() - result.wrongAt >= global.MathHelpStorage.REVIEW_GAP;
      const ready = waiting.find(q => due(p.quizResults[q.id]));
      const checkDue = checkWaiting && due(check);
      const mastered = complete && !waiting.length && !checkWaiting;
      const weak = missed.length + (check && !passed ? 1 : 0);
      const recent = p.history.filter(item => item.lesson === l.id).slice(-10);
      return {lesson:l,read,seen,passed,mastered,complete,waiting,checkWaiting,ready,checkDue,missed,weak,solved,total:qs.length,recent,
        repeated:qs.filter(q => p.quizResults[q.id]?.wrong >= 2),
        status:levels[mastered ? 4 : passed ? 3 : read ? 2 : seen ? 1 : 0]};
    });
    const weak = rows.filter(row=>row.weak).sort((a,b)=>b.weak-a.weak || b.repeated.length-a.repeated.length);
    const next = weak[0] || rows.find(r=>r.ready || r.checkDue) || rows.find(r=>r.lesson.id === p.lastLessonId && !r.complete) ||
      rows.find(r=>!r.complete) || rows.find(r=>!r.mastered);
    const chapters = courses.get(id).chapters.map(ch => ({ ...ch, rows:rows.filter(r => ch.ids.includes(r.lesson.id)),
      trend:trendOf(p.history.filter(e => ch.ids.includes(e.lesson))) }));
    return {rows,next,weak,chapters,history:p.history};
  }
  function guidance(row) {
    if (!row) return '';
    const focus = row.missed[0];
    if (focus) return 'Ôn lại “' + focus.title + '”. ' + focus.hint;
    if (row.weak) return 'Thử lại câu tự kiểm tra. ' + (row.lesson.quickCheck?.hint || row.lesson.mistakes[0]);
    if (row.ready) return 'Đã đến lúc làm lại “' + row.ready.title + '”. Hãy thử giải trước khi mở gợi ý.';
    if (row.checkDue) return 'Đã đến lúc thử lại câu tự kiểm tra ở cuối bài.';
    if (!row.seen) return row.lesson.objectives[0];
    if (!row.read) return 'Đọc tiếp phần còn lại và đối chiếu với ví dụ.';
    if (!row.passed) return 'Làm câu tự kiểm tra ở cuối bài.';
    if (row.complete && !row.mastered) return 'Làm lại “' + (row.waiting[0]?.title || 'Tự kiểm tra cuối bài') + '” sau ít nhất ' + gap + ' phút kể từ lần sai để xác nhận bạn đã nắm bài.';
    return row.mastered ? 'Thử một câu vận dụng mới để củng cố.' : 'Làm các câu luyện tập còn lại của bài.';
  }
  function diagnose(q, given) {
    if (q.type === 'numeric') {
      const n=global.MathHelpCourses.parseNumber(given).value;
      if (q.answer && Math.abs(n+q.answer)<1e-7) return 'Kiểm tra dấu của kết quả và thứ tự phép trừ.';
      if (q.answer && (Math.abs(n/100-q.answer)<1e-7 || Math.abs(n*100-q.answer)<1e-7))
        return 'Kiểm tra đơn vị. Bạn có đang lẫn số thập phân với phần trăm?';
      if (Math.abs(n*n-q.answer)<1e-7 || Math.abs(n-q.answer*q.answer)<1e-7)
        return 'Đề hỏi đại lượng gốc hay bình phương của nó?';
    }
    return q.hint;
  }
  function dashboard(id) {
    const {rows,next,weak,chapters,history}=report(id);
    const escape=global.MathRender.escapeHTML;
    const url=path=>global.MathHelpCourses.href(id,path);
    const count=key=>rows.filter(row=>row[key]).length;
    const period=items=>items.filter(e=>e.ok).length+'/'+items.length;
    const practice=next && (next.missed.length || next.ready ||
      (next.read && next.passed && !next.checkDue && !(next.complete && next.checkWaiting)));
    const target=next ? url(practice ? '/practice?lesson='+next.lesson.id : '/lesson/'+next.lesson.id) : url('/practice');
    const action=next ? (practice?'Luyện bài ':'Xem bài ')+next.lesson.id : 'Luyện tổng hợp';
    const item=r=>{
      const title=escape(r.lesson.code+' · '+r.lesson.shortTitle);
      const stats=r.recent.length ? ' · Đúng '+period(r.recent)+' lượt gần nhất' : '';
      const issue=r.missed[0] || r.ready || r.waiting[0] || r.repeated[0];
      return '<li><div><a href="'+url('/lesson/'+r.lesson.id)+'">'+title+'</a><small>'+r.status+
        ' · Luyện tập '+r.solved+'/'+r.total+stats+'</small>'+
        (issue ? '<small>'+ (r.missed.length?'Còn sai':r.ready?'Đến lúc làm lại':r.waiting.length?'Vừa sửa, cần làm lại sau':'Đã sửa lỗi') + ' · '+escape(issue.title)+'</small>' : '')+
        (r.checkWaiting ? '<small>'+(r.checkDue ? 'Đến lúc làm lại tự kiểm tra' : 'Cần làm lại tự kiểm tra sau')+'</small>' : '')+
        '</div><a class="btn btn-secondary btn-sm" href="'+url('/practice?lesson='+r.lesson.id)+'" aria-label="Luyện bài '+r.lesson.id+'">Luyện tập</a></li>';
    };
    const list=chapters.map(ch=>'<h3>'+escape(ch.title)+'</h3><p class="trend trend-'+ch.trend.kind+'">'+ch.trend.text+
      ' · <a href="'+url('/practice?chapter='+ch.id)+'">Luyện cả chương</a></p><ul>'+ch.rows.map(item).join('')+'</ul>').join('');
    return '<section class="card study-insights" aria-label="Tiến bộ và gợi ý ôn tập"><div class="study-recommend"><div>'+
      '<span class="pill pill-primary">'+(weak.length ? 'Cần ôn · '+weak.length+' bài' : 'Gợi ý tiếp theo')+'</span>'+
      '<h2>'+(next ? escape(next.lesson.code+' · '+next.lesson.shortTitle) : 'Đã đạt mục tiêu của tất cả bài học')+'</h2>'+
      '<p>'+escape(next ? guidance(next) : 'Thử trộn đề để ôn lại kiến thức đã học.')+'</p></div>'+
      (next && !practice && next.lesson.id===global.MathHelpStorage.getProgress(id).lastLessonId ? '' :
        '<a class="btn btn-secondary" href="'+target+'">'+action+' →</a>')+'</div>'+
      '<details><summary>Tiến bộ từng bài · '+count('passed')+' bài đạt tự kiểm tra · '+count('mastered')+' bài thành thạo</summary>'+
      '<p>'+count('seen')+' bài đã xem · '+count('read')+' bài đọc xong · Cả môn: '+trendOf(history).text+'</p><small>'+rule+
      ' Lượt làm gồm tự kiểm tra và luyện tập. Kết quả dựa trên bài tự học.</small>'+
      list+'</details></section>';
  }
  global.MathLearning = {report,rule,levels,trendOf,guidance,diagnose,dashboard};
})(globalThis);
