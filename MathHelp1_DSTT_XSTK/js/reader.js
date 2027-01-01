// Một mô phỏng duy nhất được dùng lại trong hộp thoại để giữ nguyên tham số.
(function (global) {
  let cleanup;
  let folded=false; // Giữ lựa chọn thu gọn khi sang bài khác.
  function reset() { cleanup?.(); cleanup=null; }
  function lab(host, engine, id) {
    const controls=host.previousElementSibling;
    const expand=controls.querySelector('[data-expand]');
    const toggle=controls.querySelector('[data-fold]');
    const panel=document.createElement('dialog');
    panel.className='reader-screen';
    panel.setAttribute('aria-label','Mô phỏng toàn màn hình');
    const close=document.createElement('button');
    close.className='btn btn-secondary btn-sm';
    close.textContent='Về bài học ×';
    panel.append(close);
    document.body.append(panel);
    const instance=engine.mount(host,id);
    function fold(value) {
      host.hidden=value;
      toggle.textContent=value?'Hiện mô phỏng':'Thu gọn';
      toggle.setAttribute('aria-expanded',String(!value));
    }
    fold(folded);
    toggle.onclick=()=>fold(folded=!host.hidden);
    expand.onclick=()=>{
      fold(false);
      panel.append(host);
      panel.showModal();
      close.focus();
    };
    close.onclick=()=>panel.close();
    panel.onclose=()=>{
      controls.after(host);
      fold(folded);
      expand.focus({preventScroll:true});
    };
    return {destroy(){
      panel.onclose=null;
      if(panel.open) panel.close();
      instance.destroy();
      panel.remove();
    }};
  }
  function article(root, pos, save) {
    reset();
    const sections=Array.from(root.querySelectorAll('.lesson-section'));
    const target=sections.find(section=>section.id===pos?.section);
    let last=target?.id;
    function track(){
      const visible=sections.filter(el=>el.getBoundingClientRect().top<=Math.max(innerHeight*.35,150)).at(-1);
      if (!visible || visible.id===last) return;
      last=visible.id;
      save(last);
    }
    const frame=requestAnimationFrame(()=>{
      if(target?.isConnected) target.scrollIntoView({block:'start',behavior:'instant'});
      window.addEventListener('scroll',track,{passive:true});
    });
    cleanup=()=>{cancelAnimationFrame(frame);window.removeEventListener('scroll',track);};
  }
  global.MathReader={reset,lab,article};
})(window);
