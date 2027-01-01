(function () {
  const stage = document.getElementById('probability-stage');
  const buttons = document.querySelectorAll('[data-prob]');
  let lab, selected = 0, pending;
  async function show(id) {
    selected=id;
    buttons.forEach(btn=>{
      const active=Number(btn.dataset.prob)===id;
      btn.classList.toggle('active',active);
      btn.setAttribute('aria-pressed', String(active));
    });
    document.getElementById('probability-lesson').href='app.html#/xstk/lesson/'+(id||1);
    lab?.destroy();
    lab=null;
    stage.setAttribute('aria-busy','true');
    try {
      const task = pending = window.MathSubjects.load('js/xstk-lab.js');
      await task;
      if (pending!==task || selected!==id || lab) return;
      lab = window.XstkLab.mount(stage,id);
    } catch {
      stage.textContent='Chưa tải được mô phỏng. Chọn lại để thử.';
    } finally { stage.removeAttribute('aria-busy'); }
  }
  const observer=new IntersectionObserver(([entry])=>{
    if(entry.isIntersecting){observer.disconnect(); if(!pending) show(selected);}
  },{rootMargin:'280px'});
  observer.observe(stage);
  buttons.forEach(btn=>btn.onclick=()=>show(Number(btn.dataset.prob)));
})();
