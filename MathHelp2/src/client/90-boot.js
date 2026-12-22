  // ---- GLOBAL NAVIGATION, THEME, MOTION & KEYBOARD SHORTCUTS ----
  document.querySelectorAll('.nav-tab').forEach((btn) => {
    btn.addEventListener('click', () => renderView(btn.getAttribute('data-view')));
  });
  document.getElementById('brand-home-link').addEventListener('click', (e) => {
    e.preventDefault();
    renderView('roadmap');
  });
  document.getElementById('btn-theme-toggle').addEventListener('click', () => {
    applyTheme(appState.theme === 'dark' ? 'light' : 'dark');
    actions.savePrefs();
  });
  document.getElementById('btn-motion-toggle').addEventListener('click', () => {
    applyMotion(!appState.reduceMotion);
    actions.savePrefs();
  });

  document.addEventListener('keydown', (e) => {
    if (isModalOpen() || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    const el = document.activeElement;
    if (el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))) return;
    if (activeView === 'lesson') {
      if (e.key === 'ArrowRight') {
        const nextBtn = document.getElementById('step-next-btn');
        if (nextBtn) nextBtn.click();
      } else if (e.key === 'ArrowLeft') {
        const prevBtn = document.getElementById('step-prev-btn');
        if (prevBtn && !prevBtn.disabled) prevBtn.click();
      } else if (e.key === 'r' || e.key === 'R') {
        const rep = document.getElementById('lesson-replay-btn');
        if (rep) rep.click();
      }
    }
  });

  // ---- INITIAL BOOTSTRAP ----
  function showState() {
    applyTheme(appState.theme);
    applyMotion(appState.reduceMotion || systemReducesMotion());
    activeLessonId = appState.currentChapter;
    activeStepIdx = appState.currentStep;
    updateFooterNote();
  }
  // Khách mở nhiều tab: nhận thay đổi từ tab khác để tab cũ không ghi đè dữ liệu mới.
  window.addEventListener('storage', (e) => {
    if (account || (e.key !== STORE_KEY && e.key !== null)) return;
    appState = loadGuestState();
    applyTheme(appState.theme);
    applyMotion(appState.reduceMotion);
    refreshProgressViews();
  });
  startBackend().then(() => {
    showState();
    loadExamDraft();
    const last = history.state;
    // Tải lại khi đang làm dở đề thì trở về đúng đề; các trường hợp khác bắt đầu từ Lộ trình.
    const midExam = last && last.view === 'practice' && last.tab === 'exam' && last.uid === viewOwner() && Object.keys(examDraft).length;
    if (midExam) renderView('practice', { tab: 'exam', replace: true }); else renderView('roadmap', { replace: true });
  });
