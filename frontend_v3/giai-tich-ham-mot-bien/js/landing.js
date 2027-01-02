(function () {
  'use strict';

  const MR = window.MathRender;
  const Store = window.MathHelpStorage;
  const FX = window.MathHelpFX;
  const M3D = window.MathHelp3D;

  /* -------------------- 1. Mobile Navigation -------------------- */
  const navToggle = document.getElementById('nav-toggle');
  const navLinks = document.getElementById('nav-links');
  if (navToggle && navLinks) {
    navToggle.addEventListener('click', () => {
      const open = navLinks.classList.toggle('open');
      navToggle.setAttribute('aria-expanded', String(open));
    });
    const dismiss = () => {
      navLinks.classList.remove('open');
      navToggle.setAttribute('aria-expanded', 'false');
    };
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && navLinks.classList.contains('open')) { dismiss(); navToggle.focus(); }
    });
    document.addEventListener('click', e => { if (!e.target.closest('.site-header')) dismiss(); });
    window.addEventListener('pagehide', dismiss);
    navLinks.addEventListener('click', e => { if (e.target.closest('a')) dismiss(); });
  }
  const $=s=>document.querySelector(s);
  const lab=window.MathLab;
  const canvas=$('#hero-canvas'), solid=$('#hero-3d-canvas');
  const tabs=[...document.querySelectorAll('.preview-tab')];
  const controls=$('#hero-options'), legend=$('#hero-legend'), link=$('#hero-tool-link'), readout=$('#hero-readout');
  const studio=M3D.mount($('#studio-3d-canvas'),{scene:'sphere'});
  const stats={
    sphere:'Mặt cầu · S = 4πR² · V = 4πR³/3',
    cone:'Khối nón · V = πr²h/3',
    bowl:'Quay y = x² quanh Oy · 0 ≤ y ≤ 1 · r = √y'
  };
  const scenes=Object.keys(stats);
  let selected=0,model,fromPixel,mode3d='sphere';
  const values=[[1,.75],[2,8]];
  const settings=[
    [['Hoành độ a',-2,2,.05],['Số gia h',.05,1.4,.05]],
    [['Cận trên b',.1,3,.05],['Số đoạn n',1,48,1]]
  ];
  const dot=(color,text)=>'<span><i class="legend-dot" style="background:'+color+'"></i>'+text+'</span>';
  function renderHeroCanvas(){
    if(selected===2){
      readout.textContent=stats[mode3d];
      return;
    }
    const [a,h]=values[selected];
    const id=selected===0?3:7;
    fromPixel=lab.plot(canvas,id,id===3?a:h,id===3?{h,bounds:[-3.6,3.6,-1.8,Math.max(7.5,(a+h)**2+1.2)]}:{b:a});
    readout.textContent=id===3?'f′(a) = '+Number((2*a).toFixed(3))+'    ·    Hệ số góc cát tuyến = '+Number((2*a+h).toFixed(3)):lab.evaluate(7,h,{b:a});
    controls.querySelectorAll('output').forEach((node,i)=>node.textContent=values[selected][i]);
  }
  function select(i){
    const previous=selected;
    selected=i;
    tabs.forEach((tab,j)=>{
      tab.classList.toggle('active',i===j);tab.setAttribute('aria-selected',String(i===j));tab.tabIndex=i===j?0:-1;
    });
    $('#preview-panel').setAttribute('aria-labelledby',tabs[i].id);
    $('#hero-preview-hint').textContent=['Kéo điểm hoặc thanh trượt','Thay đổi cận và số đoạn','Kéo để xoay'][i];
    canvas.hidden=i===2;solid.hidden=i!==2;
    canvas.setAttribute('aria-label',i?'Tổng Riemann của x bình phương':'Tiếp tuyến và cát tuyến của parabol');
    link.href='app.html#/'+['tools/tangent','tools/integral','lesson/11'][i];
    link.textContent=i===2?'Mở Bài 11 →':'Mở công cụ đầy đủ →';
    if(model){model.destroy();model=null}
    if(i===2){
      model=M3D.mount(solid,{scene:mode3d});
      legend.textContent='Mặt tròn xoay';
      controls.innerHTML='<div class="preset-row">'+scenes.map((s,j)=>'<button class="mini-pill-btn" type="button" data-scene="'+s+'">'+['Mặt cầu','Khối nón','Paraboloid'][j]+'</button>').join('')+'</div>';
      const choose=s=>{
        const delta=scenes.indexOf(s)-scenes.indexOf(mode3d);
        mode3d=s;
        controls.querySelectorAll('button').forEach(btn=>{btn.classList.toggle('active',btn.dataset.scene===s);btn.setAttribute('aria-pressed',String(btn.dataset.scene===s))});
        model.setScene(s);renderHeroCanvas();
        FX.enterPanel(solid,delta);
      };
      controls.querySelectorAll('button').forEach(btn=>btn.onclick=()=>choose(btn.dataset.scene));choose(mode3d);
    }else{
      legend.innerHTML=dot('#3274dd','y = x²')+(i?dot('#00947c','Tổng phải'):dot('#cb5c2b','Tiếp tuyến')+dot('#00947c','Cát tuyến'));
      controls.innerHTML=settings[i].map(([name,min,max,step],k)=>'<div class="mini-slider"><label for="hp-'+k+'">'+name+' <output></output></label><input type="range" id="hp-'+k+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+values[i][k]+'"></div>').join('');
      controls.querySelectorAll('input').forEach((input,k)=>input.oninput=()=>{values[i][k]=+input.value;renderHeroCanvas()});
    }
    renderHeroCanvas();
    FX.enterPanel($('#preview-panel'),i-previous);
  }
  tabs.forEach((tab,i)=>{
    tab.onclick=()=>select(i);
    tab.onkeydown=e=>{
      const next={ArrowLeft:(i+2)%3,ArrowRight:(i+1)%3,Home:0,End:2}[e.key];
      if(next!==undefined){e.preventDefault();select(next);tabs[next].focus()}
    };
  });
  function follow(e){
    if(selected||!fromPixel||!canvas.hasPointerCapture(e.pointerId))return;
    const field=controls.querySelector('input');
    field.value=fromPixel(e.clientX-canvas.getBoundingClientRect().left);
    values[0][0]=+field.value;renderHeroCanvas();
  }
  canvas.onpointerdown=e=>{if(!selected){canvas.setPointerCapture(e.pointerId);follow(e)}};
  canvas.onpointermove=follow;
  select(0);
  M3D.observe(canvas,renderHeroCanvas);
  const sceneButtons=[...document.querySelectorAll('[data-studio-scene]')];
  function switchScene(scene){
    const previous=sceneButtons.findIndex(btn=>btn.classList.contains('active'));
    studio.setScene(scene);
    FX.enterPanel($('#studio-3d-canvas'),scenes.indexOf(scene)-previous);
    $('#studio-3d-stats').textContent=stats[scene];
    for(const btn of sceneButtons){
      const active=btn.dataset.studioScene===scene;
      btn.setAttribute('aria-pressed',String(active));btn.classList.toggle('active',active);
    }
  }
  $('#studio-zoom-in').onclick=()=>studio.zoom(1.15);
  $('#studio-zoom-out').onclick=()=>studio.zoom(1/1.15);
  $('#studio-reset-cam').onclick=()=>studio.reset();
  sceneButtons.forEach(btn=>btn.onclick=()=>switchScene(btn.dataset.studioScene));
  switchScene('sphere');

  // Stagger cards that arrive together, then rearm only after a full exit.
  if (window.IntersectionObserver) {
    const revealCards = new IntersectionObserver(entries => {
      const order = new Map();
      for (const {target, isIntersecting, intersectionRatio} of entries) {
        if (!isIntersecting) {
          target.classList.remove('in-view');
        } else if (intersectionRatio >= .12 && !target.classList.contains('in-view')) {
          const group = target.parentElement;
          const index = order.get(group) || 0;
          target.style.setProperty('--entry-delay', index * 100 + 'ms');
          order.set(group, index + 1);
          target.classList.add('in-view');
        }
      }
    }, {threshold: [0, .12]});
    document.querySelectorAll('[data-card-reveal]').forEach(card => {
      card.classList.add('watch-entry');
      revealCards.observe(card);
    });
  }

  document.querySelectorAll('[data-thumb]').forEach(el=>M3D.mount(el,{scene:el.dataset.thumb,interactive:false}));
  document.querySelectorAll('[data-plot]').forEach(el=>{
    const id=Number(el.dataset.plot);
    let t=1;
    M3D.observe(el,()=>{
      const v=id===3?1.6*Math.sin(t):id===7?Math.round(12+8*Math.sin(t)):Math.round(3+1.5*Math.sin(t));
      lab.plot(el,id,v,{art:true,b:id===13?3*Math.sin(t):2});
    },dt=>{t+=dt*.63});
  });
  function syncNavigation() {
    const signedIn = !!Store.getCurrentUser();
    const start = document.getElementById("btn-landing-continue");
    const secondary = document.getElementById("btn-landing-register");
    start.href = signedIn ? "app.html#/home" : "login.html";
    start.textContent = signedIn ? "Trang chủ →" : "Bắt đầu học →";
    secondary.href = signedIn ? "app.html#/roadmap" : "register.html";
    secondary.textContent = signedIn ? "Lộ trình học tập" : "Đăng ký";
  }
  window.addEventListener("pageshow", syncNavigation);
  window.addEventListener("storage", syncNavigation);
  document.addEventListener("click", event => {
    const link = event.target.closest("a");
    if (link?.getAttribute("href")?.startsWith("app.html") && !Store.getCurrentUser()) {
      event.preventDefault();
      location.assign(FX.loginURL(link.hash));
    }
  });

  /* -------------------- 5. Local Demo Feedback Form -------------------- */
  const fbForm = document.getElementById('feedback-form');
  const fbName = document.getElementById('fb-name');
  const fbTopic = document.getElementById('fb-topic');
  const fbMsg = document.getElementById('fb-message');
  const fbStatus = document.getElementById('fb-status');
  const notesList = document.getElementById('saved-notes-list');

  function renderSavedNotes() {
    if (!notesList) return;
    const notes = Store.getState().feedbackNotes;
    if (!notes.length) {
      notesList.innerHTML =
        '<div class="saved-note-item" style="color:var(--text-muted);">Chưa có ghi chú.</div>';
      return;
    }
    notesList.innerHTML = notes

      .map(
        (n) =>
          '<div class="saved-note-item">' +
          '<div style="display:flex; justify-content:space-between; gap:0.5rem; margin-bottom:0.25rem;">' +
          '<strong>' + MR.escapeHTML(n.name) + '</strong>' +
          '<span style="font-size:0.76rem; color:var(--text-muted);">' + MR.escapeHTML(n.createdAt) + '</span>' +
          '</div>' +
          '<span class="pill pill-primary" style="margin-bottom:0.35rem;">' + MR.escapeHTML(n.topic) + '</span>' +
          '<p style="margin:0.2rem 0 0; color:var(--text-secondary);">' + MR.escapeHTML(n.message) + '</p>' +
          '</div>'
      )
      .join('');
  }

  if (fbForm) {
    fbForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = fbName.value.trim();
      const msg = fbMsg.value.trim();
      fbName.classList.remove('is-invalid');
      fbMsg.classList.remove('is-invalid');

      if (!name || msg.length < 6) {
        (!name ? fbName : fbMsg).focus();
        if (!name) fbName.classList.add('is-invalid');
        if (msg.length < 6) fbMsg.classList.add('is-invalid');
        fbStatus.innerHTML =
          '<div class="callout callout-err" style="margin:0;">Vui lòng nhập tên/biệt danh và nội dung tối thiểu 6 ký tự.</div>';
        return;
      }

      const saved = Store.addFeedback({
        name,
        topic: fbTopic.value,
        message: msg
      });
      if (!saved) {
        fbStatus.textContent = 'Không thể lưu ghi chú. Hãy kiểm tra bộ nhớ trình duyệt.';
        return;
      }
      fbName.value = '';
      fbMsg.value = '';
      fbStatus.innerHTML =
        '<div class="callout callout-ok" style="margin:0;">Đã lưu ghi chú.</div>';
      renderSavedNotes();

    });
  }

  window.addEventListener('mathhelp:statechange', () => {
    syncNavigation();
    renderHeroCanvas();
  });

  document.querySelectorAll('.mini-pill-btn, .studio-scene-btn').forEach(btn => {
    btn.setAttribute('aria-pressed', btn.classList.contains('active'));
  });

  /* -------------------- Init -------------------- */
  syncNavigation();
  renderSavedNotes();
  window.addEventListener("storage", renderSavedNotes);
  window.addEventListener("pageshow", renderSavedNotes);
})();
