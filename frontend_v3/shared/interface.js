(() => {
  'use strict';
  const store = window.MathHelpStorage;
  const fx = window.MathHelpFX;
  const root = document.documentElement;
  const picker = document.body.classList.contains('mh-picker');
  const app = document.querySelector('#app-content');
  const landing = document.getElementById('gioi-thieu');
  const auth = document.body.dataset.authPage;
  const back = document.querySelector('[data-settings-back]');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const course = root.dataset.course === 'gthmb' ? 'Giải tích hàm một biến' : 'Đại số tuyến tính';

  // Return only to a route known to the current course, even after changing settings tabs.
  function fromPath() {
    if (app) return 'app.html' + fx.studyTarget(location.hash);
    if (picker) return 'choose.html' + location.search;
    if (auth) return auth + '.html' + location.search;
    return 'index.html' + location.hash;
  }
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href]');
    if (back || !a || !a.pathname.endsWith('/settings.html')) return;
    const url = new URL(a.href);
    url.searchParams.set('from',fromPath());
    a.href = url.href;
  },true);
  if (back) {
    const from = new URLSearchParams(location.search).get('from') || '';
    if (from.startsWith('app.html#') && store.getCurrentUser()) {
      back.href = 'app.html' + fx.studyTarget(from.slice(8));
    } else if (/^(choose|register|login)\.html(?:\?|$)/.test(from)) {
      const source = new URL(from, location.href);
      const next = fx.studyTarget(source.searchParams.get('next'));
      back.href = from.split('?')[0] + (next === '#/home' ? '' : '?next='+encodeURIComponent(next));
    } else if (/^index\.html(?:#(?:mon-hoc|mo-hinh-3d|gioi-thieu|cong-cu|gop-y))?$/.test(from)) {
      back.href = from;
    } else if (store.getCurrentUser()) back.href = 'choose.html';
  }

  const actions = document.querySelector('.nav-actions, .auth-topbar-actions, .al-header-actions, .al-top-actions');
  if (actions || app || auth) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'mh-motion icon-circle-btn';
    const slot = document.querySelector('[data-nav-auth-slot]');
    if (actions) actions.prepend(button);
    else slot?.before(button);
    function updateMotion() {
      const off = reduced.matches || !store.getSettings().animations;
      const label = reduced.matches ? 'Chuyển động đã tắt theo hệ thống' :
        off ? 'Bật chuyển động' : 'Tạm dừng chuyển động';
      button.title = label;
      button.setAttribute('aria-label',label);
      button.disabled = reduced.matches;
      button.innerHTML = '<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="currentColor">' +
        (off ? '<path d="M7 3v18l14-9z"/>' : '<rect x="5" y="4" width="5" height="16" rx="1.5"/><rect x="14" y="4" width="5" height="16" rx="1.5"/>') + '</svg>';
    }
    button.addEventListener('click', () => store.updateSettings({animations: !store.getSettings().animations}));
    for (const name of ['pageshow','storage','mathhelp:statechange']) window.addEventListener(name, updateMotion);
    reduced.addEventListener('change',updateMotion);
    updateMotion();
  }

  if (app) {
    const label = document.querySelector('.al-side-head strong, .al-side-head h2');
    if (label) label.textContent = course;
    const brand = document.querySelector('.al-brand');
    if (brand) brand.title = course;
    const identify = () => {
      if (app.querySelector('.mh-course-id')) return;
      const h = app.querySelector('h1');
      if (h && !h.textContent.includes(course)) {
        const tag = document.createElement('a');
        tag.className = 'mh-course-id';
        tag.href = 'choose.html';
        tag.textContent = course + ' ⇄';
        tag.setAttribute('aria-label',course + ' · Đổi môn học');
        app.prepend(tag);
      }
    };
    identify();
    window.addEventListener('hashchange',identify);
    new MutationObserver(identify).observe(app,{childList:true});
    window.addEventListener('pageshow',e=>{if(e.persisted) identify()});
  }
  if (landing) {
    const links = [...document.querySelectorAll('#nav-links a[href^="#"]')];
    const updateSection = () => {
      const active = (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 3 && links.at(-1)) || links.filter(a => document.querySelector(a.hash)?.getBoundingClientRect().top <= 110).pop() || links[0];
      for (const a of links) {
        if (a === active) a.setAttribute('aria-current','location');
        else a.removeAttribute('aria-current');
      }
    };
    let pending = false;
    window.addEventListener('scroll', () => {
      if (pending) return;
      pending = true;
      requestAnimationFrame(() => {pending = false;updateSection()});
    },{passive:true});
    window.addEventListener('pageshow',updateSection);
  }
})();
