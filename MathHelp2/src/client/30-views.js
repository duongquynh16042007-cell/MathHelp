  /* ========================================================================
     5. VIEW RENDERERS, AI TUTOR DEMO, SEARCH & 3-MINUTE COMPETITION DEMO
     ======================================================================== */
  const mainRoot = document.getElementById('main-root');
  let activeView = 'roadmap';
  let activeLessonId = appState.currentChapter;
  let activeStepIdx = appState.currentStep;
  let activeMini = 0;
  let activeSimTab = 'sim3d';
  let activePracticeTab = 'exam';
  let activePracticeFilter = 'all';
  let activeCanvasRedraws = [];

  function setNavActive(view) {
    activeView = view;
    document.querySelectorAll('.nav-tab').forEach((btn) => {
      const on = btn.getAttribute('data-view') === view;
      btn.classList.toggle('active', on);
      btn.setAttribute('aria-current', on ? 'page' : 'false');
    });
  }

  function applyTheme(theme) {
    appState.theme = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', appState.theme);
    const btn = document.getElementById('btn-theme-toggle');
    if (btn) btn.textContent = appState.theme === 'dark' ? '☀' : '☾';
    activeCanvasRedraws.forEach((fn) => { try { fn(); } catch (e) {} });
  }

  function applyMotion(reduce) {
    appState.reduceMotion = Boolean(reduce);
    document.documentElement.classList.toggle('reduce-motion', appState.reduceMotion);
    const btn = document.getElementById('btn-motion-toggle');
    if (btn) {
      btn.setAttribute('aria-pressed', appState.reduceMotion ? 'true' : 'false');
      btn.textContent = appState.reduceMotion ? 'Chuyển động: Giảm' : 'Giảm chuyển động';
    }
  }

  function completedCount() {
    return CHAPTERS.filter((c) => appState.completed[c.id]).length;
  }

  function nextRecommendedChapter() {
    for (let i = 0; i < CHAPTERS.length; i++) {
      if (!appState.completed[CHAPTERS[i].id]) return CHAPTERS[i].id;
    }
    return appState.currentChapter || 1;
  }

  let unsavedEdit = false; // bản nháp câu hỏi đang sửa dở ở trang quản trị
  function confirmLeaveEdit(go) {
    if (!unsavedEdit) { go(); return; }
    askDialog({
      title: 'Bỏ thay đổi chưa lưu?',
      html: '<p>Bản nháp có thay đổi chưa lưu. Rời trang này sẽ mất phần đó.</p>',
      options: [{ value: false, label: 'Ở lại', cls: 'btn-primary' }, { value: true, label: 'Bỏ thay đổi' }]
    }).then((leave) => { if (leave) { unsavedEdit = false; go(); } });
  }
  window.addEventListener('beforeunload', (e) => { if (unsavedEdit) e.preventDefault(); });

  /* Lịch sử trình duyệt: mỗi màn hình một mục, đổi bước hay bộ lọc chỉ cập nhật mục hiện tại.
     Mục chỉ ghi vị trí màn hình và mã tài khoản, không ghi dữ liệu học. */
  const viewOwner = () => (account ? account.id : null);
  const viewKey = (s) => [s.uid, s.view, s.view === 'lesson' ? s.chId : '', s.view === 'practice' ? s.tab : s.view === 'sim' ? s.tab + s.mini : ''].join('|');
  function viewState() {
    return {
      uid: viewOwner(), view: activeView, chId: activeLessonId, stepIdx: activeStepIdx,
      tab: activeView === 'sim' ? activeSimTab : activePracticeTab, filter: activePracticeFilter, mini: activeMini, y: 0
    };
  }
  /** Ghi lại chi tiết của màn hình đang xem mà không thêm mục mới. */
  function noteView() { history.replaceState({ ...viewState(), y: window.scrollY }, ''); }
  history.scrollRestoration = 'manual';
  window.addEventListener('popstate', ({ state }) => {
    // Nút Quay lại đóng hộp thoại đang mở trước, giống ứng dụng điện thoại.
    if (isModalOpen()) { history.pushState(viewState(), ''); modalStack[modalStack.length - 1].onClose(); return; }
    const target = state && state.view && state.uid === viewOwner() ? state : { view: 'roadmap' };
    const go = () => {
      if (target.filter) activePracticeFilter = target.filter;
      renderView(target.view, { chId: target.chId, stepIdx: target.stepIdx, tab: target.tab, mini: target.mini, y: target.y || 0, replace: true });
    };
    if (unsavedEdit) { history.pushState(viewState(), ''); confirmLeaveEdit(go); return; }
    go();
  });

  function renderView(view, opts) {
    if (unsavedEdit) { confirmLeaveEdit(() => renderView(view, opts)); return; }
    const old = history.state;
    if (old && old.view && !(opts && opts.replace)) history.replaceState({ ...old, y: window.scrollY }, '');
    drawView(view, opts);
    const now = viewState();
    if (!old || !old.view || (opts && opts.replace) || viewKey(old) === viewKey(now)) history.replaceState(now, ''); else history.pushState(now, '');
    if (opts && opts.y !== undefined) window.scrollTo(0, opts.y);
  }
  function drawView(view, opts) {
    runCleanups();
    activeCanvasRedraws = [];
    setNavActive(view);
    if (view === 'roadmap') renderRoadmap();
    else if (view === 'lesson') {
      if (opts && opts.chId) activeLessonId = opts.chId;
      if (opts && opts.stepIdx !== undefined) activeStepIdx = opts.stepIdx;
      renderLesson(activeLessonId, activeStepIdx);
    } else if (view === 'sim') {
      if (opts && opts.tab) activeSimTab = opts.tab;
      activeMini = (opts && opts.mini) || 0;
      renderSim(activeSimTab);
    } else if (view === 'practice') {
      if (opts && opts.tab) activePracticeTab = opts.tab;
      renderPractice();
    } else if (view === 'guide') {
      renderGuide();
    } else if (view === 'admin') {
      renderAdmin();
    }
    if (opts && (opts.noScroll || opts.y !== undefined)) return;
    window.scrollTo({ top: 0, behavior: appState.reduceMotion ? 'auto' : 'smooth' });
  }

  /** Vị trí để "Học tiếp"; null nếu chưa học hoặc chương đang học đã xong. */
  function resumePoint() {
    if (!appState.started || appState.completed[appState.currentChapter]) return null;
    return { chId: appState.currentChapter, stepIdx: appState.currentStep };
  }
  /** Cập nhật giao diện khi tiến độ đổi từ nơi khác, không kéo người học khỏi bước đang xem. */
  function refreshProgressViews() {
    updateFooterNote();
    if (activeView === 'roadmap') renderView('roadmap', { noScroll: true });
    else if (activeView === 'lesson') updateLessonDone();
    else if (activeView === 'practice' && activePracticeTab === 'results') renderPractice();
  }
  function updateLessonDone() {
    const btn = document.getElementById('btn-mark-done');
    if (!btn) return;
    const done = Boolean(appState.completed[activeLessonId]);
    btn.className = 'btn ' + (done ? 'btn-solid' : 'btn-primary') + ' btn-sm';
    btn.textContent = done ? '✓ Đã hoàn thành' : 'Đánh dấu hoàn thành';
    btn.setAttribute('aria-pressed', String(done));
    document.getElementById('lesson-done-count').textContent = completedCount() + '/13';
    document.querySelectorAll('.lesson-nav-btn').forEach((b) => {
      const id = Number(b.getAttribute('data-chid'));
      const d = Boolean(appState.completed[id]);
      const dot = b.querySelector('.dot');
      dot.className = 'dot ' + (d ? 'done' : id === activeLessonId ? 'prog' : '');
      dot.setAttribute('aria-label', d ? 'Đã xong' : 'Chưa xong');
    });
  }

  // ---- VIEW 1: ROADMAP + LIVE 3D HERO ----
  function renderRoadmap() {
    const done = completedCount();
    const pct = Math.round((done / CHAPTERS.length) * 100);
    const recId = nextRecommendedChapter();
    const recCh = CHAPTERS.find((c) => c.id === recId) || CHAPTERS[0];
    const resume = resumePoint();

    let cardsHTML = '';
    CHAPTERS.forEach((ch) => {
      const isDone = Boolean(appState.completed[ch.id]);
      const isCur = appState.started && ch.id === appState.currentChapter && !isDone;
      const statusPill = isDone
        ? '<span class="pill pill-mint">✓ Hoàn thành</span>'
        : isCur
          ? '<span class="pill pill-amber">● Đang học</span>'
          : '<span class="pill">Chưa học</span>';
      cardsHTML +=
        '<article class="ch-card ' + (isDone ? 'is-done' : isCur ? 'is-current' : '') + '">' +
          '<div class="ch-meta-line">' +
            '<span class="pill pill-blue">Bài ' + ch.id + '</span>' +
            statusPill +
          '</div>' +
          '<h3>' + esc(ch.title) + '</h3>' +
          '<p>' + esc(ch.hook) + '</p>' +
          '<div class="ch-prereq">Trước đó: ' + esc(ch.prereq) + ' • ' + esc(ch.duration) + '</div>' +
          '<div class="ch-meta-line" style="margin-top:auto; padding-top:0.35rem;">' +
            '<span class="ch-prereq" title="Nguồn tài liệu môn học">' + esc(ch.source) + '</span>' +
            '<button type="button" class="btn btn-primary btn-sm open-ch-btn" data-ch="' + ch.id + '">Vào học →</button>' +
          '</div>' +
        '</article>';
    });

    mainRoot.innerHTML =
      '<section class="hero-lab" aria-label="Giới thiệu MathHelp và mô phỏng 3D">' +
        '<div class="card hero-copy-card">' +
          '<div>' +
            '<div style="display:flex; flex-wrap:wrap; gap:0.4rem; margin-bottom:0.65rem;">' +
              '<span class="pill pill-mint">ĐẠI SỐ TUYẾN TÍNH TRỰC QUAN</span>' +
              '<span class="pill pill-blue">' + (MODE === 'server' ? '13 CHƯƠNG • 36 CÂU LUYỆN TẬP' : '13 CHƯƠNG • 1 TỆP HTML ĐỘC LẬP') + '</span>' +
            '</div>' +
            '<h1>Nhìn thấy <em>Toán</em>, hiểu được bản chất</h1>' +
            '<p style="color:var(--ink-2); font-size:0.96rem;">Học Đại số tuyến tính theo nhịp 6 bước trực quan: dự đoán hình học trước, kéo xoay mô hình 3D/2D để thấy ma trận tác động lên không gian, rồi mới chốt công thức và luyện tập kiểm chứng.</p>' +
            '<div class="hero-actions">' +
              '<button type="button" id="hero-start-btn" class="btn btn-solid">' + (resume ? 'Học tiếp (Bài ' + resume.chId + ', bước ' + (resume.stepIdx + 1) + ')' : 'Bắt đầu học (Bài ' + recCh.id + ')') + ' →</button>' +
              '<button type="button" id="hero-demo-btn" class="btn btn-amber">▶ Demo 3 phút</button>' +
              '<button type="button" id="hero-sim-btn" class="btn btn-soft">Mở mô phỏng 3D/2D</button>' +
            '</div>' +
          '</div>' +
          '<div class="progress-box">' +
            '<div style="display:flex; justify-content:space-between; align-items:center; gap:0.5rem; flex-wrap:wrap;">' +
              '<strong>' + (account ? 'Tiến độ của ' + esc(account.username) : 'Tiến độ tự học cục bộ') + '</strong>' +
              '<span class="mono" style="font-size:0.84rem; font-weight:800;">' + done + ' / 13 chương (' + pct + '%)</span>' +
            '</div>' +
            '<div class="progress-track" role="progressbar" aria-label="Tiến độ 13 chương" aria-valuenow="' + pct + '" aria-valuemin="0" aria-valuemax="100">' +
              '<div class="progress-fill" style="width:' + pct + '%;"></div>' +
            '</div>' +
            '<div style="display:flex; justify-content:space-between; align-items:center; gap:0.5rem; flex-wrap:wrap; font-size:0.82rem; color:var(--ink-2);">' +
              '<span>Gợi ý tiếp theo: <strong>Bài ' + recCh.id + ' — ' + esc(recCh.short) + '</strong></span>' +
              '<button type="button" id="btn-reset-progress" class="btn btn-soft btn-sm">Đặt lại tiến độ</button>' +
            '</div>' +
          '</div>' +
        '</div>' +

        '<div class="card hero-3d-card">' +
          '<div style="display:flex; justify-content:space-between; align-items:center; gap:0.5rem; flex-wrap:wrap;">' +
            '<div>' +
              '<strong style="font-size:0.95rem;">Sân khấu 3D trực tiếp: Phép biến đổi A·v trong ℝ³</strong>' +
              '<div style="font-size:0.78rem; color:var(--ink-3);">Kéo chuột / chạm để xoay không gian Oxyz • Nhân ma trận 3×3 thật</div>' +
            '</div>' +
            '<div style="display:flex; gap:0.35rem;">' +
              '<button type="button" id="hero-3d-replay" class="btn btn-soft btn-sm">Phát lại</button>' +
              '<button type="button" id="hero-3d-reset" class="btn btn-soft btn-sm">Góc chuẩn</button>' +
            '</div>' +
          '</div>' +
          '<div class="stage-frame">' +
            '<canvas id="hero-3d-canvas" aria-label="Mô phỏng không gian 3D biến đổi khối lập phương đơn vị và véc tơ v"></canvas>' +
            '<div class="stage-overlay-top">' +
              '<span id="hero-3d-det" class="pill pill-mint">det(A) = 1.79</span>' +
              '<span id="hero-3d-av" class="pill pill-violet">Av = (1.6, 0.8, 1.4)ᵀ</span>' +
            '</div>' +
          '</div>' +
          '<div style="display:flex; flex-wrap:wrap; gap:0.35rem;" id="hero-preset-bar">' +
            PRESETS_3D.slice(0, 6).map((p, i) =>
              '<button type="button" class="btn ' + (i === 1 ? 'btn-primary' : 'btn-soft') + ' btn-sm hero-preset-btn" data-pid="' + p.id + '">' + esc(p.name) + '</button>'
            ).join('') +
          '</div>' +
        '</div>' +
      '</section>' +

      '<section aria-label="Lộ trình 13 chương Đại số tuyến tính">' +
        '<div class="roadmap-head">' +
          '<div>' +
            '<h2 style="font-size:1.35rem;">Lộ trình 13 chương chuẩn theo trình tự môn học</h2>' +
            '<p style="color:var(--ink-2); margin:0; font-size:0.9rem;">Từ nền tảng Véc tơ – Ma trận (Bài 1) đến Chéo hóa và Giả nghịch đảo Moore–Penrose (Bài 13), mỗi chương đều có 6 bước học trực quan.</p>' +
          '</div>' +
          '<span class="pill pill-amber">Cấu trúc: Dự đoán → Mô hình → Bản chất → Công thức → Luyện tập → Ứng dụng</span>' +
        '</div>' +
        '<div class="roadmap-grid">' + cardsHTML + '</div>' +
      '</section>';

    // Mount live Hero 3D Canvas
    const heroCanvas = document.getElementById('hero-3d-canvas');
    const heroPresetInit = PRESETS_3D[1]; // Co giãn 3 trục
    const simHero = mount3DSim(heroCanvas, {
      M: heroPresetInit.M,
      v: heroPresetInit.v,
      onTelemetry(info) {
        const dEl = document.getElementById('hero-3d-det');
        const avEl = document.getElementById('hero-3d-av');
        if (dEl) {
          dEl.textContent = 'det(A) = ' + fmtDet(info.det, info.M) + ' • hạng ' + info.rank;
          dEl.className = 'pill ' + (isZeroDet(info.det, info.M) ? 'pill-amber' : info.det < 0 ? 'pill-rose' : 'pill-mint');
        }
        if (avEl) avEl.textContent = 'Av = (' + fmt(info.Av[0], 1) + ', ' + fmt(info.Av[1], 1) + ', ' + fmt(info.Av[2], 1) + ')ᵀ';
      }
    });
    activeCanvasRedraws.push(() => simHero.redraw());

    document.getElementById('hero-3d-replay').addEventListener('click', () => simHero.replay());
    document.getElementById('hero-3d-reset').addEventListener('click', () => simHero.resetView());
    document.querySelectorAll('.hero-preset-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const pr = PRESETS_3D.find((x) => x.id === btn.getAttribute('data-pid'));
        if (!pr) return;
        document.querySelectorAll('.hero-preset-btn').forEach((b) => b.className = 'btn btn-soft btn-sm hero-preset-btn');
        btn.className = 'btn btn-primary btn-sm hero-preset-btn';
        simHero.setVector(pr.v);
        simHero.setMatrix(pr.M, true);
      });
    });

    document.getElementById('hero-start-btn').addEventListener('click', () => renderView('lesson', resumePoint() || { chId: recCh.id, stepIdx: 0 }));
    document.getElementById('hero-demo-btn').addEventListener('click', () => openDemoModal());
    document.getElementById('hero-sim-btn').addEventListener('click', () => renderView('sim', { tab: 'sim3d' }));
    document.getElementById('btn-reset-progress').addEventListener('click', confirmResetProgress);
    document.querySelectorAll('.open-ch-btn').forEach((btn) => {
      btn.addEventListener('click', () => renderView('lesson', { chId: Number(btn.getAttribute('data-ch')), stepIdx: 0 }));
    });
  }

  async function confirmResetProgress() {
    const ok = await askDialog({
      title: 'Đặt lại tiến độ?',
      html: '<p>Sẽ bỏ đánh dấu <strong>' + completedCount() + ' chương đã hoàn thành</strong> và đưa vị trí học về Bài 1' + (account ? ' trên mọi thiết bị của tài khoản này' : '') + '.</p>' +
        '<p>Lịch sử làm bài <strong>không</strong> bị xóa. Muốn xóa lịch sử, mở Luyện tập → Kết quả của tôi.</p>',
      options: [{ value: false, label: 'Giữ tiến độ', cls: 'btn-primary' }, { value: true, label: 'Đặt lại' }]
    });
    if (!ok) return;
    try { await actions.resetProgress(); } catch (e) {
      openDialog({ title: 'Chưa đặt lại được', html: '<p>' + esc(e.message) + '</p>' });
      return;
    }
    activeLessonId = appState.currentChapter;
    activeStepIdx = appState.currentStep;
    if (activeView === 'roadmap') renderView('roadmap', { noScroll: true });
  }

  // ---- VIEW 2: STEP-BY-STEP INTERACTIVE LESSON LAB (6 STEPS PER CHAPTER) ----
  const STEP_META = [
    { short: 'Tình huống', tag: 'BƯỚC 1 • KHƠI GỢI & DỰ ĐOÁN', pill: 'pill-amber' },
    { short: 'Mô hình', tag: 'BƯỚC 2 • MÔ HÌNH TRỰC QUAN', pill: 'pill-mint' },
    { short: 'Bản chất', tag: 'BƯỚC 3 • HIỂU BẰNG LỜI', pill: 'pill-blue' },
    { short: 'Công thức', tag: 'BƯỚC 4 • CÔNG THỨC & VÍ DỤ', pill: 'pill-violet' },
    { short: 'Luyện tập', tag: 'BƯỚC 5 • KIỂM TRA NHANH', pill: 'pill-mint' },
    { short: 'Ứng dụng', tag: 'BƯỚC 6 • ỨNG DỤNG & TÓM TẮT', pill: 'pill-blue' }
  ];

  function renderLesson(chId, stepIdx) {
    const ch = CHAPTERS.find((c) => c.id === chId) || CHAPTERS[0];
    const sIdx = Math.max(0, Math.min(5, stepIdx));
    activeLessonId = ch.id;
    activeStepIdx = sIdx;
    const sliderCfg = getChapterSliderConfig(ch);
    const isDone = Boolean(appState.completed[ch.id]);

    const sidebarItems = CHAPTERS.map((item) => {
      const done = Boolean(appState.completed[item.id]);
      const act = item.id === ch.id;
      return '<li><button type="button" class="lesson-nav-btn ' + (act ? 'active' : '') + '" data-chid="' + item.id + '">' +
        '<span class="lesson-nav-label">' + item.id + '. ' + esc(item.short) + '</span>' +
        '<span class="dot ' + (done ? 'done' : act ? 'prog' : '') + '" aria-label="' + (done ? 'Đã xong' : 'Chưa xong') + '"></span>' +
      '</button></li>';
    }).join('');

    const timelineNodes = STEP_META.map((st, idx) => {
      const cls = idx === sIdx ? 'active' : (idx < sIdx ? 'done' : '');
      return '<button type="button" class="tl-node ' + cls + '" data-step="' + idx + '">' +
        '<span class="tl-circle">' + (idx < sIdx ? '✓' : (idx + 1)) + '</span>' +
        '<span class="tl-text">' + esc(st.short) + '</span>' +
      '</button>';
    }).join('');

    mainRoot.innerHTML =
      '<div class="lesson-grid">' +
        '<aside class="card lesson-sidebar" aria-label="Danh sách 13 chương">' +
          '<div style="display:flex; justify-content:space-between; align-items:center;">' +
            '<strong style="font-size:0.86rem;">13 Chương môn học</strong>' +
            '<span id="lesson-done-count" class="mono" style="font-size:0.75rem; color:var(--ink-3);">' + completedCount() + '/13</span>' +
          '</div>' +
          '<ul class="lesson-nav-list">' + sidebarItems + '</ul>' +
        '</aside>' +

        '<section class="lesson-center" aria-label="Sân khấu trực quan bài học">' +
          '<div class="card" style="padding:1rem 1.1rem;">' +
            '<div class="lesson-head-bar">' +
              '<div>' +
                '<div style="display:flex; flex-wrap:wrap; gap:0.35rem; margin-bottom:0.25rem;">' +
                  '<span class="pill pill-blue">Bài ' + ch.id + ' / 13</span>' +
                  '<span class="pill">' + esc(ch.duration) + '</span>' +
                  '<span class="pill">Nguồn: ' + esc(ch.source) + '</span>' +
                '</div>' +
                '<h1>' + esc(ch.title) + '</h1>' +
                '<div style="font-size:0.8rem; color:var(--ink-3);">Kiến thức trước đó: ' + esc(ch.prereq) + '</div>' +
              '</div>' +
              '<div style="display:flex; gap:0.4rem; flex-wrap:wrap;">' +
                '<button type="button" id="btn-mark-done" aria-pressed="' + isDone + '" class="btn ' + (isDone ? 'btn-solid' : 'btn-primary') + ' btn-sm">' + (isDone ? '✓ Đã hoàn thành' : 'Đánh dấu hoàn thành') + '</button>' +
                '<button type="button" id="btn-open-full-sim" class="btn btn-soft btn-sm">Mở mô phỏng 3D/2D</button>' +
              '</div>' +
            '</div>' +
          '</div>' +

          '<div id="lesson-telemetry" class="telemetry-strip" aria-live="polite"></div>' +

          '<div class="card" style="padding:0.9rem;">' +
            '<div class="stage-frame">' +
              '<canvas id="lesson-canvas" aria-label="Mô hình trực quan tương tác cho ' + esc(ch.title) + '"></canvas>' +
              '<div class="stage-overlay-top">' +
                '<span class="pill pill-mint">MÔ HÌNH BÀI ' + ch.id + '</span>' +
                '<div style="display:flex; gap:0.35rem;">' +
                  '<button type="button" id="lesson-replay-btn" class="btn btn-soft btn-sm">Phát lại</button>' +
                  '<button type="button" id="lesson-pause-btn" class="btn btn-soft btn-sm">Tạm dừng</button>' +
                '</div>' +
              '</div>' +
            '</div>' +
            '<div style="margin-top:0.7rem; display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:0.6rem;">' +
              '<label for="lesson-param-slider" style="font-size:0.83rem; font-weight:700; color:var(--ink-2);">' + esc(sliderCfg.label) + ': <span id="lesson-param-val" class="mono" style="color:var(--mint);">' + sliderCfg.def + '</span></label>' +
              '<input id="lesson-param-slider" type="range" min="' + sliderCfg.min + '" max="' + sliderCfg.max + '" step="' + sliderCfg.step + '" value="' + sliderCfg.def + '" style="flex:1; min-width:180px; accent-color:var(--mint);">' +
            '</div>' +
            '<p style="margin:0.45rem 0 0; font-size:0.78rem; color:var(--ink-3);">Tóm tắt tĩnh: ' + esc(ch.diffs.join(' • ')) + '</p>' +
          '</div>' +

          '<div class="card timeline-card" aria-label="Thanh tiến trình 6 bước học">' +
            '<div class="timeline-top">' +
              '<strong style="font-size:0.84rem;">Tiến trình 6 bước hiểu bản chất</strong>' +
              '<span class="mono" style="font-size:0.78rem; color:var(--ink-3);">Bước ' + (sIdx + 1) + ' / 6</span>' +
            '</div>' +
            '<div class="timeline-nodes">' + timelineNodes + '</div>' +
          '</div>' +
        '</section>' +

        '<aside class="lesson-rail" aria-label="Bảng giải thích từng bước và gia sư AI">' +
          '<div class="card step-explain-card" id="step-explain-mount"></div>' +

          '<div class="card" style="padding:0.95rem 1.05rem;">' +
            '<strong style="font-size:0.86rem;">Bạn sẽ nắm được (tự động tích dấu theo bước)</strong>' +
            '<ul class="obj-list" id="lesson-objectives-list"></ul>' +
          '</div>' +

          '<div class="card tutor-card" style="padding:0.95rem 1.05rem;">' +
            tutorHTML(ch) +
            '<details style="margin-top:0.65rem; font-size:0.82rem;">' +
              '<summary style="cursor:pointer; font-weight:700; color:var(--mint-ink);">Bộ kiểm chứng phép tính 2×2 tự động (JS xác định)</summary>' +
              '<div style="margin-top:0.5rem; display:grid; gap:0.45rem;">' +
                '<div style="display:flex; gap:4px; align-items:center; flex-wrap:wrap;">' +
                  '<span class="mono">A:</span>' +
                  '<input id="chk-a" class="mat-in" style="width:50px;" type="number" step="0.5" value="2" aria-label="a">' +
                  '<input id="chk-b" class="mat-in" style="width:50px;" type="number" step="0.5" value="1" aria-label="b">' +
                  '<input id="chk-c" class="mat-in" style="width:50px;" type="number" step="0.5" value="1" aria-label="c">' +
                  '<input id="chk-d" class="mat-in" style="width:50px;" type="number" step="0.5" value="3" aria-label="d">' +
                '</div>' +
                '<div style="display:flex; gap:4px; align-items:center; flex-wrap:wrap;">' +
                  '<span class="mono">v:</span>' +
                  '<input id="chk-x" class="mat-in" style="width:50px;" type="number" step="0.5" value="1" aria-label="x">' +
                  '<input id="chk-y" class="mat-in" style="width:50px;" type="number" step="0.5" value="2" aria-label="y">' +
                  '<button type="button" id="chk-run-btn" class="btn btn-primary btn-sm">Kiểm tra</button>' +
                '</div>' +
                '<div id="chk-result" class="mono" style="font-size:0.78rem; color:var(--ink-2);">Av = (4, 7)ᵀ • det(A) = 5 • tr(A) = 5 (Khả nghịch)</div>' +
              '</div>' +
            '</details>' +
          '</div>' +
        '</aside>' +
      '</div>';

    // Update Telemetry strip helper
    function updateTele(items) {
      const box = document.getElementById('lesson-telemetry');
      if (!box) return;
      box.innerHTML = items.map((it) =>
        '<div class="tele-tile ' + (it.hi ? 'hi' : '') + '">' +
          '<span class="tele-k">' + esc(it.k) + '</span>' +
          '<span class="tele-v">' + esc(it.v) + '</span>' +
        '</div>'
      ).join('');
    }

    // Mount chapter canvas diagram
    const lCanvas = document.getElementById('lesson-canvas');
    const diag = mountChapterDiagram(lCanvas, ch, sIdx, sliderCfg.def, updateTele);
    activeCanvasRedraws.push(() => diag.redraw());

    const sliderEl = document.getElementById('lesson-param-slider');
    const sliderValEl = document.getElementById('lesson-param-val');
    sliderEl.addEventListener('input', () => {
      sliderValEl.textContent = sliderEl.value;
      diag.setParam(Number(sliderEl.value));
    });
    document.getElementById('lesson-replay-btn').addEventListener('click', () => diag.replay());
    const pauseBtn = document.getElementById('lesson-pause-btn');
    pauseBtn.addEventListener('click', () => {
      const p = diag.togglePlay();
      pauseBtn.textContent = p ? 'Tạm dừng' : 'Tiếp tục';
    });

    // Render Right Step Card + Objectives
    let stepReady = false;
    function renderStepContent(idx) {
      activeStepIdx = idx;
      actions.setPosition(ch.id, idx);
      if (stepReady) noteView();
      updateTutorContext();
      const meta = STEP_META[idx];
      // Update timeline visual states
      document.querySelectorAll('.tl-node').forEach((n, i) => {
        n.classList.toggle('active', i === idx);
        n.classList.toggle('done', i < idx);
        const circ = n.querySelector('.tl-circle');
        if (circ) circ.textContent = i < idx ? '✓' : String(i + 1);
      });
      const stepCounter = document.querySelector('.timeline-top .mono');
      if (stepCounter) stepCounter.textContent = 'Bước ' + (idx + 1) + ' / 6';

      // Objectives checklist auto-check
      const objList = document.getElementById('lesson-objectives-list');
      const doneCh = Boolean(appState.completed[ch.id]);
      const thresholds = [1, 3, 5];
      objList.innerHTML = ch.objectives.map((oText, oi) => {
        const checked = doneCh || idx >= thresholds[oi];
        return '<li class="obj-item ' + (checked ? 'checked' : '') + '">' +
          '<span class="obj-box" aria-hidden="true">' + (checked ? '✓' : '') + '</span>' +
          '<span>' + esc(oText) + '</span>' +
        '</li>';
      }).join('');

      let bodyHTML = '';
      if (idx === 0) {
        bodyHTML =
          '<h2 style="font-size:1.12rem;">Tình huống mở đầu &amp; Dự đoán trực giác</h2>' +
          '<p class="step-prose">' + esc(ch.hook) + '</p>' +
          '<div class="callout callout-amber">' +
            '<div class="callout-title">Câu hỏi dự đoán trước khi xem công thức</div>' +
            '<p style="margin-bottom:0.5rem;">' + esc(ch.predict) + '</p>' +
            '<label for="predict-input" class="sr-only">Nhập dự đoán của bạn</label>' +
            '<input id="predict-input" class="input" style="width:100%;" placeholder="Ghi nhanh dự đoán của bạn (không chấm điểm)…">' +
          '</div>' +
          '<p style="font-size:0.83rem; color:var(--ink-3); margin:0;">Hãy chuyển sang <strong>Bước 2</strong> để tự tay kéo thanh tham số trên mô hình và kiểm chứng dự đoán của mình!</p>';
      } else if (idx === 1) {
        bodyHTML =
          '<h2 style="font-size:1.12rem;">Quan sát mô hình tương tác</h2>' +
          '<p class="step-prose">Hãy kéo thanh trượt ngay bên dưới khung hình và quan sát các thông số tự động cập nhật ở dải chỉ số phía trên.</p>' +
          '<div class="callout callout-mint">' +
            '<div class="callout-title">Điều vừa thay đổi trên hình</div>' +
            '<ul class="diff-list">' +
              ch.diffs.map((d) => '<li><span class="diff-sym">' + esc(d.charAt(0)) + '</span><span>' + esc(d.slice(1).trim()) + '</span></li>').join('') +
            '</ul>' +
          '</div>' +
          '<button type="button" id="step2-sim-link" class="btn btn-soft btn-sm">Mở sân khấu 3D / 2D toàn màn hình →</button>';
      } else if (idx === 2) {
        bodyHTML =
          '<h2 style="font-size:1.12rem;">Bản chất bằng lời dễ hiểu</h2>' +
          '<p class="step-prose">' + esc(ch.plainExplain) + '</p>' +
          '<div class="callout callout-blue">' +
            '<div class="callout-title">Ý cốt lõi cần nhớ</div>' +
            '<p style="margin:0;">' + esc(ch.summary) + '</p>' +
          '</div>';
      } else if (idx === 3) {
        bodyHTML =
          '<h2 style="font-size:1.12rem;">Công thức &amp; Ví dụ kiểm chứng độc lập</h2>' +
          '<div class="math-block">' + ch.formulaHTML + '</div>' +
          '<div class="callout callout-blue" style="line-height:1.65;">' + ch.exampleHTML + '</div>';
      } else if (idx === 4) {
        bodyHTML =
          '<h2 style="font-size:1.12rem;">Luyện tập ngắn trong bài (2 câu kiểm chứng)</h2>' +
          '<p style="font-size:0.82rem; color:var(--ink-3);">Đáp án và giải thích do MathHelp biên soạn và kiểm chứng từ tài liệu môn học.</p>' +
          questionsOf(ch.id).map((qz, qi) => {
            return '<div class="quiz-card" style="padding:0.75rem; background:var(--surface-2); border-radius:var(--r-sm); border:1px solid var(--border);">' +
              '<div style="font-weight:700; font-size:0.89rem; margin-bottom:0.45rem;">Câu ' + (qi + 1) + ': ' + esc(qz.q) + '</div>' +
              optionsHTML(qz, 'lq_') +
              '<button type="button" class="btn btn-primary btn-sm check-lq-btn" data-qid="' + qz.id + '">Kiểm tra đáp án</button>' +
              '<div id="lq-fb-' + qz.id + '" aria-live="polite" style="margin-top:0.5rem;"></div>' +
            '</div>';
          }).join('');
      } else {
        bodyHTML =
          '<h2 style="font-size:1.12rem;">Ứng dụng thực tế, Lỗi thường gặp &amp; Tóm tắt</h2>' +
          '<div class="callout callout-mint">' +
            '<div class="callout-title">Ứng dụng: ' + esc(ch.application.title) + '</div>' +
            '<p style="margin-bottom:0.35rem;"><strong>Giả định:</strong> ' + esc(ch.application.assumptions) + '</p>' +
            '<p style="margin-bottom:0.35rem;"><strong>Công thức:</strong> <span class="mono">' + esc(ch.application.formula) + '</span></p>' +
            '<p style="margin:0;"><strong>Giới hạn mô hình:</strong> ' + esc(ch.application.limit) + '</p>' +
          '</div>' +
          '<div class="callout callout-rose">' +
            '<div class="callout-title">Lỗi sinh viên thường gặp</div>' +
            '<ul style="margin:0.2rem 0 0; padding-left:1.15rem; font-size:0.85rem;">' +
              ch.mistakes.map((m) => '<li style="margin-bottom:4px;">' + esc(m) + '</li>').join('') +
            '</ul>' +
          '</div>' +
          '<div class="callout callout-blue">' +
            '<div class="callout-title">Tóm tắt chương</div>' +
            '<p style="margin:0;">' + esc(ch.summary) + '</p>' +
          '</div>';
      }

      const nextLabel = idx < 5
        ? 'Tiếp: ' + STEP_META[idx + 1].short + ' →'
        : (ch.id < 13 ? 'Hoàn thành & Sang Bài ' + (ch.id + 1) + ' →' : 'Hoàn thành & Làm bài tổng hợp →');

      const mount = document.getElementById('step-explain-mount');
      mount.innerHTML =
        '<div class="step-head-meta">' +
          '<span class="pill ' + meta.pill + '">' + esc(meta.tag) + '</span>' +
          '<span class="mono" style="font-size:0.78rem; color:var(--ink-3);">' + (idx + 1) + ' / 6</span>' +
        '</div>' +
        bodyHTML +
        '<div class="step-nav-bar mobile-sticky">' +
          '<button type="button" id="step-prev-btn" class="btn btn-soft btn-sm" ' + (idx === 0 ? 'disabled' : '') + '>← Trước</button>' +
          '<button type="button" id="step-next-btn" class="btn btn-primary btn-sm"><span class="ellipsis">' + esc(nextLabel) + '</span></button>' +
        '</div>';

      const s2Link = document.getElementById('step2-sim-link');
      if (s2Link) s2Link.addEventListener('click', () => renderView('sim', { tab: ch.id === 3 || ch.id === 12 ? 'sim2d' : 'sim3d' }));

      // Câu luyện tập ở bước 5
      mount.querySelectorAll('.check-lq-btn').forEach((button) => {
        const q = questionById(button.getAttribute('data-qid'));
        wireQuestion(mount, q, { prefix: 'lq_', button, feedback: document.getElementById('lq-fb-' + q.id) });
      });

      document.getElementById('step-prev-btn').addEventListener('click', () => {
        if (activeStepIdx > 0) {
          renderStepContent(activeStepIdx - 1);
          diag.setStep(activeStepIdx);
        }
      });
      document.getElementById('step-next-btn').addEventListener('click', () => {
        if (activeStepIdx < 5) {
          renderStepContent(activeStepIdx + 1);
          diag.setStep(activeStepIdx);
        } else {
          actions.setCompleted(ch.id, true);
          if (ch.id < 13) renderView('lesson', { chId: ch.id + 1, stepIdx: 0 });
          else renderView('practice', { tab: 'exam' });
        }
      });
    }

    const updateTutorContext = wireTutor(ch, () => activeStepIdx);
    renderStepContent(sIdx);
    stepReady = true;

    // Wire sidebar, timeline, mark done, AI Tutor & JS math checker
    document.querySelectorAll('.lesson-nav-btn').forEach((btn) => {
      btn.addEventListener('click', () => renderView('lesson', { chId: Number(btn.getAttribute('data-chid')), stepIdx: 0 }));
    });
    document.querySelectorAll('.tl-node').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextS = Number(btn.getAttribute('data-step'));
        renderStepContent(nextS);
        diag.setStep(nextS);
      });
    });
    document.getElementById('btn-mark-done').addEventListener('click', () => {
      actions.setCompleted(ch.id, !appState.completed[ch.id]);
      renderStepContent(activeStepIdx);
      updateLessonDone();
    });
    document.getElementById('btn-open-full-sim').addEventListener('click', () => renderView('sim', { tab: 'sim3d' }));

    document.getElementById('chk-run-btn').addEventListener('click', () => {
      const a = Number(document.getElementById('chk-a').value) || 0;
      const b = Number(document.getElementById('chk-b').value) || 0;
      const c = Number(document.getElementById('chk-c').value) || 0;
      const d = Number(document.getElementById('chk-d').value) || 0;
      const x = Number(document.getElementById('chk-x').value) || 0;
      const y = Number(document.getElementById('chk-y').value) || 0;
      const res = mul2v([[a, b], [c, d]], [x, y]);
      const det = a * d - b * c;
      const tr = a + d;
      const status = isZeroDet(det, [[a, b], [c, d]]) ? 'Suy biến (Không khả nghịch)' : (det < 0 ? 'Khả nghịch, lật hướng' : 'Khả nghịch, giữ hướng');
      document.getElementById('chk-result').textContent =
        'Av = (' + fmt(res[0], 2) + ', ' + fmt(res[1], 2) + ')ᵀ • det(A) = ' + fmtDet(det, [[a, b], [c, d]]) + ' • tr(A) = ' + fmt(tr, 2) + ' → ' + status;
    });
  }

  // ---- GIA SƯ THEO BÀI ----
  function tutorHTML(ch) {
    const ai = backend.aiAvailable();
    return '<div style="display:flex; justify-content:space-between; align-items:center; gap:0.4rem; flex-wrap:wrap; margin-bottom:0.45rem;">' +
        '<strong style="font-size:0.9rem;">Gia sư hỗ trợ theo bài</strong>' +
        '<span id="tutor-mode-pill" class="pill pill-violet" style="white-space:normal;">Chế độ minh họa — gợi ý có sẵn</span>' +
      '</div>' +
      '<p style="font-size:0.81rem; color:var(--ink-2); margin-bottom:0.55rem;">Chọn mức gợi ý từng bước phù hợp với <strong>Bài ' + ch.id + '</strong> thay vì xem ngay lời giải cuối:</p>' +
      '<label for="tutor-exercise" class="field-label">Bài tập đang làm</label>' +
      '<select id="tutor-exercise" class="select" style="width:100%; margin-bottom:0.45rem;"><option value="">Không gắn với câu cụ thể</option>' +
        questionsOf(ch.id).map((q, i) => '<option value="' + q.id + '">Câu ' + (i + 1) + ': ' + esc(q.q) + '</option>').join('') + '</select>' +
      '<label for="tutor-work" class="field-label">Phần làm của bạn (không bắt buộc)</label>' +
      '<textarea id="tutor-work" class="input" rows="3" maxlength="1000" aria-describedby="tutor-work-help" placeholder="A = [[1,2],[3,4]], det(A) = -2" style="width:100%; resize:vertical;"></textarea>' +
      '<p id="tutor-work-help" style="font-size:0.76rem; color:var(--ink-3); margin:0.2rem 0 0.55rem;">Các đẳng thức như det, hạng, vết, nghịch đảo, cộng và nhân ma trận sẽ được tính lại bằng phân số chính xác.</p>' +
      (ai ? '<label for="tutor-question" class="field-label">Câu hỏi thêm</label><input id="tutor-question" class="input" maxlength="500" style="width:100%; margin-bottom:0.45rem;">' +
        '<label style="display:flex; gap:0.45rem; align-items:flex-start; font-size:0.8rem; margin-bottom:0.55rem;"><input type="checkbox" id="tutor-ai" style="margin-top:3px; accent-color:var(--mint);"' + (account ? '' : ' disabled') + '><span>' +
        (account ? 'Dùng gia sư AI. Phần làm và câu hỏi ở trên sẽ được gửi tới dịch vụ AI bên ngoài, không kèm tên tài khoản.' : 'Đăng nhập để dùng gia sư AI.') + '</span></label>' : '') +
      '<div style="display:flex; flex-wrap:wrap; gap:0.35rem;">' +
        '<button type="button" class="btn btn-soft btn-sm tutor-lvl-btn" data-lvl="light">1. Gợi ý nhẹ</button>' +
        '<button type="button" class="btn btn-soft btn-sm tutor-lvl-btn" data-lvl="next">2. Gợi ý tiếp</button>' +
        '<button type="button" class="btn btn-violet btn-sm tutor-lvl-btn" data-lvl="full">3. Giải thích đầy đủ</button>' +
      '</div>' +
      '<div id="tutor-reply-box" class="tutor-output" aria-live="polite">Nhấn một trong 3 mức gợi ý phía trên để xem hướng dẫn cho <strong>' + esc(ch.short) + '</strong>.</div>';
  }

  function claimsHTML(check, title) {
    if (!check) return '';
    if (!check.claims.length) {
      return '<p style="font-size:0.8rem; color:var(--ink-3); margin:0.5rem 0 0;"><strong>' + title + ':</strong> chưa kiểm chứng được. Không tìm thấy đẳng thức ma trận ở dạng được hỗ trợ, ví dụ <span class="mono">[[1,2],[3,4]]*(1,1) = (3,7)</span>.</p>';
    }
    const mark = { ok: '✓ Đúng', approx: '≈ Đúng khi làm tròn', wrong: '✕ Chưa đúng', error: '✕ Không tính được' };
    return '<div style="font-size:0.8rem; margin-top:0.5rem;"><strong>' + title + ' (tính xác định):</strong><ul style="margin:0.25rem 0 0; padding-left:1.1rem;">' +
      check.claims.map((c) => '<li><span class="mono" style="overflow-wrap:anywhere;">' + esc(c.expression) + (c.claimed ? ' = ' + esc(c.claimed) : '') + '</span> — <strong>' + mark[c.status] + '</strong>' +
        (c.status === 'wrong' || c.status === 'approx' ? ', kết quả là <span class="mono" style="overflow-wrap:anywhere;">' + esc(c.computed) + '</span>' : '') + (c.message ? '. ' + esc(c.message) : '') + '</li>').join('') +
      '</ul><span style="color:var(--ink-3);">Chỉ các đẳng thức liệt kê ở trên được kiểm chứng, phần lập luận thì chưa.</span></div>';
  }

  /** Trả về hàm cập nhật ngữ cảnh khi người học đổi bước. */
  function wireTutor(ch, getStep) {
    const box = document.getElementById('tutor-reply-box');
    const pill = document.getElementById('tutor-mode-pill');
    const exercise = document.getElementById('tutor-exercise');
    const aiBox = document.getElementById('tutor-ai');
    let ticket = 0;
    document.querySelectorAll('.tutor-lvl-btn').forEach((btn) => btn.addEventListener('click', async () => {
      const mine = ++ticket;
      const q = exercise.value ? questionById(exercise.value) : null;
      const extra = document.getElementById('tutor-question');
      const payload = {
        chapter: ch.id, step: getStep(), level: btn.getAttribute('data-lvl'),
        work: document.getElementById('tutor-work').value, question: extra ? extra.value : '',
        useAi: Boolean(aiBox && aiBox.checked)
      };
      if (q) { payload.questionId = q.id; payload.version = q.version; }
      box.textContent = 'Đang chuẩn bị gợi ý…';
      let r;
      try { r = await withBusy(btn, 'Đang xử lý…', () => backend.tutor(payload)); } catch (e) {
        if (mine === ticket) box.innerHTML = '<strong>Chưa lấy được gợi ý.</strong> ' + esc(e.message);
        return;
      }
      if (mine !== ticket || !box.isConnected) return;
      const ai = r.mode === 'ai';
      pill.textContent = ai ? 'Trả lời bởi mô hình AI' : 'Chế độ minh họa — gợi ý có sẵn';
      box.innerHTML = '<div style="font-weight:800; color:var(--violet-ink); margin-bottom:0.25rem;">' + esc(Hints.HINT_LABELS[r.level]) + (ai ? ' (AI)' : ' (gợi ý có sẵn)') + '</div>' +
        (r.notice ? '<p style="font-size:0.8rem; margin-bottom:0.4rem;"><strong>' + esc(r.notice) + '</strong> Dưới đây là gợi ý biên soạn sẵn.</p>' : '') +
        '<div style="white-space:pre-wrap; overflow-wrap:anywhere;">' + esc(r.text) + '</div>' +
        claimsHTML(r.check, 'Phần làm của bạn') +
        (ai ? claimsHTML(r.textCheck, 'Phép tính trong câu trả lời AI') + '<p style="font-size:0.76rem; color:var(--ink-3); margin:0.4rem 0 0;">AI có thể sai. Hãy đối chiếu với công thức và ví dụ trong bài.</p>' : '');
    }));
    return () => { ticket++; };
  }

  // ---- VIEW 3: DEDICATED 3D, 2D & SUPPLEMENTARY SIMULATORS ----
  function renderSim(tab) {
    activeSimTab = tab || 'sim3d';
    mainRoot.innerHTML =
      '<div style="display:flex; justify-content:space-between; align-items:flex-end; flex-wrap:wrap; gap:0.7rem; margin-bottom:0.9rem;">' +
        '<div>' +
          '<h1 style="font-size:1.55rem;">Phòng mô phỏng tương tác 3D &amp; 2D</h1>' +
          '<p style="color:var(--ink-2); margin:0; font-size:0.9rem;">Mọi phép biến đổi đều nhân ma trận thực theo quy ước véc tơ cột: A·v. Kéo xoay trực tiếp hoặc chỉnh từng phần tử ma trận.</p>' +
        '</div>' +
        '<div class="sim-tabs" role="tablist" aria-label="Chọn loại mô phỏng">' +
          '<button type="button" role="tab" class="btn ' + (activeSimTab === 'sim3d' ? 'btn-primary' : 'btn-soft') + ' btn-sm sim-tab-btn" aria-selected="' + (activeSimTab === 'sim3d') + '" data-tab="sim3d">Mô phỏng 3D (3×3)</button>' +
          '<button type="button" role="tab" class="btn ' + (activeSimTab === 'sim2d' ? 'btn-primary' : 'btn-soft') + ' btn-sm sim-tab-btn" aria-selected="' + (activeSimTab === 'sim2d') + '" data-tab="sim2d">Mô phỏng 2D (2×2 &amp; Định thức)</button>' +
          '<button type="button" role="tab" class="btn ' + (activeSimTab === 'simmini' ? 'btn-primary' : 'btn-soft') + ' btn-sm sim-tab-btn" aria-selected="' + (activeSimTab === 'simmini') + '" data-tab="simmini">4 Mô phỏng theo chương</button>' +
        '</div>' +
      '</div>' +
      '<div id="sim-panel-mount"></div>';

    document.querySelectorAll('.sim-tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => renderView('sim', { tab: btn.getAttribute('data-tab') }));
    });

    if (activeSimTab === 'sim3d') mountSim3DView();
    else if (activeSimTab === 'sim2d') mountSim2DView();
    else mountSimMiniView();
  }

  function mountSim3DView() {
    const mount = document.getElementById('sim-panel-mount');
    const init = PRESETS_3D[1]; // Co giãn 3 trục
    let stepStage = 2; // 0 -> 0.5 -> 1

    mount.innerHTML =
      '<div class="sim-layout">' +
        '<div class="card" style="padding:0.95rem;">' +
          '<div class="stage-frame sim-canvas-big">' +
            '<canvas id="sim3d-canvas" aria-label="Sân khấu mô phỏng biến đổi tuyến tính 3D"></canvas>' +
            '<div class="stage-overlay-top">' +
              '<span id="s3-det-pill" class="pill pill-mint">det(A) = 1.79</span>' +
              '<span id="s3-rank-pill" class="pill pill-blue">rank(A) = 3</span>' +
            '</div>' +
            '<div class="stage-overlay-bottom">' +
              '<span class="pill">Kéo chuột/chạm để xoay • Cuộn để thu phóng</span>' +
              '<div style="display:flex; gap:4px; flex-wrap:wrap;">' +
                '<button type="button" id="s3-rot-l" class="btn btn-soft btn-sm" aria-label="Xoay trái">↺</button>' +
                '<button type="button" id="s3-rot-r" class="btn btn-soft btn-sm" aria-label="Xoay phải">↻</button>' +
                '<button type="button" id="s3-rot-u" class="btn btn-soft btn-sm" aria-label="Nghiêng lên">↑</button>' +
                '<button type="button" id="s3-rot-d" class="btn btn-soft btn-sm" aria-label="Nghiêng xuống">↓</button>' +
                '<button type="button" id="s3-reset-v" class="btn btn-soft btn-sm">Reset góc</button>' +
              '</div>' +
            '</div>' +
          '</div>' +

          '<div style="display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:0.6rem; margin-top:0.75rem;">' +
            '<div style="display:flex; flex-wrap:wrap; gap:0.4rem;">' +
              '<button type="button" id="s3-play" class="btn btn-primary btn-sm">Tạm dừng / Phát</button>' +
              '<button type="button" id="s3-replay" class="btn btn-soft btn-sm">Phát lại</button>' +
              '<button type="button" id="s3-step" class="btn btn-soft btn-sm">Bước kế (Trước/Giữa/Sau)</button>' +
              '<label style="display:inline-flex; align-items:center; gap:5px; font-size:0.82rem; font-weight:700; cursor:pointer;">' +
                '<input type="checkbox" id="s3-grid" checked style="accent-color:var(--mint);"> Hiện lưới Oxy' +
              '</label>' +
            '</div>' +
            '<div style="display:flex; align-items:center; gap:0.5rem; flex:1; min-width:190px;">' +
              '<label for="s3-t" class="mono" style="font-size:0.78rem; white-space:nowrap;">Trước → Sau: <span id="s3-t-val">1.00</span></label>' +
              '<input id="s3-t" type="range" min="0" max="1" step="0.02" value="1" style="flex:1; min-width:0; accent-color:var(--mint);">' +
            '</div>' +
          '</div>' +

          '<div id="s3-geo-note" class="callout callout-mint" style="margin-top:0.75rem;">' + esc(init.note) + '</div>' +

          '<details open style="margin-top:0.65rem;">' +
            '<summary style="cursor:pointer; font-weight:700; font-size:0.84rem;">Bảng tọa độ tĩnh (Hỗ trợ đọc số liệu chính xác &amp; người không dùng 3D)</summary>' +
            '<table class="fallback-table" id="s3-fallback-tbl" aria-label="Bảng tọa độ trước và sau phép biến đổi 3D"></table>' +
          '</details>' +
        '</div>' +

        '<div class="card" style="display:grid; gap:0.85rem;">' +
          '<div>' +
            '<strong style="font-size:0.9rem; display:block; margin-bottom:0.45rem;">1. Chọn phép biến đổi 3D mẫu (Presets)</strong>' +
            '<div style="display:flex; flex-wrap:wrap; gap:0.35rem;">' +
              PRESETS_3D.map((p) =>
                '<button type="button" class="btn ' + (p.id === init.id ? 'btn-primary' : 'btn-soft') + ' btn-sm s3-preset-btn" data-pid="' + p.id + '">' + esc(p.name) + '</button>'
              ).join('') +
            '</div>' +
          '</div>' +

          '<div>' +
            '<strong style="font-size:0.9rem; display:block; margin-bottom:0.4rem;">2. Ma trận biến đổi A (3×3)</strong>' +
            '<div class="mat-editor" style="grid-template-columns:repeat(3, auto);">' +
              [0,1,2].map((r) => [0,1,2].map((c) =>
                '<input type="number" step="0.1" class="mat-in s3-m-in" data-r="' + r + '" data-c="' + c + '" value="' + init.M[r][c] + '" aria-label="Phần tử hàng ' + (r+1) + ' cột ' + (c+1) + '">'
              ).join('')).join('') +
            '</div>' +
          '</div>' +

          '<div>' +
            '<strong style="font-size:0.9rem; display:block; margin-bottom:0.4rem;">3. Véc tơ đầu vào v = (x, y, z)ᵀ</strong>' +
            '<div style="display:flex; gap:0.45rem; flex-wrap:wrap;">' +
              ['x','y','z'].map((ax, i) =>
                '<label class="mono" style="font-size:0.82rem;">' + ax + ': <input type="number" step="0.2" class="mat-in s3-v-in" data-i="' + i + '" value="' + init.v[i] + '"></label>'
              ).join('') +
            '</div>' +
          '</div>' +

          '<div class="callout callout-violet" style="margin:0;">' +
            '<div class="callout-title">Kết quả nhân ma trận thật A·v</div>' +
            '<div id="s3-av-formula" class="mono" style="font-size:0.84rem; line-height:1.55;"></div>' +
          '</div>' +
        '</div>' +
      '</div>';

    const canvas = document.getElementById('sim3d-canvas');
    function readM3() {
      const M = [[0,0,0],[0,0,0],[0,0,0]];
      document.querySelectorAll('.s3-m-in').forEach((inp) => {
        M[Number(inp.getAttribute('data-r'))][Number(inp.getAttribute('data-c'))] = Number(inp.value) || 0;
      });
      return M;
    }
    function readV3() {
      const v = [0,0,0];
      document.querySelectorAll('.s3-v-in').forEach((inp) => { v[Number(inp.getAttribute('data-i'))] = Number(inp.value) || 0; });
      return v;
    }

    const sim = mount3DSim(canvas, {
      M: init.M,
      v: init.v,
      onTelemetry(info) {
        const dPill = document.getElementById('s3-det-pill');
        const rPill = document.getElementById('s3-rank-pill');
        const tSlider = document.getElementById('s3-t');
        const tVal = document.getElementById('s3-t-val');
        const avF = document.getElementById('s3-av-formula');
        const tbl = document.getElementById('s3-fallback-tbl');
        if (dPill) {
          dPill.textContent = 'det(A) = ' + fmtDet(info.det, info.M);
          dPill.className = 'pill ' + (isZeroDet(info.det, info.M) ? 'pill-amber' : info.det < 0 ? 'pill-rose' : 'pill-mint');
        }
        if (rPill) rPill.textContent = 'rank(A) = ' + info.rank + (info.rank < 3 ? ' (Suy biến)' : ' (Đủ hạng)');
        if (tSlider && document.activeElement !== tSlider) tSlider.value = info.t.toFixed(2);
        if (tVal) tVal.textContent = info.t.toFixed(2);
        if (avF) {
          avF.innerHTML =
            'A·v = (' + fmt(info.Av[0], 2) + ', ' + fmt(info.Av[1], 2) + ', ' + fmt(info.Av[2], 2) + ')ᵀ<br>' +
            'Hệ số thể tích = |det(A)| = ' + fmtDet(Math.abs(info.det), info.M) + '×' +
            (isZeroDet(info.det, info.M) ? ' — <strong>Không gian sụp chiều!</strong>' : info.det < 0 ? ' — <strong>Lật ngược định hướng!</strong>' : ' — Giữ nguyên định hướng.');
        }
        if (tbl) {
          tbl.innerHTML =
            '<thead><tr><th>Véc tơ</th><th>Trước biến đổi</th><th>Sau biến đổi A·u</th></tr></thead>' +
            '<tbody>' +
              '<tr><td>e₁ (trục x)</td><td>(1, 0, 0)ᵀ</td><td>(' + fmt(info.e1[0],2) + ', ' + fmt(info.e1[1],2) + ', ' + fmt(info.e1[2],2) + ')ᵀ</td></tr>' +
              '<tr><td>e₂ (trục y)</td><td>(0, 1, 0)ᵀ</td><td>(' + fmt(info.e2[0],2) + ', ' + fmt(info.e2[1],2) + ', ' + fmt(info.e2[2],2) + ')ᵀ</td></tr>' +
              '<tr><td>e₃ (trục z)</td><td>(0, 0, 1)ᵀ</td><td>(' + fmt(info.e3[0],2) + ', ' + fmt(info.e3[1],2) + ', ' + fmt(info.e3[2],2) + ')ᵀ</td></tr>' +
              '<tr><td><strong>v (đầu vào)</strong></td><td>(' + fmt(info.v[0],2) + ', ' + fmt(info.v[1],2) + ', ' + fmt(info.v[2],2) + ')ᵀ</td><td><strong>(' + fmt(info.Av[0],2) + ', ' + fmt(info.Av[1],2) + ', ' + fmt(info.Av[2],2) + ')ᵀ</strong></td></tr>' +
            '</tbody>';
        }
      }
    });
    activeCanvasRedraws.push(() => sim.redraw());

    document.querySelectorAll('.s3-m-in').forEach((inp) => inp.addEventListener('input', () => {
      const M = readM3();
      const d = det3(M);
      document.querySelectorAll('.s3-preset-btn').forEach((b) => { b.className = 'btn btn-soft btn-sm s3-preset-btn'; });
      document.getElementById('s3-geo-note').textContent = isZeroDet(d, M)
        ? 'det(A) = 0: Ma trận suy biến, khối lập phương 3D bị ép phẳng hoặc thu thành đường thẳng (không có A⁻¹).'
        : (d < 0 ? 'det(A) < 0: Thể tích nhân ' + fmtDet(Math.abs(d), M) + ' lần và không gian bị lật ngược định hướng.' : 'det(A) > 0: Ma trận khả nghịch, thể tích khối lập phương nhân ' + fmtDet(d, M) + ' lần.');
      sim.setMatrix(M, false);
    }));
    document.querySelectorAll('.s3-v-in').forEach((inp) => inp.addEventListener('input', () => sim.setVector(readV3())));

    document.querySelectorAll('.s3-preset-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const pr = PRESETS_3D.find((x) => x.id === btn.getAttribute('data-pid'));
        if (!pr) return;
        document.querySelectorAll('.s3-preset-btn').forEach((b) => b.className = 'btn btn-soft btn-sm s3-preset-btn');
        btn.className = 'btn btn-primary btn-sm s3-preset-btn';
        document.querySelectorAll('.s3-m-in').forEach((inp) => {
          inp.value = pr.M[Number(inp.getAttribute('data-r'))][Number(inp.getAttribute('data-c'))];
        });
        document.querySelectorAll('.s3-v-in').forEach((inp) => { inp.value = pr.v[Number(inp.getAttribute('data-i'))]; });
        document.getElementById('s3-geo-note').textContent = pr.note;
        sim.setVector(pr.v);
        sim.setMatrix(pr.M, true);
      });
    });

    document.getElementById('s3-rot-l').addEventListener('click', () => sim.rotateBy(-0.28, 0));
    document.getElementById('s3-rot-r').addEventListener('click', () => sim.rotateBy(0.28, 0));
    document.getElementById('s3-rot-u').addEventListener('click', () => sim.rotateBy(0, 0.2));
    document.getElementById('s3-rot-d').addEventListener('click', () => sim.rotateBy(0, -0.2));
    document.getElementById('s3-reset-v').addEventListener('click', () => sim.resetView());
    document.getElementById('s3-grid').addEventListener('change', (e) => sim.setGrid(e.target.checked));
    document.getElementById('s3-replay').addEventListener('click', () => sim.replay());
    document.getElementById('s3-play').addEventListener('click', () => sim.togglePlay());
    document.getElementById('s3-step').addEventListener('click', () => {
      stepStage = (stepStage + 1) % 3;
      const vals = [0, 0.5, 1];
      sim.setT(vals[stepStage]);
    });
    document.getElementById('s3-t').addEventListener('input', (e) => sim.setT(Number(e.target.value)));
  }

  function mountSim2DView() {
    const mount = document.getElementById('sim-panel-mount');
    const init = PRESETS_2D[1]; // Quay 90° ngược chiều kim đồng hồ

    mount.innerHTML =
      '<div class="sim-layout">' +
        '<div class="card" style="padding:0.95rem;">' +
          '<div class="stage-frame sim-canvas-big">' +
            '<canvas id="sim2d-canvas" aria-label="Sân khấu mô phỏng biến đổi tuyến tính 2D và định thức"></canvas>' +
            '<div class="stage-overlay-top">' +
              '<span id="s2-det-pill" class="pill pill-mint">det(A) = 1</span>' +
              '<span id="s2-area-pill" class="pill pill-blue">Diện tích = 1×</span>' +
            '</div>' +
          '</div>' +
          '<div style="display:flex; flex-wrap:wrap; align-items:center; gap:0.6rem; margin-top:0.75rem;">' +
            '<button type="button" id="s2-replay" class="btn btn-primary btn-sm">Phát lại biến đổi</button>' +
            '<label for="s2-t" class="mono" style="font-size:0.8rem;">Trước → Sau: <span id="s2-t-val">1.00</span></label>' +
            '<input id="s2-t" type="range" min="0" max="1" step="0.02" value="1" style="flex:1; min-width:160px; accent-color:var(--mint);">' +
          '</div>' +
          '<div id="s2-explain" class="callout callout-mint" style="margin-top:0.75rem;"></div>' +
        '</div>' +

        '<div class="card" style="display:grid; gap:0.85rem;">' +
          '<div>' +
            '<strong style="font-size:0.9rem; display:block; margin-bottom:0.45rem;">5 Preset chuẩn theo quy ước véc tơ cột</strong>' +
            '<div style="display:flex; flex-wrap:wrap; gap:0.35rem;">' +
              PRESETS_2D.map((p) =>
                '<button type="button" class="btn ' + (p.id === init.id ? 'btn-primary' : 'btn-soft') + ' btn-sm s2-preset-btn" data-pid="' + p.id + '">' + esc(p.name) + '</button>'
              ).join('') +
            '</div>' +
          '</div>' +

          '<div>' +
            '<strong style="font-size:0.9rem; display:block; margin-bottom:0.35rem;">Ma trận A = [[a, b], [c, d]]</strong>' +
            '<div class="mat-editor" style="grid-template-columns:repeat(2, auto);">' +
              '<input type="number" step="0.1" id="s2-a" class="mat-in" value="' + init.A[0][0] + '" aria-label="a">' +
              '<input type="number" step="0.1" id="s2-b" class="mat-in" value="' + init.A[0][1] + '" aria-label="b">' +
              '<input type="number" step="0.1" id="s2-c" class="mat-in" value="' + init.A[1][0] + '" aria-label="c">' +
              '<input type="number" step="0.1" id="s2-d" class="mat-in" value="' + init.A[1][1] + '" aria-label="d">' +
            '</div>' +
          '</div>' +

          '<div>' +
            '<strong style="font-size:0.9rem; display:block; margin-bottom:0.35rem;">Véc tơ cột v = (x, y)ᵀ</strong>' +
            '<div style="display:flex; gap:0.5rem;">' +
              '<label class="mono" style="font-size:0.82rem;">x: <input type="number" step="0.2" id="s2-vx" class="mat-in" value="' + init.v[0] + '"></label>' +
              '<label class="mono" style="font-size:0.82rem;">y: <input type="number" step="0.2" id="s2-vy" class="mat-in" value="' + init.v[1] + '"></label>' +
            '</div>' +
          '</div>' +

          '<div class="callout callout-blue" style="margin:0;">' +
            '<div class="callout-title">Phép tính chính xác: Av = (ax + by, cx + dy)ᵀ</div>' +
            '<div id="s2-calc" class="mono" style="font-size:0.82rem; line-height:1.6;"></div>' +
          '</div>' +
        '</div>' +
      '</div>';

    const canvas = document.getElementById('sim2d-canvas');
    function read2() {
      const A = [
        [Number(document.getElementById('s2-a').value) || 0, Number(document.getElementById('s2-b').value) || 0],
        [Number(document.getElementById('s2-c').value) || 0, Number(document.getElementById('s2-d').value) || 0]
      ];
      const v = [Number(document.getElementById('s2-vx').value) || 0, Number(document.getElementById('s2-vy').value) || 0];
      return { A, v };
    }

    const sim = mount2DSim(canvas, {
      A: init.A,
      v: init.v,
      onTelemetry(info) {
        const d = info.det;
        const dp = document.getElementById('s2-det-pill');
        const ap = document.getElementById('s2-area-pill');
        const ex = document.getElementById('s2-explain');
        const calc = document.getElementById('s2-calc');
        const ts = document.getElementById('s2-t');
        const tv = document.getElementById('s2-t-val');
        if (dp) {
          dp.textContent = 'det(A) = ' + fmtDet(d, info.A);
          dp.className = 'pill ' + (isZeroDet(d, info.A) ? 'pill-amber' : d < 0 ? 'pill-rose' : 'pill-mint');
        }
        if (ap) ap.textContent = 'Diện tích = |det| = ' + fmtDet(Math.abs(d), info.A) + '×';
        if (ts && document.activeElement !== ts) ts.value = info.t.toFixed(2);
        if (tv) tv.textContent = info.t.toFixed(2);
        if (ex) {
          if (isZeroDet(d, info.A)) {
            ex.className = 'callout callout-amber';
            ex.innerHTML = '<strong>det(A) = 0 (Sụp diện tích!):</strong> Hình vuông đơn vị bị ép phẳng xuống đường thẳng hoặc điểm gốc — không thể khôi phục ngược lại nên <strong>không tồn tại A⁻¹</strong>.';
          } else if (d < 0) {
            ex.className = 'callout callout-rose';
            ex.innerHTML = '<strong>det(A) = ' + fmtDet(d, info.A) + ' &lt; 0 (Lật hướng!):</strong> Diện tích thay đổi hệ số |det| = ' + fmtDet(Math.abs(d), info.A) + '× và mặt phẳng bị lật ngược như soi gương (hướng từ Ae₁ sang Ae₂ đổi chiều).';
          } else {
            ex.className = 'callout callout-mint';
            ex.innerHTML = '<strong>det(A) = ' + fmtDet(d, info.A) + ' &gt; 0 (Giữ hướng &amp; Khả nghịch):</strong> Diện tích hình vuông đơn vị 1×1 giãn thành hình bình hành có diện tích ' + fmtDet(d, info.A) + ', giữ nguyên chiều dương.';
          }
        }
        if (calc) {
          const [[a, b], [c, dd]] = info.A;
          const [x, y] = info.v;
          calc.innerHTML =
            'x′ = (' + fmt(a,2) + ')(' + fmt(x,2) + ') + (' + fmt(b,2) + ')(' + fmt(y,2) + ') = <strong>' + fmt(info.Av[0], 2) + '</strong><br>' +
            'y′ = (' + fmt(c,2) + ')(' + fmt(x,2) + ') + (' + fmt(dd,2) + ')(' + fmt(y,2) + ') = <strong>' + fmt(info.Av[1], 2) + '</strong><br>' +
            'det = ad − bc = (' + fmt(a,2) + ')(' + fmt(dd,2) + ') − (' + fmt(b,2) + ')(' + fmt(c,2) + ') = <strong>' + fmtDet(d, info.A) + '</strong>';
        }
      }
    });
    activeCanvasRedraws.push(() => sim.redraw());

    ['s2-a','s2-b','s2-c','s2-d'].forEach((id) => {
      document.getElementById(id).addEventListener('input', () => {
        document.querySelectorAll('.s2-preset-btn').forEach((b) => { b.className = 'btn btn-soft btn-sm s2-preset-btn'; });
        sim.setMatrix(read2().A, false);
      });
    });
    ['s2-vx','s2-vy'].forEach((id) => {
      document.getElementById(id).addEventListener('input', () => sim.setVector(read2().v));
    });
    document.querySelectorAll('.s2-preset-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const pr = PRESETS_2D.find((x) => x.id === btn.getAttribute('data-pid'));
        if (!pr) return;
        document.querySelectorAll('.s2-preset-btn').forEach((b) => b.className = 'btn btn-soft btn-sm s2-preset-btn');
        btn.className = 'btn btn-primary btn-sm s2-preset-btn';
        document.getElementById('s2-a').value = pr.A[0][0];
        document.getElementById('s2-b').value = pr.A[0][1];
        document.getElementById('s2-c').value = pr.A[1][0];
        document.getElementById('s2-d').value = pr.A[1][1];
        document.getElementById('s2-vx').value = pr.v[0];
        document.getElementById('s2-vy').value = pr.v[1];
        sim.setVector(pr.v);
        sim.setMatrix(pr.A, true);
      });
    });
    document.getElementById('s2-replay').addEventListener('click', () => sim.replay());
    document.getElementById('s2-t').addEventListener('input', (e) => sim.setT(Number(e.target.value)));
  }

  function mountSimMiniView() {
    const mount = document.getElementById('sim-panel-mount');
    const miniChapters = [CHAPTERS[1], CHAPTERS[5], CHAPTERS[8], CHAPTERS[10]]; // Bài 2 (Hệ 2 ẩn), Bài 6 (Span), Bài 9 (OLS), Bài 11 (SVD)
    let chosenIdx = activeMini;

    mount.innerHTML =
      '<div style="display:flex; flex-wrap:wrap; gap:0.45rem; margin-bottom:0.85rem;">' +
        miniChapters.map((c, i) =>
          '<button type="button" class="btn ' + (i === chosenIdx ? 'btn-primary' : 'btn-soft') + ' btn-sm mini-pick-btn" data-mi="' + i + '">Bài ' + c.id + ': ' + esc(c.short) + '</button>'
        ).join('') +
      '</div>' +
      '<div id="mini-stage-mount"></div>';

    function loadMini(idx) {
      chosenIdx = idx;
      const ch = miniChapters[idx];
      const cfg = getChapterSliderConfig(ch);
      const sm = document.getElementById('mini-stage-mount');
      sm.innerHTML =
        '<div class="card">' +
          '<div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.5rem; margin-bottom:0.7rem;">' +
            '<div><h2 style="font-size:1.15rem; margin:0;">Bài ' + ch.id + ' — ' + esc(ch.title) + '</h2></div>' +
            '<button type="button" id="mini-go-lesson" class="btn btn-primary btn-sm">Học đầy đủ Bài ' + ch.id + ' →</button>' +
          '</div>' +
          '<div id="mini-tele" class="telemetry-strip" style="margin-bottom:0.75rem;"></div>' +
          '<div class="stage-frame sim-canvas-big"><canvas id="mini-canvas"></canvas></div>' +
          '<div style="margin-top:0.75rem; display:flex; align-items:center; gap:0.65rem; flex-wrap:wrap;">' +
            '<label for="mini-slider" style="font-size:0.85rem; font-weight:700;">' + esc(cfg.label) + ': <span id="mini-sval" class="mono" style="color:var(--mint);">' + cfg.def + '</span></label>' +
            '<input id="mini-slider" type="range" min="' + cfg.min + '" max="' + cfg.max + '" step="' + cfg.step + '" value="' + cfg.def + '" style="flex:1; min-width:200px; accent-color:var(--mint);">' +
          '</div>' +
        '</div>';

      const diag = mountChapterDiagram(document.getElementById('mini-canvas'), ch, 2, cfg.def, (items) => {
        const tb = document.getElementById('mini-tele');
        if (!tb) return;
        tb.innerHTML = items.map((it) =>
          '<div class="tele-tile ' + (it.hi ? 'hi' : '') + '"><span class="tele-k">' + esc(it.k) + '</span><span class="tele-v">' + esc(it.v) + '</span></div>'
        ).join('');
      });
      activeCanvasRedraws.push(() => diag.redraw());
      const sl = document.getElementById('mini-slider');
      sl.addEventListener('input', () => {
        document.getElementById('mini-sval').textContent = sl.value;
        diag.setParam(Number(sl.value));
      });
      document.getElementById('mini-go-lesson').addEventListener('click', () => renderView('lesson', { chId: ch.id, stepIdx: 0 }));
    }

    document.querySelectorAll('.mini-pick-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.mini-pick-btn').forEach((b) => b.className = 'btn btn-soft btn-sm mini-pick-btn');
        btn.className = 'btn btn-primary btn-sm mini-pick-btn';
        activeMini = Number(btn.getAttribute('data-mi'));
        loadMini(activeMini);
        noteView();
      });
    });
    loadMini(chosenIdx);
  }
