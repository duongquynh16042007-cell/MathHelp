/* ==========================================================================
   MathHelp — Public Landing Page Logic (index.html)
   Hero Interactive Canvas (Gradient, Polar Area & Live 3D Orbit),
   Dedicated 3D Interactive Studio, Navigation & Feedback Form
   ========================================================================== */
(function () {
  'use strict';

  const ME = window.MathEngine;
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

  /* -------------------- 2. Hero Interactive Canvas + 3D Tab -------------------- */
  const heroCanvas = document.getElementById('hero-canvas');
  const hero3dCanvas = document.getElementById('hero-3d-canvas');
  const ctx = heroCanvas ? heroCanvas.getContext('2d') : null;
  const readoutEl = document.getElementById('hero-readout');
  const legendEl = document.getElementById('hero-legend');
  const toolLinkEl = document.getElementById('hero-tool-link');
  const hintEl = document.getElementById('hero-preview-hint');
  const controlsProj = document.getElementById('controls-proj');
  const controlsSvd = document.getElementById('controls-svd');
  const controls3d = document.getElementById('controls-3d');

  const bxSlider = document.getElementById('hp-bx');
  const bySlider = document.getElementById('hp-by');
  const angleSlider = document.getElementById('hp-angle');
  const bxVal = document.getElementById('hp-bx-val');
  const byVal = document.getElementById('hp-by-val');
  const angleVal = document.getElementById('hp-angle-val');

  let previewMode = 'projection';
  let projState = { bx: 1.2, by: 1.0, angleDeg: 35 };
  let svdPresetKey = 'shear';
  let hero3dScene = 'projection3d';
  let hero3dInstance = null;
  let isDraggingB = false;

  // Reveal the construction once per selection without changing the input data.
  let traceFrame = 0;
  let traceTime = 1;

  function phase(from, to) {
    const t = Math.max(0, Math.min(1, (traceTime - from) / (to - from)));
    return t * t * (3 - 2 * t);
  }

  function stopTrace() {
    cancelAnimationFrame(traceFrame);
    traceTime = 1;
  }

  function startTrace() {
    stopTrace();
    const reduced = () => document.hidden || document.documentElement.classList.contains('reduce-motion');
    if (previewMode === 'model3d' || reduced()) {
      renderHeroCanvas();
      return;
    }
    const duration = previewMode === 'projection' ? 1100 : 820;
    const start = performance.now();
    traceTime = 0;
    renderHeroCanvas();
    function tick(now) {
      traceTime = reduced() ? 1 : Math.min(1, Math.max(0, now - start) / duration);
      paintPlot(false);
      if (traceTime < 1) traceFrame = requestAnimationFrame(tick);
    }
    traceFrame = requestAnimationFrame(tick);
  }

  function drawArrow(c, x0, y0, x1, y1, color, width, label, progress) {
    if (progress === 0) return;
    const dx = x1 - x0;
    const dy = y1 - y0;
    const len = Math.hypot(dx, dy);
    c.save();
    c.strokeStyle = color;
    c.fillStyle = color;
    c.lineWidth = width;
    if (progress < 1) {
      c.beginPath();
      c.moveTo(x0, y0);
      c.lineTo(x0 + dx * progress, y0 + dy * progress);
      c.stroke();
      c.restore();
      return;
    }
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

    if (label) {
      c.font = '700 12px "Segoe UI", system-ui, sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(label, x1 + Math.cos(ang) * 14, y1 + Math.sin(ang) * 14);
    }
    c.restore();
  }

  function getCanvasMetrics(rect) {
    const w = rect.width;
    const h = rect.height;
    const scale = Math.min(w, h) / 9.25;
    return { w, h, cx: w / 2, cy: h / 2, scale };
  }

  function syncHero3DMeta() {
    if (hero3dScene === 'svd3d') {
      legendEl.innerHTML =
        '<span><i class="legend-dot" style="background:#0f766e;"></i>Tổng Riemann ∬</span>' +
        '<span><i class="legend-dot" style="background:#e2705a;"></i>Vi phân dV = r dr dθ dz / ρ²sinφ</span>';
      toolLinkEl.href = 'app.html#/tools/svd';
      toolLinkEl.textContent = 'Mở công cụ →';
    } else if (hero3dScene === 'quadratic3d') {
      legendEl.innerHTML =
        '<span><i class="legend-dot" style="background:#e2705a;"></i>Mặt f(x, y) &amp; đường mức</span>' +
        '<span><i class="legend-dot" style="background:#0f766e;"></i>Ràng buộc g(x, y) = 0</span>';
      toolLinkEl.href = 'app.html#/tools/symmetric';
      toolLinkEl.textContent = 'Mở công cụ →';
    } else {
      legendEl.innerHTML =
        '<span><i class="legend-dot" style="background:#0f766e;"></i>Mặt cong z = f(x, y)</span>' +
        '<span><i class="legend-dot" style="background:#e2705a;"></i>Tiếp diện &amp; pháp tuyến n</span>' +
        '<span><i class="legend-dot" style="background:#2a2b2f;"></i>Vectơ gradient ∇f</span>';
      toolLinkEl.href = 'app.html#/tools/projection';
      toolLinkEl.textContent = 'Mở công cụ →';
    }
  }

  function renderHeroCanvas() {
    if (previewMode === 'model3d') {
      if (heroCanvas) heroCanvas.hidden = true;
      if (hero3dCanvas) hero3dCanvas.hidden = false;
      if (hintEl) hintEl.textContent = 'Kéo xoay 360° trên mô hình 3D';
      if (!hero3dInstance && M3D && hero3dCanvas) {
        hero3dInstance = M3D.mount(hero3dCanvas, {
          scene: hero3dScene,
          autoRotate: true,
          interactive: true,
          onStats: (html) => {
            if (previewMode === 'model3d' && readoutEl) readoutEl.innerHTML = html;
          }
        });
      } else if (hero3dInstance) {
        hero3dInstance.setScene(hero3dScene);
      }
      syncHero3DMeta();
      return;
    }

    if (heroCanvas) heroCanvas.hidden = false;
    if (hero3dCanvas) hero3dCanvas.hidden = true;
    if (hintEl) {
      hintEl.textContent = previewMode === 'projection' ? 'Kéo điểm P₀ hoặc thanh trượt' : 'Chọn trường vectơ mẫu';
    }

    paintPlot(true);
  }

  // Animation frames only draw pixels. Update the live result and legend once.
  function paintPlot(updateText) {
    if (!heroCanvas || !ctx) return;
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

    const { w, h, cx, cy, scale } = getCanvasMetrics(rect);
    const toX = (x) => cx + x * scale;
    const toY = (y) => cy - y * scale;
    const isDark = document.documentElement.dataset.theme === 'dark';

    ctx.fillStyle = isDark ? '#0f1012' : '#f9f7f2';
    // Cover the rounded backing pixels as well, so the edge never darkens on redraw.
    ctx.fillRect(0, 0, tw / dpr, th / dpr);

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

    if (previewMode === 'projection') {
      // Contour map of f(x, y) = 0.35*(x^2 + 1.4*y^2) + gradient & directional derivative u
      const x0 = projState.bx;
      const y0 = projState.by;
      const rad = (projState.angleDeg * Math.PI) / 180;
      const ux = Math.cos(rad);
      const uy = Math.sin(rad);
      const gx = 0.7 * x0;
      const gy = 0.98 * y0;
      const gNorm = Math.hypot(gx, gy);
      const dfds = gx * ux + gy * uy;
      const fColor = isDark ? 'rgba(94, 234, 212, 0.34)' : 'rgba(15, 118, 110, 0.30)';
      const gradColor = isDark ? '#ff9d84' : '#b23d25';
      const uColor = isDark ? '#5eead4' : '#0f766e';
      const pColor = isDark ? '#f2f0eb' : '#2a2b2f';

      // Elliptic level curves
      ctx.save();
      ctx.strokeStyle = fColor;
      ctx.lineWidth = 1.25;
      for (const c of [0.25, 0.7, 1.35, 2.2, 3.3, 4.6]) {
        ctx.beginPath();
        for (let i = 0; i <= 72; i++) {
          const a = (i / 72) * Math.PI * 2;
          const rx = Math.sqrt(c / 0.35) * Math.cos(a);
          const ry = Math.sqrt(c / 0.49) * Math.sin(a);
          if (i === 0) ctx.moveTo(toX(rx), toY(ry));
          else ctx.lineTo(toX(rx), toY(ry));
        }
        ctx.stroke();
      }
      ctx.restore();

      // Current level curve through P₀
      const c0 = 0.35 * x0 * x0 + 0.49 * y0 * y0;
      if (c0 > 0.01) {
        ctx.save();
        ctx.strokeStyle = isDark ? '#5eead4' : '#0f766e';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        for (let i = 0; i <= 72; i++) {
          const a = (i / 72) * Math.PI * 2;
          const rx = Math.sqrt(c0 / 0.35) * Math.cos(a);
          const ry = Math.sqrt(c0 / 0.49) * Math.sin(a);
          if (i === 0) ctx.moveTo(toX(rx), toY(ry));
          else ctx.lineTo(toX(rx), toY(ry));
        }
        ctx.stroke();
        ctx.restore();
      }

      // Unit direction vector u and gradient vector ∇f at P₀
      drawArrow(ctx, toX(x0), toY(y0), toX(x0 + ux * 1.15), toY(y0 + uy * 1.15), uColor, 2.6, 'u', phase(.15, .65));
      const gScale = gNorm > 0.05 ? Math.min(1.85, gNorm) / gNorm : 0;
      if (gNorm > 0.05) {
        drawArrow(ctx, toX(x0), toY(y0), toX(x0 + gx * gScale), toY(y0 + gy * gScale), gradColor, 3, '∇f', phase(.35, .9));
      }

      ctx.fillStyle = isDark ? '#0f1012' : '#ffffff';
      ctx.strokeStyle = pColor;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(toX(x0), toY(y0), 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      if (updateText) {
        legendEl.innerHTML =
          '<span><i class="legend-dot" style="background:' + uColor + ';"></i>Đường mức &amp; hướng u</span>' +
          '<span><i class="legend-dot" style="background:' + gradColor + ';"></i>Gradient ∇f ⊥ đường mức</span>' +
          '<span><i class="legend-dot" style="background:' + pColor + ';"></i>Điểm P₀</span>';
        readoutEl.innerHTML =
          '<strong>∇f</strong> = (' + MR.fmt(gx, 2) + ', ' + MR.fmt(gy, 2) + ') · ' +
          '<strong>D<sub>u</sub>f</strong> = ' + MR.fmt(dfds, 2) + ' · ' +
          '<strong>|∇f|</strong> = ' + MR.fmt(gNorm, 2);
        toolLinkEl.href = 'app.html#/tools/projection';
        toolLinkEl.textContent = 'Mở công cụ →';
      }
    } else {
      const fKey = ME.VECTOR_FIELDS[svdPresetKey] ? svdPresetKey : 'shear';
      const vf = ME.evalVectorField(fKey, 1.8);
      const fld = vf.field;
      const strokeCol = isDark ? '#e8694e' : '#e2705a';
      const vecCol = isDark ? '#5eead4' : '#0f766e';

      // Closed oriented boundary circle C (r = 1.8)
      ctx.save();
      ctx.fillStyle = isDark ? 'rgba(232,105,78,0.12)' : 'rgba(226,112,90,0.12)';
      ctx.strokeStyle = strokeCol;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(toX(0), toY(0), 1.8 * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Vector field quiver
      for (let gx = -3; gx <= 3; gx += 1) {
        for (let gy = -3; gy <= 3; gy += 1) {
          if (Math.hypot(gx, gy) < 0.3) continue;
          const mx = fld.M(gx, gy);
          const my = fld.N(gx, gy);
          const mlen = Math.hypot(mx, my) || 1;
          const drawLen = Math.min(0.62, 0.22 + 0.08 * mlen) * phase(0.1, 0.85);
          drawArrow(ctx, toX(gx), toY(gy), toX(gx + (mx / mlen) * drawLen), toY(gy + (my / mlen) * drawLen), vecCol, 1.6, '', 1);
        }
      }

      if (updateText) {
        legendEl.innerHTML =
          '<span><i class="legend-dot" style="background:' + vecCol + ';"></i>Trường ' + MR.escapeHTML(fld.expr) + '</span>' +
          '<span><i class="legend-dot" style="background:' + strokeCol + ';"></i>Đường cong kín C (r = 1.8)</span>';
        readoutEl.innerHTML =
          '<strong>∂N/∂x − ∂M/∂y</strong> = ' + MR.fmt(fld.curl, 2) +
          ' · <strong>div F</strong> = ' + MR.fmt(fld.div, 2) +
          ' · <strong>∮ F·dR</strong> = ' + MR.fmt(vf.circulation, 2);
        toolLinkEl.href = 'app.html#/tools/svd';
        toolLinkEl.textContent = 'Mở công cụ →';
      }
    }

    ctx.fillStyle = isDark ? '#f1f5f9' : '#0f172a';
    ctx.beginPath();
    ctx.arc(toX(0), toY(0), 3, 0, Math.PI * 2);
    ctx.fill();
  }

  function updateBFromPointer(clientX, clientY) {
    stopTrace();
    const rect = heroCanvas.getBoundingClientRect();
    const { cx, cy, scale } = getCanvasMetrics(rect);
    const mx = (clientX - rect.left - cx) / scale;
    const my = -(clientY - rect.top - cy) / scale;
    projState.bx = Math.max(-2.6, Math.min(2.6, Math.round(mx * 10) / 10));
    projState.by = Math.max(-2.6, Math.min(2.6, Math.round(my * 10) / 10));
    bxSlider.value = String(projState.bx);
    bySlider.value = String(projState.by);
    bxVal.textContent = MR.fmt(projState.bx, 1);
    byVal.textContent = MR.fmt(projState.by, 1);
    renderHeroCanvas();
  }

  if (heroCanvas) {
    heroCanvas.addEventListener('pointerdown', (e) => {
      if (previewMode !== 'projection') return;
      isDraggingB = true;
      heroCanvas.setPointerCapture(e.pointerId);
      updateBFromPointer(e.clientX, e.clientY);
    });
    heroCanvas.addEventListener('pointermove', (e) => {
      if (!isDraggingB || previewMode !== 'projection') return;
      updateBFromPointer(e.clientX, e.clientY);
    });
    heroCanvas.addEventListener('pointercancel', () => { isDraggingB = false; });
    heroCanvas.addEventListener('pointerup', () => {
      isDraggingB = false;
    });
  }

  [bxSlider, bySlider, angleSlider].forEach((sl) => {
    if (!sl) return;
    sl.addEventListener('input', () => {
      stopTrace();
      projState.bx = Number(bxSlider.value);
      projState.by = Number(bySlider.value);
      projState.angleDeg = Number(angleSlider.value);
      bxVal.textContent = MR.fmt(projState.bx, 1);
      byVal.textContent = MR.fmt(projState.by, 1);
      angleVal.textContent = projState.angleDeg + '°';
      renderHeroCanvas();
    });
  });

  const tabs = [...document.querySelectorAll('.preview-tab')];
  tabs.forEach((tab, index) => {
    tab.addEventListener('keydown', e => {
      const target = {ArrowRight: (index + 1) % tabs.length, ArrowLeft: (index + tabs.length - 1) % tabs.length, Home: 0, End: tabs.length - 1}[e.key];
      if (target === undefined) return;
      e.preventDefault();
      tabs[target].focus();
      tabs[target].click();
    });
    tab.addEventListener('click', () => {
      previewMode = tab.dataset.previewMode;
      document.getElementById('preview-panel').setAttribute('aria-labelledby',tab.id);
      readoutEl.setAttribute('aria-live', previewMode === 'model3d' ? 'off' : 'polite');
      document.querySelectorAll('.preview-tab').forEach((t) => {
        const active = t === tab;
        t.tabIndex = active ? 0 : -1;
        t.classList.toggle('active', active);
        t.setAttribute('aria-selected', String(active));
      });
      if (controlsProj) controlsProj.hidden = previewMode !== 'projection';
      if (controlsSvd) controlsSvd.hidden = previewMode !== 'svd';
      if (controls3d) controls3d.hidden = previewMode !== 'model3d';
      startTrace();
    });
  });

  document.querySelectorAll('[data-svd-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      svdPresetKey = btn.dataset.svdPreset;
      document.querySelectorAll('[data-svd-preset]').forEach((b) => {
        b.classList.toggle('active', b === btn);
        b.setAttribute('aria-pressed', b === btn);
      });
      startTrace();
    });
  });

  document.querySelectorAll('[data-hero3d-scene]').forEach((btn) => {
    btn.addEventListener('click', () => {
      hero3dScene = btn.dataset.hero3dScene;
      document.querySelectorAll('[data-hero3d-scene]').forEach((b) => {
        b.classList.toggle('active', b === btn);
        b.setAttribute('aria-pressed', b === btn);
      });
      renderHeroCanvas();
    });
  });

  if (typeof ResizeObserver !== 'undefined' && heroCanvas) {
    new ResizeObserver(renderHeroCanvas).observe(heroCanvas.parentElement);
  } else {
    window.addEventListener('resize', renderHeroCanvas);
  }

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
      studioPresetBox.parentElement.hidden = scene === 'projection3d' || scene === 'crystal3d';
      if (scene === 'svd3d') {
        studioOpenTool.href = 'app.html#/tools/svd';
        studioOpenTool.textContent = 'Mở công cụ →';
        studioPresetBox.innerHTML =
          '<button type="button" class="mini-pill-btn active" data-st-preset="ellipsoid">Descartes (Tổng Riemann)</button>' +
          '<button type="button" class="mini-pill-btn" data-st-preset="pancake">Tọa độ trụ (J = r)</button>' +
          '<button type="button" class="mini-pill-btn" data-st-preset="needle">Tọa độ cầu (J = ρ² sin φ)</button>';
      } else if (scene === 'quadratic3d') {
        studioOpenTool.href = 'app.html#/tools/symmetric';
        studioOpenTool.textContent = 'Mở công cụ →';
        studioPresetBox.innerHTML =
          '<button type="button" class="mini-pill-btn active" data-st-preset="spd">Lagrange trên x² + y² = 1</button>' +
          '<button type="button" class="mini-pill-btn" data-st-preset="saddle">Điểm yên ngựa (D &lt; 0)</button>' +
          '<button type="button" class="mini-pill-btn" data-st-preset="semidef">Trường hợp suy biến (D = 0)</button>';
      } else if (scene === 'crystal3d') {
        studioOpenTool.href = 'app.html#/lesson/12';
        studioOpenTool.textContent = 'Xem Bài 12 →';
        studioPresetBox.replaceChildren();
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

  // Trace each illustration in its original 1344 × 756 coordinate system.
  // Both card sizes use object-fit: cover, including the cropped mobile thumbnails.
  function createArtTrace(frame) {
    const button = frame.closest('[data-studio-scene]');
    const scene = button?.dataset.studioScene || frame.dataset.art;
    const layer = document.createElement('canvas');
    layer.width = button ? 256 : 1008;
    layer.height = layer.width * 9 / 16;
    layer.className = 'art-trace';
    layer.setAttribute('aria-hidden', 'true');
    const c = layer.getContext('2d');
    if (!c) return;
    frame.append(layer);
    c.scale(layer.width / 1344, layer.width / 1344);
    c.lineCap = 'round';
    const weight = button ? 2.25 : 1;
    const tau = Math.PI * 2;
    const cyan = '#56eaff', gold = '#ffbc47', mint = '#46ffc9';

    function light(x, y, color, radius, opacity) {
      const r = radius * weight;
      const halo = c.createRadialGradient(x, y, 0, x, y, r);
      halo.addColorStop(0, '#fff');
      halo.addColorStop(.15, color);
      halo.addColorStop(1, color + '00');
      c.globalAlpha = opacity;
      c.fillStyle = halo;
      c.fillRect(x - r, y - r, 2 * r, 2 * r);
    }

    // Draw a short fading tail along a parametric curve, ending in a bright point.
    function trail(point, t, color, length, strength = 1) {
      let [x, y] = point(t - length);
      c.strokeStyle = color;
      for (let i = 1; i <= 18; i++) {
        const u = i / 18;
        c.beginPath();
        c.moveTo(x, y);
        [x, y] = point(t - length * (1 - u));
        c.lineTo(x, y);
        c.lineWidth = (2 + u * 6) * weight;
        c.globalAlpha = strength * u * u;
        c.stroke();
      }
      light(x, y, color, 40, strength);
      light(x, y, '#ffffff', 13, strength);
    }

    function ring(x, y, rx, ry, color, opacity) {
      c.globalAlpha = opacity;
      c.strokeStyle = color;
      c.lineWidth = 4 * weight;
      c.beginPath();
      c.ellipse(x, y, rx, ry, 0, 0, tau);
      c.stroke();
    }

    function projection(time) {
      const t = time % 3.6;
      function beam(x, y, dx, dy, u, color) {
        if (u <= 0 || u >= 1) return;
        const fade = Math.min(1, u * 6, (1 - u) * 7);
        trail(k => [x + dx * k, y + dy * k], u, color, Math.min(.56, u), fade);
      }
      // b, then the perpendicular and projected components meet at p.
      beam(507, 398, 381, -273, t / 1.22, gold);
      beam(888, 125, -6, 347, (t - 1.12) / 1.13, '#ff788e');
      beam(507, 398, 375, 74, (t - .83) / 1.42, cyan);
      const u = (t - 2.08) / 1.52;
      if (u > 0) {
        light(882, 472, cyan, 78, Math.sin(Math.PI * u));
        ring(882, 472, 130 * u, 43 * u, cyan, Math.sin(Math.PI * u) * (1 - u));
      }
    }

    function svd(t) {
      // The tilted ellipse and the sphere's equator have different projected axes.
      trail(a => [672 + 190 * Math.cos(a) + 86 * Math.sin(a),
                  378 - 174 * Math.cos(a) + 94 * Math.sin(a)], tau * t / 4.8, cyan, 1.5);
      trail(a => [672 + 276 * Math.cos(a), 383 + 77 * Math.sin(a)],
        Math.PI - tau * t / 5.6, '#d79aff', 1.35);
      light(672, 378, '#9defff', 62, .4 + .3 * Math.sin(t * 3));
    }

    function quadratic(t) {
      // Circular level sets rise on z = r² and project to horizontal ellipses.
      for (const offset of [0, .5]) {
        const u = (t / 4.6 + offset) % 1;
        const r = .16 + .84 * u;
        const y = 560 - 318 * r * r;
        const alpha = Math.sin(Math.PI * u);
        ring(672, y, 415 * r, 117 * r, mint, .8 * alpha);
        ring(672, 590, 415 * r, 119 * r, cyan, .5 * alpha);
      }
      trail(a => [672 + 415 * Math.cos(a), 242 + 117 * Math.sin(a)], tau * t / 5.4, cyan, 1.1);
      light(669, 468, gold, 76, .48 + .4 * Math.sin(t * 2.8));
    }

    const draw = { projection3d: projection, svd3d: svd, quadratic3d: quadratic }[scene];
    return time => {
      c.clearRect(0, 0, 1344, 756);
      draw(time);
    };
  }

  function initArtMotion() {
    // Images in assets/images/ are dedicated 3D renders for Multivariable Calculus;
    // keep static card artwork crisp without mismatched linear-algebra overlays.
  }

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
  initArtMotion();
  startTrace();
})();
