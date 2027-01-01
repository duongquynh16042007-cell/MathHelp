/* ==========================================================================
   MathHelp — Public Landing Page Logic (index.html)
   Course previews (Vector projection and binomial distribution),
   Dedicated 3D Interactive Studio, Navigation & Feedback Form
   ========================================================================== */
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
    const dismissOutside = e => {
      if (!navToggle.contains(e.target) && !navLinks.contains(e.target)) dismiss();
    };
    document.addEventListener('click', dismissOutside);
    document.addEventListener('focusin', dismissOutside);
    window.matchMedia('(max-width: 1080px)').addEventListener('change', dismiss);
    window.addEventListener('pagehide', dismiss);
    navLinks.addEventListener('click', e => { if (e.target.closest('a')) dismiss(); });
  }

  /* -------------------- 2. Đồ thị vectơ -------------------- */
  const preview = document.getElementById('trai-nghiem');
  const algebraPanel = document.getElementById('preview-dstt');
  const binomialPanel = document.getElementById('binom-chart');
  const heroCanvas = document.getElementById('hero-canvas');
  const vectorHandle = preview.querySelector('.vector-handle');
  const ctx = heroCanvas.getContext('2d');
  const projState = { bx: 2.5, by: 3.0, angleDeg: 25 };

  function drawLabel(c, text, x, y) {
    c.save();
    c.font = '700 12px "Segoe UI", system-ui, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.strokeStyle = document.documentElement.dataset.theme === 'dark' ? '#0f1012' : '#f9f7f2';
    c.lineWidth = 4;
    c.lineJoin = 'round';
    c.strokeText(text, x, y);
    c.fillText(text, x, y);
    c.restore();
  }

  function drawArrow(c, x0, y0, x1, y1, color, width, label) {
    const dx = x1 - x0;
    const dy = y1 - y0;
    const len = Math.hypot(dx, dy);
    c.save();
    c.strokeStyle = color;
    c.fillStyle = color;
    c.lineWidth = width;
    if (len < 3) {
      c.beginPath();
      c.arc(x0, y0, 4, 0, Math.PI * 2);
      c.fill();
      c.restore();
      return;
    }
    const ang = Math.atan2(dy, dx);
    const head = 10;
    c.beginPath();
    c.moveTo(x0, y0);
    c.lineTo(x1 - Math.cos(ang) * 7, y1 - Math.sin(ang) * 7);
    c.stroke();

    c.beginPath();
    c.moveTo(x1, y1);
    c.lineTo(x1 - head * Math.cos(ang - Math.PI / 6), y1 - head * Math.sin(ang - Math.PI / 6));
    c.lineTo(x1 - head * Math.cos(ang + Math.PI / 6), y1 - head * Math.sin(ang + Math.PI / 6));
    c.closePath();
    c.fill();

    if (label) drawLabel(c, label, x1 + Math.cos(ang) * 14, y1 + Math.sin(ang) * 14);
    c.restore();
  }

  function getCanvasMetrics() {
    const rect = heroCanvas.getBoundingClientRect();
    const w = rect.width;
    const h = rect.height;
    const scale = Math.min(w, h) / 9.25;
    return { w, h, cx: w / 2, cy: h / 2, scale };
  }

  function renderHeroCanvas() {
    if (algebraPanel.hidden || !ctx) return;
    const rect = heroCanvas.getBoundingClientRect();
    if (rect.width < 10 || rect.height < 10) return;

    const dpr = window.devicePixelRatio || 1;
    const tw = Math.round(rect.width * dpr);
    const th = Math.round(rect.height * dpr);
    if (heroCanvas.width !== tw || heroCanvas.height !== th) {
      heroCanvas.width = tw;
      heroCanvas.height = th;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const { w, h, cx, cy, scale } = getCanvasMetrics();
    const toX = (x) => cx + x * scale;
    const toY = (y) => cy - y * scale;
    const isDark = document.documentElement.dataset.theme === 'dark';

    ctx.fillStyle = isDark ? '#0f1012' : '#f9f7f2';
    ctx.fillRect(0, 0, w, h);

    // Subtle warm drafting grid
    ctx.strokeStyle = isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(180, 170, 155, 0.34)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = -8; i <= 8; i++) {
      ctx.moveTo(toX(i), 0);
      ctx.lineTo(toX(i), h);
      ctx.moveTo(0, toY(i));
      ctx.lineTo(w, toY(i));
    }
    ctx.stroke();

    // Axes
    ctx.strokeStyle = isDark ? '#5a5c64' : '#a5a19a';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(0, cy);
    ctx.lineTo(w, cy);
    ctx.moveTo(cx, 0);
    ctx.lineTo(cx, h);
    ctx.stroke();

    const rad = (projState.angleDeg * Math.PI) / 180;
    const ax = Math.cos(rad);
    const ay = Math.sin(rad);
    const bx = projState.bx;
    const by = projState.by;
    const xHat = ax * bx + ay * by;
    const px = xHat * ax;
    const py = xHat * ay;
    const ex = bx - px;
    const ey = by - py;
    const eNorm = Math.hypot(ex, ey);

    ctx.save();
    ctx.strokeStyle = isDark ? 'rgba(52, 211, 153, 0.45)' : 'rgba(4, 120, 87, 0.35)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(toX(-ax * 8), toY(-ay * 8));
    ctx.lineTo(toX(ax * 8), toY(ay * 8));
    ctx.stroke();
    ctx.restore();

    if (eNorm > 0.25) {
      const s = 0.28;
      const ux = ax * (xHat >= 0 ? -1 : 1);
      const uy = ay * (xHat >= 0 ? -1 : 1);
      const vx = ex / eNorm;
      const vy = ey / eNorm;
      ctx.save();
      ctx.strokeStyle = isDark ? '#94a3b8' : '#64748b';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(toX(px + ux * s), toY(py + uy * s));
      ctx.lineTo(toX(px + (ux + vx) * s), toY(py + (uy + vy) * s));
      ctx.lineTo(toX(px + vx * s), toY(py + vy * s));
      ctx.stroke();
      ctx.restore();
    }

    const errColor = isDark ? '#ff9d84' : '#b23d25';
    const pColor = isDark ? '#5eead4' : '#0f766e';
    const bColor = isDark ? '#f2f0eb' : '#2a2b2f';

    ctx.save();
    ctx.setLineDash([5, 4]);
    ctx.strokeStyle = errColor;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(toX(px), toY(py));
    ctx.lineTo(toX(bx), toY(by));
    ctx.stroke();
    ctx.setLineDash([]);
    if (eNorm * scale > 22) {
      ctx.fillStyle = errColor;
      const midX = toX((px + bx) / 2);
      const side = midX + 64 < w ? 1 : -1;
      drawLabel(ctx, 'e = b − p', midX + side * 35, toY((py + by) / 2) - side * 6);
    }
    ctx.restore();

    drawArrow(ctx, toX(0), toY(0), toX(px), toY(py), pColor, 3, eNorm * scale < 16 ? '' : 'p');
    drawArrow(ctx, toX(0), toY(0), toX(bx), toY(by), bColor, 2.8, 'b');

    ctx.save();
    ctx.fillStyle = isDark ? '#0f1d38' : '#ffffff';
    ctx.strokeStyle = bColor;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(toX(bx), toY(by), 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    vectorHandle.style.left = toX(bx) + 'px';
    vectorHandle.style.top = toY(by) + 'px';

    ctx.fillStyle = isDark ? '#f1f5f9' : '#0f172a';
    ctx.beginPath();
    ctx.arc(toX(0), toY(0), 3, 0, Math.PI * 2);
    ctx.fill();
  }

  function updateBFromPointer(clientX, clientY) {
    const rect = heroCanvas.getBoundingClientRect();
    const { cx, cy, scale } = getCanvasMetrics();
    const mx = (clientX - rect.left - cx) / scale;
    const my = -(clientY - rect.top - cy) / scale;
    projState.bx = Math.max(-3.5, Math.min(3.5, Math.round(mx * 10) / 10));
    projState.by = Math.max(-3.5, Math.min(3.5, Math.round(my * 10) / 10));
    renderHeroCanvas();
  }

  new ResizeObserver(renderHeroCanvas).observe(algebraPanel);

  /* -------------------- 2B. Dedicated 3D Interactive Studio -------------------- */
  const studioCanvas = document.getElementById('studio-3d-canvas');
  const studioStats = document.getElementById('studio-3d-stats');
  const studioOpenTool = document.getElementById('studio-open-tool');
  const studioPresetBox = document.getElementById('studio-preset-buttons');
  let studioZoom = 1.0;

  if (studioCanvas && M3D) {
    const studio3d = M3D.mount(studioCanvas, {
      scene: 'projection3d',
      preset: 'default',
      autoRotate: true,
      interactive: true,
      onStats: (html) => {
        if (studioStats) studioStats.innerHTML = html;
      }
    });

    function renderStudioSubcontrols(scene) {
      if (!studioPresetBox) return;
      studioPresetBox.parentElement.hidden = scene === 'projection3d';
      if (scene === 'svd3d') {
        studioOpenTool.href = 'app.html#/tools/svd';
        studioOpenTool.textContent = 'Mở công cụ →';
        studioPresetBox.innerHTML =
          '<button type="button" class="mini-pill-btn active" data-st-preset="ellipsoid">Hạng 3 đầy đủ</button>' +
          '<button type="button" class="mini-pill-btn" data-st-preset="pancake">Gần thiếu hạng (σ₃ ≈ 0.14)</button>' +
          '<button type="button" class="mini-pill-btn" data-st-preset="needle">Trội bậc 1 (σ₁ ≫ σ₂, σ₃)</button>';
      } else if (scene === 'quadratic3d') {
        studioOpenTool.href = 'app.html#/tools/symmetric';
        studioOpenTool.textContent = 'Mở công cụ →';
        studioPresetBox.innerHTML =
          '<button type="button" class="mini-pill-btn active" data-st-preset="spd">Xác định dương (Paraboloid)</button>' +
          '<button type="button" class="mini-pill-btn" data-st-preset="saddle">Không XĐ dấu (Yên ngựa)</button>' +
          '<button type="button" class="mini-pill-btn" data-st-preset="semidef">Nửa XĐ dương (Máng phẳng)</button>';
      } else {
        studioOpenTool.href = 'app.html#/tools/projection';
        studioOpenTool.textContent = 'Mở công cụ →';
        studioPresetBox.replaceChildren();
      }

      studioPresetBox.querySelectorAll('[data-st-preset]').forEach((btn) => {
        btn.setAttribute('aria-pressed', btn.classList.contains('active'));
        btn.addEventListener('click', () => {
          studioPresetBox.querySelectorAll('[data-st-preset]').forEach(b => {
            b.classList.toggle('active', b === btn);
            b.setAttribute('aria-pressed', b === btn);
          });
          studio3d.setPreset(btn.dataset.stPreset);
        });
      });
    }

    document.querySelectorAll('[data-studio-scene]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const sc = btn.dataset.studioScene;
        document.querySelectorAll('[data-studio-scene]').forEach(b => {
            b.classList.toggle('active', b === btn);
            b.setAttribute('aria-pressed', b === btn);
          });
        studio3d.setScene(sc, sc === 'quadratic3d' ? 'spd' : 'default');
        renderStudioSubcontrols(sc);
      });
    });

    document.getElementById('studio-zoom-in')?.addEventListener('click', () => {
      studioZoom = Math.min(1.5, studioZoom + 0.14);
      studio3d.setZoom(studioZoom);
    });
    document.getElementById('studio-zoom-out')?.addEventListener('click', () => {
      studioZoom = Math.max(0.7, studioZoom - 0.14);
      studio3d.setZoom(studioZoom);
    });
    document.getElementById('studio-reset-cam')?.addEventListener('click', () => {
      studioZoom = 1.0;
      studio3d.resetView();
    });
  }

  /* -------------------- 3. Nội dung theo môn và xem thử phân phối nhị thức -------------------- */
  const Courses = window.MathHelpCourses;
  const Charts = window.XstkCharts;
  // Đường dẫn có ?mon= được ưu tiên, sau đó tới môn học gần nhất.
  const wanted = new URLSearchParams(location.search).get('mon');
  let course = Courses.get(Courses.isKnown(wanted) ? wanted : Store.getState().lastCourseId);
  const nextGraph = () => algebraPanel.hidden ? 'dstt' : 'xstk';

  // Chỉ thao tác chủ động mới đổi môn học, các liên kết và công cụ bên dưới.
  function switchGraph() {
    course = Courses.get(nextGraph());
    renderCoursePreview();
    scheduleGraph();
    if (document.baseURI === location.href && /^https?:$/.test(location.protocol)) {
      const url = new URL(location.href);
      url.searchParams.set('mon', course.id);
      history.replaceState(history.state, '', url);
    }
  }

  let gesture = null;
  let skipClick = false;
  let hovering = false;
  let inView = false;
  let graphTimer;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  function scheduleGraph() {
    clearTimeout(graphTimer);
    if (!inView || document.hidden || hovering || gesture || preview.matches(':focus-visible') ||
        document.documentElement.classList.contains('reduce-motion')) return;
    graphTimer = setTimeout(() => {
      if (!document.querySelector('dialog[open]')) renderGraph(nextGraph());
      scheduleGraph();
    }, 5000);
  }

  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    scheduleGraph();
  }).observe(preview);
  preview.addEventListener('pointerenter', e => {
    hovering = e.pointerType === 'mouse';
    scheduleGraph();
  });
  preview.addEventListener('pointerleave', () => {
    hovering = false;
    scheduleGraph();
  });
  preview.addEventListener('focus', scheduleGraph);
  preview.addEventListener('blur', scheduleGraph);
  document.addEventListener('visibilitychange', scheduleGraph);
  window.addEventListener('pagehide', () => clearTimeout(graphTimer));
  window.addEventListener('pageshow', scheduleGraph);
  window.addEventListener('storage', scheduleGraph);
  window.addEventListener('mathhelp:statechange', scheduleGraph);
  reducedMotion.addEventListener('change', scheduleGraph);

  // Kéo điểm b để đổi vectơ. Chạm hoặc vuốt ngang ở phần còn lại để đổi đồ thị.
  preview.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button !== 0) return;
    skipClick = false;
    gesture = { id: e.pointerId, x: e.clientX, y: e.clientY, drag: e.target === vectorHandle };
    clearTimeout(graphTimer);
    preview.setPointerCapture(e.pointerId);
  });
  preview.addEventListener('pointermove', e => {
    if (gesture?.id === e.pointerId && gesture.drag) updateBFromPointer(e.clientX, e.clientY);
  });
  preview.addEventListener('pointerup', e => {
    if (gesture?.id !== e.pointerId) return;
    const dx = Math.abs(e.clientX - gesture.x), dy = Math.abs(e.clientY - gesture.y);
    const swipe = !gesture.drag && dx > 40 && dx > dy * 1.5;
    skipClick = gesture.drag || dx > 10 || dy > 10;
    gesture = null;
    if (swipe) switchGraph();
    else scheduleGraph();
  });
  preview.addEventListener('pointercancel', () => {
    gesture = null;
    scheduleGraph();
  });
  preview.addEventListener('click', e => {
    if (!skipClick || !e.detail) switchGraph();
  });
  preview.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (!['ArrowLeft', 'ArrowRight', 'Enter', ' '].includes(e.key)) return;
    e.preventDefault();
    if (!e.repeat) switchGraph();
  });

  document.getElementById('xstk-tool-cards').innerHTML = Courses.get('xstk').tools.map(t =>
    '<article class="card tool-card"><div class="tool-card-body"><h3>' + MR.escapeHTML(t.title) + '</h3><p>' + MR.escapeHTML(t.sub) +
    '</p><a class="btn btn-secondary" href="app.html' + Courses.href('xstk', '/tools/' + t.id) + '">Mở công cụ →</a></div></article>').join('');

  // Vẽ lại cùng một mẫu khi thay đổi kích thước màn hình.
  const binomial = window.XstkEngine.distribution('binomial', { n: 10, p: 0.5 });
  let frequencies;
  function sampleBinomial() {
    const size = 1000;
    const random = window.XstkEngine.rng(Math.floor(Math.random() * 2 ** 31));
    const counts = Array(binomial.max + 1).fill(0);
    for (let i = 0; i < size; i++) counts[binomial.sample(random)]++;
    return new Map(counts.map((count, x) => [x, count / size]));
  }
  const binomChart = Charts.mount(binomialPanel, w =>
    Charts.distribution(w, binomial, {
      on: x => x >= 6, sim: frequencies, label: 'Số lần thành công X (n = 10, p = 0,5)',
      alt: 'Phân phối nhị thức. Cột biểu thị xác suất lý thuyết, chấm biểu thị tần suất trong 1.000 lượt.'
    }));

  function renderCatalogTotals() {
    const courses = Courses.ids.map(Courses.get);
    const total = key => courses.reduce((sum, item) => sum + item[key].length, 0);
    document.getElementById('course-size').innerHTML =
      total('lessonIds') + ' bài học <span>·</span> ' +
      total('quizIds') + ' bài tập <span>·</span> ' +
      total('tools') + ' công cụ';
  }

  function renderGraph(id) {
    algebraPanel.hidden = id !== 'dstt';
    binomialPanel.hidden = id !== 'xstk';
    preview.setAttribute('aria-label', id === 'dstt'
      ? 'Đồ thị vectơ b và hình chiếu p. Nhấn để xem phân phối nhị thức.'
      : 'Phân phối nhị thức sau 1.000 lượt mô phỏng. Nhấn để xem đồ thị vectơ.');
    if (id === 'xstk') {
      frequencies = sampleBinomial();
      binomChart.redraw();
    } else {
      renderHeroCanvas();
    }
  }

  function renderCoursePreview() {
    document.body.dataset.courseId = course.id;
    syncNavigation();
    renderGraph(course.id);
  }

  const chooser = document.getElementById('study-choice');
  const begin = document.getElementById('btn-landing-continue');
  // Người đã học thì vào thẳng bài đang dở. Người mới chọn môn trước.
  begin.addEventListener('click', e => {
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    if (window.MathHelpSession?.user?.role === 'instructor') return;
    if (Store.getCurrentUser() && Store.getSummary(course.id).started) return;
    e.preventDefault();
    chooseCourse();
  });
  function openFromLink() {
    if (location.hash !== '#chon-mon') return;
    if (!chooser.open) chooseCourse();
    history.replaceState(history.state, '', FX.pageURL('index.html' + location.search));
  }
  window.addEventListener('hashchange', openFromLink);
  function chooseCourse() {
    const signed = !!Store.getCurrentUser();
    const list = document.getElementById('choice-list');
    list.replaceChildren();
    for (const id of Courses.ids) {
      const item = Courses.get(id);
      const progress = Store.getSummary(id);
      const lesson = signed && progress.started ? progress.lastLessonId : 1;
      const hash = Courses.href(id, '/lesson/' + lesson);
      const choice = document.createElement('a');
      choice.dataset.study = id;
      choice.href = signed ? 'app.html' + hash : FX.loginURL(hash);
      const label = document.createElement('strong');
      label.textContent = item.name;
      const summary = document.createElement('span');
      summary.textContent = item.lessonIds.length + ' bài học · ' + item.quizIds.length + ' câu luyện tập · ' +
        (signed && progress.started ? 'Học tiếp bài ' + lesson : 'Bắt đầu bài 1') + ' →';
      choice.append(label, summary);
      list.append(choice);
    }
    chooser.showModal();
  }
  chooser.addEventListener('click', e => {
    if (e.target === chooser || e.target.closest('.modal-close,a')) chooser.close();
  });
  chooser.addEventListener('close', scheduleGraph);

  function syncNavigation() {
    const signedIn = !!Store.getCurrentUser();
    document.getElementById("try-course").hidden = signedIn;
    const start = document.getElementById("btn-landing-continue");
    const secondary = document.getElementById("btn-landing-register");
    const home = Courses.href(course.id, "/home");
    // Chỉ giữ môn khi người học đã chọn đồ thị của môn đó. Nếu chưa, họ chọn môn sau khi vào.
    const picked = new URLSearchParams(location.search).has('mon');
    const next = picked ? "?next=" + encodeURIComponent(home) : '';
    const progress = Store.getSummary(course.id);
    const resume = signedIn && progress.started;
    start.href = resume ? 'app.html' + Courses.href(course.id, '/lesson/' + progress.lastLessonId) : signedIn ? 'app.html' + home : 'login.html' + next;
    start.textContent = resume ? 'Học tiếp bài ' + progress.lastLessonId + ' →' : 'Bắt đầu học →';
    const teacher = window.MathHelpSession?.user?.role === 'instructor';
    if (teacher) { start.href = 'classes.html'; start.textContent = 'Lớp của tôi →'; }
    if (resume || teacher) start.removeAttribute('aria-haspopup');
    else start.setAttribute('aria-haspopup','dialog');
    secondary.href = signedIn ? "app.html" + Courses.href(course.id, "/roadmap") : "register.html" + next;
    document.querySelectorAll(".nav-auth-btn").forEach(a => {
      a.href = (a.getAttribute("href").includes("register") ? "register.html" : "login.html") +
        next;
    });
    document.querySelector("[data-course-home]").href = "app.html" + home;
    secondary.textContent = signedIn ? "Lộ trình học tập" : "Đăng ký";
  }
  window.addEventListener("pageshow", syncNavigation);
  window.addEventListener("storage", () => {
    const owner = Store.getCurrentUser()?.id;
    if (owner !== noteOwner) {
      fbForm.reset();
      fbStatus.textContent = '';
      noteOwner = owner;
    }
    syncNavigation();
    renderSavedNotes();
  });
  document.addEventListener("click", event => {
    const link = event.target.closest("a");
    if (link?.id === "try-course") return;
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
  let noteOwner = Store.getCurrentUser()?.id;

  function renderSavedNotes() {
    if (!notesList) return;
    document.getElementById('note-scope').textContent = window.MathHelpSession?.user
      ? 'Giữ 15 ghi chú gần nhất trong tài khoản. Giảng viên không xem được ghi chú.'
      : Store.getCurrentUser() ? 'Giữ 15 ghi chú gần nhất trong hồ sơ trình duyệt này.'
      : 'Chưa đăng nhập. 15 ghi chú gần nhất hiển thị cho người dùng chung trình duyệt này.';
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
    fbForm.addEventListener('submit', async (e) => {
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
      if (window.MathHelpSession?.user) {
        const submit = fbForm.querySelector('[type=submit]');
        submit.disabled = true;
        fbStatus.textContent = 'Đang lưu…';
        const ok = await window.MathHelpSession.flush();
        submit.disabled = false;
        if (!ok) {
          fbStatus.textContent = 'Chưa lưu được. Sao chép ghi chú này trước khi tải lại.';
          return;
        }
      }
      if (fbName.value.trim() === name && fbMsg.value.trim() === msg) {
        fbName.value = '';
        fbMsg.value = '';
      }
      fbStatus.innerHTML =
        '<div class="callout callout-ok" style="margin:0;">Đã lưu ghi chú.</div>';
      renderSavedNotes();

    });
  }

  window.addEventListener('mathhelp:statechange', event => {
    if (event.detail?.kind === 'remote') renderSavedNotes();
    syncNavigation();
    renderHeroCanvas();
  });

  document.querySelectorAll('.mini-pill-btn, .studio-scene-btn').forEach(btn => {
    btn.setAttribute('aria-pressed', btn.classList.contains('active'));
  });

  /* -------------------- Init -------------------- */
  renderSavedNotes();
  renderCatalogTotals();
  renderCoursePreview();
  openFromLink();
  // Hướng dẫn hiện một lần, nằm dưới khung để trong khung chỉ có đồ thị.
  const tip = document.getElementById('graph-tip');
  try {
    if (!localStorage.getItem('mh_graph_tip')) {
      const hint = new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting) return;
        hint.disconnect();
        preview.classList.add('first-visit');
        tip.classList.add('show');
        try { localStorage.setItem('mh_graph_tip', '1'); } catch {}
      });
      hint.observe(preview);
      for (const type of ['pointerdown', 'keydown']) {
        preview.addEventListener(type, e => { if (e.key !== 'Tab') tip.classList.remove('show'); });
      }
    }
  } catch {}
})();
