// Nạp một lần theo đường dẫn, cho phép thử lại nếu tài nguyên bị gián đoạn.
(function (global) {
  const pending = new Map();
  function load(src) {
    if (!pending.has(src)) {
      const task = new Promise((resolve,reject)=>{
        const tag = document.createElement('script');
        tag.src = global.MathHelpFX.scriptURL(src);
        // Quá 20 giây coi như lỗi để người học thử lại được, thay vì chờ mãi.
        const fail = () => { clearTimeout(timer); tag.remove(); pending.delete(src); reject(new Error('Không tải được ' + src)); };
        const timer = setTimeout(fail, 20000);
        tag.onload = () => { clearTimeout(timer); resolve(); };
        tag.onerror = fail;
        document.head.append(tag);
      });
      pending.set(src,task);
    }
    return pending.get(src);
  }
  async function content(id) {
    if (!global.MathRender) await load('js/math-render.js');
    const course = global.MathHelpCourses.get(id);
    await Promise.all(course.scripts.map(load));
    return course;
  }
  async function route({courseId, page, tool}) {
    const tasks=[content(courseId)];
    if (page==='exam') tasks.push(load('js/exam.js'));
    if (page==='lesson'||page==='practice') tasks.push(load('js/ai-practice.js'));
    if (courseId==='dstt') {
      if (page==='home') tasks.push(load('js/models-3d.js'));
      if (page==='lesson'||page==='tools') tasks.push(load('js/math-engine.js'));
      if (page==='lesson'||tool==='projection') tasks.push(load('js/lesson-lab.js'));
      if (page==='tools') tasks.push(load('js/algebra-tools.js'));
    } else if (['home','lesson','tools'].includes(page)) {
      tasks.push((async()=>{
        await load('js/xstk-engine.js');
        await load('js/xstk-charts.js');
        if (page!=='home') await load('js/xstk-lab.js');
        if (page==='tools') await load('js/xstk-tools.js');
      })());
    }
    await Promise.all(tasks);
  }
  global.MathSubjects = {load,content,route};
})(window);
