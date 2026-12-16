(function () {
  const MM = window.MathMotion;
  const ME = MM.MathEngine;
  const CUR = MM.Curriculum;
  const REN = MM.Renderers;
  const E3D = MM.Engine3D;
  const REN3D = MM.LabRenderers3D;
  const TUT = MM.TutorEngine;

  const VIEW_MODES = {
    'calc-derivative': [
      { id: '3d-surface', label: '3D Mặt cong & Tiếp diện' },
      { id: '2d', label: '2D Đồ thị phẳng' }
    ],
    'calc-riemann': [
      { id: '3d-prisms', label: '3D Khối Riemann' },
      { id: '3d-revolution', label: '3D Khối tròn xoay' },
      { id: '2d', label: '2D Hình chữ nhật' }
    ],
    'la-linear-transform-2d': [
      { id: '3d-space', label: '3D Không gian ℝ³' },
      { id: '2d', label: '2D Mặt phẳng ℝ²' }
    ],
    'la-least-squares': [
      { id: '3d-projection', label: '3D Không gian cột C(A)' },
      { id: '3d-surface', label: '3D Mặt sai số SSE' },
      { id: '2d', label: '2D Dữ liệu (Kéo điểm)' }
    ]
  };

  const STORAGE_KEY = 'mathmotion-ai-v2-tiqi';

  /* ==================== PERSISTENT STATE ==================== */
  function defaultPersisted() {
    return {
      theme: 'light',
      role: 'guest',
      displayName: 'Khách trải nghiệm',
      progress: {
        'calc-derivative': { currentStep: 0, maxUnlocked: 0, completed: false, gateSolved: {}, exerciseSolved: false, sliderMoves: 0 },
        'calc-riemann': { currentStep: 0, maxUnlocked: 0, completed: false, gateSolved: {}, exerciseSolved: false, sliderMoves: 0 },
        'la-linear-transform-2d': { currentStep: 0, maxUnlocked: 0, completed: false, gateSolved: {}, exerciseSolved: false, sliderMoves: 0 },
        'la-least-squares': { currentStep: 0, maxUnlocked: 0, completed: false, gateSolved: {}, exerciseSolved: false, sliderMoves: 0 }
      },
      misconceptions: [],
      telemetryLog: [],
      guestTutorCount: 0
    };
  }

  function loadPersisted() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      if (!raw || typeof raw !== 'object') return defaultPersisted();
      const base = defaultPersisted();
      return {
        ...base,
        ...raw,
        progress: { ...base.progress, ...(raw.progress || {}) }
      };
    } catch (_) {
      return defaultPersisted();
    }
  }

  let appData = loadPersisted();

  function savePersisted() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(appData));
    } catch (_) {
      /* Ignore storage quota errors */
    }
  }

  /* ==================== RUNTIME STATE ==================== */
  const clonePts = (pts) => pts.map(([x, y]) => [x, y]);

  const runtime = {
    route: 'home',
    activeLabId: 'la-least-squares',
    sideTab: 'guide',
    hintTier: 1,
    filterCourse: 'all',
    filterDifficulty: 'all',
    searchQuery: '',
    sidebarCollapsed: false,

    // Hero Sandbox (Defaults to Live Interactive 3D)
    heroPreviewId: 'calc-derivative',
    heroDim: '3d',
    heroCam: E3D.createCamera({ yaw: 0.74, pitch: 0.4, dist: 8.5 }),
    heroPlaying: !window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    heroSpeed: 1,
    heroPhase: 0,
    heroRaf: 0,
    heroLastTs: 0,

    // Per-Lab Active View Mode (Defaults to True 3D!) & Persistent 3D Cameras
    labViewMode: {
      'calc-derivative': '3d-surface',
      'calc-riemann': '3d-prisms',
      'la-linear-transform-2d': '3d-space',
      'la-least-squares': '3d-projection'
    },
    labCams: {
      'calc-derivative': E3D.createCamera({ yaw: 0.72, pitch: 0.44, dist: 9.2, target: [0, 0, 0.15] }),
      'calc-riemann': E3D.createCamera({ yaw: 0.68, pitch: 0.4, dist: 8.8, target: [0, 0, 0.2] }),
      'la-linear-transform-2d': E3D.createCamera({ yaw: 0.74, pitch: 0.36, dist: 10.6, target: [0.6, 0.5, 0.4] }),
      'la-least-squares': E3D.createCamera({ yaw: -0.92, pitch: 0.34, dist: 9.0, target: [0.55, 0.15, 0.25] })
    },
    spinRaf: 0,
    spinLastTs: 0,

    // Live parameters for all 4 Labs
    labParams: {
      'calc-derivative': { funcId: 'x2', x0: 3, h: 1 },
      'calc-riemann': { modeId: 'x2_pos', n: 6, rule: 'left' },
      'la-linear-transform-2d': { matrix: [2, 1, 0, 3], zScale: 1.2, t: 1, probeVec: [1, 2], probeZ: 1 },
      'la-least-squares': {
        presetId: 'tlu_94',
        points: clonePts(ME.LEAST_SQUARES_PRESETS.tlu_94.points),
        degree: 1,
        manualEnabled: false,
        testC: 3.5,
        testD: 2.5
      }
    },
    labPlaying: false,
    labSpeed: 1,
    labRaf: 0,
    labLastTs: 0,

    chatByLab: {
      'calc-derivative': [],
      'calc-riemann': [],
      'la-linear-transform-2d': [],
      'la-least-squares': []
    }
  };

  const $ = (id) => document.getElementById(id);

  function showToast(msg) {
    const el = $('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => el.classList.remove('show'), 2600);
  }

  function escapeHtml(str) {
    return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function recordMisconception(code) {
    if (!code) return;
    if (!appData.misconceptions.includes(code)) appData.misconceptions.push(code);
    appData.telemetryLog.unshift({
      ts: new Date().toLocaleTimeString('vi-VN'),
      type: 'MISCONCEPTION',
      lesson: runtime.activeLabId,
      detail: `Chẩn đoán lỗi tư duy ${code}`
    });
    if (appData.telemetryLog.length > 50) appData.telemetryLog.pop();
    savePersisted();
  }

  /* ==================== THEME TOGGLE (LIGHT / DARK) ==================== */
  function applyTheme(theme) {
    const t = theme === 'dark' ? 'dark' : 'light';
    appData.theme = t;
    document.documentElement.setAttribute('data-theme', t);
    const meta = $('meta-theme-color');
    if (meta) meta.setAttribute('content', t === 'dark' ? '#14171b' : '#e4e8ec');
    const ico = $('theme-icon');
    if (ico) ico.textContent = t === 'dark' ? '☀' : '☾';
    savePersisted();

    // Re-render live SVGs so strokes/fills adapt instantly to theme
    if (runtime.route === 'home') {
      renderHeroPreviewFrame();
      renderHomePrimers();
    } else if (runtime.route === 'lab') {
      renderLabVisuals();
    }
  }

  /* ==================== RBAC & NAVIGATION ==================== */
  function applyRoleUI() {
    const role = appData.role;
    if ($('role-select')) $('role-select').value = role;
    if ($('role-dot')) $('role-dot').className = `role-beacon ${role}`;

    const isAdmin = role === 'admin';
    if ($('nav-admin')) $('nav-admin').hidden = !isAdmin;
    if ($('dock-admin')) $('dock-admin').hidden = !isAdmin;

    if ($('auth-cta')) {
      $('auth-cta').textContent = role === 'guest' ? 'Đăng nhập mẫu' : `${appData.displayName}`;
    }

    if ($('tutor-quota-label')) {
      $('tutor-quota-label').textContent =
        role === 'guest'
          ? `Chế độ Khách (${Math.max(0, 10 - appData.guestTutorCount)}/10 lượt) · Sẵn sàng nối FastAPI`
          : 'Chế độ kiểm chứng cục bộ · Không giới hạn lượt';
    }

    if (runtime.route === 'admin' && !isAdmin) {
      navigate('home');
      showToast('Khu vực Quản trị yêu cầu vai trò Quản trị / Giảng viên.');
    }
  }

  function setRole(newRole, customName) {
    appData.role = newRole;
    appData.displayName =
      customName ||
      (newRole === 'admin' ? 'Giảng viên / Admin' : newRole === 'student' ? 'Sinh viên CNTT K67' : 'Khách trải nghiệm');
    savePersisted();
    applyRoleUI();
    if (runtime.route === 'dashboard') renderDashboard();
    if (runtime.route === 'admin') renderAdmin();
    showToast(`Đã chuyển sang vai trò: ${appData.displayName}`);
  }

  function navigate(route, labId) {
    if (route === 'admin' && appData.role !== 'admin') {
      showToast('Hãy chuyển sang vai trò "Quản trị / GV" ở góc trên bên phải để vào Admin Lite.');
      return;
    }
    stopLabPlayback();
    runtime.route = route;
    if (labId && CUR.LESSONS.some((l) => l.id === labId && l.published)) {
      runtime.activeLabId = labId;
    }

    ['home', 'library', 'lab', 'dashboard', 'admin'].forEach((v) => {
      const panel = $(`view-${v}`);
      if (panel) panel.hidden = v !== route;
    });

    document.querySelectorAll('.nav-pill, .dock-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.route === route);
    });

    // Close mobile sidebar drawer if open
    $('wb-sidebar')?.classList.remove('drawer-open');

    if (route === 'home') {
      stopCamSpin();
      renderHomePrimers();
      renderHomeRoadmap();
      startHeroLoop();
    } else {
      stopHeroLoop();
    }
    if (route === 'library') { stopCamSpin(); renderLibrary(); }
    if (route === 'lab') openLabView(runtime.activeLabId);
    if (route === 'dashboard') { stopCamSpin(); renderDashboard(); }
    if (route === 'admin') { stopCamSpin(); renderAdmin(); }

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /* ==================== VIEW A: HOME (HERO SANDBOX 3D/2D + PRIMERS + TLU ROADMAP) ==================== */
  function renderHeroPreviewFrame() {
    const canvas3d = $('hero-canvas-3d');
    const svg2d = $('hero-svg-2d');
    const readout = $('hero-preview-readout');
    if (!canvas3d || !svg2d || !readout) return;

    const is3d = runtime.heroDim === '3d';
    canvas3d.hidden = !is3d;
    svg2d.hidden = is3d;

    const wave = 0.5 - 0.5 * Math.cos(runtime.heroPhase * Math.PI * 2);
    const cw = Math.max(300, canvas3d.parentElement?.clientWidth ? canvas3d.parentElement.clientWidth - 24 : 520);
    const ch = Math.round((cw * 310) / 540);

    if (runtime.heroPreviewId === 'calc-derivative') {
      const h = Math.max(0.01, 1.0 - 0.99 * wave);
      const st = ME.computeDerivativeState('x2', 3, h);
      if (is3d) REN3D.renderDerivative3D(canvas3d, st, runtime.heroCam, { compact: true, width: cw, height: ch });
      else svg2d.innerHTML = REN.renderDerivativeSVG(st, { compact: true, uid: 'hero1' });
      readout.textContent = `h = ${ME.fmt(st.h, 2)} · Δz/Δx = ${ME.fmt(st.secantSlope, 2)} → 6`;
    } else if (runtime.heroPreviewId === 'calc-riemann') {
      const n = Math.round(3 + 33 * wave);
      const st = ME.computeRiemannState('x2_pos', n, 'mid');
      if (is3d) REN3D.renderRiemann3D(canvas3d, st, runtime.heroCam, { compact: true, subMode: 'prisms', width: cw, height: ch });
      else svg2d.innerHTML = REN.renderRiemannSVG(st, { compact: true, uid: 'hero2' });
      readout.textContent = `n = ${st.n} · Mₙ = ${ME.fmt(st.signedSum, 3)} → 9`;
    } else if (runtime.heroPreviewId === 'la-linear-transform-2d') {
      if (is3d) {
        const st3 = ME.computeMatrix3DState([2, 1, 0, 3], 1.2, wave, [1, 1, 1]);
        REN3D.renderMatrix3D(canvas3d, st3, runtime.heroCam, { compact: true, width: cw, height: ch });
        readout.textContent = `t = ${ME.fmt(wave, 2)} · det(A₃) = 7.2 · ℝ³`;
      } else {
        const st = ME.computeMatrixState([2, 1, 0, 3], wave, [1, 1]);
        svg2d.innerHTML = REN.renderMatrixSVG(st, { compact: true, uid: 'hero3' });
        readout.textContent = `t = ${ME.fmt(wave, 2)} · det = 6 · A·v = (3,3)`;
      }
    } else {
      const tc = 4.0 - 3.0 * wave;
      const td = 2.0 + 2.0 * wave;
      const st = ME.computeLeastSquaresState('tlu_94', ME.LEAST_SQUARES_PRESETS.tlu_94.points, 1, true, tc, td);
      if (is3d) {
        REN3D.renderLeastSquares3D(canvas3d, st, runtime.heroCam, { compact: true, subMode: 'projection', width: cw, height: ch });
        readout.textContent = `3D C(A): ‖e_thử‖²=${ME.fmt(st.manualSSE, 1)} → 44`;
      } else {
        svg2d.innerHTML = REN.renderLeastSquaresSVG(st, { compact: true, uid: 'hero4' });
        readout.textContent = `SSE thử = ${ME.fmt(st.manualSSE, 1)} → SSE min = 44`;
      }
    }
  }

  function heroTick(ts) {
    if (!runtime.heroPlaying || runtime.route !== 'home') return;
    if (!runtime.heroLastTs) runtime.heroLastTs = ts;
    const dt = Math.min(0.08, (ts - runtime.heroLastTs) / 1000);
    runtime.heroLastTs = ts;
    runtime.heroPhase = (runtime.heroPhase + dt * 0.14 * runtime.heroSpeed) % 1;
    if (runtime.heroDim === '3d') {
      runtime.heroCam.yaw += dt * 0.22 * runtime.heroSpeed;
    }
    renderHeroPreviewFrame();
    runtime.heroRaf = requestAnimationFrame(heroTick);
  }

  function startHeroLoop() {
    stopHeroLoop();
    renderHeroPreviewFrame();
    if (!runtime.heroPlaying) return;
    runtime.heroLastTs = 0;
    runtime.heroRaf = requestAnimationFrame(heroTick);
  }

  function stopHeroLoop() {
    cancelAnimationFrame(runtime.heroRaf);
  }

  function buildMiniThumb(lessonId) {
    if (lessonId === 'calc-derivative') {
      return REN.renderDerivativeSVG(ME.computeDerivativeState('x2', 3, 0.35), { compact: true, uid: 'th1' });
    }
    if (lessonId === 'calc-riemann') {
      return REN.renderRiemannSVG(ME.computeRiemannState('signed_linear', 12, 'mid'), { compact: true, uid: 'th2' });
    }
    if (lessonId === 'la-linear-transform-2d') {
      return REN.renderMatrixSVG(ME.computeMatrixState([2, 1, 0, 3], 1, [1, 1]), { compact: true, uid: 'th3' });
    }
    return REN.renderLeastSquaresSVG(
      ME.computeLeastSquaresState('tlu_94', ME.LEAST_SQUARES_PRESETS.tlu_94.points, 1, false, 1, 4),
      { compact: true, uid: 'th4' }
    );
  }

  function renderHomePrimers() {
    const stack = $('home-primer-stack');
    if (!stack) return;
    const published = CUR.LESSONS.filter((l) => l.published);

    stack.innerHTML = published
      .map((l) => {
        const prog = appData.progress[l.id];
        const status = prog?.completed ? 'Hoàn thành ✓' : prog?.maxUnlocked > 0 ? `Bước ${prog.maxUnlocked + 1}/10` : '10 bước · Sẵn sàng';
        return `
          <article class="primer-card" data-open-lab="${l.id}" tabindex="0" role="button" aria-label="Mở ${l.title}">
            <div class="primer-thumb">${buildMiniThumb(l.id)}</div>
            <div class="primer-body">
              <div class="primer-tags">
                <span class="mono-tag accent">${l.indexLabel} — ${l.courseName.toUpperCase()}</span>
                <span class="pill-teal">${l.tluRef}</span>
                <span class="pill-muted">${status}</span>
              </div>
              <h3>${l.title}</h3>
              <p>${l.summary}</p>
              <span class="link-arrow-btn">Bắt đầu phòng thí nghiệm ↗</span>
            </div>
            <div class="primer-action-orb" aria-hidden="true">→</div>
          </article>
        `;
      })
      .join('');
  }

  function renderHomeRoadmap() {
    const grid = $('home-tlu-roadmap');
    if (!grid) return;
    grid.innerHTML = CUR.TLU_ROADMAP.map(
      (item) => `
      <div class="roadmap-tile ${item.live ? 'mvp-live' : ''}">
        <div class="card-badge-row" style="margin-bottom:2px;">
          <span class="mono-tag ${item.live ? 'accent' : ''}">${item.badge}</span>
          <span class="${item.live ? 'pill-accent' : 'pill-muted'}">${item.live ? 'MVP LIVE' : 'GĐ 2'}</span>
        </div>
        <strong>${item.title}</strong>
        <small>${item.sub}</small>
        ${item.live ? `<button class="link-arrow-btn" style="text-align:left;margin-top:4px;" data-open-lab="${item.labId}" type="button">Trải nghiệm Lab →</button>` : ''}
      </div>
    `
    ).join('');
  }

  /* ==================== VIEW B: LIBRARY ==================== */
  function renderLibrary() {
    const grid = $('library-grid');
    if (!grid) return;
    const q = runtime.searchQuery.toLowerCase().trim();

    const filtered = CUR.LESSONS.filter((l) => {
      if (runtime.filterCourse !== 'all' && l.courseCode !== runtime.filterCourse) return false;
      if (runtime.filterDifficulty !== 'all' && l.difficulty !== runtime.filterDifficulty) return false;
      if (q) {
        const hay = `${l.title} ${l.summary} ${l.courseName} ${l.tluRef} ${l.concepts.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (!filtered.length) {
      grid.innerHTML = `<div class="glass-card"><p>Không tìm thấy học liệu khớp từ khóa "${escapeHtml(runtime.searchQuery)}". Thử: đạo hàm, Riemann, vector riêng, bình phương tối thiểu.</p></div>`;
      return;
    }

    grid.innerHTML = filtered
      .map((l) => {
        const prog = appData.progress[l.id];
        const pct = prog ? Math.round(((prog.completed ? 10 : prog.maxUnlocked + 1) / 10) * 100) : 0;
        return `
          <article class="lib-card ${l.published ? '' : 'coming'}">
            <div class="card-badge-row" style="margin-bottom:2px;">
              <span class="${l.published ? 'pill-teal' : 'pill-muted'}">${l.courseName}</span>
              <span class="${l.difficulty === 'trung-binh' ? 'pill-accent' : 'pill-blue'}">${l.difficultyLabel}</span>
            </div>
            <h3>${l.title}</h3>
            <p>${l.summary}</p>
            <div class="lib-meta-line">
              <span>${l.tluRef}</span>
              <span>· ${l.duration}</span>
              ${l.published ? `<span>· ${pct}%</span>` : ''}
            </div>
            <div>
              ${
                l.published
                  ? `<button class="btn-coral btn-sm" data-open-lab="${l.id}" type="button">${prog?.maxUnlocked > 0 ? 'Tiếp tục Lab →' : 'Mở Lab 10 bước →'}</button>`
                  : `<span class="mono-kicker-xs">Thuộc lộ trình mở rộng sau MVP</span>`
              }
            </div>
          </article>
        `;
      })
      .join('');
  }

  /* ==================== VIEW C: 3-PANE LAB WORKBENCH ==================== */
  function renderSyllabusSidebar() {
    const tree = $('wb-syllabus-tree');
    if (!tree) return;
    const calcLessons = CUR.LESSONS.filter((l) => l.courseCode === 'MATH111');
    const laLessons = CUR.LESSONS.filter((l) => l.courseCode === 'MATH-LA');
    const nextLessons = CUR.LESSONS.filter((l) => l.courseCode === 'COMING');

    const groupMarkup = (title, items) => {
      const done = items.filter((l) => appData.progress[l.id]?.completed).length;
      return `
        <div class="syllabus-group">
          <div class="syllabus-group-title"><span>${title}</span><span>${done}/${items.length}</span></div>
          ${items
            .map((l) => {
              const prog = appData.progress[l.id];
              const isAct = l.id === runtime.activeLabId;
              const badge = !l.published ? 'GĐ2' : prog?.completed ? '✓' : `${(prog?.maxUnlocked || 0) + 1}/10`;
              return `
                <button class="syllabus-item ${isAct ? 'active' : ''}" ${l.published ? `data-open-lab="${l.id}"` : 'disabled'} type="button">
                  <span>${l.indexLabel}. ${l.shortTitle}</span>
                  <span class="mono-kicker-xs">${badge}</span>
                </button>
              `;
            })
            .join('')}
        </div>
      `;
    };

    tree.innerHTML =
      groupMarkup('GIẢI TÍCH 1 · MATH111', calcLessons) +
      groupMarkup('TOÁN 3 / ĐSTT CNTT', laLessons) +
      groupMarkup('MỞ RỘNG TIẾT 10–13', nextLessons);

    const published = CUR.LESSONS.filter((l) => l.published);
    const totalDone = published.filter((l) => appData.progress[l.id]?.completed).length;
    if ($('sidebar-progress-text')) $('sidebar-progress-text').textContent = `${totalDone} / ${published.length} Lab`;
    if ($('sidebar-progress-fill')) $('sidebar-progress-fill').style.width = `${(totalDone / published.length) * 100}%`;
  }

  function getCurrentComputedState() {
    const id = runtime.activeLabId;
    const p = runtime.labParams[id];
    if (id === 'calc-derivative') return ME.computeDerivativeState(p.funcId, p.x0, p.h);
    if (id === 'calc-riemann') return ME.computeRiemannState(p.modeId, p.n, p.rule);
    if (id === 'la-linear-transform-2d') return ME.computeMatrixState(p.matrix, p.t, p.probeVec);
    return ME.computeLeastSquaresState(p.presetId, p.points, p.degree, p.manualEnabled, p.testC, p.testD);
  }

  function buildLabStateContract() {
    const lesson = CUR.getLesson(runtime.activeLabId);
    const prog = appData.progress[runtime.activeLabId];
    const step = lesson.steps[prog.currentStep];
    const raw = getCurrentComputedState();
    // Strip function reference before JSON serialization
    const cleanModel = { ...raw };
    delete cleanModel.evalCurve;
    delete cleanModel.rects;
    return {
      lesson_id: lesson.id,
      tlu_reference: lesson.tluRef,
      view_mode: runtime.labViewMode[lesson.id] || '2d',
      step_index: prog.currentStep + 1,
      step_goal: step.title,
      role: appData.role,
      hint_level_requested: runtime.hintTier,
      model_state: cleanModel,
      recent_misconceptions: appData.misconceptions
    };
  }

  function openLabView(labId) {
    runtime.activeLabId = labId;
    const lesson = CUR.getLesson(labId);
    if ($('quick-lab-select')) $('quick-lab-select').value = labId;
    $('lab-kicker').textContent = `${lesson.courseName.toUpperCase()} · ${lesson.tluRef.toUpperCase()}`;
    $('lab-title').textContent = lesson.title;

    if (!runtime.chatByLab[labId].length) {
      runtime.chatByLab[labId].push({
        sender: 'ai',
        text: `Chào bạn! Tôi là Gia sư AI Socratic cho "${lesson.shortTitle}" (${lesson.tluRef}). Tôi đang đồng bộ trực tiếp với mọi tham số bạn thay đổi trên sân khấu bên trái — hãy hỏi về đồ thị hiện tại hoặc chọn mức gợi ý!`,
        verification: { status: 'GUIDED_CONCEPT', badge: '✓ Đồng bộ Lab-State · Socratic 3 mức', trace: `Synced to ${labId} deterministic engine` }
      });
    }

    renderSyllabusSidebar();
    renderStageModeBar();
    renderLabControlsShell();
    renderLabStep();
    renderLabVisuals();
    renderTutorQuickPrompts();
    renderTutorMessages();
  }

  /* ==================== 3D / 2D VIEW MODE & CAMERA CONTROLS ==================== */
  function isLab3DActive(labId = runtime.activeLabId) {
    return (runtime.labViewMode[labId] || '2d') !== '2d';
  }

  function renderStageModeBar() {
    const id = runtime.activeLabId;
    const modes = VIEW_MODES[id] || [];
    const active = runtime.labViewMode[id] || modes[0]?.id || '2d';
    const wrap = $('stage-view-modes');
    if (wrap) {
      wrap.innerHTML = modes
        .map(
          (m) =>
            `<button class="mode-pill ${m.id === active ? 'active' : ''}" data-view-mode="${m.id}" role="tab" aria-selected="${m.id === active}" type="button">${m.label}</button>`
        )
        .join('');
      wrap.querySelectorAll('[data-view-mode]').forEach((btn) =>
        btn.addEventListener('click', () => {
          runtime.labViewMode[id] = btn.dataset.viewMode;
          if (!isLab3DActive(id)) stopCamSpin();
          renderStageModeBar();
          renderLabControlsShell();
          renderLabVisuals();
        })
      );
    }
    const camBar = $('cam-3d-controls');
    if (camBar) camBar.hidden = !isLab3DActive(id);
    const spinBtn = $('btn-cam-spin');
    if (spinBtn) spinBtn.classList.toggle('active', Boolean(runtime.labCams[id]?.autoSpin));
  }

  function stopCamSpin() {
    cancelAnimationFrame(runtime.spinRaf);
    runtime.spinRaf = 0;
    Object.values(runtime.labCams).forEach((c) => { c.autoSpin = false; });
    if ($('btn-cam-spin')) $('btn-cam-spin').classList.remove('active');
  }

  function camSpinTick(ts) {
    const cam = runtime.labCams[runtime.activeLabId];
    if (!cam || !cam.autoSpin || runtime.route !== 'lab' || !isLab3DActive()) {
      runtime.spinRaf = 0;
      return;
    }
    if (!runtime.spinLastTs) runtime.spinLastTs = ts;
    const dt = Math.min(0.08, (ts - runtime.spinLastTs) / 1000);
    runtime.spinLastTs = ts;
    cam.yaw += dt * 0.55;
    renderLabVisuals();
    runtime.spinRaf = requestAnimationFrame(camSpinTick);
  }

  function toggleCamSpin() {
    const cam = runtime.labCams[runtime.activeLabId];
    if (!cam || !isLab3DActive()) return;
    cam.autoSpin = !cam.autoSpin;
    if ($('btn-cam-spin')) $('btn-cam-spin').classList.toggle('active', cam.autoSpin);
    if (cam.autoSpin) {
      runtime.spinLastTs = 0;
      cancelAnimationFrame(runtime.spinRaf);
      runtime.spinRaf = requestAnimationFrame(camSpinTick);
    } else {
      cancelAnimationFrame(runtime.spinRaf);
      runtime.spinRaf = 0;
    }
  }

  function applyCamPreset(preset) {
    const cam = runtime.labCams[runtime.activeLabId];
    if (!cam) return;
    if (preset === 'iso') {
      cam.yaw = cam.baseYaw;
      cam.pitch = cam.basePitch;
      cam.dist = cam.baseDist;
    } else if (preset === 'top') {
      cam.yaw = 0.01;
      cam.pitch = 1.38;
    } else if (preset === 'front') {
      cam.yaw = Math.PI * 0.5;
      cam.pitch = 0.12;
    } else if (preset === 'zoom-in') {
      cam.dist = Math.max(3.8, cam.dist * 0.85);
    } else if (preset === 'zoom-out') {
      cam.dist = Math.min(16, cam.dist * 1.18);
    }
    renderLabVisuals();
  }

  function renderLabControlsShell() {
    const id = runtime.activeLabId;
    const presetsEl = $('stage-presets');
    const legendEl = $('lab-legend');
    const controlsEl = $('lab-controls');
    const p = runtime.labParams[id];

    if (id === 'calc-derivative') {
      presetsEl.innerHTML = Object.values(ME.DERIVATIVE_FUNCS)
        .map((fn) => `<button class="preset-btn ${p.funcId === fn.id ? 'active' : ''}" data-deriv-fn="${fn.id}" type="button">${fn.label}</button>`)
        .join('');
      legendEl.innerHTML = `
        <span class="legend-item"><i class="legend-swatch" style="background:var(--heading)"></i>Đồ thị f(x)</span>
        <span class="legend-item"><i class="legend-swatch" style="background:var(--accent)"></i>Cát tuyến AB</span>
        <span class="legend-item"><i class="legend-swatch" style="background:var(--blue)"></i>Tiếp tuyến chuẩn tại x₀</span>
      `;
      controlsEl.innerHTML = `
        <div class="slider-row">
          <div class="slider-head"><label for="ctrl-h">Số gia h (luôn giữ h ≠ 0)</label><output id="out-h">${ME.fmt(p.h, 2)}</output></div>
          <input id="ctrl-h" type="range" min="-1.2" max="1.2" step="0.01" value="${p.h}" />
          <div class="quick-chips">
            <span>Mốc nhanh h:</span>
            ${[1, 0.5, 0.1, 0.01, -0.01, -0.5].map((v) => `<button class="chip-val" data-set-h="${v}" type="button">${v}</button>`).join('')}
          </div>
        </div>
        <div class="slider-row">
          <div class="slider-head"><label for="ctrl-x0">Điểm xét x₀</label><output id="out-x0">${ME.fmt(p.x0, 1)}</output></div>
          <input id="ctrl-x0" type="range" min="-1.5" max="3.5" step="0.1" value="${p.x0}" />
        </div>
      `;
    } else if (id === 'calc-riemann') {
      presetsEl.innerHTML = Object.values(ME.RIEMANN_MODES)
        .map((m) => `<button class="preset-btn ${p.modeId === m.id ? 'active' : ''}" data-riem-mode="${m.id}" type="button">${m.id === 'x2_pos' ? 'f(x)=x² (Dương)' : 'f(x)=2x−2 (Đổi dấu)'}</button>`)
        .join('');
      legendEl.innerHTML = `
        <span class="legend-item"><i class="legend-swatch" style="background:var(--teal)"></i>Miền dương (+)</span>
        <span class="legend-item"><i class="legend-swatch" style="background:var(--accent)"></i>Miền âm (−)</span>
        <span class="legend-item"><i class="legend-swatch" style="background:var(--heading)"></i>Đường cong f(x)</span>
      `;
      controlsEl.innerHTML = `
        <div class="slider-row">
          <div class="slider-head"><label for="ctrl-n">Số hình chữ nhật n</label><output id="out-n">${p.n}</output></div>
          <input id="ctrl-n" type="range" min="2" max="60" step="1" value="${p.n}" />
          <div class="quick-chips">
            <span>Mốc n:</span>
            ${[3, 6, 12, 30, 60].map((v) => `<button class="chip-val" data-set-n="${v}" type="button">${v}</button>`).join('')}
          </div>
        </div>
        <div class="quick-chips">
          <span>Quy tắc lấy mẫu:</span>
          <button class="chip-val ${p.rule === 'left' ? 'active' : ''}" data-set-rule="left" type="button">Trái (Lₙ)</button>
          <button class="chip-val ${p.rule === 'mid' ? 'active' : ''}" data-set-rule="mid" type="button">Trung điểm (Mₙ)</button>
          <button class="chip-val ${p.rule === 'right' ? 'active' : ''}" data-set-rule="right" type="button">Phải (Rₙ)</button>
        </div>
      `;
    } else if (id === 'la-linear-transform-2d') {
      presetsEl.innerHTML = Object.values(ME.MATRIX_PRESETS)
        .map((pr) => `<button class="preset-btn" data-mat-preset="${pr.id}" type="button">${pr.label}</button>`)
        .join('');
      legendEl.innerHTML = `
        <span class="legend-item"><i class="legend-swatch" style="background:var(--teal)"></i>Cột 1 (î′)</span>
        <span class="legend-item"><i class="legend-swatch" style="background:var(--blue)"></i>Cột 2 (ĵ′)</span>
        <span class="legend-item"><i class="legend-swatch" style="background:var(--violet)"></i>Vector thử v (kéo được)</span>
        <span class="legend-item"><i class="legend-swatch" style="background:var(--accent)"></i>Ảnh A·v</span>
      `;
      const [a, b, c, d] = p.matrix;
      const in3d = isLab3DActive('la-linear-transform-2d');
      controlsEl.innerHTML = `
        <div class="slider-row">
          <div class="slider-head"><label for="ctrl-t">Tiến trình biến đổi t (I → A)</label><output id="out-t">${ME.fmt(p.t, 2)}</output></div>
          <input id="ctrl-t" type="range" min="0" max="1" step="0.02" value="${p.t}" />
        </div>
        <div class="matrix-2x2-grid">
          <div class="param-box"><div class="slider-head"><label for="mat-a">a (1,1)</label><output id="out-ma">${ME.fmt(a, 1)}</output></div><input id="mat-a" data-mat-idx="0" type="range" min="-3" max="3" step="0.5" value="${a}" /></div>
          <div class="param-box"><div class="slider-head"><label for="mat-b">b (1,2)</label><output id="out-mb">${ME.fmt(b, 1)}</output></div><input id="mat-b" data-mat-idx="1" type="range" min="-3" max="3" step="0.5" value="${b}" /></div>
          <div class="param-box"><div class="slider-head"><label for="mat-c">c (2,1)</label><output id="out-mc">${ME.fmt(c, 1)}</output></div><input id="mat-c" data-mat-idx="2" type="range" min="-3" max="3" step="0.5" value="${c}" /></div>
          <div class="param-box"><div class="slider-head"><label for="mat-d">d (2,2)</label><output id="out-md">${ME.fmt(d, 1)}</output></div><input id="mat-d" data-mat-idx="3" type="range" min="-3" max="3" step="0.5" value="${d}" /></div>
        </div>
        ${
          in3d
            ? `
            <div class="slider-row" style="margin-top:10px;">
              <div class="slider-head"><label for="ctrl-zscale">Hệ số trục Oz (s_z — kéo về 0 để ép khối 3D thành phẳng!)</label><output id="out-zscale">${ME.fmt(p.zScale, 1)}</output></div>
              <input id="ctrl-zscale" type="range" min="-1.5" max="2" step="0.1" value="${p.zScale}" />
            </div>
            `
            : ''
        }
      `;
    } else {
      // Lab 4: Least Squares
      presetsEl.innerHTML = Object.values(ME.LEAST_SQUARES_PRESETS)
        .map((pr) => `<button class="preset-btn ${p.presetId === pr.id ? 'active' : ''}" data-ls-preset="${pr.id}" type="button">${pr.label}</button>`)
        .join('');
      legendEl.innerHTML = `
        <span class="legend-item"><i class="legend-swatch" style="background:var(--heading)"></i>Điểm đo (kéo được)</span>
        <span class="legend-item"><i class="legend-swatch" style="background:var(--teal)"></i>Đường tối thiểu (AᵀAx̂=Aᵀb)</span>
        <span class="legend-item"><i class="legend-swatch" style="background:var(--accent)"></i>Sai số eᵢ &amp; Hình vuông eᵢ²</span>
      `;
      controlsEl.innerHTML = `
        <div class="quick-chips">
          <span>Mô hình khớp:</span>
          <button class="chip-val ${p.degree === 1 ? 'active' : ''}" data-ls-deg="1" type="button">Bậc 1: Đường thẳng (C + Dt)</button>
          <button class="chip-val ${p.degree === 2 ? 'active' : ''}" data-ls-deg="2" type="button">Bậc 2: Parabol (C₀ + C₁t + C₂t²)</button>
          <button class="chip-val ${p.manualEnabled ? 'active' : ''}" id="toggle-ls-manual" type="button" ${p.degree === 2 ? 'disabled' : ''}>
            ${p.manualEnabled ? '✓ Đang bật Đường thử thủ công' : '+ Bật Đường thử thủ công'}
          </button>
        </div>
        ${
          p.manualEnabled && p.degree === 1
            ? `
            <div class="matrix-2x2-grid">
              <div class="param-box"><div class="slider-head"><label for="ctrl-ls-c">Tung độ gốc C_test</label><output id="out-lsc">${ME.fmt(p.testC, 2)}</output></div><input id="ctrl-ls-c" type="range" min="-4" max="8" step="0.2" value="${p.testC}" /></div>
              <div class="param-box"><div class="slider-head"><label for="ctrl-ls-d">Hệ số góc D_test</label><output id="out-lsd">${ME.fmt(p.testD, 2)}</output></div><input id="ctrl-ls-d" type="range" min="0" max="6" step="0.1" value="${p.testD}" /></div>
            </div>
            `
            : ''
        }
      `;
    }

    bindLabControlEvents();
  }

  function bindLabControlEvents() {
    const id = runtime.activeLabId;
    const p = runtime.labParams[id];
    const prog = appData.progress[id];
    const bump = () => {
      prog.sliderMoves = (prog.sliderMoves || 0) + 1;
      savePersisted();
    };

    if (id === 'calc-derivative') {
      document.querySelectorAll('[data-deriv-fn]').forEach((btn) =>
        btn.addEventListener('click', () => {
          stopLabPlayback();
          p.funcId = btn.dataset.derivFn;
          p.x0 = ME.DERIVATIVE_FUNCS[p.funcId].defaultX0;
          renderLabControlsShell();
          renderLabVisuals();
        })
      );
      $('ctrl-h')?.addEventListener('input', (e) => {
        stopLabPlayback();
        let v = Number(e.target.value);
        if (Math.abs(v) < 0.01) v = v < 0 ? -0.01 : 0.01;
        p.h = v;
        bump();
        renderLabVisuals();
      });
      $('ctrl-x0')?.addEventListener('input', (e) => {
        stopLabPlayback();
        p.x0 = Number(e.target.value);
        bump();
        renderLabVisuals();
      });
      document.querySelectorAll('[data-set-h]').forEach((btn) =>
        btn.addEventListener('click', () => {
          stopLabPlayback();
          p.h = Number(btn.dataset.setH);
          if ($('ctrl-h')) $('ctrl-h').value = String(p.h);
          bump();
          renderLabVisuals();
        })
      );
    } else if (id === 'calc-riemann') {
      document.querySelectorAll('[data-riem-mode]').forEach((btn) =>
        btn.addEventListener('click', () => {
          stopLabPlayback();
          p.modeId = btn.dataset.riemMode;
          renderLabControlsShell();
          renderLabVisuals();
        })
      );
      $('ctrl-n')?.addEventListener('input', (e) => {
        stopLabPlayback();
        p.n = Number(e.target.value);
        bump();
        renderLabVisuals();
      });
      document.querySelectorAll('[data-set-n]').forEach((btn) =>
        btn.addEventListener('click', () => {
          stopLabPlayback();
          p.n = Number(btn.dataset.setN);
          if ($('ctrl-n')) $('ctrl-n').value = String(p.n);
          bump();
          renderLabVisuals();
        })
      );
      document.querySelectorAll('[data-set-rule]').forEach((btn) =>
        btn.addEventListener('click', () => {
          p.rule = btn.dataset.setRule;
          renderLabControlsShell();
          renderLabVisuals();
        })
      );
    } else if (id === 'la-linear-transform-2d') {
      document.querySelectorAll('[data-mat-preset]').forEach((btn) =>
        btn.addEventListener('click', () => {
          stopLabPlayback();
          const pr = ME.MATRIX_PRESETS[btn.dataset.matPreset];
          if (pr) {
            p.matrix = [...pr.matrix];
            p.t = 1;
            renderLabControlsShell();
            renderLabVisuals();
          }
        })
      );
      $('ctrl-t')?.addEventListener('input', (e) => {
        stopLabPlayback();
        p.t = Number(e.target.value);
        bump();
        renderLabVisuals();
      });
      document.querySelectorAll('[data-mat-idx]').forEach((inp) =>
        inp.addEventListener('input', (e) => {
          stopLabPlayback();
          p.matrix[Number(inp.dataset.matIdx)] = Number(e.target.value);
          p.t = 1;
          bump();
          renderLabVisuals();
        })
      );
      $('ctrl-zscale')?.addEventListener('input', (e) => {
        stopLabPlayback();
        p.zScale = Number(e.target.value);
        p.t = 1;
        bump();
        renderLabVisuals();
      });
    } else {
      document.querySelectorAll('[data-ls-preset]').forEach((btn) =>
        btn.addEventListener('click', () => {
          stopLabPlayback();
          const pr = ME.LEAST_SQUARES_PRESETS[btn.dataset.lsPreset];
          if (pr) {
            p.presetId = pr.id;
            p.points = clonePts(pr.points);
            p.degree = pr.degree;
            p.manualEnabled = false;
            renderLabControlsShell();
            renderLabVisuals();
          }
        })
      );
      document.querySelectorAll('[data-ls-deg]').forEach((btn) =>
        btn.addEventListener('click', () => {
          stopLabPlayback();
          p.degree = Number(btn.dataset.lsDeg);
          if (p.degree === 2) p.manualEnabled = false;
          renderLabControlsShell();
          renderLabVisuals();
        })
      );
      $('toggle-ls-manual')?.addEventListener('click', () => {
        stopLabPlayback();
        p.manualEnabled = !p.manualEnabled;
        renderLabControlsShell();
        renderLabVisuals();
      });
      $('ctrl-ls-c')?.addEventListener('input', (e) => {
        stopLabPlayback();
        p.testC = Number(e.target.value);
        bump();
        renderLabVisuals();
      });
      $('ctrl-ls-d')?.addEventListener('input', (e) => {
        stopLabPlayback();
        p.testD = Number(e.target.value);
        bump();
        renderLabVisuals();
      });
    }
  }

  function metricRow(label, value, style = '') {
    return `<div class="metric-row"><span>${label}</span><span class="metric-val-chip ${style}">${value}</span></div>`;
  }

  function renderLabVisuals() {
    const id = runtime.activeLabId;
    const st = getCurrentComputedState();
    const viewMode = runtime.labViewMode[id] || '2d';
    const is3d = viewMode !== '2d';
    const canvas3d = $('lab-canvas-3d');
    const svg2d = $('lab-svg-2d');
    const legendEl = $('lab-legend');
    const tel = $('lab-telemetry');

    if (canvas3d) canvas3d.hidden = !is3d;
    if (svg2d) svg2d.hidden = is3d;

    const cw = Math.max(320, canvas3d?.parentElement?.clientWidth ? canvas3d.parentElement.clientWidth - 28 : 740);
    const ch = Math.round((cw * 405) / 740);
    const cam = runtime.labCams[id];

    if (id === 'calc-derivative') {
      $('stage-model-title').textContent = is3d
        ? `3D Mặt cong & Tiếp diện · ${st.funcLabel} tại x₀ = ${ME.fmt(st.x0, 1)}`
        : `${st.funcLabel} tại x₀ = ${ME.fmt(st.x0, 1)}`;
      if (is3d) {
        REN3D.renderDerivative3D(canvas3d, st, cam, { compact: false, width: cw, height: ch });
        legendEl.innerHTML = `
          <span class="legend-item"><i class="legend-swatch" style="background:var(--teal)"></i>Mặt cong 3D z = F(x,y)</span>
          <span class="legend-item"><i class="legend-swatch" style="background:var(--heading)"></i>Lát cắt y = 0</span>
          <span class="legend-item"><i class="legend-swatch" style="background:var(--accent)"></i>Cát tuyến 3D AB</span>
          <span class="legend-item"><i class="legend-swatch" style="background:var(--blue)"></i>Mặt phẳng tiếp xúc tại A</span>
        `;
      } else {
        svg2d.innerHTML = REN.renderDerivativeSVG(st, { compact: false, uid: 'lab1' });
        legendEl.innerHTML = `
          <span class="legend-item"><i class="legend-swatch" style="background:var(--heading)"></i>Đồ thị f(x)</span>
          <span class="legend-item"><i class="legend-swatch" style="background:var(--accent)"></i>Cát tuyến AB</span>
          <span class="legend-item"><i class="legend-swatch" style="background:var(--blue)"></i>Tiếp tuyến chuẩn tại x₀</span>
        `;
      }
      if ($('out-h')) $('out-h').textContent = ME.fmt(st.h, 2);
      if ($('out-x0')) $('out-x0').textContent = ME.fmt(st.x0, 1);
      tel.innerHTML =
        metricRow('Số gia Δx = h (h ≠ 0)', ME.fmt(st.dx, 2)) +
        metricRow('Độ lệch tung độ Δy', ME.fmt(st.dy, 3)) +
        metricRow('Độ dốc cát tuyến Δy/Δx', ME.fmt(st.secantSlope, 3), 'highlight') +
        metricRow('Đạo hàm chuẩn f′(x₀)', ME.fmt(st.exactSlope, 2));
    } else if (id === 'calc-riemann') {
      const subMode = viewMode === '3d-revolution' ? 'revolution' : 'prisms';
      $('stage-model-title').textContent =
        viewMode === '3d-revolution'
          ? `3D Khối tròn xoay quanh Ox · ${st.modeLabel}`
          : is3d
            ? `3D Khối thể tích Riemann · ${st.modeLabel}`
            : st.modeLabel;
      if (is3d) {
        REN3D.renderRiemann3D(canvas3d, st, cam, { compact: false, subMode, width: cw, height: ch });
        legendEl.innerHTML =
          subMode === 'revolution'
            ? `
              <span class="legend-item"><i class="legend-swatch" style="background:var(--teal)"></i>Đĩa trụ 3D bán kính Rᵢ = |f(xᵢ*)|</span>
              <span class="legend-item"><i class="legend-swatch" style="background:var(--heading)"></i>Đường sinh y = f(x)</span>
              <span class="legend-item"><i class="legend-swatch" style="background:var(--accent)"></i>Phần đổi dấu f(x) &lt; 0</span>
            `
            : `
              <span class="legend-item"><i class="legend-swatch" style="background:var(--teal)"></i>Khối dương f(x) &gt; 0 (trên mặt z=0)</span>
              <span class="legend-item"><i class="legend-swatch" style="background:var(--accent)"></i>Khối âm f(x) &lt; 0 (dưới mặt z=0)</span>
              <span class="legend-item"><i class="legend-swatch" style="background:var(--heading)"></i>Đường cong chuẩn f(x)</span>
            `;
      } else {
        svg2d.innerHTML = REN.renderRiemannSVG(st, { compact: false, uid: 'lab2' });
        legendEl.innerHTML = `
          <span class="legend-item"><i class="legend-swatch" style="background:var(--teal)"></i>Diện tích dương (f &gt; 0)</span>
          <span class="legend-item"><i class="legend-swatch" style="background:var(--accent)"></i>Diện tích âm (f &lt; 0)</span>
          <span class="legend-item"><i class="legend-swatch" style="background:var(--heading)"></i>Đồ thị f(x)</span>
        `;
      }
      if ($('out-n')) $('out-n').textContent = String(st.n);
      tel.innerHTML =
        metricRow('Độ rộng mỗi đoạn Δx', ME.fmt(st.dx, 3)) +
        metricRow(`Tổng Riemann (${st.ruleName})`, ME.fmt(st.signedSum, 4), 'highlight') +
        (viewMode === '3d-revolution'
          ? metricRow('Thể tích đĩa 3D (Vₙ = πΣf²Δx)', ME.fmt(st.revolutionApprox, 3), 'highlight') +
            metricRow('Thể tích tròn xoay chuẩn V', st.revolutionExactLabel)
          : metricRow('Tích phân đại số có dấu', String(st.exactIntegral)) +
            metricRow('Diện tích hình học', String(st.geometricArea), st.modeId === 'signed_linear' ? 'alert' : ''));
    } else if (id === 'la-linear-transform-2d') {
      const p = runtime.labParams[id];
      const st3 = ME.computeMatrix3DState(p.matrix, p.zScale, p.t, [p.probeVec[0], p.probeVec[1], p.probeZ]);
      $('stage-model-title').textContent = is3d
        ? `Biến đổi tuyến tính 3D (ℝ³) · t = ${ME.fmt(st.t, 2)}`
        : `Biến đổi tuyến tính 2D · t = ${ME.fmt(st.t, 2)}`;
      if (is3d) {
        REN3D.renderMatrix3D(canvas3d, st3, cam, { compact: false, width: cw, height: ch });
        legendEl.innerHTML = `
          <span class="legend-item"><i class="legend-swatch" style="background:var(--teal)"></i>î′ &amp; Khối hộp (V = |det|)</span>
          <span class="legend-item"><i class="legend-swatch" style="background:var(--blue)"></i>ĵ′</span>
          <span class="legend-item"><i class="legend-swatch" style="background:#d97706"></i>k̂′ (trục Oz)</span>
          <span class="legend-item"><i class="legend-swatch" style="background:var(--violet)"></i>Vector thử v</span>
          <span class="legend-item"><i class="legend-swatch" style="background:var(--accent)"></i>Ảnh A₃·v</span>
        `;
      } else {
        svg2d.innerHTML = REN.renderMatrixSVG(st, { compact: false, uid: 'lab3' });
        REN.bindMatrixPointerDrag(svg2d, (newVec) => {
          runtime.labParams['la-linear-transform-2d'].probeVec = newVec;
          renderLabVisuals();
        });
        legendEl.innerHTML = `
          <span class="legend-item"><i class="legend-swatch" style="background:var(--teal)"></i>Cột 1 (î′)</span>
          <span class="legend-item"><i class="legend-swatch" style="background:var(--blue)"></i>Cột 2 (ĵ′)</span>
          <span class="legend-item"><i class="legend-swatch" style="background:var(--violet)"></i>Vector thử v (kéo được)</span>
          <span class="legend-item"><i class="legend-swatch" style="background:var(--accent)"></i>Ảnh A·v</span>
        `;
      }
      if ($('out-t')) $('out-t').textContent = ME.fmt(st.t, 2);
      if ($('out-zscale')) $('out-zscale').textContent = ME.fmt(p.zScale, 1);
      ['out-ma', 'out-mb', 'out-mc', 'out-md'].forEach((oid, i) => {
        if ($(oid)) $(oid).textContent = ME.fmt(st.matrix[i], 1);
      });
      tel.innerHTML = is3d
        ? metricRow('Định thức 3D det(A₃)', ME.fmt(st3.det3, 2), st3.det3 <= 0 ? 'alert' : 'highlight') +
          metricRow('Định thức lát Oxy det(A₂)', ME.fmt(st3.det2, 2)) +
          metricRow('Ảnh biến đổi A₃·v', `(${st3.av.join(', ')})ᵀ`) +
          metricRow('Vector riêng 3D', st3.isEigenvector ? `TRÙNG (λ=${st3.approxLambda})` : 'Chưa trùng phương', st3.isEigenvector ? 'highlight' : '')
        : metricRow('Định thức det(A)', ME.fmt(st.det, 2), st.det <= 0 ? 'alert' : 'highlight') +
          metricRow('Vector thử v', `(${st.probeVec[0]}, ${st.probeVec[1]})ᵀ`) +
          metricRow('Ảnh biến đổi A·v', `(${st.transformedVec[0]}, ${st.transformedVec[1]})ᵀ`) +
          metricRow('Vector riêng', st.isEigenvector ? `TRÙNG (λ=${st.approxLambda})` : 'Chưa trùng phương', st.isEigenvector ? 'highlight' : '');
    } else {
      const subMode = viewMode === '3d-surface' ? 'surface' : 'projection';
      $('stage-model-title').textContent =
        viewMode === '3d-projection'
          ? `3D Không gian cột C(A) & Phép chiếu · ${st.source}`
          : viewMode === '3d-surface'
            ? `3D Mặt Paraboloid sai số SSE(C,D) · ${st.source}`
            : st.source;
      if (is3d) {
        REN3D.renderLeastSquares3D(canvas3d, st, cam, { compact: false, subMode, width: cw, height: ch });
        legendEl.innerHTML =
          subMode === 'surface'
            ? `
              <span class="legend-item"><i class="legend-swatch" style="background:var(--teal)"></i>Đáy tối ưu (Ĉ, D̂, SSE_min)</span>
              <span class="legend-item"><i class="legend-swatch" style="background:var(--accent)"></i>Bi thử nghiệm SSE(C_test, D_test)</span>
            `
            : `
              <span class="legend-item"><i class="legend-swatch" style="background:var(--teal)"></i>Mặt phẳng C(A) &amp; Hình chiếu p = A·x̂</span>
              <span class="legend-item"><i class="legend-swatch" style="background:var(--blue)"></i>Vector đo b ∉ C(A)</span>
              <span class="legend-item"><i class="legend-swatch" style="background:var(--accent)"></i>Sai số trực giao e ⊥ C(A) (90°)</span>
              <span class="legend-item"><i class="legend-swatch" style="background:var(--violet)"></i>Vector thử p_thử (Pythagore 3D)</span>
            `;
      } else {
        svg2d.innerHTML = REN.renderLeastSquaresSVG(st, { compact: false, uid: 'lab4' });
        REN.bindLeastSquaresPointDrag(svg2d, st, (ptIdx, newY) => {
          runtime.labParams['la-least-squares'].points[ptIdx][1] = newY;
          renderLabVisuals();
        });
        legendEl.innerHTML = `
          <span class="legend-item"><i class="legend-swatch" style="background:var(--heading)"></i>Điểm đo (kéo được)</span>
          <span class="legend-item"><i class="legend-swatch" style="background:var(--teal)"></i>Đường tối thiểu (AᵀAx̂=Aᵀb)</span>
          <span class="legend-item"><i class="legend-swatch" style="background:var(--accent)"></i>Sai số eᵢ &amp; Hình vuông eᵢ²</span>
        `;
      }
      if ($('out-lsc')) $('out-lsc').textContent = ME.fmt(st.testC, 2);
      if ($('out-lsd')) $('out-lsd').textContent = ME.fmt(st.testD, 2);
      const proj3d = ME.computeLeastSquares3DProjection(st);
      tel.innerHTML =
        metricRow('Đường tối thiểu (AᵀAx̂=Aᵀb)', st.eqText, 'highlight') +
        metricRow('Tổng bình phương sai số min (SSE)', ME.fmt(st.sse, 3), 'highlight') +
        (viewMode === '3d-projection'
          ? metricRow('Chuẩn 3D: ‖b‖ / ‖p‖ / ‖e‖', `${ME.fmt(proj3d.normB, 2)} / ${ME.fmt(proj3d.normP, 2)} / ${ME.fmt(proj3d.normE, 2)}`)
          : '') +
        (st.manualEnabled ? metricRow('SSE đường thử thủ công', ME.fmt(st.manualSSE, 3), st.manualSSE > st.sse + 0.05 ? 'alert' : 'highlight') : '') +
        metricRow('Kiểm tra trực giao Aᵀ·e', `(${st.ATe.map((v) => ME.fmt(v, 3)).join(', ')})ᵀ = 0`);
    }

    $('lab-formula-expr').textContent = st.formulaExpr;
    $('lab-formula-explain').textContent = st.formulaExplain;

    const insp = $('state-inspector-json');
    if (insp) insp.textContent = JSON.stringify(buildLabStateContract(), null, 2);
  }

  /* ==================== LAB PLAYBACK ANIMATION ==================== */
  function stopLabPlayback() {
    runtime.labPlaying = false;
    cancelAnimationFrame(runtime.labRaf);
    if ($('lab-play-btn')) $('lab-play-btn').textContent = '▶ Chạy mô phỏng';
  }

  function labTick(ts) {
    if (!runtime.labPlaying || runtime.route !== 'lab') return;
    if (!runtime.labLastTs) runtime.labLastTs = ts;
    const dt = Math.min(0.08, (ts - runtime.labLastTs) / 1000) * runtime.labSpeed;
    runtime.labLastTs = ts;
    const id = runtime.activeLabId;
    const p = runtime.labParams[id];

    if (id === 'calc-derivative') {
      p.h = Math.max(0.01, p.h - dt * 0.28);
      if ($('ctrl-h')) $('ctrl-h').value = String(p.h);
      renderLabVisuals();
      if (p.h <= 0.01) return stopLabPlayback();
    } else if (id === 'calc-riemann') {
      p.n = Math.min(60, p.n + dt * 15);
      if ($('ctrl-n')) $('ctrl-n').value = String(Math.round(p.n));
      renderLabVisuals();
      if (p.n >= 60) { p.n = 60; return stopLabPlayback(); }
    } else if (id === 'la-linear-transform-2d') {
      p.t = Math.min(1, p.t + dt * 0.45);
      if ($('ctrl-t')) $('ctrl-t').value = String(p.t);
      renderLabVisuals();
      if (p.t >= 1) return stopLabPlayback();
    } else {
      // Smoothly converge manual line towards exact Normal Equations optimum
      const st = getCurrentComputedState();
      const targetC = st.coeffs[0];
      const targetD = st.coeffs[1];
      p.testC += (targetC - p.testC) * Math.min(1, dt * 1.8);
      p.testD += (targetD - p.testD) * Math.min(1, dt * 1.8);
      if ($('ctrl-ls-c')) $('ctrl-ls-c').value = String(p.testC);
      if ($('ctrl-ls-d')) $('ctrl-ls-d').value = String(p.testD);
      renderLabVisuals();
      if (Math.hypot(targetC - p.testC, targetD - p.testD) < 0.03) {
        p.testC = targetC;
        p.testD = targetD;
        renderLabVisuals();
        return stopLabPlayback();
      }
    }
    runtime.labRaf = requestAnimationFrame(labTick);
  }

  function toggleLabPlayback() {
    if (runtime.labPlaying) return stopLabPlayback();
    const id = runtime.activeLabId;
    const p = runtime.labParams[id];
    if (id === 'calc-derivative' && p.h <= 0.02) p.h = 1;
    if (id === 'calc-riemann' && p.n >= 58) p.n = 3;
    if (id === 'la-linear-transform-2d' && p.t >= 0.98) p.t = 0;
    if (id === 'la-least-squares') {
      if (p.degree === 2) p.degree = 1;
      p.manualEnabled = true;
      const st = getCurrentComputedState();
      if (Math.hypot(st.coeffs[0] - p.testC, st.coeffs[1] - p.testD) < 0.15) {
        p.testC = st.coeffs[0] + 3;
        p.testD = Math.max(0.5, st.coeffs[1] - 1.8);
      }
      renderLabControlsShell();
    }
    runtime.labPlaying = true;
    runtime.labLastTs = 0;
    $('lab-play-btn').textContent = '❚❚ Tạm dừng';
    runtime.labRaf = requestAnimationFrame(labTick);
  }

  function replayLab() {
    stopLabPlayback();
    const id = runtime.activeLabId;
    const p = runtime.labParams[id];
    if (id === 'calc-derivative') p.h = 1;
    if (id === 'calc-riemann') p.n = 3;
    if (id === 'la-linear-transform-2d') p.t = 0;
    if (id === 'la-least-squares') {
      const pr = ME.LEAST_SQUARES_PRESETS[p.presetId] || ME.LEAST_SQUARES_PRESETS.tlu_94;
      p.points = clonePts(pr.points);
      p.testC = 4;
      p.testD = 2;
    }
    renderLabControlsShell();
    renderLabVisuals();
    toggleLabPlayback();
  }

  /* ==================== 10-STEP RAIL & PEDAGOGICAL GUIDE ==================== */
  function canAdvanceStep() {
    const lesson = CUR.getLesson(runtime.activeLabId);
    const prog = appData.progress[runtime.activeLabId];
    const step = lesson.steps[prog.currentStep];
    if (!step.gate) return true;
    if (step.task?.kind === 'prediction_gate') return Boolean(prog.gateSolved[prog.currentStep]);
    if (step.task?.kind === 'exercise') return Boolean(prog.exerciseSolved);
    return true;
  }

  function renderLabStep() {
    const lesson = CUR.getLesson(runtime.activeLabId);
    const prog = appData.progress[runtime.activeLabId];
    const idx = prog.currentStep;
    const step = lesson.steps[idx];

    const stepStr = `${String(idx + 1).padStart(2, '0')} / ${lesson.steps.length}`;
    $('lab-step-counter').textContent = `BƯỚC ${stepStr}`;
    $('rail-step-summary').textContent = `Bước ${idx + 1} / ${lesson.steps.length} · ${step.short}`;
    $('lab-progress-fill').style.width = `${((idx + 1) / lesson.steps.length) * 100}%`;

    $('lab-step-list').innerHTML = lesson.steps
      .map((s, i) => {
        const isDone = i < prog.maxUnlocked || prog.completed;
        const isLocked = i > prog.maxUnlocked;
        return `
          <li>
            <button class="rail-node-btn ${i === idx ? 'active' : ''} ${isDone && i !== idx ? 'completed' : ''}" data-jump-step="${i}" type="button" ${isLocked ? 'disabled' : ''}>
              <span class="node-num">${isDone && i !== idx ? '✓' : i + 1}</span>
              <span>${s.short}</span>
            </button>
          </li>
        `;
      })
      .join('');

    $('lab-step-list').querySelectorAll('[data-jump-step]').forEach((btn) =>
      btn.addEventListener('click', () => {
        const target = Number(btn.dataset.jumpStep);
        if (target <= prog.maxUnlocked) goToStep(target);
      })
    );

    $('guide-step-type').textContent = step.type;
    $('guide-step-num').textContent = `BƯỚC ${idx + 1} / ${lesson.steps.length}`;
    $('guide-title').textContent = step.title;
    $('guide-body').textContent = step.body;
    $('guide-insight-text').textContent = step.insight;

    if (step.warning) {
      $('guide-warning-box').hidden = false;
      $('guide-warning-text').textContent = step.warning;
    } else {
      $('guide-warning-box').hidden = true;
    }

    renderStepTaskBox(step, idx, prog);

    $('btn-prev-step').disabled = idx === 0;
    const isLast = idx === lesson.steps.length - 1;
    $('btn-next-step').textContent = isLast ? (prog.completed ? 'Hoàn thành ✓' : 'Hoàn thành Lab ✓') : `Tiếp: ${lesson.steps[idx + 1].short} →`;
    $('btn-next-step').disabled = !canAdvanceStep();

    renderSyllabusSidebar();
    savePersisted();
  }

  function renderStepTaskBox(step, idx, prog) {
    const box = $('guide-task-box');
    if (!step.task) {
      box.hidden = true;
      box.innerHTML = '';
      return;
    }
    box.hidden = false;
    const t = step.task;

    if (t.kind === 'explore_poll' || t.kind === 'prediction_gate' || t.kind === 'quiz') {
      const solved = Boolean(prog.gateSolved[idx]);
      box.innerHTML = `
        <p class="task-prompt">${t.prompt}</p>
        <div class="choice-stack">
          ${t.options
            .map(
              (o) =>
                `<button class="choice-btn ${solved && o.id === t.correct ? 'ok' : ''}" data-choice="${o.id}" type="button" ${solved && t.kind === 'prediction_gate' ? 'disabled' : ''}>${o.label}</button>`
            )
            .join('')}
        </div>
        <div class="task-fb ${solved ? 'ok' : 'info'}" id="task-fb">
          ${solved ? t.feedbackOk : t.kind === 'prediction_gate' ? 'Chọn đúng đáp án bản chất để mở khóa bước tiếp theo.' : 'Chọn một phương án để kiểm tra nhanh.'}
        </div>
      `;

      box.querySelectorAll('[data-choice]').forEach((btn) =>
        btn.addEventListener('click', () => {
          const picked = btn.dataset.choice;
          const fb = $('task-fb');
          if (picked === t.correct) {
            prog.gateSolved[idx] = true;
            prog.maxUnlocked = Math.max(prog.maxUnlocked, Math.min(9, idx + 1));
            savePersisted();
            renderLabStep();
            showToast('Chính xác! Đã mở khóa bước tiếp theo.');
          } else {
            btn.classList.add('err');
            fb.className = 'task-fb err';
            fb.textContent = t.feedbackErr;
            if (t.misconceptionOn?.[picked]) recordMisconception(t.misconceptionOn[picked]);
          }
        })
      );
      return;
    }

    if (t.kind === 'exercise') {
      const solved = Boolean(prog.exerciseSolved);
      box.innerHTML = `
        <p class="task-prompt">${t.prompt}</p>
        <div class="exercise-row">
          <input id="exercise-input" type="text" placeholder="${t.placeholder}" value="${solved ? '✓ Đã xác minh' : ''}" ${solved ? 'disabled' : ''} />
          <button class="btn-coral btn-sm" id="exercise-submit" type="button" ${solved ? 'disabled' : ''}>Kiểm chứng</button>
        </div>
        <div class="task-fb ${solved ? 'ok' : 'info'}" id="exercise-fb">
          ${solved ? 'Đáp án đã được xác minh chính xác! Bạn có thể chuyển sang Bước 9.' : 'Nhập kết quả để kiểm chứng toán học & chẩn đoán lỗi tư duy.'}
        </div>
      `;
      const check = () => {
        const res = ME.verifyExerciseAnswer(t.problemId, $('exercise-input').value);
        const fb = $('exercise-fb');
        if (res.isCorrect) {
          prog.exerciseSolved = true;
          prog.maxUnlocked = Math.max(prog.maxUnlocked, Math.min(9, idx + 1));
          appData.telemetryLog.unshift({
            ts: new Date().toLocaleTimeString('vi-VN'),
            type: 'EXERCISE_PASS',
            lesson: runtime.activeLabId,
            detail: `${t.problemId}: ${res.sympyTrace}`
          });
          savePersisted();
          renderLabStep();
          showToast('Kiểm chứng toán học thành công!');
        } else {
          fb.className = 'task-fb err';
          fb.innerHTML = `${escapeHtml(res.feedback)}<div class="chat-trace">${escapeHtml(res.sympyTrace)}</div>`;
          if (res.misconceptionCode) recordMisconception(res.misconceptionCode);
        }
      };
      $('exercise-submit')?.addEventListener('click', check);
      $('exercise-input')?.addEventListener('keydown', (e) => { if (e.key === 'Enter') check(); });
      return;
    }

    if (t.kind === 'summary') {
      prog.completed = true;
      savePersisted();
      box.innerHTML = `
        <p class="task-prompt">3 ý cốt lõi cần nhớ:</p>
        <ul class="check-list" style="margin-bottom:12px;">${t.takeaways.map((x) => `<li>${x}</li>`).join('')}</ul>
        <button class="btn-coral btn-sm" id="summary-next-btn" type="button">${t.nextLessonLabel}</button>
      `;
      $('summary-next-btn')?.addEventListener('click', () => {
        if (t.nextLessonId) navigate('lab', t.nextLessonId);
        else navigate('dashboard');
      });
    }
  }

  function applyStepPreset(labId, presetAction) {
    if (!presetAction) return;
    const copy = JSON.parse(JSON.stringify(presetAction));
    if (copy.viewMode) {
      runtime.labViewMode[labId] = copy.viewMode;
      delete copy.viewMode;
      renderStageModeBar();
    }
    const p = runtime.labParams[labId];
    if (labId === 'la-least-squares' && copy.presetId) {
      const pr = ME.LEAST_SQUARES_PRESETS[copy.presetId];
      if (pr) p.points = clonePts(pr.points);
    }
    Object.assign(p, copy);
  }

  function goToStep(targetIdx) {
    stopLabPlayback();
    const lesson = CUR.getLesson(runtime.activeLabId);
    const prog = appData.progress[runtime.activeLabId];
    prog.currentStep = Math.max(0, Math.min(lesson.steps.length - 1, targetIdx));
    const step = lesson.steps[prog.currentStep];
    if (step.presetAction) {
      applyStepPreset(runtime.activeLabId, step.presetAction);
      renderLabControlsShell();
    }
    renderLabStep();
    renderLabVisuals();
  }

  /* ==================== AI MATH TUTOR ==================== */
  function switchSideTab(tabName) {
    runtime.sideTab = tabName;
    document.querySelectorAll('.insp-tab').forEach((b) => {
      const act = b.dataset.sideTab === tabName;
      b.classList.toggle('active', act);
      b.setAttribute('aria-selected', String(act));
    });
    $('panel-guide').hidden = tabName !== 'guide';
    $('panel-tutor').hidden = tabName !== 'tutor';
  }

  function renderTutorQuickPrompts() {
    const prompts = TUT.QUICK_PROMPTS[runtime.activeLabId] || [];
    const wrap = $('tutor-quick-prompts');
    wrap.innerHTML = prompts.map((p) => `<button class="prompt-chip" type="button">${p}</button>`).join('');
    wrap.querySelectorAll('.prompt-chip').forEach((btn) => btn.addEventListener('click', () => sendTutorMessage(btn.textContent)));
  }

  function renderTutorMessages() {
    const feed = $('tutor-messages');
    const msgs = runtime.chatByLab[runtime.activeLabId] || [];
    feed.innerHTML = msgs
      .map((m, idx) => {
        if (m.sender === 'user') return `<div class="chat-msg user">${escapeHtml(m.text)}</div>`;
        const cls = m.verification.status === 'VERIFIED_SYMPY' ? 'verified' : m.verification.status === 'UNVERIFIED_EXTERNAL' ? 'unverified' : 'guided';
        return `
          <div class="chat-msg ai">
            <div style="margin-bottom:6px;"><span class="verify-badge ${cls}">${m.verification.badge}</span></div>
            <div>${escapeHtml(m.text)}</div>
            <div class="chat-trace">${escapeHtml(m.verification.trace)}</div>
            ${m.suggestedAction ? `<button class="chat-action-btn" data-tutor-act="${idx}" type="button">⚡ ${escapeHtml(m.suggestedAction.label)}</button>` : ''}
          </div>
        `;
      })
      .join('');

    feed.querySelectorAll('[data-tutor-act]').forEach((btn) =>
      btn.addEventListener('click', () => {
        const msg = msgs[Number(btn.dataset.tutorAct)];
        if (msg?.suggestedAction?.params) {
          stopLabPlayback();
          applyStepPreset(runtime.activeLabId, msg.suggestedAction.params);
          renderLabControlsShell();
          renderLabVisuals();
          showToast('Đã áp dụng trực tiếp gợi ý của AI lên mô hình động!');
        }
      })
    );
    feed.scrollTop = feed.scrollHeight;
  }

  function sendTutorMessage(rawText) {
    const text = String(rawText || '').trim();
    if (!text) return;
    if (appData.role === 'guest' && appData.guestTutorCount >= 10) {
      showToast('Chế độ Khách giới hạn 10 lượt hỏi AI. Chuyển sang "Sinh viên TLU" để tiếp tục.');
      return;
    }
    if (appData.role === 'guest') {
      appData.guestTutorCount += 1;
      applyRoleUI();
    }
    const labId = runtime.activeLabId;
    const prog = appData.progress[labId];
    runtime.chatByLab[labId].push({ sender: 'user', text });

    const reply = TUT.generateTutorReply(text, buildLabStateContract(), runtime.hintTier, Boolean(prog.exerciseSolved));
    runtime.chatByLab[labId].push({ sender: 'ai', text: reply.replyText, verification: reply.verification, suggestedAction: reply.suggestedAction });

    if (reply.detectedMisconception) recordMisconception(reply.detectedMisconception);
    appData.telemetryLog.unshift({
      ts: new Date().toLocaleTimeString('vi-VN'),
      type: 'AI_TUTOR',
      lesson: labId,
      detail: `[${reply.verification.status}] Tier ${runtime.hintTier} — "${text.slice(0, 48)}"`
    });
    if (appData.telemetryLog.length > 50) appData.telemetryLog.pop();
    savePersisted();
    renderTutorMessages();
  }

  /* ==================== VIEW D: PERSONAL DASHBOARD ==================== */
  function renderDashboard() {
    const published = CUR.LESSONS.filter((l) => l.published);
    const completed = published.filter((l) => appData.progress[l.id]?.completed).length;
    const stepsUnlocked = published.reduce((s, l) => s + ((appData.progress[l.id]?.maxUnlocked || 0) + 1), 0);
    const moves = published.reduce((s, l) => s + (appData.progress[l.id]?.sliderMoves || 0), 0);

    $('dashboard-heading').textContent =
      appData.role === 'guest' ? 'Tiến độ cục bộ (Chế độ Khách)' : `Không gian học tập — ${appData.displayName}`;

    $('dashboard-kpis').innerHTML = `
      <div class="kpi-tile"><span>LAB ĐÃ HOÀN THÀNH</span><strong>${completed} / ${published.length}</strong><small>Giải tích 1 &amp; Toán 3 TLU</small></div>
      <div class="kpi-tile"><span>TỔNG BƯỚC ĐÃ MỞ</span><strong>${stepsUnlocked} / 40</strong><small>10 bước chuẩn / Lab</small></div>
      <div class="kpi-tile"><span>THAO TÁC MÔ HÌNH</span><strong>${moves}</strong><small>Kéo tham số &amp; điểm</small></div>
      <div class="kpi-tile"><span>LỖ HỔNG PHÁT HIỆN</span><strong>${appData.misconceptions.length}</strong><small>Trong 18 mã lỗi tư duy</small></div>
    `;

    $('dashboard-lessons-list').innerHTML = published
      .map((l) => {
        const prog = appData.progress[l.id];
        const pct = prog.completed ? 100 : Math.round(((prog.maxUnlocked + 1) / 10) * 100);
        return `
          <div class="prog-row">
            <div class="prog-row-top"><strong>${l.indexLabel}. ${l.shortTitle}</strong><span class="mono">${prog.completed ? '100% ✓' : `Bước ${prog.maxUnlocked + 1}/10`}</span></div>
            <div class="progress-bar-track"><i style="width:${pct}%"></i></div>
            <div style="margin-top:9px;display:flex;justify-content:space-between;align-items:center;">
              <span class="mono-kicker-xs">Bài tập: ${prog.exerciseSolved ? 'Đã đạt ✓' : 'Chưa làm'}</span>
              <button class="ctl-btn" data-open-lab="${l.id}" type="button">${prog.completed ? 'Ôn lại' : 'Mở Lab →'}</button>
            </div>
          </div>
        `;
      })
      .join('');

    const miscEl = $('dashboard-misconceptions');
    if (!appData.misconceptions.length) {
      miscEl.innerHTML = `<p>Chưa phát hiện lỗi hiểu sai nào trong phiên này. Thử nhập đáp án sai phổ biến (ví dụ <code>0/0</code>, <code>5</code> hoặc <code>4.31</code>) trên các Lab để xem hệ thống chẩn đoán &amp; đề xuất bài ôn tự động.</p>`;
    } else {
      miscEl.innerHTML = appData.misconceptions
        .map((code) => {
          const m = CUR.MISCONCEPTIONS[code];
          if (!m) return '';
          return `
            <div class="misc-item">
              <strong>${m.code} · ${m.title}</strong>
              <p>${m.advice}</p>
              <button class="ctl-btn" data-open-lab="${m.lessonId}" type="button">Ôn ngay trên Lab liên quan →</button>
            </div>
          `;
        })
        .join('');
    }

    const concepts = [
      { name: 'Đạo hàm & Giới hạn h ≠ 0', score: appData.progress['calc-derivative'].completed ? 100 : Math.round(((appData.progress['calc-derivative'].maxUnlocked + 1) / 10) * 90) },
      { name: 'Tổng Riemann & Diện tích có dấu', score: appData.progress['calc-riemann'].exerciseSolved ? 100 : Math.round(((appData.progress['calc-riemann'].maxUnlocked + 1) / 10) * 85) },
      { name: 'Biến đổi 2D, Định thức & Vector riêng', score: appData.progress['la-linear-transform-2d'].exerciseSolved ? 100 : Math.round(((appData.progress['la-linear-transform-2d'].maxUnlocked + 1) / 10) * 85) },
      { name: 'Phép chiếu & Bình phương tối thiểu (Bài 9)', score: appData.progress['la-least-squares'].exerciseSolved ? 100 : Math.round(((appData.progress['la-least-squares'].maxUnlocked + 1) / 10) * 85) }
    ];
    $('dashboard-concept-bars').innerHTML = concepts
      .map((c) => `<div class="concept-tile"><div class="concept-head"><span>${c.name}</span><span class="mono">${c.score}%</span></div><div class="progress-bar-track"><i style="width:${c.score}%"></i></div></div>`)
      .join('');
  }

  /* ==================== VIEW E: ADMIN LITE ==================== */
  function renderAdmin() {
    $('admin-kpis').innerHTML = `
      <div class="kpi-tile"><span>LAB MVP KIỂM DUYỆT</span><strong>04 Lab</strong><small>40 bước · Giải tích &amp; Toán 3</small></div>
      <div class="kpi-tile"><span>KỊCH BẢN QA AI</span><strong>20 Case</strong><small>SymPy + Socratic + Guard</small></div>
      <div class="kpi-tile"><span>LOG PHIÊN HIỆN TẠI</span><strong>${appData.telemetryLog.length}</strong><small>Ẩn danh · Không PII</small></div>
      <div class="kpi-tile"><span>KHẢO SÁT SV TLU</span><strong>Chưa thu</strong><small>Theo kế hoạch Tuần 1–4</small></div>
    `;

    $('admin-content-table').innerHTML = `
      <table class="qa-table">
        <thead><tr><th>Hạng mục kiểm thử</th><th>Quy mô</th><th>Trạng thái</th></tr></thead>
        <tbody>${CUR.QA_SPECS.map((q) => `<tr><td><strong>${q.group}</strong></td><td>${q.cases} case</td><td>${q.target} · ${q.status}</td></tr>`).join('')}</tbody>
      </table>
    `;

    const logEl = $('admin-telemetry-log');
    if (!appData.telemetryLog.length) {
      logEl.innerHTML = `<p>Chưa có sự kiện nào trong phiên này. Tương tác với AI Tutor hoặc làm bài tập để thấy nhật ký ẩn danh xuất hiện.</p>`;
    } else {
      logEl.innerHTML = appData.telemetryLog
        .map((r) => `<div class="log-entry"><code>[${r.ts}] ${r.type} · ${r.lesson}</code><div style="margin-top:3px;">${escapeHtml(r.detail)}</div></div>`)
        .join('');
    }
  }

  function downloadFile(name, content, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.click();
    URL.revokeObjectURL(url);
  }

  /* ==================== GLOBAL EVENTS ==================== */
  document.addEventListener('click', (e) => {
    const routeEl = e.target.closest('[data-route]');
    if (routeEl) {
      e.preventDefault();
      navigate(routeEl.dataset.route, routeEl.dataset.lab);
      return;
    }
    const labEl = e.target.closest('[data-open-lab]');
    if (labEl) {
      navigate('lab', labEl.dataset.openLab);
      return;
    }
    const roleEl = e.target.closest('[data-switch-role]');
    if (roleEl) {
      const targetRole = roleEl.dataset.switchRole;
      setRole(targetRole);
      if (targetRole === 'admin') navigate('admin');
      else if (targetRole === 'student') navigate('dashboard');
    }
  });

  // Theme & Role & Modal
  $('theme-toggle').addEventListener('click', () => applyTheme(appData.theme === 'dark' ? 'light' : 'dark'));
  $('role-select').addEventListener('change', (e) => setRole(e.target.value));
  $('auth-cta').addEventListener('click', () => {
    $('auth-role-input').value = appData.role;
    $('auth-name-input').value = appData.role === 'guest' ? '' : appData.displayName;
    $('auth-modal').hidden = false;
  });
  $('close-auth-modal').addEventListener('click', () => ($('auth-modal').hidden = true));
  $('cancel-auth-modal').addEventListener('click', () => ($('auth-modal').hidden = true));
  $('auth-demo-form').addEventListener('submit', (e) => {
    e.preventDefault();
    setRole($('auth-role-input').value, $('auth-name-input').value.trim() || undefined);
    $('auth-modal').hidden = true;
  });

  // Hero Sandbox
  $('hero-start-lab').addEventListener('click', () => navigate('lab', runtime.heroPreviewId));
  $('hero-open-full').addEventListener('click', () => navigate('lab', runtime.heroPreviewId));
  document.querySelectorAll('.sandbox-tab').forEach((tab) =>
    tab.addEventListener('click', () => {
      runtime.heroPreviewId = tab.dataset.preview;
      runtime.heroPhase = 0.2;
      document.querySelectorAll('.sandbox-tab').forEach((t) => {
        const act = t === tab;
        t.classList.toggle('active', act);
        t.setAttribute('aria-selected', String(act));
      });
      renderHeroPreviewFrame();
    })
  );
  $('hero-play-btn').addEventListener('click', () => {
    runtime.heroPlaying = !runtime.heroPlaying;
    $('hero-play-btn').textContent = runtime.heroPlaying ? '❚❚ Dừng' : '▶ Chạy';
    if (runtime.heroPlaying) startHeroLoop();
    else stopHeroLoop();
  });
  $('hero-speed-select').addEventListener('change', (e) => { runtime.heroSpeed = Number(e.target.value) || 1; });
  document.querySelectorAll('[data-hero-dim]').forEach((btn) =>
    btn.addEventListener('click', () => {
      runtime.heroDim = btn.dataset.heroDim;
      document.querySelectorAll('[data-hero-dim]').forEach((b) => b.classList.toggle('active', b === btn));
      renderHeroPreviewFrame();
    })
  );

  // Attach Interactive 3D Orbit Drag & Wheel Zoom to Hero & Lab Canvases
  if ($('hero-canvas-3d')) {
    E3D.attachOrbitControls(
      $('hero-canvas-3d'),
      () => runtime.heroCam,
      () => renderHeroPreviewFrame()
    );
  }
  if ($('lab-canvas-3d')) {
    E3D.attachOrbitControls(
      $('lab-canvas-3d'),
      () => runtime.labCams[runtime.activeLabId],
      () => {
        if ($('btn-cam-spin')) $('btn-cam-spin').classList.remove('active');
        renderLabVisuals();
      }
    );
  }

  // 3D Camera Preset Buttons
  document.querySelectorAll('[data-cam-preset]').forEach((btn) =>
    btn.addEventListener('click', () => applyCamPreset(btn.dataset.camPreset))
  );
  $('btn-cam-spin')?.addEventListener('click', toggleCamSpin);

  // Re-render HiDPI 3D canvases cleanly on resize
  let resizeTimer = 0;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      if (runtime.route === 'home' && runtime.heroDim === '3d') renderHeroPreviewFrame();
      else if (runtime.route === 'lab' && isLab3DActive()) renderLabVisuals();
    }, 90);
  });

  // Library Filters
  $('library-search').addEventListener('input', (e) => { runtime.searchQuery = e.target.value; renderLibrary(); });
  $('course-filters').addEventListener('click', (e) => {
    const pill = e.target.closest('.filter-pill');
    if (!pill) return;
    runtime.filterCourse = pill.dataset.course;
    document.querySelectorAll('.filter-pill').forEach((p) => p.classList.toggle('active', p === pill));
    renderLibrary();
  });
  $('difficulty-filter').addEventListener('change', (e) => { runtime.filterDifficulty = e.target.value; renderLibrary(); });

  // Workbench Controls
  $('toggle-syllabus-btn').addEventListener('click', () => {
    if (window.innerWidth <= 1220) {
      $('wb-sidebar').classList.toggle('drawer-open');
    } else {
      runtime.sidebarCollapsed = !runtime.sidebarCollapsed;
      $('wb-grid').classList.toggle('sidebar-collapsed', runtime.sidebarCollapsed);
      if (isLab3DActive()) setTimeout(() => renderLabVisuals(), 50);
    }
  });
  $('close-sidebar-btn').addEventListener('click', () => $('wb-sidebar').classList.remove('drawer-open'));
  $('quick-lab-select').addEventListener('change', (e) => navigate('lab', e.target.value));
  $('lab-play-btn').addEventListener('click', toggleLabPlayback);
  $('lab-replay-btn').addEventListener('click', replayLab);
  $('lab-speed-select').addEventListener('change', (e) => { runtime.labSpeed = Number(e.target.value) || 1; });

  $('btn-prev-step').addEventListener('click', () => {
    const prog = appData.progress[runtime.activeLabId];
    if (prog.currentStep > 0) goToStep(prog.currentStep - 1);
  });
  $('btn-next-step').addEventListener('click', () => {
    const lesson = CUR.getLesson(runtime.activeLabId);
    const prog = appData.progress[runtime.activeLabId];
    if (!canAdvanceStep()) return;
    if (prog.currentStep < lesson.steps.length - 1) {
      prog.maxUnlocked = Math.max(prog.maxUnlocked, prog.currentStep + 1);
      goToStep(prog.currentStep + 1);
    } else {
      prog.completed = true;
      savePersisted();
      renderLabStep();
      showToast('Chúc mừng! Bạn đã hoàn thành toàn bộ 10 bước của Lab.');
    }
  });

  // Inspector Tabs & AI Tutor
  document.querySelectorAll('.insp-tab').forEach((b) => b.addEventListener('click', () => switchSideTab(b.dataset.sideTab)));
  $('open-tutor-from-guide').addEventListener('click', () => switchSideTab('tutor'));
  $('toggle-state-inspector').addEventListener('click', () => {
    const box = $('state-inspector');
    box.hidden = !box.hidden;
    $('toggle-state-inspector').textContent = box.hidden ? 'Lab-State JSON' : 'Ẩn JSON';
  });
  document.querySelectorAll('.tier-pill').forEach((btn) =>
    btn.addEventListener('click', () => {
      runtime.hintTier = Number(btn.dataset.tier);
      document.querySelectorAll('.tier-pill').forEach((b) => b.classList.toggle('active', b === btn));
      const insp = $('state-inspector-json');
      if (insp) insp.textContent = JSON.stringify(buildLabStateContract(), null, 2);
    })
  );
  $('tutor-form').addEventListener('submit', (e) => {
    e.preventDefault();
    sendTutorMessage($('tutor-input').value);
    $('tutor-input').value = '';
  });

  // Dashboard & Admin Exports
  $('reset-progress-btn').addEventListener('click', () => {
    const keepTheme = appData.theme;
    appData = defaultPersisted();
    appData.theme = keepTheme;
    savePersisted();
    applyRoleUI();
    renderDashboard();
    showToast('Đã đặt lại tiến độ cục bộ.');
  });
  $('export-pilot-csv').addEventListener('click', () => {
    const rows = ['timestamp,type,lesson,detail'].concat(
      appData.telemetryLog.map((r) => `"${r.ts}","${r.type}","${r.lesson}","${String(r.detail).replace(/"/g, '""')}"`)
    );
    downloadFile('mathmotion_anon_session.csv', rows.join('\n'), 'text/csv;charset=utf-8');
    showToast('Đã xuất CSV nhật ký phiên ẩn danh.');
  });
  $('export-pilot-json').addEventListener('click', () => {
    downloadFile('mathmotion_anon_session.json', JSON.stringify({ progress: appData.progress, misconceptions: appData.misconceptions, telemetryLog: appData.telemetryLog }, null, 2), 'application/json');
    showToast('Đã xuất JSON ẩn danh.');
  });

  // Keyboard Shortcuts
  window.addEventListener('keydown', (e) => {
    if (runtime.route !== 'lab') return;
    if (['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON'].includes(e.target?.tagName)) return;
    if (e.code === 'Space') { e.preventDefault(); toggleLabPlayback(); }
    else if (e.key.toLowerCase() === 'r') replayLab();
    else if (e.key === 'ArrowRight' && canAdvanceStep()) $('btn-next-step').click();
    else if (e.key === 'ArrowLeft') $('btn-prev-step').click();
  });

  /* ==================== INIT ==================== */
  applyTheme(appData.theme);
  applyRoleUI();
  renderHomePrimers();
  renderHomeRoadmap();
  if (!runtime.heroPlaying) $('hero-play-btn').textContent = '▶ Chạy';
  startHeroLoop();
})();
