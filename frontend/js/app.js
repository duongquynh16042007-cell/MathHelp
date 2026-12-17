(function () {
  'use strict';

  const MM = window.MathMotion;
  const ME = MM.MathEngine;
  const CUR = MM.Curriculum;
  const REN2D = MM.Renderers;
  const E3D = MM.Engine3D;
  const REN3D = MM.LabRenderers3D;
  const ISO = MM.IsoMathEngine;
  const SCENES = MM.IsoScenesData;
  const S3D = MM.Studio3D;
  const TUT = MM.TutorEngine;

  const STORAGE_KEY = 'mathmotion-dts-v3-tiqi';
  const $ = (id) => document.getElementById(id);
  const clonePts = (pts) => pts.map(([x, y]) => [x, y]);

  /* ==================== PERSISTENT LOCAL STATE ==================== */
  function defaultPersisted() {
    return {
      theme: 'light',
      role: 'guest',
      progress: {
        'calc-derivative': { currentStep: 0, maxUnlocked: 9, completed: false, gateSolved: {}, exerciseSolved: false },
        'calc-riemann': { currentStep: 0, maxUnlocked: 9, completed: false, gateSolved: {}, exerciseSolved: false },
        'la-linear-transform-2d': { currentStep: 0, maxUnlocked: 9, completed: false, gateSolved: {}, exerciseSolved: false },
        'la-least-squares': { currentStep: 0, maxUnlocked: 9, completed: false, gateSolved: {}, exerciseSolved: false }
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
      return { ...base, ...raw, progress: { ...base.progress, ...(raw.progress || {}) } };
    } catch (_) {
      return defaultPersisted();
    }
  }

  let appData = loadPersisted();

  function savePersisted() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(appData)); } catch (_) {}
  }

  /* ==================== RUNTIME STATE ==================== */
  const runtime = {
    section: 'learn',         // learn | practice | blueprints | cheatsheets
    activeLabId: 'la-least-squares',
    stageView: 'iso',         // iso (Designed-to-Scale 3D SVG) | geo3d (Orbit Canvas 3D) | geo2d (Draggable 2D SVG)
    geo3dSub: 'primary',      // primary | secondary (e.g., C(A) vs SSE Paraboloid, Prisms vs Revolution)
    railTab: 'story',         // story | tutor
    hintTier: 1,
    paramsOpen: false,
    selectedNodeId: null,

    // Blueprints section state
    bpStageIdx: 3,            // Starts at Stage 4 (Tiết 9 MVP!)
    bpSelectedNodeId: null,

    // Phòng Lab 3D Studio state (GeoGebra 3D x Desmos 3D x CalcPlot3D)
    s3d: {
      mode: 'surface',        // surface | geometry | parametric | vectors
      presetId: 'paraboloid',
      expr: 'a*(x^2 + y^2)/4 + c',
      a: 1, b: 1, c: 0,
      x0: 1, y0: 1,
      showTangent: true,
      showDoubleInt: false,
      riemannN: 6,
      showWire: true,
      opacity: 0.72,
      // Geometry mode (GeoGebra 3D)
      shape: 'sphere',
      radius: 1.9,
      height: 2.6,
      zCut: 0.8,
      showSlice: true,
      // Parametric mode (CalcPlot3D)
      paramId: 'torus',
      pR: 1.8,
      pr: 0.65,
      tPhase: 0.15,
      // Vectors mode (Free custom u, v, w_i + Custom 3D Vector Field F=(P,Q,R))
      vecMode: 'cross',
      uVec: [2, 1, 0],
      vVec: [0, 2, 1],
      showCross: true,
      showSum: false,
      showProj: false,
      extraVectors: [],
      nextVecIdx: 1,
      fieldExpr: ['-y', 'x', 'a*0.6'],
      fieldGridN: 3,
      fieldEvalPt: [0, 0, 0],
      animating: false,
      cam: E3D.createCamera({ yaw: 0.74, pitch: 0.42, dist: 8.6, target: [0, 0, 0] })
    },

    // Animation & Camera state
    playing: !window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    phase: 0,
    rafId: 0,
    lastTs: 0,
    activeTracks: [],
    bpTracks: [],
    currViewBox: [-320, -185, 640, 395],
    targetViewBox: [-320, -185, 640, 395],
    currScene: null,
    currBpStage: null,

    // Live MathEngine params
    labParams: {
      'calc-derivative': { funcId: 'x2', x0: 3, h: 1 },
      'calc-riemann': { modeId: 'x2_pos', n: 6, rule: 'mid' },
      'la-linear-transform-2d': { matrix: [3, 1, 0, 2], zScale: 1.2, t: 1, probeVec: [1, 2], probeZ: 1 },
      'la-least-squares': {
        presetId: 'tlu_94',
        points: clonePts(ME.LEAST_SQUARES_PRESETS.tlu_94.points),
        degree: 1,
        manualEnabled: false,
        testC: 3.5,
        testD: 2.5
      }
    },

    // Persistent 3D Euclidean Orbit Cameras (for 'geo3d' mode)
    labCams: {
      'calc-derivative': E3D.createCamera({ yaw: 0.72, pitch: 0.44, dist: 9.2, target: [0, 0, 0.15] }),
      'calc-riemann': E3D.createCamera({ yaw: 0.68, pitch: 0.4, dist: 8.8, target: [0, 0, 0.2] }),
      'la-linear-transform-2d': E3D.createCamera({ yaw: 0.74, pitch: 0.36, dist: 10.6, target: [0.6, 0.5, 0.4] }),
      'la-least-squares': E3D.createCamera({ yaw: -0.92, pitch: 0.34, dist: 9.0, target: [0.55, 0.15, 0.25] })
    },

    chatByLab: {
      'calc-derivative': [],
      'calc-riemann': [],
      'la-linear-transform-2d': [],
      'la-least-squares': []
    }
  };

  function escapeHtml(s) {
    return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function showToast(msg) {
    const el = $('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => el.classList.remove('show'), 2400);
  }

  function logEvent(type, lesson, detail) {
    appData.telemetryLog.unshift({
      ts: new Date().toLocaleTimeString('vi-VN'),
      type,
      lesson,
      detail
    });
    if (appData.telemetryLog.length > 60) appData.telemetryLog.pop();
    savePersisted();
  }

  function recordMisconception(code) {
    if (!code) return;
    if (!appData.misconceptions.includes(code)) appData.misconceptions.push(code);
    logEvent('MISCONCEPTION', runtime.activeLabId, `Phát hiện lỗi tư duy ${code}`);
  }

  /* ==================== THEME & RBAC ==================== */
  function applyTheme(theme) {
    const t = theme === 'dark' ? 'dark' : 'light';
    appData.theme = t;
    document.documentElement.setAttribute('data-theme', t);
    $('meta-theme-color')?.setAttribute('content', t === 'dark' ? '#0b0c11' : '#f4ebe0');
    if ($('theme-icon')) $('theme-icon').textContent = t === 'dark' ? '☀' : '☾';
    savePersisted();
    if (runtime.section === 'learn') renderStageVisual();
    if (runtime.section === 'blueprints') renderBlueprints();
    if (runtime.section === 'lab3d') renderStudio3DCanvas();
  }

  function applyRoleUI() {
    const r = appData.role;
    if ($('role-select')) $('role-select').value = r;
    if ($('role-dot')) $('role-dot').className = `role-dot ${r}`;
    if ($('tutor-quota-label')) {
      $('tutor-quota-label').textContent =
        r === 'guest'
          ? `Đồng bộ Lab-State · Chế độ Khách (${Math.max(0, 10 - appData.guestTutorCount)}/10)`
          : r === 'admin'
            ? 'Vai trò Admin/GV · Không giới hạn lượt'
            : 'Sinh viên TLU · Không giới hạn lượt';
    }
  }

  /* ==================== COMPUTED MATH STATE & LAB-STATE JSON ==================== */
  function getComputedState(labId = runtime.activeLabId) {
    const p = runtime.labParams[labId];
    if (labId === 'calc-derivative') return ME.computeDerivativeState(p.funcId, p.x0, p.h);
    if (labId === 'calc-riemann') return ME.computeRiemannState(p.modeId, p.n, p.rule);
    if (labId === 'la-linear-transform-2d') return ME.computeMatrixState(p.matrix, p.t, p.probeVec);
    return ME.computeLeastSquaresState(p.presetId, p.points, p.degree, p.manualEnabled, p.testC, p.testD);
  }

  function buildLabStateContract() {
    const lesson = CUR.getLesson(runtime.activeLabId);
    const prog = appData.progress[runtime.activeLabId];
    const step = lesson.steps[prog.currentStep];
    const raw = getComputedState();
    const clean = { ...raw };
    delete clean.evalCurve;
    delete clean.rects;
    return {
      lesson_id: lesson.id,
      tlu_reference: lesson.tluRef,
      stage_view: runtime.stageView,
      step_index: prog.currentStep + 1,
      step_goal: step.title,
      role: appData.role,
      hint_level_requested: runtime.hintTier,
      model_state: clean,
      recent_misconceptions: appData.misconceptions
    };
  }

  /* ==================== SECTION SWITCHING ==================== */
  function switchSection(sec, labId) {
    runtime.section = sec;
    if (labId && CUR.LESSONS.some((l) => l.id === labId && l.published)) {
      runtime.activeLabId = labId;
    }

    document.querySelectorAll('.top-tab').forEach((b) => {
      b.classList.toggle('active', b.dataset.section === sec);
    });

    $('section-learn').hidden = sec !== 'learn';
    $('section-lab3d').hidden = sec !== 'lab3d';
    $('section-practice').hidden = sec !== 'practice';
    $('section-blueprints').hidden = sec !== 'blueprints';
    $('section-cheatsheets').hidden = sec !== 'cheatsheets';

    // Hide left course sidebar on full-width routes (exact Designed-to-Scale behavior!)
    $('course-sidebar').hidden = sec !== 'learn';
    $('course-sidebar').classList.remove('drawer-open');

    if (sec === 'learn') {
      openLesson(runtime.activeLabId);
    } else if (sec === 'lab3d') {
      renderStudio3DPanel();
      setTimeout(() => renderStudio3DCanvas(), 20);
    } else if (sec === 'practice') {
      renderPracticeSection();
    } else if (sec === 'blueprints') {
      renderBlueprints();
    }
  }

  /* ==================== LEFT COURSE SIDEBAR ==================== */
  function renderSidebar() {
    const tree = $('sidebar-tree');
    if (!tree) return;

    const groups = [
      { title: '01. Giải tích 1', dot: 'amber', items: CUR.LESSONS.filter((l) => l.courseCode === 'MATH111' && l.published) },
      { title: '02. Toán 3 / ĐSTT', dot: 'green', items: CUR.LESSONS.filter((l) => l.courseCode === 'MATH-LA' && l.published) },
      { title: '03. Mở rộng Tiết 10–13', dot: 'purple', items: CUR.LESSONS.filter((l) => !l.published) }
    ];

    tree.innerHTML = groups
      .map((g) => {
        const doneCnt = g.items.filter((l) => appData.progress[l.id]?.completed).length;
        const rows = g.items
          .map((l) => {
            const prog = appData.progress[l.id];
            const isAct = l.id === runtime.activeLabId;
            const badge = !l.published ? 'GĐ2' : prog?.completed ? '✓' : `${(prog?.currentStep || 0) + 1}/10`;
            return `
              <button class="lesson-nav-btn ${isAct ? 'active' : ''}" ${l.published ? `data-pick-lesson="${l.id}"` : 'disabled'} type="button">
                <span>${escapeHtml(l.shortTitle)}</span>
                <span class="lesson-nav-badge">${badge}</span>
              </button>
            `;
          })
          .join('');
        return `
          <div class="chap-group">
            <div class="chap-head">
              <span class="chap-head-left"><i class="folder-dot ${g.dot}"></i>${g.title}</span>
              <span class="chap-cnt">${doneCnt}/${g.items.length}</span>
            </div>
            ${rows}
          </div>
        `;
      })
      .join('');

    tree.querySelectorAll('[data-pick-lesson]').forEach((btn) =>
      btn.addEventListener('click', () => {
        $('course-sidebar').classList.remove('drawer-open');
        openLesson(btn.dataset.pickLesson);
      })
    );

    const published = CUR.LESSONS.filter((l) => l.published);
    const totalDone = published.filter((l) => appData.progress[l.id]?.completed).length;
    if ($('sidebar-progress-text')) $('sidebar-progress-text').textContent = `${totalDone} / ${published.length} >`;
  }

  /* ==================== OPEN LESSON & RENDER ALL 4 ZONES ==================== */
  function openLesson(labId) {
    runtime.activeLabId = labId;
    runtime.selectedNodeId = null;
    $('node-inspector').hidden = true;

    const lesson = CUR.getLesson(labId);
    const meta = SCENES.LESSON_META[labId];
    $('lesson-crumb').textContent = `${meta.chapter} / ${meta.orderLabel}`;
    $('lesson-title').textContent = lesson.title;
    $('lesson-subtitle').textContent = meta.subtitle;
    $('lesson-meta-pills').innerHTML = `
      <span class="meta-pill pill-amber">◷ ${meta.duration}</span>
      <span class="meta-pill pill-mint">▮ ${meta.level}</span>
      <span class="meta-pill pill-lav">≡ 10 bước</span>
    `;

    // Ensure welcome AI Tutor message exists
    if (!runtime.chatByLab[labId].length) {
      runtime.chatByLab[labId].push({
        sender: 'ai',
        text: `Chào bạn! Tôi là Gia sư AI Socratic cho "${lesson.shortTitle}" (${lesson.tluRef}). Tôi đang đọc trực tiếp trạng thái sân khấu 3D bên trái — hãy hỏi về bất kỳ khối nào hoặc chọn mức gợi ý!`,
        verification: { status: 'GUIDED_CONCEPT', badge: '✓ Đồng bộ Lab-State · Socratic 3 mức', trace: `Synced to ${labId}` }
      });
    }

    renderSidebar();
    renderParamsControls();
    renderCurrentStep(true);
    renderTutorQuickPrompts();
    renderTutorMessages();
  }

  /* ==================== STAGE VIEW MODE & LIVE PARAMETERS DRAWER ==================== */
  function setStageView(view) {
    runtime.stageView = view;
    document.querySelectorAll('[data-stage-view]').forEach((b) => {
      const act = b.dataset.stageView === view;
      b.classList.toggle('active', act);
      b.setAttribute('aria-selected', String(act));
    });
    // Auto-open parameters drawer for Geo 3D / Geo 2D, auto-collapse on Iso 3D for maximum stage room
    runtime.paramsOpen = view !== 'iso';
    $('params-drawer').hidden = !runtime.paramsOpen;
    $('btn-params-toggle').classList.toggle('active', runtime.paramsOpen);
    updateGeo3DSubButtons();
    renderStageVisual();
  }

  function updateGeo3DSubButtons() {
    const camBar = $('geo3d-cam-bar');
    if (!camBar) return;
    camBar.hidden = runtime.stageView !== 'geo3d';
    const subA = $('btn-geo3d-sub-a');
    const subB = $('btn-geo3d-sub-b');
    const id = runtime.activeLabId;
    if (id === 'la-least-squares') {
      subA.hidden = false; subB.hidden = false;
      subA.textContent = '3D Không gian cột C(A)';
      subB.textContent = '3D Mặt sai số SSE';
    } else if (id === 'calc-riemann') {
      subA.hidden = false; subB.hidden = false;
      subA.textContent = '3D Khối Riemann';
      subB.textContent = '3D Khối tròn xoay';
    } else {
      subA.hidden = true; subB.hidden = true;
    }
    subA.classList.toggle('active', runtime.geo3dSub === 'primary');
    subB.classList.toggle('active', runtime.geo3dSub === 'secondary');
  }

  function renderParamsControls() {
    const id = runtime.activeLabId;
    const p = runtime.labParams[id];
    const presetsEl = $('stage-presets');
    const controlsEl = $('lab-controls');
    if (!presetsEl || !controlsEl) return;

    if (id === 'calc-derivative') {
      presetsEl.innerHTML = Object.values(ME.DERIVATIVE_FUNCS)
        .map((fn) => `<button class="preset-btn ${p.funcId === fn.id ? 'active' : ''}" data-deriv-fn="${fn.id}" type="button">${fn.label}</button>`)
        .join('');
      controlsEl.innerHTML = `
        <div class="param-inline"><label for="ctrl-h">Số gia h</label><input id="ctrl-h" type="range" min="-1.2" max="1.2" step="0.01" value="${p.h}" /><output id="out-h">${ME.fmt(p.h, 2)}</output></div>
        <div class="param-inline"><label for="ctrl-x0">Điểm x₀</label><input id="ctrl-x0" type="range" min="-1.5" max="3.5" step="0.1" value="${p.x0}" /><output id="out-x0">${ME.fmt(p.x0, 1)}</output></div>
      `;
    } else if (id === 'calc-riemann') {
      presetsEl.innerHTML = Object.values(ME.RIEMANN_MODES)
        .map((m) => `<button class="preset-btn ${p.modeId === m.id ? 'active' : ''}" data-riem-mode="${m.id}" type="button">${m.label}</button>`)
        .join('');
      controlsEl.innerHTML = `
        <div class="param-inline"><label for="ctrl-n">Số đoạn n</label><input id="ctrl-n" type="range" min="3" max="60" step="1" value="${p.n}" /><output id="out-n">${p.n}</output></div>
        <button class="preset-btn ${p.rule === 'left' ? 'active' : ''}" data-set-rule="left" type="button">Trái Lₙ</button>
        <button class="preset-btn ${p.rule === 'mid' ? 'active' : ''}" data-set-rule="mid" type="button">Trung điểm Mₙ</button>
        <button class="preset-btn ${p.rule === 'right' ? 'active' : ''}" data-set-rule="right" type="button">Phải Rₙ</button>
      `;
    } else if (id === 'la-linear-transform-2d') {
      presetsEl.innerHTML = Object.values(ME.MATRIX_PRESETS)
        .map((pr) => `<button class="preset-btn" data-mat-preset="${pr.id}" type="button">${pr.label}</button>`)
        .join('');
      const [a, b, c, d] = p.matrix;
      controlsEl.innerHTML = `
        <div class="param-inline"><label for="ctrl-t">t</label><input id="ctrl-t" type="range" min="0" max="1" step="0.02" value="${p.t}" /><output id="out-t">${ME.fmt(p.t, 2)}</output></div>
        <div class="param-inline"><label for="mat-a">a</label><input id="mat-a" data-mat-idx="0" type="range" min="-3" max="3" step="0.5" value="${a}" /><output id="out-ma">${ME.fmt(a, 1)}</output></div>
        <div class="param-inline"><label for="mat-b">b</label><input id="mat-b" data-mat-idx="1" type="range" min="-3" max="3" step="0.5" value="${b}" /><output id="out-mb">${ME.fmt(b, 1)}</output></div>
        <div class="param-inline"><label for="mat-c">c</label><input id="mat-c" data-mat-idx="2" type="range" min="-3" max="3" step="0.5" value="${c}" /><output id="out-mc">${ME.fmt(c, 1)}</output></div>
        <div class="param-inline"><label for="mat-d">d</label><input id="mat-d" data-mat-idx="3" type="range" min="-3" max="3" step="0.5" value="${d}" /><output id="out-md">${ME.fmt(d, 1)}</output></div>
        <div class="param-inline"><label for="ctrl-zscale">s_z (3D)</label><input id="ctrl-zscale" type="range" min="-1.5" max="2" step="0.1" value="${p.zScale}" /><output id="out-zscale">${ME.fmt(p.zScale, 1)}</output></div>
      `;
    } else {
      presetsEl.innerHTML = Object.values(ME.LEAST_SQUARES_PRESETS)
        .map((pr) => `<button class="preset-btn ${p.presetId === pr.id ? 'active' : ''}" data-ls-preset="${pr.id}" type="button">${pr.label}</button>`)
        .join('');
      controlsEl.innerHTML = `
        <button class="preset-btn ${p.degree === 1 ? 'active' : ''}" data-ls-deg="1" type="button">Bậc 1 (C + Dt)</button>
        <button class="preset-btn ${p.degree === 2 ? 'active' : ''}" data-ls-deg="2" type="button">Bậc 2 (Parabol)</button>
        <button class="preset-btn ${p.manualEnabled ? 'active' : ''}" id="toggle-ls-manual" type="button" ${p.degree === 2 ? 'disabled' : ''}>${p.manualEnabled ? '✓ Đang bật Đường thử' : '+ Đường thử thủ công'}</button>
        ${
          p.manualEnabled && p.degree === 1
            ? `
            <div class="param-inline"><label for="ctrl-ls-c">C_thử</label><input id="ctrl-ls-c" type="range" min="-4" max="8" step="0.2" value="${p.testC}" /><output id="out-lsc">${ME.fmt(p.testC, 1)}</output></div>
            <div class="param-inline"><label for="ctrl-ls-d">D_thử</label><input id="ctrl-ls-d" type="range" min="0" max="6" step="0.1" value="${p.testD}" /><output id="out-lsd">${ME.fmt(p.testD, 1)}</output></div>
            `
            : ''
        }
      `;
    }

    bindParamsEvents();
    updateGeo3DSubButtons();
  }

  function bindParamsEvents() {
    const id = runtime.activeLabId;
    const p = runtime.labParams[id];
    const refresh = () => { renderStageVisual(); updateJsonInspector(); };

    if (id === 'calc-derivative') {
      document.querySelectorAll('[data-deriv-fn]').forEach((b) =>
        b.addEventListener('click', () => {
          p.funcId = b.dataset.derivFn;
          p.x0 = ME.DERIVATIVE_FUNCS[p.funcId].defaultX0;
          renderParamsControls();
          refresh();
        })
      );
      $('ctrl-h')?.addEventListener('input', (e) => {
        let v = Number(e.target.value);
        if (Math.abs(v) < 0.01) v = v < 0 ? -0.01 : 0.01;
        p.h = v;
        if ($('out-h')) $('out-h').textContent = ME.fmt(v, 2);
        refresh();
      });
      $('ctrl-x0')?.addEventListener('input', (e) => {
        p.x0 = Number(e.target.value);
        if ($('out-x0')) $('out-x0').textContent = ME.fmt(p.x0, 1);
        refresh();
      });
    } else if (id === 'calc-riemann') {
      document.querySelectorAll('[data-riem-mode]').forEach((b) =>
        b.addEventListener('click', () => { p.modeId = b.dataset.riemMode; renderParamsControls(); refresh(); })
      );
      $('ctrl-n')?.addEventListener('input', (e) => {
        p.n = Number(e.target.value);
        if ($('out-n')) $('out-n').textContent = String(p.n);
        refresh();
      });
      document.querySelectorAll('[data-set-rule]').forEach((b) =>
        b.addEventListener('click', () => { p.rule = b.dataset.setRule; renderParamsControls(); refresh(); })
      );
    } else if (id === 'la-linear-transform-2d') {
      document.querySelectorAll('[data-mat-preset]').forEach((b) =>
        b.addEventListener('click', () => {
          const pr = ME.MATRIX_PRESETS[b.dataset.matPreset];
          if (pr) { p.matrix = [...pr.matrix]; p.t = 1; renderParamsControls(); refresh(); }
        })
      );
      $('ctrl-t')?.addEventListener('input', (e) => {
        p.t = Number(e.target.value);
        if ($('out-t')) $('out-t').textContent = ME.fmt(p.t, 2);
        refresh();
      });
      document.querySelectorAll('[data-mat-idx]').forEach((inp) =>
        inp.addEventListener('input', (e) => {
          const idx = Number(inp.dataset.matIdx);
          p.matrix[idx] = Number(e.target.value);
          p.t = 1;
          const oids = ['out-ma', 'out-mb', 'out-mc', 'out-md'];
          if ($(oids[idx])) $(oids[idx]).textContent = ME.fmt(p.matrix[idx], 1);
          refresh();
        })
      );
      $('ctrl-zscale')?.addEventListener('input', (e) => {
        p.zScale = Number(e.target.value);
        if ($('out-zscale')) $('out-zscale').textContent = ME.fmt(p.zScale, 1);
        refresh();
      });
    } else {
      document.querySelectorAll('[data-ls-preset]').forEach((b) =>
        b.addEventListener('click', () => {
          const pr = ME.LEAST_SQUARES_PRESETS[b.dataset.lsPreset];
          if (pr) {
            p.presetId = pr.id;
            p.points = clonePts(pr.points);
            p.degree = pr.degree;
            p.manualEnabled = false;
            renderParamsControls();
            refresh();
          }
        })
      );
      document.querySelectorAll('[data-ls-deg]').forEach((b) =>
        b.addEventListener('click', () => {
          p.degree = Number(b.dataset.lsDeg);
          if (p.degree === 2) p.manualEnabled = false;
          renderParamsControls();
          refresh();
        })
      );
      $('toggle-ls-manual')?.addEventListener('click', () => {
        p.manualEnabled = !p.manualEnabled;
        renderParamsControls();
        refresh();
      });
      $('ctrl-ls-c')?.addEventListener('input', (e) => {
        p.testC = Number(e.target.value);
        if ($('out-lsc')) $('out-lsc').textContent = ME.fmt(p.testC, 1);
        refresh();
      });
      $('ctrl-ls-d')?.addEventListener('input', (e) => {
        p.testD = Number(e.target.value);
        if ($('out-lsd')) $('out-lsd').textContent = ME.fmt(p.testD, 1);
        refresh();
      });
    }
  }

  /* ==================== RENDER STAGE VISUAL (ISO 3D | GEO 3D | GEO 2D) ==================== */
  function renderStageVisual(snapCamera = false) {
    const id = runtime.activeLabId;
    const prog = appData.progress[id];
    const st = getComputedState(id);
    const scene = SCENES.buildLessonScene(id, prog.currentStep, st);
    runtime.currScene = scene;

    // 1. Update Top Floating KPI Strip
    $('stage-kpi-strip').innerHTML = scene.kpis
      .map(
        (k) => `
          <div class="kpi-chip ${k.tone ? `tone-${k.tone}` : ''} ${k.flash ? `flash-${k.tone === 'err' ? 'err' : 'ok'}` : ''}">
            <span>${escapeHtml(k.label)}</span>
            <strong>${escapeHtml(k.value)}</strong>
          </div>
        `
      )
      .join('');

    if ($('lab-formula-expr')) $('lab-formula-expr').textContent = st.formulaExpr;

    // 2. Toggle Active Visual Layer
    const isoWrap = $('stage-iso-wrap');
    const g3Wrap = $('stage-geo3d-wrap');
    const g2Wrap = $('stage-geo2d-wrap');

    isoWrap.hidden = runtime.stageView !== 'iso';
    g3Wrap.hidden = runtime.stageView !== 'geo3d';
    g2Wrap.hidden = runtime.stageView !== 'geo2d';

    if (runtime.stageView === 'iso') {
      runtime.targetViewBox = scene.viewBox.slice();
      if (snapCamera) runtime.currViewBox = scene.viewBox.slice();

      const res = ISO.renderSceneSVG(scene, {
        uid: 'dts-main',
        viewBox: runtime.currViewBox,
        selectedId: runtime.selectedNodeId
      });
      isoWrap.innerHTML = res.svg;
      runtime.activeTracks = res.packetTracks;
      ISO.stepPackets(runtime.activeTracks, runtime.phase);

      // Bind clickable 3D isometric nodes -> highlight green halo & open Node Inspector!
      isoWrap.querySelectorAll('[data-node-id]').forEach((el) =>
        el.addEventListener('click', () => {
          const nid = el.dataset.nodeId;
          runtime.selectedNodeId = runtime.selectedNodeId === nid ? null : nid;
          renderNodeInspector();
          renderStageVisual(true);
        })
      );

      $('stage-legend').innerHTML = (scene.legend || [])
        .map((lg) => `<span class="leg-item"><i class="leg-dot ${lg.kind}"></i>${escapeHtml(lg.label)}</span>`)
        .join('');
      $('stage-click-hint').textContent = 'Nhấp vào bất kỳ khối 3D nào để xem công thức';
    } else if (runtime.stageView === 'geo3d') {
      runtime.activeTracks = [];
      const canvas = $('lab-canvas-3d');
      const cw = Math.max(300, Math.min(740, (g3Wrap.clientWidth || 680) - 8));
      const ch = Math.round((cw * 405) / 740);
      const cam = runtime.labCams[id];

      if (id === 'calc-derivative') {
        REN3D.renderDerivative3D(canvas, st, cam, { width: cw, height: ch });
      } else if (id === 'calc-riemann') {
        const sub = runtime.geo3dSub === 'secondary' ? 'revolution' : 'prisms';
        REN3D.renderRiemann3D(canvas, st, cam, { subMode: sub, width: cw, height: ch });
      } else if (id === 'la-linear-transform-2d') {
        const p = runtime.labParams[id];
        const st3 = ME.computeMatrix3DState(p.matrix, p.zScale, p.t, [p.probeVec[0], p.probeVec[1], p.probeZ]);
        REN3D.renderMatrix3D(canvas, st3, cam, { width: cw, height: ch });
      } else {
        const sub = runtime.geo3dSub === 'secondary' ? 'surface' : 'projection';
        REN3D.renderLeastSquares3D(canvas, st, cam, { subMode: sub, width: cw, height: ch });
      }

      $('stage-legend').innerHTML = `<span class="leg-item"><i class="leg-dot ok"></i>Đồ thị Hình học 3D chuẩn Gram-Schmidt / Euclid</span>`;
      $('stage-click-hint').textContent = 'Kéo chuột xoay 360° · Cuộn thu/phóng · Nháy đúp đặt lại camera';
    } else {
      runtime.activeTracks = [];
      if (id === 'calc-derivative') {
        g2Wrap.innerHTML = REN2D.renderDerivativeSVG(st, { uid: 'g2d-1' });
      } else if (id === 'calc-riemann') {
        g2Wrap.innerHTML = REN2D.renderRiemannSVG(st, { uid: 'g2d-2' });
      } else if (id === 'la-linear-transform-2d') {
        g2Wrap.innerHTML = REN2D.renderMatrixSVG(st, { uid: 'g2d-3' });
        REN2D.bindMatrixPointerDrag(g2Wrap, (vec) => {
          runtime.labParams['la-linear-transform-2d'].probeVec = vec;
          renderStageVisual(true);
        });
      } else {
        g2Wrap.innerHTML = REN2D.renderLeastSquaresSVG(st, { uid: 'g2d-4' });
        REN2D.bindLeastSquaresPointDrag(g2Wrap, st, (ptIdx, newY) => {
          runtime.labParams['la-least-squares'].points[ptIdx][1] = newY;
          renderStageVisual(true);
        });
      }
      $('stage-legend').innerHTML = `<span class="leg-item"><i class="leg-dot req"></i>Đồ thị 2D tương tác trực tiếp</span>`;
      $('stage-click-hint').textContent = id === 'la-least-squares' ? 'Kéo chấm tròn tím lên/xuống để đổi tọa độ yᵢ' : 'Kéo trực tiếp đối tượng trên đồ thị 2D';
    }

    updateJsonInspector();
  }

  function renderNodeInspector() {
    const box = $('node-inspector');
    if (!runtime.selectedNodeId || !runtime.currScene) {
      box.hidden = true;
      return;
    }
    const node = runtime.currScene.nodes.find((n) => n.id === runtime.selectedNodeId);
    if (!node || !node.info) {
      box.hidden = true;
      return;
    }
    $('ni-title').textContent = node.info.title;
    $('ni-role').textContent = node.info.role;
    $('ni-formula').textContent = node.info.formula;
    $('ni-desc').textContent = node.info.desc;
    box.hidden = false;
    switchRailTab('story');
  }

  /* ==================== RENDER STEP TIMELINE & RIGHT NARRATIVE CARD ==================== */
  function renderCurrentStep(snapCam = false) {
    const id = runtime.activeLabId;
    const lesson = CUR.getLesson(id);
    const prog = appData.progress[id];
    const idx = prog.currentStep;
    const step = lesson.steps[idx];
    const st = getComputedState(id);
    const scene = SCENES.buildLessonScene(id, idx, st);
    const meta = SCENES.LESSON_META[id];

    // 1. Bottom Timeline Rail (1..10)
    $('timeline-step-text').textContent = `Bước ${idx + 1} / ${lesson.steps.length}`;
    $('timeline-rail').innerHTML = lesson.steps
      .map((s, i) => {
        const isAct = i === idx;
        const isDone = i < idx || prog.completed;
        return `
          <button class="tl-node ${isAct ? 'active' : ''} ${isDone && !isAct ? 'done' : ''}" data-step-idx="${i}" type="button">
            <span class="tl-num">${i + 1}</span>
            <span class="tl-lbl">${escapeHtml(s.short)}</span>
          </button>
        `;
      })
      .join('');

    $('timeline-rail').querySelectorAll('[data-step-idx]').forEach((btn) =>
      btn.addEventListener('click', () => goToStep(Number(btn.dataset.stepIdx)))
    );

    // 2. Right Story Card
    $('story-step-num').textContent = `BƯỚC ${idx + 1} / ${lesson.steps.length}`;
    const tagPill = $('story-tag-pill');
    tagPill.textContent = scene.story.tag;
    tagPill.className = `tag-pill tone-${scene.story.tagTone || 'info'}`;

    $('story-title').textContent = step.title;
    $('story-body').textContent = step.body;

    // Semantic Callout (WATCH OUT / KEY IDEA / GOOD TO KNOW)
    const co = $('story-callout');
    const kind = scene.story.calloutKind;
    co.className = `callout-card ${kind === 'WATCH OUT' ? 'kind-watch' : kind === 'GOOD TO KNOW' ? 'kind-good' : 'kind-key'}`;
    $('story-callout-ico').textContent = kind === 'WATCH OUT' ? '!' : kind === 'GOOD TO KNOW' ? '✓' : '★';
    $('story-callout-label').textContent = scene.story.calloutTitle;
    $('story-callout-text').textContent = step.warning || step.insight;

    // WHAT CHANGED Diff List
    $('story-changed-list').innerHTML = (scene.story.changes || [])
      .map((ch) => {
        const cls = ch.sign === '+' ? 'plus' : ch.sign === '-' ? 'minus' : 'tilde';
        return `<li><span class="diff-sign ${cls}">${ch.sign}</span><span>${escapeHtml(ch.text)}</span></li>`;
      })
      .join('');

    // Interactive Task Box (Prediction Gate / Exercise / Quiz / Summary)
    renderStoryTaskBox(step, idx, prog);

    // Footer Buttons
    $('btn-prev-step').disabled = idx === 0;
    const isLast = idx === lesson.steps.length - 1;
    const nextStep = lesson.steps[idx + 1];
    $('btn-next-step').textContent = isLast
      ? prog.completed ? 'Đã hoàn thành ✓' : 'Hoàn thành bài ✓'
      : `Tiếp: ${nextStep.short} →`;

    // Bottom YOU'LL LEARN auto-ticking checklist
    $('youll-learn-list').innerHTML = meta.objectives
      .map((obj) => {
        const checked = idx >= obj.step || prog.completed;
        return `<li class="${checked ? 'done' : ''}"><span class="chk-box">${checked ? '✓' : ''}</span><span>${escapeHtml(obj.text)}</span></li>`;
      })
      .join('');

    renderStageVisual(snapCam);
    renderSidebar();
  }

  function renderStoryTaskBox(step, idx, prog) {
    const box = $('story-task-box');
    if (!step.task) {
      box.hidden = true;
      box.innerHTML = '';
      return;
    }
    box.hidden = false;
    const t = step.task;

    if (t.kind === 'explore_poll' || t.kind === 'prediction_gate' || t.kind === 'quiz') {
      const solved = Boolean(prog.gateSolved[idx]);
      const okMsg = t.feedbackOk || t.explain || 'Chính xác!';
      const errMsg = t.feedbackErr || 'Chưa khớp bản chất — quan sát kỹ mô hình 3D bên trái rồi chọn lại nhé!';
      box.innerHTML = `
        <p class="task-prompt">${escapeHtml(t.prompt)}</p>
        <div class="choice-stack">
          ${t.options
            .map(
              (o) =>
                `<button class="choice-btn ${solved && o.id === t.correct ? 'ok' : ''}" data-choice="${o.id}" type="button">${escapeHtml(o.label || o.text || '')}</button>`
            )
            .join('')}
        </div>
        <div class="task-fb ${solved ? 'ok' : 'info'}" id="story-task-fb">${solved ? escapeHtml(okMsg) : 'Chọn câu trả lời để kiểm chứng trực tiếp.'}</div>
      `;
      box.querySelectorAll('[data-choice]').forEach((btn) =>
        btn.addEventListener('click', () => {
          const pick = btn.dataset.choice;
          const fb = $('story-task-fb');
          if (pick === t.correct) {
            prog.gateSolved[idx] = true;
            savePersisted();
            box.querySelectorAll('[data-choice]').forEach((b) => b.classList.remove('err'));
            btn.classList.add('ok');
            fb.className = 'task-fb ok';
            fb.textContent = `✓ ${okMsg}`;
            showToast('Dự đoán chính xác!');
          } else {
            btn.classList.add('err');
            const miscCode = t.misconceptionOn?.[pick] || t.wrongMisconception;
            if (miscCode) recordMisconception(miscCode);
            fb.className = 'task-fb err';
            fb.textContent = errMsg;
          }
        })
      );
    } else if (t.kind === 'exercise') {
      box.innerHTML = `
        <p class="task-prompt">${escapeHtml(t.prompt)}</p>
        <div class="exercise-row">
          <input id="story-ex-input" type="text" placeholder="${escapeHtml(t.placeholder || 'Nhập đáp án...')}" />
          <button class="pop-btn pop-btn-green" id="story-ex-check" type="button">Kiểm chứng</button>
        </div>
        <div class="task-fb ${prog.exerciseSolved ? 'ok' : 'info'}" id="story-task-fb">
          ${prog.exerciseSolved ? '✓ Đã kiểm chứng chính xác bằng bộ giải xác định!' : 'Hệ thống tự động phát hiện các lỗi tư duy kinh điển (0/0, nhầm diện tích = 5, quên cột 1...).'}
        </div>
      `;
      const checkFn = () => {
        const res = ME.verifyExerciseAnswer(t.problemId, $('story-ex-input').value);
        const fb = $('story-task-fb');
        if (res.isCorrect) {
          prog.exerciseSolved = true;
          logEvent('EXERCISE_PASS', runtime.activeLabId, `${t.problemId}: ${res.sympyTrace}`);
          fb.className = 'task-fb ok';
          fb.innerHTML = `${escapeHtml(res.feedback)}<div class="chat-trace">${escapeHtml(res.sympyTrace)}</div>`;
          showToast('Kiểm chứng SymPy thành công!');
        } else {
          if (res.misconceptionCode) recordMisconception(res.misconceptionCode);
          fb.className = 'task-fb err';
          fb.innerHTML = `${escapeHtml(res.feedback)}<div class="chat-trace">${escapeHtml(res.sympyTrace)}</div>`;
        }
      };
      $('story-ex-check').addEventListener('click', checkFn);
      $('story-ex-input').addEventListener('keydown', (e) => { if (e.key === 'Enter') checkFn(); });
    } else if (t.kind === 'summary') {
      prog.completed = true;
      savePersisted();
      box.innerHTML = `
        <p class="task-prompt">3 ý cốt lõi đã mở khóa:</p>
        <ul class="changed-list" style="margin-bottom:9px;">
          ${t.takeaways.map((x) => `<li><span class="diff-sign plus">✓</span><span>${escapeHtml(x)}</span></li>`).join('')}
        </ul>
        <button class="pop-btn pop-btn-green" id="summary-next-btn" type="button">${escapeHtml(t.nextLessonLabel)}</button>
      `;
      $('summary-next-btn').addEventListener('click', () => {
        if (t.nextLessonId) openLesson(t.nextLessonId);
        else switchSection('blueprints');
      });
    }
  }

  function applyStepPreset(labId, presetAction) {
    if (!presetAction) return;
    const copy = JSON.parse(JSON.stringify(presetAction));
    if (copy.viewMode) {
      if (copy.viewMode === '3d-projection') { runtime.stageView = 'geo3d'; runtime.geo3dSub = 'primary'; }
      else if (copy.viewMode === '3d-surface') { runtime.stageView = 'geo3d'; runtime.geo3dSub = 'secondary'; }
      else if (copy.viewMode === '2d') { runtime.stageView = 'geo2d'; }
      delete copy.viewMode;
    }
    const p = runtime.labParams[labId];
    if (labId === 'la-least-squares' && copy.presetId) {
      const pr = ME.LEAST_SQUARES_PRESETS[copy.presetId];
      if (pr) p.points = clonePts(pr.points);
    }
    Object.assign(p, copy);
  }

  function goToStep(targetIdx) {
    const lesson = CUR.getLesson(runtime.activeLabId);
    const prog = appData.progress[runtime.activeLabId];
    prog.currentStep = Math.max(0, Math.min(lesson.steps.length - 1, targetIdx));
    runtime.selectedNodeId = null;
    $('node-inspector').hidden = true;
    const step = lesson.steps[prog.currentStep];
    if (step.presetAction) {
      applyStepPreset(runtime.activeLabId, step.presetAction);
      renderParamsControls();
    }
    savePersisted();
    renderCurrentStep(false);
  }

  /* ==================== AI TUTOR SOCRATIC ==================== */
  function switchRailTab(tab) {
    runtime.railTab = tab;
    document.querySelectorAll('[data-rail-tab]').forEach((b) => {
      const act = b.dataset.railTab === tab;
      b.classList.toggle('active', act);
      b.setAttribute('aria-selected', String(act));
    });
    $('rail-pane-story').hidden = tab !== 'story';
    $('rail-pane-tutor').hidden = tab !== 'tutor';
  }

  function updateJsonInspector() {
    if ($('state-json-pre')) {
      $('state-json-pre').textContent = JSON.stringify(buildLabStateContract(), null, 2);
    }
  }

  function renderTutorQuickPrompts() {
    const prompts = TUT.QUICK_PROMPTS[runtime.activeLabId] || [];
    const wrap = $('tutor-quick-prompts');
    wrap.innerHTML = prompts.map((p) => `<button class="prompt-chip" type="button">${escapeHtml(p)}</button>`).join('');
    wrap.querySelectorAll('.prompt-chip').forEach((btn) => btn.addEventListener('click', () => sendTutorMessage(btn.textContent)));
  }

  function renderTutorMessages() {
    const feed = $('tutor-messages');
    const msgs = runtime.chatByLab[runtime.activeLabId] || [];
    feed.innerHTML = msgs
      .map((m, idx) => {
        if (m.sender === 'user') return `<div class="chat-msg user">${escapeHtml(m.text)}</div>`;
        const warn = m.verification.status === 'UNVERIFIED_EXTERNAL';
        return `
          <div class="chat-msg ai">
            <span class="verify-pill ${warn ? 'warn' : ''}">${escapeHtml(m.verification.badge)}</span>
            <div>${escapeHtml(m.text)}</div>
            <div class="chat-trace">${escapeHtml(m.verification.trace)}</div>
            ${m.suggestedAction ? `<button class="chat-act-btn" data-tutor-act="${idx}" type="button">⚡ ${escapeHtml(m.suggestedAction.label)}</button>` : ''}
          </div>
        `;
      })
      .join('');

    feed.querySelectorAll('[data-tutor-act]').forEach((btn) =>
      btn.addEventListener('click', () => {
        const msg = msgs[Number(btn.dataset.tutorAct)];
        if (msg?.suggestedAction?.params) {
          applyStepPreset(runtime.activeLabId, msg.suggestedAction.params);
          setStageView(runtime.stageView);
          renderParamsControls();
          renderStageVisual(true);
          showToast('Đã áp dụng trực tiếp gợi ý của AI lên sân khấu 3D!');
        }
      })
    );
    feed.scrollTop = feed.scrollHeight;
  }

  function sendTutorMessage(raw) {
    const text = String(raw || '').trim();
    if (!text) return;
    if (appData.role === 'guest' && appData.guestTutorCount >= 10) {
      showToast('Chế độ Khách giới hạn 10 lượt AI. Chuyển sang "SV TLU" ở góc trên để tiếp tục.');
      return;
    }
    if (appData.role === 'guest') {
      appData.guestTutorCount += 1;
      applyRoleUI();
    }
    const id = runtime.activeLabId;
    const prog = appData.progress[id];
    runtime.chatByLab[id].push({ sender: 'user', text });
    const reply = TUT.generateTutorReply(text, buildLabStateContract(), runtime.hintTier, Boolean(prog.exerciseSolved));
    runtime.chatByLab[id].push({ sender: 'ai', text: reply.replyText, verification: reply.verification, suggestedAction: reply.suggestedAction });
    if (reply.detectedMisconception) recordMisconception(reply.detectedMisconception);
    logEvent('AI_TUTOR', id, `[${reply.verification.status}] Mức ${runtime.hintTier}: "${text.slice(0, 42)}"`);
    renderTutorMessages();
  }

  /* ==================== SECTION 2: PRACTICE ==================== */
  function renderPracticeSection() {
    const exercises = [
      { id: 'ex-ls-1', labId: 'la-least-squares', badge: 'BÀI 9.4 TLU · TOÁN 3', title: 'Tìm hệ số góc D của đường tối thiểu (4 điểm)', prompt: 'Cho (0,0), (1,8), (3,8), (4,20). Giải AᵀAx̂ = Aᵀb tìm hệ số góc D (thử nhập 4.31 để kiểm tra bẫy M-LA-08):', placeholder: 'Ví dụ: 4 hoặc 4.31' },
      { id: 'ex-matrix-1', labId: 'la-linear-transform-2d', badge: 'BÀI 7.10 TLU · TOÁN 3', title: 'Định thức ma trận B = [[3, 1], [0, 2]]', prompt: 'Tính det(B) (thử nhập 5 để kiểm tra bẫy nhầm vết tr(B) M-LA-02):', placeholder: 'Ví dụ: 6 hoặc 5' },
      { id: 'ex-riemann-1', labId: 'calc-riemann', badge: 'GIẢI TÍCH 1 · MATH111', title: 'Tích phân xác định có dấu ∫₀³ (2x − 2) dx', prompt: 'Tính giá trị tích phân (thử nhập 5 để kiểm tra bẫy M-CALC-06 diện tích hình học):', placeholder: 'Ví dụ: 3 hoặc 5' },
      { id: 'ex-deriv-1', labId: 'calc-derivative', badge: 'GIẢI TÍCH 1 · MATH111', title: 'Đạo hàm f(x) = x² tại x₀ = 2 từ định nghĩa', prompt: 'Tính lim_{h→0} [(2+h)² − 4]/h (thử nhập 0/0 để kiểm tra bẫy M-CALC-01):', placeholder: 'Ví dụ: 4 hoặc 0/0' }
    ];

    $('practice-grid').innerHTML = exercises
      .map(
        (ex) => `
          <article class="card">
            <div class="story-meta"><span class="mono-muted">${ex.badge}</span><button class="cam-mini-btn" data-jump-lab="${ex.labId}" type="button">Mở Lab 3D ↗</button></div>
            <h3>${ex.title}</h3>
            <p class="small-note" style="margin-bottom:9px;">${ex.prompt}</p>
            <div class="exercise-row">
              <input id="pr-inp-${ex.id}" type="text" placeholder="${ex.placeholder}" />
              <button class="pop-btn pop-btn-green" data-pr-check="${ex.id}" type="button">Kiểm chứng</button>
            </div>
            <div class="task-fb info" id="pr-fb-${ex.id}">Nhập đáp án và bấm Kiểm chứng.</div>
          </article>
        `
      )
      .join('');

    $('practice-grid').querySelectorAll('[data-jump-lab]').forEach((b) =>
      b.addEventListener('click', () => switchSection('learn', b.dataset.jumpLab))
    );
    $('practice-grid').querySelectorAll('[data-pr-check]').forEach((b) =>
      b.addEventListener('click', () => {
        const pid = b.dataset.prCheck;
        const val = $(`pr-inp-${pid}`).value;
        const res = ME.verifyExerciseAnswer(pid, val);
        const fb = $(`pr-fb-${pid}`);
        if (res.isCorrect) {
          fb.className = 'task-fb ok';
          fb.innerHTML = `✓ ${escapeHtml(res.feedback)}<div class="chat-trace">${escapeHtml(res.sympyTrace)}</div>`;
          showToast('Chính xác!');
        } else {
          if (res.misconceptionCode) recordMisconception(res.misconceptionCode);
          fb.className = 'task-fb err';
          fb.innerHTML = `${escapeHtml(res.feedback)}<div class="chat-trace">${escapeHtml(res.sympyTrace)}</div>`;
          renderPracticeMiscCatalog();
        }
      })
    );
    renderPracticeMiscCatalog();
  }

  function renderPracticeMiscCatalog() {
    $('practice-misc-catalog').innerHTML = Object.entries(CUR.MISCONCEPTIONS)
      .map(([code, m]) => {
        const hit = appData.misconceptions.includes(code);
        return `
          <div class="misc-pill-card ${hit ? 'triggered' : ''}">
            <strong>${code} ${hit ? '· ĐÃ BẮT LỖI' : ''}</strong>
            <div>${escapeHtml(m.title)}</div>
          </div>
        `;
      })
      .join('');
  }

  /* ==================== SECTION 3: INTERACTIVE TLU BLUEPRINTS ==================== */
  function renderBlueprints() {
    const stages = SCENES.BLUEPRINT_STAGES;
    const stg = stages[runtime.bpStageIdx] || stages[0];
    runtime.currBpStage = stg;

    $('bp-title').textContent = stg.title;
    $('bp-subtitle').textContent = stg.subtitle;
    $('bp-stage-counter').textContent = `Giai đoạn ${stg.stage} / ${stages.length}`;
    $('bp-prev-btn').disabled = runtime.bpStageIdx === 0;
    $('bp-next-btn').disabled = runtime.bpStageIdx === stages.length - 1;

    $('bp-kpi-strip').innerHTML = stg.kpis
      .map((k) => `<div class="kpi-chip ${k.tone ? `tone-${k.tone}` : ''}"><span>${escapeHtml(k.label)}</span><strong>${escapeHtml(k.value)}</strong></div>`)
      .join('');

    const res = ISO.renderSceneSVG(stg, {
      uid: 'dts-bp',
      viewBox: stg.viewBox,
      selectedId: runtime.bpSelectedNodeId
    });
    $('bp-iso-wrap').innerHTML = res.svg;
    runtime.bpTracks = res.packetTracks;
    ISO.stepPackets(runtime.bpTracks, runtime.phase);

    $('bp-iso-wrap').querySelectorAll('[data-node-id]').forEach((el) =>
      el.addEventListener('click', () => {
        const nid = el.dataset.nodeId;
        runtime.bpSelectedNodeId = nid;
        const node = stg.nodes.find((n) => n.id === nid);
        if (node?.info) {
          $('bp-insp-title').textContent = node.info.title;
          $('bp-insp-role').textContent = node.info.role;
          $('bp-insp-formula').textContent = node.info.formula;
          $('bp-insp-desc').textContent = node.info.desc;
          const btn = $('bp-open-lesson-btn');
          if (node.info.lessonId) {
            btn.hidden = false;
            btn.onclick = () => switchSection('learn', node.info.lessonId);
          } else {
            btn.hidden = true;
          }
        }
        renderBlueprints();
      })
    );

    $('bp-stage-rail').innerHTML = stages
      .map(
        (s, i) => `
          <button class="tl-node ${i === runtime.bpStageIdx ? 'active' : i < runtime.bpStageIdx ? 'done' : ''}" data-bp-idx="${i}" type="button">
            <span class="tl-num">${s.stage}</span>
            <span class="tl-lbl">${escapeHtml(s.short)}</span>
          </button>
        `
      )
      .join('');

    $('bp-stage-rail').querySelectorAll('[data-bp-idx]').forEach((b) =>
      b.addEventListener('click', () => {
        runtime.bpStageIdx = Number(b.dataset.bpIdx);
        runtime.bpSelectedNodeId = null;
        renderBlueprints();
      })
    );
  }

  /* ==================== SECTION 5: PHÒNG LAB 3D (GEOGEBRA × DESMOS × CALCPLOT3D) ==================== */
  function s3dSliderHtml(id, label, min, max, step, val) {
    return `
      <div class="s3d-slider-item">
        <div class="s3d-slider-top">
          <label for="${id}">${label}</label>
          <input class="s3d-num-inline" id="num-${id}" type="number" step="any" value="${ME.round(val, 3)}" aria-label="Nhập giá trị ${label}" />
        </div>
        <input id="${id}" type="range" min="${min}" max="${max}" step="${step}" value="${Math.max(min, Math.min(max, val))}" />
      </div>
    `;
  }

  function s3dCoordCardHtml(prefix, title, dotColor, vec, removableId = null) {
    return `
      <div class="s3d-vec-card">
        <div class="s3d-vec-head">
          <span class="s3d-vec-title"><i class="s3d-vec-dot" style="background:${dotColor}"></i>${escapeHtml(title)}</span>
          ${removableId !== null ? `<button class="icon-btn-xs" data-del-vec="${removableId}" type="button" aria-label="Xóa vector">×</button>` : ''}
        </div>
        <div class="s3d-coord-grid">
          <label class="s3d-coord-cell"><span>x</span><input id="${prefix}-x" data-vec-key="${prefix}" data-vec-axis="0" type="number" step="any" value="${vec[0]}" /></label>
          <label class="s3d-coord-cell"><span>y</span><input id="${prefix}-y" data-vec-key="${prefix}" data-vec-axis="1" type="number" step="any" value="${vec[1]}" /></label>
          <label class="s3d-coord-cell"><span>z</span><input id="${prefix}-z" data-vec-key="${prefix}" data-vec-axis="2" type="number" step="any" value="${vec[2]}" /></label>
        </div>
      </div>
    `;
  }

  function renderStudio3DPanel() {
    const s = runtime.s3d;
    document.querySelectorAll('[data-s3d-mode]').forEach((b) => {
      const act = b.dataset.s3dMode === s.mode;
      b.classList.toggle('active', act);
      b.setAttribute('aria-selected', String(act));
    });

    const titles = {
      surface: 'Đồ thị Mặt cong 3D z = f(x, y), Đạo hàm riêng & Tích phân kép',
      geometry: 'Hình học không gian 3D: Khối cầu, Trụ, Nón, Chóp & Mặt cắt',
      parametric: 'Mặt cong tham số 3D (Torus, Helicoid, Möbius) & Đường xoắn Frenet',
      vectors: 'Tích có hướng 3D (u × v) & Trường Vector (Div · Curl)'
    };
    $('s3d-title').textContent = titles[s.mode] || titles.surface;
    $('s3d-expr-wrap').hidden = s.mode !== 'surface';

    const presetsEl = $('s3d-presets');
    const ctrlEl = $('s3d-controls');

    if (s.mode === 'surface') {
      const activePr = S3D.SURFACE_PRESETS.find((p) => p.id === s.presetId) || S3D.SURFACE_PRESETS[0];
      $('s3d-note').textContent = activePr.note;
      $('s3d-expr-input').value = s.expr;
      presetsEl.innerHTML = S3D.SURFACE_PRESETS
        .map((p) => `<button class="preset-btn ${p.id === s.presetId ? 'active' : ''}" data-s3d-pre="${p.id}" type="button">${p.label}</button>`)
        .join('');
      ctrlEl.innerHTML =
        s3dSliderHtml('s3d-a', 'Tham số a', -2.5, 2.5, 0.1, s.a) +
        s3dSliderHtml('s3d-b', 'Tham số b', -2.5, 2.5, 0.1, s.b) +
        s3dSliderHtml('s3d-c', 'Dịch chuyển c', -2, 2, 0.1, s.c) +
        `<label class="s3d-check-row"><input id="s3d-chk-tan" type="checkbox" ${s.showTangent ? 'checked' : ''} /><span>Hiện Tiếp diện, ∂z/∂x, ∂z/∂y &amp; ∇f</span></label>` +
        (s.showTangent
          ? s3dSliderHtml('s3d-x0', 'Tọa độ điểm x₀', -2, 2, 0.1, s.x0) +
            s3dSliderHtml('s3d-y0', 'Tọa độ điểm y₀', -2, 2, 0.1, s.y0)
          : '') +
        `<label class="s3d-check-row"><input id="s3d-chk-dbl" type="checkbox" ${s.showDoubleInt ? 'checked' : ''} /><span>Bật Khối Tích phân kép ∬ f(x,y) dA</span></label>` +
        (s.showDoubleInt ? s3dSliderHtml('s3d-rn', 'Lưới chia N × N', 3, 10, 1, s.riemannN) : '') +
        `<label class="s3d-check-row"><input id="s3d-chk-wire" type="checkbox" ${s.showWire ? 'checked' : ''} /><span>Hiện lưới khung mặt cong (Wireframe)</span></label>` +
        s3dSliderHtml('s3d-op', 'Độ mờ mặt cong', 0.2, 0.95, 0.05, s.opacity);
    } else if (s.mode === 'geometry') {
      const activePr = S3D.GEOMETRY_PRESETS.find((p) => p.id === s.shape) || S3D.GEOMETRY_PRESETS[0];
      $('s3d-note').textContent = activePr.note;
      presetsEl.innerHTML = S3D.GEOMETRY_PRESETS
        .map((p) => `<button class="preset-btn ${p.id === s.shape ? 'active' : ''}" data-s3d-geo="${p.id}" type="button">${p.label}</button>`)
        .join('');
      ctrlEl.innerHTML =
        s3dSliderHtml('s3d-rad', s.shape === 'planes' ? 'Độ nghiêng mặt (P₁)' : 'Bán kính / Bán cạnh R', 0.6, 2.4, 0.1, s.radius) +
        (s.shape !== 'sphere' && s.shape !== 'planes' ? s3dSliderHtml('s3d-h', 'Chiều cao H', 1.0, 3.2, 0.1, s.height) : '') +
        `<label class="s3d-check-row"><input id="s3d-chk-slice" type="checkbox" ${s.showSlice ? 'checked' : ''} /><span>Bật Mặt phẳng cắt ngang z = h</span></label>` +
        (s.showSlice || s.shape === 'planes' ? s3dSliderHtml('s3d-zcut', 'Cao độ mặt cắt z', -1.8, 1.8, 0.1, s.zCut) : '') +
        s3dSliderHtml('s3d-op', 'Độ mờ khối 3D', 0.25, 0.95, 0.05, s.opacity);
    } else if (s.mode === 'parametric') {
      const activePr = S3D.PARAMETRIC_PRESETS.find((p) => p.id === s.paramId) || S3D.PARAMETRIC_PRESETS[0];
      $('s3d-note').textContent = activePr.note;
      presetsEl.innerHTML = S3D.PARAMETRIC_PRESETS
        .map((p) => `<button class="preset-btn ${p.id === s.paramId ? 'active' : ''}" data-s3d-param="${p.id}" type="button">${p.label}</button>`)
        .join('');
      ctrlEl.innerHTML =
        s3dSliderHtml('s3d-pr1', 'Bán kính chính R', 0.8, 2.4, 0.1, s.pR) +
        s3dSliderHtml('s3d-pr2', s.paramId === 'helix' ? 'Bước xoắn a' : 'Bán kính phụ / Bề rộng r', 0.25, 1.4, 0.05, s.pr) +
        (s.paramId === 'helix'
          ? s3dSliderHtml('s3d-tph', 'Vị trí điểm Frenet t', 0, 1, 0.02, s.tPhase)
          : `<label class="s3d-check-row"><input id="s3d-chk-wire" type="checkbox" ${s.showWire ? 'checked' : ''} /><span>Hiện lưới tham số (u, v)</span></label>` +
            s3dSliderHtml('s3d-op', 'Độ mờ mặt tham số', 0.25, 0.95, 0.05, s.opacity));
    } else {
      const activePr = S3D.VECTOR_PRESETS.find((p) => p.id === s.vecMode) || S3D.VECTOR_PRESETS[0];
      $('s3d-note').textContent = activePr.note;
      presetsEl.innerHTML = S3D.VECTOR_PRESETS
        .map((p) => `<button class="preset-btn ${p.id === s.vecMode ? 'active' : ''}" data-s3d-vec="${p.id}" type="button">${p.label}</button>`)
        .join('');

      if (s.vecMode === 'cross') {
        const extraPalette = ['#a855f7', '#ec4899', '#eab308', '#10b981', '#ef4444'];
        const extraCards = s.extraVectors
          .map((ex, idx) => s3dCoordCardHtml(`ex-${ex.id}`, `Vector ${ex.name}`, ex.color || extraPalette[idx % extraPalette.length], ex.coords, ex.id))
          .join('');
        ctrlEl.innerHTML =
          s3dCoordCardHtml('u', 'Vector u (Nhập tọa độ bất kỳ)', '#2563eb', s.uVec) +
          s3dCoordCardHtml('v', 'Vector v (Nhập tọa độ bất kỳ)', '#0d9488', s.vVec) +
          `<div class="s3d-vec-actions">
            <button class="cam-mini-btn" id="s3d-add-vec-btn" type="button">+ Thêm vector w</button>
            <button class="cam-mini-btn" id="s3d-swap-uv-btn" type="button">⇄ Đổi u ↔ v</button>
            <button class="cam-mini-btn" id="s3d-rand-uv-btn" type="button">🎲 Ngẫu nhiên</button>
          </div>` +
          extraCards +
          `<label class="s3d-check-row"><input id="s3d-chk-cross" type="checkbox" ${s.showCross ? 'checked' : ''} /><span>Hiện hình bình hành &amp; u × v</span></label>` +
          `<label class="s3d-check-row"><input id="s3d-chk-sum" type="checkbox" ${s.showSum ? 'checked' : ''} /><span>Hiện tổng vector u + v</span></label>` +
          `<label class="s3d-check-row"><input id="s3d-chk-proj" type="checkbox" ${s.showProj ? 'checked' : ''} /><span>Hiện hình chiếu proj_v(u) (90°)</span></label>`;
      } else {
        ctrlEl.innerHTML =
          `<div class="s3d-vec-card">
            <div class="s3d-vec-head"><span>NHẬP TRƯỜNG F(x, y, z) = (P, Q, R)</span></div>
            <div class="s3d-field-row"><span>P =</span><input id="s3d-f-p" type="text" value="${escapeHtml(s.fieldExpr[0])}" spellcheck="false" autocomplete="off" /></div>
            <div class="s3d-field-row"><span>Q =</span><input id="s3d-f-q" type="text" value="${escapeHtml(s.fieldExpr[1])}" spellcheck="false" autocomplete="off" /></div>
            <div class="s3d-field-row"><span>R =</span><input id="s3d-f-r" type="text" value="${escapeHtml(s.fieldExpr[2])}" spellcheck="false" autocomplete="off" /></div>
            <div class="s3d-expr-hint">Dùng x, y, z, a, b và sin, cos, exp, sqrt, abs</div>
            <div class="s3d-parse-err" id="s3d-field-err" hidden></div>
          </div>` +
          s3dSliderHtml('s3d-a', 'Tham số trường a', -3, 3, 0.1, s.a) +
          s3dSliderHtml('s3d-b', 'Tham số trường b', -3, 3, 0.1, s.b) +
          s3dSliderHtml('s3d-fgrid', 'Mật độ lưới N×N×N', 2, 4, 1, s.fieldGridN) +
          s3dCoordCardHtml('ep', 'Điểm đo Div / Curl (x₀, y₀, z₀)', '#f06a08', s.fieldEvalPt);
      }
    }

    bindStudio3DControlEvents();
  }

  function bindStudio3DControlEvents() {
    const s = runtime.s3d;
    const bindRange = (id, setter) => {
      const rangeEl = $(id);
      const numEl = $(`num-${id}`);
      if (rangeEl) {
        rangeEl.addEventListener('input', (e) => {
          const val = Number(e.target.value);
          setter(val);
          if (numEl) numEl.value = String(ME.round(val, 3));
          renderStudio3DCanvas();
        });
      }
      if (numEl) {
        numEl.addEventListener('input', (e) => {
          const val = Number(e.target.value);
          if (!Number.isFinite(val)) return;
          setter(val);
          if (rangeEl) {
            const lo = Number(rangeEl.min), hi = Number(rangeEl.max);
            rangeEl.value = String(Math.max(lo, Math.min(hi, val)));
          }
          renderStudio3DCanvas();
        });
      }
    };

    document.querySelectorAll('[data-s3d-pre]').forEach((b) =>
      b.addEventListener('click', () => {
        const pr = S3D.SURFACE_PRESETS.find((p) => p.id === b.dataset.s3dPre);
        if (pr) {
          s.presetId = pr.id; s.expr = pr.expr; s.a = pr.a; s.b = pr.b; s.c = pr.c;
          renderStudio3DPanel(); renderStudio3DCanvas();
        }
      })
    );
    document.querySelectorAll('[data-s3d-geo]').forEach((b) =>
      b.addEventListener('click', () => { s.shape = b.dataset.s3dGeo; renderStudio3DPanel(); renderStudio3DCanvas(); })
    );
    document.querySelectorAll('[data-s3d-param]').forEach((b) =>
      b.addEventListener('click', () => { s.paramId = b.dataset.s3dParam; renderStudio3DPanel(); renderStudio3DCanvas(); })
    );
    document.querySelectorAll('[data-s3d-vec]').forEach((b) =>
      b.addEventListener('click', () => {
        const pr = S3D.VECTOR_PRESETS.find((p) => p.id === b.dataset.s3dVec);
        s.vecMode = b.dataset.s3dVec;
        if (pr?.fieldExpr) s.fieldExpr = pr.fieldExpr.slice();
        renderStudio3DPanel();
        renderStudio3DCanvas();
      })
    );

    bindRange('s3d-a', (v) => (s.a = v));
    bindRange('s3d-b', (v) => (s.b = v));
    bindRange('s3d-c', (v) => (s.c = v));
    bindRange('s3d-x0', (v) => (s.x0 = v));
    bindRange('s3d-y0', (v) => (s.y0 = v));
    bindRange('s3d-rn', (v) => (s.riemannN = v));
    bindRange('s3d-op', (v) => (s.opacity = v));
    bindRange('s3d-rad', (v) => (s.radius = v));
    bindRange('s3d-h', (v) => (s.height = v));
    bindRange('s3d-zcut', (v) => (s.zCut = v));
    bindRange('s3d-pr1', (v) => (s.pR = v));
    bindRange('s3d-pr2', (v) => (s.pr = v));
    bindRange('s3d-tph', (v) => (s.tPhase = v));
    bindRange('s3d-fgrid', (v) => (s.fieldGridN = Math.max(2, Math.min(4, Math.round(v)))));

    // Direct 3D Vector Coordinate Inputs (u, v, extra w_i, evaluation point ep)
    document.querySelectorAll('[data-vec-key]').forEach((inp) =>
      inp.addEventListener('input', (e) => {
        const val = Number(e.target.value);
        if (!Number.isFinite(val)) return;
        const key = inp.dataset.vecKey;
        const axis = Number(inp.dataset.vecAxis);
        if (key === 'u') s.uVec[axis] = val;
        else if (key === 'v') s.vVec[axis] = val;
        else if (key === 'ep') s.fieldEvalPt[axis] = val;
        else if (key.startsWith('ex-')) {
          const eid = Number(key.slice(3));
          const target = s.extraVectors.find((ex) => ex.id === eid);
          if (target) target.coords[axis] = val;
        }
        renderStudio3DCanvas();
      })
    );

    // Add / Delete / Swap / Random Free Vectors
    $('s3d-add-vec-btn')?.addEventListener('click', () => {
      const idx = s.nextVecIdx++;
      const colors = ['#a855f7', '#ec4899', '#eab308', '#10b981', '#ef4444'];
      s.extraVectors.push({
        id: idx,
        name: `w${idx}`,
        coords: [1, -1, 2],
        color: colors[(idx - 1) % colors.length]
      });
      renderStudio3DPanel();
      renderStudio3DCanvas();
      showToast(`Đã thêm Vector tự do w${idx} = (1, −1, 2)`);
    });
    document.querySelectorAll('[data-del-vec]').forEach((btn) =>
      btn.addEventListener('click', () => {
        const eid = Number(btn.dataset.delVec);
        s.extraVectors = s.extraVectors.filter((ex) => ex.id !== eid);
        renderStudio3DPanel();
        renderStudio3DCanvas();
      })
    );
    $('s3d-swap-uv-btn')?.addEventListener('click', () => {
      const tmp = s.uVec.slice();
      s.uVec = s.vVec.slice();
      s.vVec = tmp;
      renderStudio3DPanel();
      renderStudio3DCanvas();
      showToast('Đã hoán đổi u ↔ v (để ý u × v đổi dấu!)');
    });
    $('s3d-rand-uv-btn')?.addEventListener('click', () => {
      const rnd = () => Math.round((Math.random() * 6 - 3) * 2) / 2;
      s.uVec = [rnd() || 1, rnd(), rnd()];
      s.vVec = [rnd(), rnd() || 1, rnd()];
      renderStudio3DPanel();
      renderStudio3DCanvas();
    });

    // Custom Vector Field P, Q, R live expression inputs
    ['s3d-f-p', 's3d-f-q', 's3d-f-r'].forEach((fid, idx) => {
      $(fid)?.addEventListener('input', (e) => {
        s.fieldExpr[idx] = e.target.value;
        renderStudio3DCanvas();
      });
    });

    $('s3d-chk-tan')?.addEventListener('change', (e) => { s.showTangent = e.target.checked; renderStudio3DPanel(); renderStudio3DCanvas(); });
    $('s3d-chk-dbl')?.addEventListener('change', (e) => { s.showDoubleInt = e.target.checked; renderStudio3DPanel(); renderStudio3DCanvas(); });
    $('s3d-chk-wire')?.addEventListener('change', (e) => { s.showWire = e.target.checked; renderStudio3DCanvas(); });
    $('s3d-chk-slice')?.addEventListener('change', (e) => { s.showSlice = e.target.checked; renderStudio3DPanel(); renderStudio3DCanvas(); });
    $('s3d-chk-cross')?.addEventListener('change', (e) => { s.showCross = e.target.checked; renderStudio3DCanvas(); });
    $('s3d-chk-sum')?.addEventListener('change', (e) => { s.showSum = e.target.checked; renderStudio3DCanvas(); });
    $('s3d-chk-proj')?.addEventListener('change', (e) => { s.showProj = e.target.checked; renderStudio3DCanvas(); });
  }

  function renderStudio3DCanvas() {
    const canvas = $('studio3d-canvas');
    if (!canvas) return;
    const s = runtime.s3d;
    const parent = canvas.parentElement;
    const cw = Math.max(300, Math.min(920, (parent?.clientWidth || 760) - 16));
    const ch = Math.max(270, Math.min(490, Math.round(cw * 0.56)));
    let res;

    if (s.mode === 'surface') res = S3D.renderSurfaceMode(canvas, s, s.cam, { width: cw, height: ch });
    else if (s.mode === 'geometry') res = S3D.renderGeometryMode(canvas, s, s.cam, { width: cw, height: ch });
    else if (s.mode === 'parametric') res = S3D.renderParametricMode(canvas, s, s.cam, { width: cw, height: ch });
    else res = S3D.renderVectorsMode(canvas, s, s.cam, { width: cw, height: ch });

    const errEl = s.mode === 'surface' ? $('s3d-parse-err') : $('s3d-field-err');
    if (errEl) {
      errEl.hidden = !res.parseError;
      if (res.parseError) errEl.textContent = res.parseError;
    }

    $('s3d-kpi-strip').innerHTML = (res.kpis || [])
      .map((k) => `<div class="kpi-chip ${k.tone ? `tone-${k.tone}` : ''}"><span>${escapeHtml(k.label)}</span><strong>${escapeHtml(k.value)}</strong></div>`)
      .join('');
    $('s3d-equation-text').textContent = res.equation || '';
  }

  /* ==================== SEARCH MODAL (Ctrl + K) & PROGRESS MODAL ==================== */
  function openSearchModal() {
    $('search-modal').hidden = false;
    $('search-modal-input').value = '';
    renderSearchResults('');
    setTimeout(() => $('search-modal-input').focus(), 20);
  }

  function renderSearchResults(q) {
    const low = q.trim().toLowerCase();
    const hits = [];
    CUR.LESSONS.filter((l) => l.published).forEach((l) => {
      if (!low || `${l.title} ${l.tluRef} ${l.summary}`.toLowerCase().includes(low)) {
        hits.push({ title: l.title, sub: `${l.courseName} · ${l.tluRef}`, action: () => switchSection('learn', l.id) });
      }
      l.steps.forEach((st, idx) => {
        if (low && `${st.title} ${st.body} ${st.short}`.toLowerCase().includes(low)) {
          hits.push({ title: `${l.shortTitle} — Bước ${idx + 1}: ${st.title}`, sub: st.short, action: () => { switchSection('learn', l.id); goToStep(idx); } });
        }
      });
    });
    Object.entries(CUR.MISCONCEPTIONS).forEach(([code, m]) => {
      if (!low || `${code} ${m.title} ${m.fix}`.toLowerCase().includes(low)) {
        hits.push({ title: `[Lỗi tư duy] ${code} — ${m.title}`, sub: m.fix, action: () => switchSection('practice') });
      }
    });

    $('search-results').innerHTML = hits.slice(0, 12).length
      ? hits
          .slice(0, 12)
          .map((h, i) => `<button class="search-res-btn" data-sr="${i}" type="button"><strong>${escapeHtml(h.title)}</strong><small>${escapeHtml(h.sub)}</small></button>`)
          .join('')
      : '<p class="small-note">Không tìm thấy kết quả khớp.</p>';

    $('search-results').querySelectorAll('[data-sr]').forEach((b) =>
      b.addEventListener('click', () => {
        $('search-modal').hidden = true;
        hits[Number(b.dataset.sr)].action();
      })
    );
  }

  function openProgressModal() {
    const published = CUR.LESSONS.filter((l) => l.published);
    const done = published.filter((l) => appData.progress[l.id]?.completed).length;
    $('progress-modal-kpis').innerHTML = `
      <div class="kpi-chip tone-ok"><span>HOÀN THÀNH</span><strong>${done} / ${published.length} Lab</strong></div>
      <div class="kpi-chip"><span>LỖI ĐÃ BẮT</span><strong>${appData.misconceptions.length} mã</strong></div>
      <div class="kpi-chip"><span>SỰ KIỆN PHIÊN</span><strong>${appData.telemetryLog.length} log</strong></div>
    `;
    $('progress-modal-list').innerHTML = published
      .map((l) => {
        const p = appData.progress[l.id];
        return `<div class="pm-row"><strong>${escapeHtml(l.shortTitle)}</strong><span>${p.completed ? '✓ Hoàn thành' : `Bước ${p.currentStep + 1} / 10`}</span></div>`;
      })
      .join('');

    const isAdmin = appData.role === 'admin';
    $('admin-panel-box').hidden = !isAdmin;
    if (isAdmin) {
      $('admin-log-list').innerHTML = appData.telemetryLog.length
        ? appData.telemetryLog.slice(0, 15).map((r) => `<div><code>[${r.ts}] ${r.type}</code> · ${escapeHtml(r.detail)}</div>`).join('')
        : '<div class="small-note">Chưa có sự kiện nào trong phiên này.</div>';
    }
    $('progress-modal').hidden = false;
  }

  function downloadFile(name, content, mime) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([content], { type: mime }));
    a.download = name;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  /* ==================== 60FPS PACKET ANIMATION & VIEWBOX CAMERA LERP ==================== */
  function animLoop(ts) {
    if (!runtime.lastTs) runtime.lastTs = ts;
    const dt = Math.min(0.08, (ts - runtime.lastTs) / 1000);
    runtime.lastTs = ts;

    if (runtime.playing) {
      runtime.phase = (runtime.phase + dt) % 1000;
      if (runtime.section === 'learn' && runtime.stageView === 'iso') {
        ISO.stepPackets(runtime.activeTracks, runtime.phase);
      } else if (runtime.section === 'blueprints') {
        ISO.stepPackets(runtime.bpTracks, runtime.phase);
      }
    }

    // Smooth viewBox auto-framing lerp on Learn Isometric Stage
    if (runtime.section === 'learn' && runtime.stageView === 'iso') {
      let moved = false;
      for (let i = 0; i < 4; i++) {
        const diff = runtime.targetViewBox[i] - runtime.currViewBox[i];
        if (Math.abs(diff) > 0.4) {
          runtime.currViewBox[i] += diff * Math.min(1, dt * 8.5);
          moved = true;
        } else {
          runtime.currViewBox[i] = runtime.targetViewBox[i];
        }
      }
      if (moved) {
        const svg = $('dts-main-svg');
        if (svg) svg.setAttribute('viewBox', runtime.currViewBox.map((v) => v.toFixed(1)).join(' '));
      }
    }

    // Auto-orbit spin when active in Geo 3D mode
    if (runtime.section === 'learn' && runtime.stageView === 'geo3d') {
      const cam = runtime.labCams[runtime.activeLabId];
      if (cam && cam.autoSpin) {
        cam.yaw += dt * 0.55;
        renderStageVisual();
      }
    }

    // Studio 3D auto-spin or live parameter sweep animation
    if (runtime.section === 'lab3d') {
      let dirty = false;
      const s = runtime.s3d;
      if (s.cam.autoSpin) {
        s.cam.yaw += dt * 0.5;
        dirty = true;
      }
      if (s.animating) {
        if (s.mode === 'parametric' && s.paramId === 'helix') {
          s.tPhase = (s.tPhase + dt * 0.14) % 1;
          if ($('s3d-tph')) $('s3d-tph').value = String(s.tPhase);
          if ($('num-s3d-tph')) $('num-s3d-tph').value = String(ME.round(s.tPhase, 2));
        } else if (s.mode === 'geometry') {
          s.zCut = Math.sin(runtime.phase * 1.1) * (s.shape === 'sphere' ? Math.max(0.4, s.radius - 0.15) : 1.4);
          if ($('s3d-zcut')) $('s3d-zcut').value = String(s.zCut);
          if ($('num-s3d-zcut')) $('num-s3d-zcut').value = String(ME.round(s.zCut, 2));
        } else if (s.mode === 'vectors' && s.vecMode === 'cross') {
          s.uVec[0] = ME.round(2 * Math.cos(runtime.phase * 1.2), 2);
          s.uVec[1] = ME.round(2 * Math.sin(runtime.phase * 1.2), 2);
          if ($('u-x')) $('u-x').value = String(s.uVec[0]);
          if ($('u-y')) $('u-y').value = String(s.uVec[1]);
        } else {
          s.a = Math.round(Math.sin(runtime.phase * 1.1) * 18) / 10;
          if ($('s3d-a')) $('s3d-a').value = String(s.a);
          if ($('num-s3d-a')) $('num-s3d-a').value = String(ME.round(s.a, 2));
        }
        dirty = true;
      }
      if (dirty) renderStudio3DCanvas();
    }

    runtime.rafId = requestAnimationFrame(animLoop);
  }

  /* ==================== GLOBAL EVENT BINDINGS ==================== */
  document.querySelectorAll('[data-section]').forEach((el) =>
    el.addEventListener('click', (e) => {
      e.preventDefault();
      switchSection(el.dataset.section);
    })
  );

  $('theme-toggle').addEventListener('click', () => applyTheme(appData.theme === 'dark' ? 'light' : 'dark'));
  $('role-select').addEventListener('change', (e) => {
    appData.role = e.target.value;
    savePersisted();
    applyRoleUI();
    showToast(`Đã chuyển vai trò: ${e.target.options[e.target.selectedIndex].text}`);
  });

  $('mobile-menu-btn').addEventListener('click', () => $('course-sidebar').classList.toggle('drawer-open'));
  $('close-sidebar-btn').addEventListener('click', () => $('course-sidebar').classList.remove('drawer-open'));

  // Stage mode & tools
  document.querySelectorAll('[data-stage-view]').forEach((b) =>
    b.addEventListener('click', () => setStageView(b.dataset.stageView))
  );
  $('btn-replay').addEventListener('click', () => {
    runtime.phase = 0;
    renderCurrentStep(true);
    showToast('Đã chạy lại hoạt ảnh bước hiện tại.');
  });
  $('btn-pause').addEventListener('click', () => {
    runtime.playing = !runtime.playing;
    $('btn-pause').textContent = runtime.playing ? '❚❚ Pause' : '▶ Play';
    $('btn-pause').classList.toggle('active', !runtime.playing);
  });
  $('btn-params-toggle').addEventListener('click', () => {
    runtime.paramsOpen = !runtime.paramsOpen;
    $('params-drawer').hidden = !runtime.paramsOpen;
    $('btn-params-toggle').classList.toggle('active', runtime.paramsOpen);
  });

  // Geo 3D Sub-modes & Orbit Controls
  $('btn-geo3d-sub-a').addEventListener('click', () => { runtime.geo3dSub = 'primary'; updateGeo3DSubButtons(); renderStageVisual(); });
  $('btn-geo3d-sub-b').addEventListener('click', () => { runtime.geo3dSub = 'secondary'; updateGeo3DSubButtons(); renderStageVisual(); });
  document.querySelectorAll('[data-cam-preset]').forEach((b) =>
    b.addEventListener('click', () => {
      const cam = runtime.labCams[runtime.activeLabId];
      const pr = b.dataset.camPreset;
      if (pr === 'iso') { cam.yaw = cam.baseYaw; cam.pitch = cam.basePitch; cam.dist = cam.baseDist; }
      else if (pr === 'top') { cam.yaw = 0.01; cam.pitch = 1.38; }
      else if (pr === 'zoom-in') cam.dist = Math.max(3.8, cam.dist * 0.85);
      else if (pr === 'zoom-out') cam.dist = Math.min(16, cam.dist * 1.18);
      renderStageVisual();
    })
  );
  $('btn-cam-spin').addEventListener('click', () => {
    const cam = runtime.labCams[runtime.activeLabId];
    cam.autoSpin = !cam.autoSpin;
    $('btn-cam-spin').classList.toggle('active', cam.autoSpin);
  });
  if ($('lab-canvas-3d')) {
    E3D.attachOrbitControls(
      $('lab-canvas-3d'),
      () => runtime.labCams[runtime.activeLabId],
      () => {
        $('btn-cam-spin').classList.remove('active');
        renderStageVisual();
      }
    );
  }

  // Right Rail Tabs, Node Inspector & Step Navigation
  document.querySelectorAll('[data-rail-tab]').forEach((b) =>
    b.addEventListener('click', () => switchRailTab(b.dataset.railTab))
  );
  $('close-node-inspector').addEventListener('click', () => {
    runtime.selectedNodeId = null;
    $('node-inspector').hidden = true;
    renderStageVisual(true);
  });
  $('btn-prev-step').addEventListener('click', () => {
    const prog = appData.progress[runtime.activeLabId];
    if (prog.currentStep > 0) goToStep(prog.currentStep - 1);
  });
  $('btn-next-step').addEventListener('click', () => {
    const lesson = CUR.getLesson(runtime.activeLabId);
    const prog = appData.progress[runtime.activeLabId];
    if (prog.currentStep < lesson.steps.length - 1) {
      goToStep(prog.currentStep + 1);
    } else {
      prog.completed = true;
      savePersisted();
      renderCurrentStep(true);
      showToast('Chúc mừng! Bạn đã hoàn thành bài học.');
    }
  });

  // AI Tutor
  $('toggle-json-btn').addEventListener('click', () => {
    $('state-json-box').hidden = !$('state-json-box').hidden;
    updateJsonInspector();
  });
  document.querySelectorAll('.tier-btn').forEach((b) =>
    b.addEventListener('click', () => {
      runtime.hintTier = Number(b.dataset.tier);
      document.querySelectorAll('.tier-btn').forEach((x) => x.classList.toggle('active', x === b));
      updateJsonInspector();
    })
  );
  $('tutor-form').addEventListener('submit', (e) => {
    e.preventDefault();
    sendTutorMessage($('tutor-input').value);
    $('tutor-input').value = '';
  });

  // Blueprints Prev / Next
  $('bp-prev-btn').addEventListener('click', () => {
    if (runtime.bpStageIdx > 0) { runtime.bpStageIdx--; runtime.bpSelectedNodeId = null; renderBlueprints(); }
  });
  $('bp-next-btn').addEventListener('click', () => {
    if (runtime.bpStageIdx < SCENES.BLUEPRINT_STAGES.length - 1) { runtime.bpStageIdx++; runtime.bpSelectedNodeId = null; renderBlueprints(); }
  });

  // Phòng Lab 3D Studio Events (GeoGebra 3D x Desmos 3D x CalcPlot3D)
  document.querySelectorAll('[data-s3d-mode]').forEach((b) =>
    b.addEventListener('click', () => {
      runtime.s3d.mode = b.dataset.s3dMode;
      renderStudio3DPanel();
      renderStudio3DCanvas();
    })
  );
  $('s3d-expr-input')?.addEventListener('input', (e) => {
    runtime.s3d.expr = e.target.value;
    renderStudio3DCanvas();
  });
  $('s3d-anim-btn')?.addEventListener('click', () => {
    runtime.s3d.animating = !runtime.s3d.animating;
    $('s3d-anim-btn').textContent = runtime.s3d.animating ? '❚❚ Dừng biến thiên' : '▶ Chạy biến thiên';
  });
  $('s3d-reset-btn')?.addEventListener('click', () => {
    const s = runtime.s3d;
    s.a = 1; s.b = 1; s.c = 0; s.x0 = 1; s.y0 = 1; s.radius = 1.9; s.height = 2.6; s.zCut = 0.8;
    s.pR = 1.8; s.pr = 0.65; s.uVec = [2, 1, 0]; s.vVec = [0, 2, 1];
    s.extraVectors = []; s.nextVecIdx = 1; s.fieldExpr = ['-y', 'x', 'a*0.6']; s.fieldEvalPt = [0, 0, 0]; s.fieldGridN = 3;
    s.cam.yaw = s.cam.baseYaw; s.cam.pitch = s.cam.basePitch; s.cam.dist = s.cam.baseDist;
    renderStudio3DPanel();
    renderStudio3DCanvas();
    showToast('Đã đặt lại tham số & góc nhìn 3D.');
  });
  document.querySelectorAll('[data-s3d-cam]').forEach((b) =>
    b.addEventListener('click', () => {
      const cam = runtime.s3d.cam;
      const pr = b.dataset.s3dCam;
      if (pr === 'iso') { cam.yaw = cam.baseYaw; cam.pitch = cam.basePitch; cam.dist = cam.baseDist; }
      else if (pr === 'top') { cam.yaw = 0.01; cam.pitch = 1.38; }
      else if (pr === 'front') { cam.yaw = Math.PI * 0.5; cam.pitch = 0.12; }
      else if (pr === 'zoom-in') cam.dist = Math.max(3.8, cam.dist * 0.85);
      else if (pr === 'zoom-out') cam.dist = Math.min(16, cam.dist * 1.18);
      renderStudio3DCanvas();
    })
  );
  $('s3d-spin-btn')?.addEventListener('click', () => {
    runtime.s3d.cam.autoSpin = !runtime.s3d.cam.autoSpin;
    $('s3d-spin-btn').classList.toggle('active', runtime.s3d.cam.autoSpin);
  });
  $('s3d-export-png')?.addEventListener('click', () => {
    const cv = $('studio3d-canvas');
    if (!cv) return;
    const a = document.createElement('a');
    a.href = cv.toDataURL('image/png');
    a.download = `mathmotion_3d_${runtime.s3d.mode}.png`;
    a.click();
    showToast('Đã lưu ảnh đồ thị 3D (PNG)!');
  });
  if ($('studio3d-canvas')) {
    E3D.attachOrbitControls(
      $('studio3d-canvas'),
      () => runtime.s3d.cam,
      () => {
        $('s3d-spin-btn')?.classList.remove('active');
        renderStudio3DCanvas();
      }
    );
  }

  // Modals (Search & Progress)
  $('open-search-btn').addEventListener('click', openSearchModal);
  $('close-search-modal').addEventListener('click', () => ($('search-modal').hidden = true));
  $('search-modal-input').addEventListener('input', (e) => renderSearchResults(e.target.value));
  $('sidebar-progress-btn').addEventListener('click', openProgressModal);
  $('open-progress-badge').addEventListener('click', openProgressModal);
  $('close-progress-modal').addEventListener('click', () => ($('progress-modal').hidden = true));
  $('reset-progress-btn').addEventListener('click', () => {
    const keepTheme = appData.theme;
    appData = defaultPersisted();
    appData.theme = keepTheme;
    savePersisted();
    applyRoleUI();
    openProgressModal();
    renderSidebar();
    showToast('Đã đặt lại tiến độ cục bộ.');
  });
  $('export-csv-btn').addEventListener('click', () => {
    const rows = ['timestamp,type,lesson,detail'].concat(
      appData.telemetryLog.map((r) => `"${r.ts}","${r.type}","${r.lesson}","${String(r.detail).replace(/"/g, '""')}"`)
    );
    downloadFile('mathmotion_anon_session.csv', rows.join('\n'), 'text/csv;charset=utf-8');
    showToast('Đã xuất CSV nhật ký ẩn danh.');
  });
  $('export-json-btn').addEventListener('click', () => {
    downloadFile('mathmotion_anon_session.json', JSON.stringify(appData, null, 2), 'application/json');
    showToast('Đã xuất JSON nhật ký ẩn danh.');
  });

  // Keyboard shortcuts (Ctrl+K, ArrowLeft/Right, R, Space, Escape)
  window.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      openSearchModal();
      return;
    }
    if (e.key === 'Escape') {
      $('search-modal').hidden = true;
      $('progress-modal').hidden = true;
      return;
    }
    if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;
    if (runtime.section === 'learn') {
      if (e.key === 'ArrowRight') $('btn-next-step').click();
      else if (e.key === 'ArrowLeft') $('btn-prev-step').click();
      else if (e.key.toLowerCase() === 'r') $('btn-replay').click();
      else if (e.code === 'Space') { e.preventDefault(); $('btn-pause').click(); }
    }
  });

  window.addEventListener('resize', () => {
    if (runtime.section === 'learn' && runtime.stageView === 'geo3d') renderStageVisual();
    else if (runtime.section === 'lab3d') renderStudio3DCanvas();
  });

  /* ==================== INIT ==================== */
  applyTheme(appData.theme);
  applyRoleUI();
  switchSection('learn', 'la-least-squares');
  runtime.rafId = requestAnimationFrame(animLoop);
})();
