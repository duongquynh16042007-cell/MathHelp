(() => {
  'use strict';
  const store = window.MathHelpStorage;
  const fx = window.MathHelpFX;
  const cards = [...document.querySelectorAll('.mh-subject')];
  const picker = document.body.classList.contains('mh-picker');
  const course = document.documentElement.dataset.course;
  const next = fx.studyTarget(new URLSearchParams(location.search).get('next'));
  const originCard = cards.find(a => a.dataset.subject === course);

  function refresh() {
    const user = store.getCurrentUser();
    if (picker) {
      const main = document.querySelector('main');
      main.hidden = !user;
      if (!user) {
        location.replace(fx.loginURL(next));
        return;
      }
      document.getElementById('welcome-name').textContent = 'Xin chào, ' + user.fullName;
      if (next !== '#/home') {
        originCard.hash = next;
        const destination = next.startsWith('#/tools/') ? 'Mở công cụ' :
          next.startsWith('#/lesson/') ? 'Mở bài ' + next.split('/').pop() :
          next.startsWith('#/practice') ? 'Vào luyện tập' : 'Mở lộ trình';
        originCard.querySelector('.mh-open').textContent = destination + ' →';
      }
    }
    for (const card of cards) {
      const {completed} = store.getCourseProgress(card.dataset.subject);
      card.querySelector('.mh-fraction').textContent = 'Hoàn thành ' + completed + '/' + card.dataset.total;
    }
  }
  refresh();
  for (const type of ['pageshow','storage','mathhelp:statechange']) window.addEventListener(type, refresh);

  // Public tabs preview a course. The two private links open its workspace.
  if (picker) return;
  for (const [i,card] of cards.entries()) {
    if (card === originCard) card.href = '#gioi-thieu';
    card.addEventListener('keydown', event => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.key === ' ') { event.preventDefault(); card.click(); return; }
      const target = {ArrowLeft:1-i,ArrowRight:1-i,Home:0,End:1}[event.key];
      if (target === undefined) return;
      event.preventDefault();
      if (cards[target] !== originCard) location.assign(cards[target].href + '#' + cards[target].id);
    });
  }
  if (location.hash === '#' + originCard.id) {
    history.replaceState(null,'','#mon-hoc');
    originCard.focus({preventScroll:true});
    document.getElementById('mon-hoc').scrollIntoView({behavior:'instant'});
  }
})();
