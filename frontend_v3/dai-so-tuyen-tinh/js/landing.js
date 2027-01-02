/* ==========================================================================
   MathHelp — Public Landing Page Logic (index.html)
   Hero Interactive Canvas (Projection, 2x2 SVD & Live 3D Orbit),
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

  const SVD_PRESETS = {
    shear: { A: [[1.4, 0.8], [0, 1]], name: 'Trượt + giãn' },
    spd: { A: [[2.0, 0.8], [0.8, 1.2]], name: 'Đối xứng xác định dương' },
    rank1: { A: [[1.2, 0.9], [1.6, 1.2]], name: 'Hạng 1 (suy biến)' },
    rot: { A: [[1.414, -0.707], [1.414, 0.707]], name: 'Quay 45° + giãn không đều' }
  };

  let previewMode = 'projection';
  let projState = { bx: 2.5, by: 3.0, angleDeg: 25 };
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
        '<span><i class="legend-dot" style="background:#22d3ee;"></i>Trục σ₁u₁</span>' +
        '<span><i class="legend-dot" style="background:#fbbf24;"></i>Trục σ₂u₂</span>' +
        '<span><i class="legend-dot" style="background:#c084fc;"></i>Trục σ₃u₃</span>';
      toolLinkEl.href = 'app.html#/tools/svd';
      toolLinkEl.textContent = 'Mở công cụ →';
    } else if (hero3dScene === 'quadratic3d') {
      legendEl.innerHTML =
        '<span><i class="legend-dot" style="background:#34d399;"></i>Mặt toàn phương z = xᵀAx</span>' +
        '<span><i class="legend-dot" style="background:#fbbf24;"></i>Điểm dừng O(0,0)</span>';
      toolLinkEl.href = 'app.html#/tools/symmetric';
      toolLinkEl.textContent = 'Mở công cụ →';
    } else {
      legendEl.innerHTML =
        '<span><i class="legend-dot" style="background:#fbbf24;"></i>Vector b ∈ ℝ³</span>' +
        '<span><i class="legend-dot" style="background:#22d3ee;"></i>Hình chiếu p ∈ C(A)</span>' +
        '<span><i class="legend-dot" style="background:#fb7185;"></i>Sai số e ⊥ C(A)</span>';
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
      hintEl.textContent = previewMode === 'projection' ? 'Kéo điểm b hoặc thanh trượt' : 'Chọn ma trận mẫu 2×2';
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
        ctx.globalAlpha = phase(.84, 1);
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
      const residual = phase(.61, .9);
      ctx.beginPath();
      ctx.moveTo(toX(px), toY(py));
      ctx.lineTo(toX(px + ex * residual), toY(py + ey * residual));
      ctx.stroke();
      ctx.setLineDash([]);
      if (eNorm > 0.3) {
        ctx.globalAlpha = phase(.8, 1);
        ctx.fillStyle = errColor;
        ctx.font = '700 12px "Segoe UI", system-ui, sans-serif';
        ctx.fillText('e = b − p', Math.max(5, Math.min(w - 60, toX((px + bx) / 2) + 8)), Math.max(14, Math.min(h - 10, toY((py + by) / 2))));
      }
      ctx.restore();

      drawArrow(ctx, toX(0), toY(0), toX(px), toY(py), pColor, 3, 'p', phase(.29, .67));
      drawArrow(ctx, toX(0), toY(0), toX(bx), toY(by), bColor, 2.8, 'b', phase(.05, .43));

      ctx.save();
      const pulse = phase(.43, .92);
      if (pulse > 0 && pulse < 1) {
        ctx.strokeStyle = bColor;
        ctx.globalAlpha = .42 * (1 - pulse);
        ctx.beginPath();
        ctx.arc(toX(bx), toY(by), 6 + 15 * pulse, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = phase(.38, .46);
      ctx.fillStyle = isDark ? '#0f1d38' : '#ffffff';
      ctx.strokeStyle = bColor;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(toX(bx), toY(by), 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      if (updateText) {
        legendEl.innerHTML =
          '<span><i class="legend-dot" style="background:' + bColor + ';"></i>Vector b</span>' +
          '<span><i class="legend-dot" style="background:' + pColor + ';"></i>Hình chiếu p ∈ C(a)</span>' +
          '<span><i class="legend-dot" style="background:' + errColor + ';"></i>Sai số e ⊥ C(a)</span>';

        const dotCheck = Math.abs(ax * ex + ay * ey);
        readoutEl.innerHTML =
          '<strong>p</strong> = (' + MR.fmt(px, 2) + ', ' + MR.fmt(py, 2) + ') · ' +
          '<strong>||e||₂</strong> = ' + MR.fmt(eNorm, 2) + ' · ' +
          '<strong>aᵀe</strong> = ' + MR.fmt(dotCheck, 3);
        toolLinkEl.href = 'app.html#/tools/projection';
        toolLinkEl.textContent = 'Mở công cụ →';
      }
    } else {
      const preset = SVD_PRESETS[svdPresetKey] || SVD_PRESETS.shear;
      const A = preset.A;
      const svdRes = (preset.svd ??= ME.svd(A));
      const ellStroke = isDark ? '#e8694e' : '#e2705a';
      const ax1Color = isDark ? '#5eead4' : '#0f766e';
      const ax2Color = isDark ? '#f2f0eb' : '#2a2b2f';

      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = 'rgba(148, 144, 136, 0.55)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(toX(0), toY(0), scale, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = isDark ? 'rgba(232, 105, 78, 0.16)' : 'rgba(226, 112, 90, 0.14)';
      ctx.strokeStyle = ellStroke;
      ctx.lineWidth = 2.3;
      ctx.beginPath();
      const steps = 96;
      const arc = phase(0, .7);
      for (let i = 0; i <= Math.ceil(steps * arc); i++) {
        const t = Math.min(i / steps, arc) * Math.PI * 2;
        const ux = Math.cos(t);
        const uy = Math.sin(t);
        const tx = A[0][0] * ux + A[0][1] * uy;
        const ty = A[1][0] * ux + A[1][1] * uy;
        if (i === 0) ctx.moveTo(toX(tx), toY(ty));
        else ctx.lineTo(toX(tx), toY(ty));
      }
      if (arc === 1) {
        ctx.closePath();
        ctx.globalAlpha = phase(.7, .95);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
      ctx.stroke();
      ctx.restore();

      const s1 = svdRes.sigmas[0] || 0;
      const s2 = svdRes.sigmas[1] || 0;
      const u1x = svdRes.U[0][0] * s1;
      const u1y = svdRes.U[1][0] * s1;
      const u2x = svdRes.U[0][1] * s2;
      const u2y = svdRes.U[1][1] * s2;

      drawArrow(ctx, toX(0), toY(0), toX(u1x), toY(u1y), ax1Color, 3, 'σ₁u₁', phase(.45, .86));
      if (s2 > 1e-4) {
        drawArrow(ctx, toX(0), toY(0), toX(u2x), toY(u2y), ax2Color, 2.8, 'σ₂u₂', phase(.58, 1));
      }

      if (updateText) {
        const detVal = ME.det(A);
        legendEl.innerHTML =
          '<span><i class="legend-dot" style="background:#94a3b8;"></i>Đường tròn đơn vị</span>' +
          '<span><i class="legend-dot" style="background:' + ellStroke + ';"></i>Ảnh elip A(S¹)</span>' +
          '<span><i class="legend-dot" style="background:' + ax1Color + ';"></i>Bán trục σ₁u₁</span>' +
          '<span><i class="legend-dot" style="background:' + ax2Color + ';"></i>Bán trục σ₂u₂</span>';

        readoutEl.innerHTML =
          '<strong>σ₁</strong> = ' + MR.fmt(s1, 2) + ', <strong>σ₂</strong> = ' + MR.fmt(s2, 2) +
          ' · <strong>r(A)</strong> = ' + svdRes.rank +
          ' · <strong>det(A)</strong> = ' + MR.fmt(detVal, 2);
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
    projState.bx = Math.max(-3.5, Math.min(3.5, Math.round(mx * 10) / 10));
    projState.by = Math.max(-3.5, Math.min(3.5, Math.round(my * 10) / 10));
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
    if (!window.IntersectionObserver) return;
    const active = new Map();
    const painters = new WeakMap();
    let raf = 0, last = 0;
    function tick(now) {
      // Share a single animation clock and cap decorative work at 30 fps.
      if (now - last >= 1000 / 30 - 1) {
        last = now;
        for (const [frame, start] of active) {
          if (!painters.has(frame)) painters.set(frame, createArtTrace(frame));
          painters.get(frame)?.(Math.max(0, now - start) / 1000);
        }
      }
      raf = requestAnimationFrame(tick);
    }
    function sync() {
      const reduced = document.documentElement.classList.contains('reduce-motion');
      if (active.size && !document.hidden && !reduced) {
        if (!raf) raf = requestAnimationFrame(tick);
      } else {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    }
    const observer = new IntersectionObserver(entries => {
      for (const { target, isIntersecting } of entries) {
        const thumb = target.querySelector('.studio-scene-thumb');
        const frame = thumb || target;
        if (isIntersecting) active.set(frame, performance.now());
        else active.delete(frame);
        if (thumb) target.classList.toggle('in-view', isIntersecting);
      }
      sync();
    }, { rootMargin: '-64px 0px 0px' }); // Exclude the sticky navigation bar.
    document.querySelectorAll('.studio-scene-btn, .tool-art-wrap').forEach(el => observer.observe(el));
    document.addEventListener('visibilitychange', sync);
    new MutationObserver(sync).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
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
  window.addEventListener("storage", renderSavedNotes);
  window.addEventListener("pageshow", renderSavedNotes);
  initArtMotion();
  startTrace();
})();
