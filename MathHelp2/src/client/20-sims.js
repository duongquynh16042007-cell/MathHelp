  /* ========================================================================
     4. REAL-TIME CANVAS 3D & 2D SIMULATION ENGINES (Zero External Libs)
     ======================================================================== */
  let activeCleanups = [];
  function registerCleanup(fn) { activeCleanups.push(fn); }
  function runCleanups() {
    while (activeCleanups.length) {
      const fn = activeCleanups.pop();
      try { fn(); } catch (e) {}
    }
  }

  function getPalette() {
    const dark = document.documentElement.getAttribute('data-theme') === 'dark';
    return dark ? {
      bg: '#0f1826', grid: 'rgba(130, 165, 205, 0.16)', axis: '#7d93ae',
      ink: '#edf3fa', muted: '#9cb0c8',
      mint: '#2bc48f', mintFill: 'rgba(43, 196, 143, 0.22)',
      blue: '#60a5fa', blueFill: 'rgba(96, 165, 250, 0.22)',
      amber: '#f59e0b', amberFill: 'rgba(245, 158, 11, 0.22)',
      violet: '#a78bfa', violetFill: 'rgba(167, 139, 250, 0.22)',
      rose: '#fb7185', roseFill: 'rgba(251, 113, 133, 0.24)'
    } : {
      bg: '#faf8f1', grid: 'rgba(120, 112, 96, 0.20)', axis: '#6d7885',
      ink: '#18222d', muted: '#5c6978',
      mint: '#168663', mintFill: 'rgba(22, 134, 99, 0.20)',
      blue: '#1d5fd6', blueFill: 'rgba(29, 95, 214, 0.18)',
      amber: '#c46b09', amberFill: 'rgba(196, 107, 9, 0.18)',
      violet: '#6d34c9', violetFill: 'rgba(109, 52, 201, 0.18)',
      rose: '#c92a42', roseFill: 'rgba(201, 42, 66, 0.20)'
    };
  }

  function setupHiDPI(canvas) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(240, Math.round(rect.width || canvas.clientWidth || 520));
    const h = Math.max(220, Math.round(rect.height || canvas.clientHeight || 320));
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, w, h };
  }

  function drawArrow2D(ctx, x1, y1, x2, y2, color, width, dashed) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = width || 2.4;
    if (dashed) ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.setLineDash([]);
    const ang = Math.atan2(y2 - y1, x2 - x1);
    const len = Math.hypot(x2 - x1, y2 - y1);
    if (len > 8) {
      const hl = Math.min(10, len * 0.35);
      ctx.beginPath();
      ctx.moveTo(x2, y2);
      ctx.lineTo(x2 - hl * Math.cos(ang - 0.42), y2 - hl * Math.sin(ang - 0.42));
      ctx.lineTo(x2 - hl * Math.cos(ang + 0.42), y2 - hl * Math.sin(ang + 0.42));
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  function drawBadge(ctx, x, y, text, color, bg) {
    ctx.save();
    ctx.font = '700 11.5px ui-monospace, Menlo, Consolas, monospace';
    const tw = ctx.measureText(text).width;
    const padX = 5, padY = 3;
    // Giữ nhãn trong khung và không chui xuống dưới các nút nổi phía trên.
    const box = ctx.canvas;
    const top = box.parentElement && box.parentElement.querySelector('.stage-overlay-top') ? 64 : 18;
    x = Math.max(padX + 3, Math.min(x, box.clientWidth - tw - padX - 3));
    y = Math.max(top, Math.min(y, box.clientHeight - 9));
    ctx.fillStyle = bg || 'rgba(255,255,255,0.88)';
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(x - padX, y - 11 - padY, tw + padX * 2, 16 + padY, 4) : ctx.rect(x - padX, y - 11 - padY, tw + padX * 2, 16 + padY);
    ctx.fill();
    ctx.fillStyle = color;
    ctx.fillText(text, x, y + 1);
    ctx.restore();
  }

  /** Chú thích chung của hình: một dòng ở đáy khung, tự thu nhỏ cho vừa màn hình hẹp. */
  function drawCaption(ctx, w, h, text, color, bg) {
    ctx.save();
    const font = (px) => '700 ' + px + 'px ui-monospace, Menlo, Consolas, monospace';
    ctx.font = font(11.5);
    const px = Math.min(11.5, 11.5 * (w - 24) / ctx.measureText(text).width);
    ctx.font = font(px);
    const tw = ctx.measureText(text).width;
    ctx.fillStyle = bg;
    ctx.fillRect((w - tw) / 2 - 5, h - 25, tw + 10, 19);
    ctx.fillStyle = color;
    ctx.fillText(text, (w - tw) / 2, h - 11);
    ctx.restore();
  }

  // ---- 4A. MAIN 3D PERSPECTIVE SPACE SIMULATOR (Real 3x3 matrix multiplication) ----
  function mount3DSim(canvas, opts) {
    const o = opts || {};
    let M = (o.M || [[1,0,0],[0,1,0],[0,0,1]]).map((r) => r.slice());
    let v = (o.v || [1, 1, 1]).slice();
    let yaw = o.yaw !== undefined ? o.yaw : -2.18;
    let pitch = o.pitch !== undefined ? o.pitch : 0.42;
    let zoom = o.zoom || 1;
    let showGrid = o.showGrid !== undefined ? o.showGrid : true;
    let t = appState.reduceMotion ? 1 : (o.startT !== undefined ? o.startT : 0);
    let playing = !appState.reduceMotion && (o.autoplay !== false);
    let dragging = false, lastX = 0, lastY = 0;
    let rafId = null, lastTs = 0, destroyed = false;

    const unitCorners = [
      [0,0,0],[1,0,0],[1,1,0],[0,1,0],
      [0,0,1],[1,0,1],[1,1,1],[0,1,1]
    ];
    const cubeFaces = [
      [0,1,2,3], [4,5,6,7], [0,1,5,4],
      [2,3,7,6], [0,3,7,4], [1,2,6,5]
    ];
    const cubeEdges = [
      [0,1],[1,2],[2,3],[3,0],
      [4,5],[5,6],[6,7],[7,4],
      [0,4],[1,5],[2,6],[3,7]
    ];

    function interpM(alpha) {
      const a = Math.max(0, Math.min(1, alpha));
      return [
        [1 - a + a * M[0][0], a * M[0][1], a * M[0][2]],
        [a * M[1][0], 1 - a + a * M[1][1], a * M[1][2]],
        [a * M[2][0], a * M[2][1], 1 - a + a * M[2][2]]
      ];
    }

    function project(pt, w, h) {
      const cx = Math.cos(yaw), sx = Math.sin(yaw);
      const cp = Math.cos(pitch), sp = Math.sin(pitch);
      const x1 = pt[0] * cx - pt[1] * sx;
      const y1 = pt[0] * sx + pt[1] * cx;
      const z1 = pt[2];
      const depth = y1 * cp - z1 * sp;
      const up = y1 * sp + z1 * cp;
      const dist = 10.5;
      const persp = dist / Math.max(2.2, dist + depth);
      const baseScale = Math.min(w, h) * 0.165 * zoom;
      return {
        x: w * 0.5 + x1 * baseScale * persp,
        y: h * 0.54 - up * baseScale * persp,
        depth: depth
      };
    }

    function notifyTelemetry() {
      if (typeof o.onTelemetry !== 'function') return;
      const Av = mul3v(M, v);
      const d = det3(M);
      const rk = rankMatrix(M);
      o.onTelemetry({
        M: M, v: v, Av: Av, det: d, rank: rk, t: t, playing: playing,
        e1: mul3v(M, [1,0,0]), e2: mul3v(M, [0,1,0]), e3: mul3v(M, [0,0,1])
      });
    }

    function render() {
      if (destroyed) return;
      const { ctx, w, h } = setupHiDPI(canvas);
      const pal = getPalette();
      ctx.fillStyle = pal.bg;
      ctx.fillRect(0, 0, w, h);

      const Mt = interpM(t);
      const dFinal = det3(M);

      // 1. Optional xy floor grid
      if (showGrid) {
        ctx.save();
        ctx.strokeStyle = pal.grid;
        ctx.lineWidth = 1;
        for (let g = -2; g <= 2; g++) {
          const p1 = project([g, -2, 0], w, h), p2 = project([g, 2, 0], w, h);
          ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
          const q1 = project([-2, g, 0], w, h), q2 = project([2, g, 0], w, h);
          ctx.beginPath(); ctx.moveTo(q1.x, q1.y); ctx.lineTo(q2.x, q2.y); ctx.stroke();
        }
        ctx.restore();
      }

      // 2. Coordinate axes x, y, z
      const O = project([0,0,0], w, h);
      const axes = [
        { p: [2.45,0,0], n: [-1.8,0,0], lbl: 'x', col: pal.rose },
        { p: [0,2.45,0], n: [0,-1.8,0], lbl: 'y', col: pal.mint },
        { p: [0,0,2.35], n: [0,0,-1.4], lbl: 'z', col: pal.blue }
      ];
      axes.forEach((ax) => {
        const pn = project(ax.n, w, h), pp = project(ax.p, w, h);
        ctx.save();
        ctx.strokeStyle = pal.axis;
        ctx.globalAlpha = 0.45;
        ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(pn.x, pn.y); ctx.lineTo(pp.x, pp.y); ctx.stroke();
        ctx.restore();
        drawArrow2D(ctx, O.x, O.y, pp.x, pp.y, pal.axis, 1.5, false);
        ctx.save();
        ctx.font = '800 12px ui-monospace, Menlo, monospace';
        ctx.fillStyle = ax.col;
        ctx.fillText(ax.lbl, pp.x + 5, pp.y + 4);
        ctx.restore();
      });

      // 3. Original reference unit cube (dashed)
      const origProj = unitCorners.map((c) => project(c, w, h));
      ctx.save();
      ctx.strokeStyle = pal.axis;
      ctx.globalAlpha = 0.4;
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1.15;
      cubeEdges.forEach(([a, b]) => {
        ctx.beginPath(); ctx.moveTo(origProj[a].x, origProj[a].y); ctx.lineTo(origProj[b].x, origProj[b].y); ctx.stroke();
      });
      ctx.restore();

      // 4. Transformed unit cube M(t)([0,1]^3) — depth-sorted faces
      const transCorners = unitCorners.map((c) => mul3v(Mt, c));
      const transProj = transCorners.map((c) => project(c, w, h));
      const faceFill = isZeroDet(dFinal, M) ? pal.amberFill : (dFinal < 0 ? pal.roseFill : pal.mintFill);
      const faceStroke = isZeroDet(dFinal, M) ? pal.amber : (dFinal < 0 ? pal.rose : pal.mint);

      const sortedFaces = cubeFaces.map((idxs) => {
        const avgD = (transProj[idxs[0]].depth + transProj[idxs[1]].depth + transProj[idxs[2]].depth + transProj[idxs[3]].depth) / 4;
        return { idxs, avgD };
      }).sort((a, b) => b.avgD - a.avgD);

      sortedFaces.forEach((f) => {
        ctx.save();
        ctx.beginPath();
        f.idxs.forEach((idx, k) => {
          if (k === 0) ctx.moveTo(transProj[idx].x, transProj[idx].y);
          else ctx.lineTo(transProj[idx].x, transProj[idx].y);
        });
        ctx.closePath();
        ctx.fillStyle = faceFill;
        ctx.fill();
        ctx.strokeStyle = faceStroke;
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.restore();
      });

      // 5. Basis vectors M(t)e1, M(t)e2, M(t)e3
      const basisDefs = [
        { vec: mul3v(Mt, [1,0,0]), lbl: 'Ae₁', col: pal.rose },
        { vec: mul3v(Mt, [0,1,0]), lbl: 'Ae₂', col: pal.mint },
        { vec: mul3v(Mt, [0,0,1]), lbl: 'Ae₃', col: pal.blue }
      ];
      basisDefs.forEach((b) => {
        const bp = project(b.vec, w, h);
        drawArrow2D(ctx, O.x, O.y, bp.x, bp.y, b.col, 2.5, false);
        ctx.save();
        ctx.font = '700 11px ui-monospace, Menlo, monospace';
        ctx.fillStyle = b.col;
        ctx.fillText(b.lbl, bp.x + 5, bp.y - 4);
        ctx.restore();
      });

      // 6. Input vector v (dashed) & transformed Av (bold violet/amber)
      const vp = project(v, w, h);
      drawArrow2D(ctx, O.x, O.y, vp.x, vp.y, pal.amber, 2.1, true);
      drawBadge(ctx, vp.x + 6, vp.y + 4, 'v', pal.amber, pal.bg);

      const vt = mul3v(Mt, v);
      const vtp = project(vt, w, h);
      drawArrow2D(ctx, O.x, O.y, vtp.x, vtp.y, pal.violet, 3.2, false);
      ctx.save();
      ctx.fillStyle = pal.violet;
      ctx.beginPath(); ctx.arc(vtp.x, vtp.y, 4.2, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      drawBadge(ctx, vtp.x + 7, vtp.y - 5, 'Av (' + fmt(vt[0],1) + ',' + fmt(vt[1],1) + ',' + fmt(vt[2],1) + ')', pal.violet, pal.bg);

      // Origin dot
      ctx.save();
      ctx.fillStyle = pal.ink;
      ctx.beginPath(); ctx.arc(O.x, O.y, 3.2, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    function tick(ts) {
      if (destroyed) return;
      if (!lastTs) lastTs = ts;
      const dt = Math.min(0.06, (ts - lastTs) / 1000);
      lastTs = ts;
      if (playing && !appState.reduceMotion) {
        if (t < 1) {
          t = Math.min(1, t + dt * 0.65);
          notifyTelemetry();
        } else {
          playing = false;
          notifyTelemetry();
        }
      }
      render();
      if (playing && !appState.reduceMotion) {
        rafId = requestAnimationFrame(tick);
      } else {
        rafId = null;
      }
    }

    function ensureLoop() {
      if (!rafId && playing && !appState.reduceMotion) {
        lastTs = 0;
        rafId = requestAnimationFrame(tick);
      } else {
        render();
      }
    }

    // Mouse / Touch drag orbit
    function onDown(e) {
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
      if (canvas.setPointerCapture && e.pointerId !== undefined) {
        try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
      }
    }
    function onMove(e) {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      yaw += dx * 0.011;
      pitch = Math.max(-1.25, Math.min(1.25, pitch + dy * 0.009));
      render();
    }
    function onUp() { dragging = false; }
    function onWheel(e) {
      e.preventDefault();
      zoom = Math.max(0.55, Math.min(1.9, zoom * (e.deltaY > 0 ? 0.92 : 1.08)));
      render();
    }
    function onResize() { render(); }

    canvas.style.cursor = 'grab';
    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerup', onUp);
    canvas.addEventListener('pointercancel', onUp);
    canvas.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('resize', onResize);

    notifyTelemetry();
    ensureLoop();

    const api = {
      setMatrix(newM, animate) {
        M = newM.map((r) => r.slice());
        if (animate && !appState.reduceMotion) { t = 0; playing = true; } else { t = 1; playing = false; }
        notifyTelemetry();
        ensureLoop();
      },
      setVector(newV) {
        v = newV.slice();
        notifyTelemetry();
        render();
      },
      setGrid(flag) { showGrid = Boolean(flag); render(); },
      setT(val) {
        playing = false;
        t = Math.max(0, Math.min(1, Number(val)));
        notifyTelemetry();
        render();
      },
      replay() {
        if (appState.reduceMotion) { t = 1; playing = false; }
        else { t = 0; playing = true; }
        notifyTelemetry();
        ensureLoop();
      },
      togglePlay() {
        if (appState.reduceMotion) return false;
        if (t >= 1) t = 0;
        playing = !playing;
        notifyTelemetry();
        ensureLoop();
        return playing;
      },
      rotateBy(dy, dp) {
        yaw += dy;
        pitch = Math.max(-1.25, Math.min(1.25, pitch + dp));
        render();
      },
      resetView() {
        yaw = -2.18; pitch = 0.42; zoom = 1;
        render();
      },
      redraw() { render(); },
      destroy() {
        destroyed = true;
        if (rafId) cancelAnimationFrame(rafId);
        canvas.removeEventListener('pointerdown', onDown);
        canvas.removeEventListener('pointermove', onMove);
        canvas.removeEventListener('pointerup', onUp);
        canvas.removeEventListener('pointercancel', onUp);
        canvas.removeEventListener('wheel', onWheel);
        window.removeEventListener('resize', onResize);
      }
    };
    registerCleanup(api.destroy);
    return api;
  }

  // ---- 4B. 2D MATRIX & DETERMINANT / AREA SIMULATOR (Strict column-vector convention) ----
  function mount2DSim(canvas, opts) {
    const o = opts || {};
    let A = (o.A || [[1,0],[0,1]]).map((r) => r.slice());
    let v = (o.v || [1.5, 1]).slice();
    let t = appState.reduceMotion ? 1 : 0;
    let playing = !appState.reduceMotion;
    let rafId = null, lastTs = 0, destroyed = false;

    function interpA(alpha) {
      const a = Math.max(0, Math.min(1, alpha));
      return [
        [1 - a + a * A[0][0], a * A[0][1]],
        [a * A[1][0], 1 - a + a * A[1][1]]
      ];
    }

    function notify() {
      if (typeof o.onTelemetry !== 'function') return;
      const Av = mul2v(A, v);
      const d = det2(A);
      o.onTelemetry({ A, v, Av, det: d, t, playing, e1: mul2v(A, [1,0]), e2: mul2v(A, [0,1]) });
    }

    function render() {
      if (destroyed) return;
      const { ctx, w, h } = setupHiDPI(canvas);
      const pal = getPalette();
      ctx.fillStyle = pal.bg;
      ctx.fillRect(0, 0, w, h);

      const scale = Math.min(w, h) / 7.2;
      const cx = w * 0.5, cy = h * 0.52;
      const toS = (pt) => [cx + pt[0] * scale, cy - pt[1] * scale];

      const At = interpA(t);
      const dFinal = det2(A);

      // Reference grid
      ctx.save();
      ctx.strokeStyle = pal.grid;
      ctx.lineWidth = 1;
      for (let i = -4; i <= 4; i++) {
        const a = toS([i, -4]), b = toS([i, 4]);
        ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
        const c = toS([-4, i]), d = toS([4, i]);
        ctx.beginPath(); ctx.moveTo(c[0], c[1]); ctx.lineTo(d[0], d[1]); ctx.stroke();
      }
      // Transformed grid lines (faint mint)
      ctx.strokeStyle = dFinal < 0 ? pal.rose : pal.mint;
      ctx.globalAlpha = 0.22;
      for (let i = -3; i <= 3; i++) {
        const p1 = toS(mul2v(At, [i, -3])), p2 = toS(mul2v(At, [i, 3]));
        ctx.beginPath(); ctx.moveTo(p1[0], p1[1]); ctx.lineTo(p2[0], p2[1]); ctx.stroke();
        const q1 = toS(mul2v(At, [-3, i])), q2 = toS(mul2v(At, [3, i]));
        ctx.beginPath(); ctx.moveTo(q1[0], q1[1]); ctx.lineTo(q2[0], q2[1]); ctx.stroke();
      }
      ctx.restore();

      // Axes
      const xL = toS([-4.5, 0]), xR = toS([4.5, 0]);
      const yB = toS([0, -3.5]), yT = toS([0, 3.5]);
      drawArrow2D(ctx, xL[0], xL[1], xR[0], xR[1], pal.axis, 1.5);
      drawArrow2D(ctx, yB[0], yB[1], yT[0], yT[1], pal.axis, 1.5);
      ctx.save();
      ctx.font = '700 12px ui-monospace, monospace';
      ctx.fillStyle = pal.axis;
      ctx.fillText('x', xR[0] - 12, xR[1] - 7);
      ctx.fillText('y', yT[0] + 7, yT[1] + 12);
      ctx.restore();

      // Unit square reference (dashed)
      const O = toS([0,0]), u1 = toS([1,0]), u12 = toS([1,1]), u2 = toS([0,1]);
      ctx.save();
      ctx.strokeStyle = pal.axis;
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.moveTo(O[0], O[1]); ctx.lineTo(u1[0], u1[1]); ctx.lineTo(u12[0], u12[1]); ctx.lineTo(u2[0], u2[1]); ctx.closePath();
      ctx.stroke();
      ctx.restore();

      // Transformed parallelogram
      const ae1 = mul2v(At, [1,0]), ae2 = mul2v(At, [0,1]);
      const p1 = toS(ae1), p2 = toS(ae2), p12 = toS([ae1[0] + ae2[0], ae1[1] + ae2[1]]);
      const fillC = isZeroDet(dFinal, A) ? pal.amberFill : (dFinal < 0 ? pal.roseFill : pal.mintFill);
      const strkC = isZeroDet(dFinal, A) ? pal.amber : (dFinal < 0 ? pal.rose : pal.mint);
      ctx.save();
      ctx.fillStyle = fillC;
      ctx.strokeStyle = strkC;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(O[0], O[1]); ctx.lineTo(p1[0], p1[1]); ctx.lineTo(p12[0], p12[1]); ctx.lineTo(p2[0], p2[1]); ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Basis vectors Ae1, Ae2
      drawArrow2D(ctx, O[0], O[1], p1[0], p1[1], pal.rose, 2.8);
      drawBadge(ctx, p1[0] + 6, p1[1] - 4, 'Ae₁(' + fmt(ae1[0],1) + ',' + fmt(ae1[1],1) + ')', pal.rose, pal.bg);
      drawArrow2D(ctx, O[0], O[1], p2[0], p2[1], pal.mint, 2.8);
      drawBadge(ctx, p2[0] + 6, p2[1] - 4, 'Ae₂(' + fmt(ae2[0],1) + ',' + fmt(ae2[1],1) + ')', pal.mint, pal.bg);

      // Input v and Av
      const vp = toS(v);
      const av = mul2v(At, v);
      const avp = toS(av);
      drawArrow2D(ctx, O[0], O[1], vp[0], vp[1], pal.amber, 2.1, true);
      drawBadge(ctx, vp[0] + 5, vp[1] + 12, 'v(' + fmt(v[0],1) + ',' + fmt(v[1],1) + ')', pal.amber, pal.bg);
      drawArrow2D(ctx, O[0], O[1], avp[0], avp[1], pal.violet, 3.2);
      drawBadge(ctx, avp[0] + 6, avp[1] - 6, 'Av(' + fmt(av[0],1) + ',' + fmt(av[1],1) + ')', pal.violet, pal.bg);
    }

    function tick(ts) {
      if (destroyed) return;
      if (!lastTs) lastTs = ts;
      const dt = Math.min(0.06, (ts - lastTs) / 1000);
      lastTs = ts;
      if (playing && !appState.reduceMotion) {
        if (t < 1) { t = Math.min(1, t + dt * 0.72); notify(); }
        else { playing = false; notify(); }
      }
      render();
      if (playing && !appState.reduceMotion) rafId = requestAnimationFrame(tick);
      else rafId = null;
    }

    function ensureLoop() {
      if (!rafId && playing && !appState.reduceMotion) { lastTs = 0; rafId = requestAnimationFrame(tick); }
      else render();
    }
    function onResize() { render(); }
    window.addEventListener('resize', onResize);

    notify();
    ensureLoop();

    const api = {
      setMatrix(newA, animate) {
        A = newA.map((r) => r.slice());
        if (animate && !appState.reduceMotion) { t = 0; playing = true; } else { t = 1; playing = false; }
        notify(); ensureLoop();
      },
      setVector(newV) { v = newV.slice(); notify(); render(); },
      setT(val) { playing = false; t = Math.max(0, Math.min(1, Number(val))); notify(); render(); },
      replay() {
        if (appState.reduceMotion) { t = 1; playing = false; } else { t = 0; playing = true; }
        notify(); ensureLoop();
      },
      redraw() { render(); },
      destroy() {
        destroyed = true;
        if (rafId) cancelAnimationFrame(rafId);
        window.removeEventListener('resize', onResize);
      }
    };
    registerCleanup(api.destroy);
    return api;
  }

  // ---- 4C. CHAPTER-SYNCHRONIZED INTERACTIVE DIAGRAM ENGINE (All 13 Chapters) ----
  function getChapterTelemetry(ch, stepIdx, param) {
    const p = param !== undefined ? param : 1;
    switch (ch.simType) {
      case 'vec_add':
        return [
          { k: 'Véc tơ v', v: '(2, 1)ᵀ', hi: stepIdx === 0 },
          { k: 'Tổ hợp c·v + w', v: '(' + fmt(2 * p + 1, 1) + ', ' + fmt(p + 2, 1) + ')ᵀ', hi: stepIdx >= 1 },
          { k: 'Tích vô hướng', v: 'v·w = 4', hi: stepIdx === 2 },
          { k: 'AB vs BA', v: 'AB ≠ BA', hi: stepIdx >= 3 }
        ];
      case 'sys_2d': {
        const slope = p;
        const det = 1 * 1 - (-1) * slope; // x - y = 1 and slope*x + y = 3
        const ok = Math.abs(det) > 0.08;
        const ix = ok ? (1 + 3) / det : NaN;
        const iy = ok ? ix - 1 : NaN;
        return [
          { k: 'Hệ 2 ẩn', v: 'x−y=1; ' + fmt(slope,1) + 'x+y=3', hi: stepIdx === 0 },
          { k: 'Định thức hệ', v: 'det = ' + fmt(det, 2), hi: stepIdx === 1 },
          { k: 'Giao điểm (x,y)', v: ok ? '(' + fmt(ix,2) + ', ' + fmt(iy,2) + ')' : 'Song song (Vô nghiệm)', hi: stepIdx >= 2 },
          { k: 'Hạng r(A)', v: ok ? 'r = 2 (Duy nhất)' : 'r = 1 (Suy biến)', hi: stepIdx >= 3 }
        ];
      }
      case 'det_2d': {
        const d = p; // diagonal scaling / flip parameter
        return [
          { k: 'Ma trận A', v: '[[1.6, 0.4], [0, ' + fmt(d, 1) + ']]', hi: stepIdx === 0 },
          { k: 'Định thức det(A)', v: fmt(1.6 * d, 2), hi: true },
          { k: 'Hệ số diện tích', v: '|det| = ' + fmt(Math.abs(1.6 * d), 2) + '×', hi: stepIdx >= 2 },
          { k: 'Hướng & Khả nghịch', v: Math.abs(d) < 0.05 ? 'Ép phẳng (Không A⁻¹)' : (d < 0 ? 'Lật hướng (det < 0)' : 'Giữ hướng (Khả nghịch)'), hi: stepIdx >= 3 }
        ];
      }
      case 'span_2d': {
        const ang = p; // angle of v2 in degrees
        const rad = ang * Math.PI / 180;
        const u = [1.8, 0.9], v = [1.8 * Math.cos(rad), 1.8 * Math.sin(rad)];
        const d = u[0] * v[1] - u[1] * v[0];
        const dep = Math.abs(d) < 0.18;
        return [
          { k: 'u & v', v: 'Góc quay ' + Math.round(ang) + '°', hi: stepIdx === 0 },
          { k: 'Định thức [u v]', v: fmt(d, 2), hi: stepIdx === 1 },
          { k: 'Trạng thái hệ', v: dep ? 'PTTT (Cùng phương)' : 'ĐLTT (Tạo cơ sở ℝ²)', hi: true },
          { k: 'dim span(u, v)', v: dep ? '1 (Đường thẳng)' : '2 (Cả mặt phẳng)', hi: stepIdx >= 2 }
        ];
      }
      case 'eigen_2d':
        return [
          { k: 'Ma trận A', v: '[[1, 4], [2, 3]]', hi: stepIdx === 0 },
          { k: 'Trị riêng λ₁, λ₂', v: 'λ₁ = 5, λ₂ = −1', hi: true },
          { k: 'VTR bất biến', v: 'v₁=(1,1), v₂=(−2,1)', hi: stepIdx >= 1 },
          { k: 'Kiểm chứng tr/det', v: 'tr = 4, det = −5 ✓', hi: stepIdx >= 3 }
        ];
      case 'ortho_2d':
        return [
          { k: 'Cơ sở xiên ban đầu', v: 'v₁=(2,0.5), v₂=(1,1.8)', hi: stepIdx === 0 },
          { k: 'Gọt bóng chiếu', v: 'u₂ = v₂ − proj(v₂→u₁)', hi: stepIdx === 1 },
          { k: 'Tích vô hướng', v: 'u₁ · u₂ = ' + fmt((1 - p) * 2.9, 2) + (p >= 1 ? ' ✓' : ''), hi: true },
          { k: 'Chuẩn hóa', v: '||q₁|| = ||q₂|| = 1', hi: stepIdx >= 3 }
        ];
      case 'proj_ols': {
        const pts = [[-2, 0.3], [-1, 0.9], [0, 1.4 + (p - 1) * 0.5], [1, 2.3], [2, 2.8]];
        const fit = fitLineOLS(pts);
        return [
          { k: 'Số điểm đo', v: '5 điểm (m = 5 > n = 2)', hi: stepIdx === 0 },
          { k: 'Đường hồi quy OLS', v: 'y = ' + fmt(fit.C, 2) + ' + ' + fmt(fit.D, 2) + 't', hi: true },
          { k: 'Tổng bình phương SSE', v: '||e||₂² = ' + fmt(fit.sse, 3), hi: stepIdx >= 2 },
          { k: 'Trực giao Aᵀe', v: 'Aᵀe = (0, 0)ᵀ ✓', hi: stepIdx >= 3 }
        ];
      }
      case 'quad_2d': {
        const b = p; // off-diagonal in [[2, b], [b, 2]]
        const d2 = 4 - b * b;
        const cls = d2 > 0.05 ? 'Xác định dương (Elip)' : (Math.abs(d2) <= 0.05 ? 'Bán XĐD (Suy biến)' : 'Yên ngựa (Hyperbol)');
        return [
          { k: 'Ma trận đối xứng A', v: '[[2, ' + fmt(b, 1) + '], [' + fmt(b, 1) + ', 2]]', hi: stepIdx === 0 },
          { k: 'Định thức con Δ₁, Δ₂', v: 'Δ₁=2, Δ₂=' + fmt(d2, 2), hi: true },
          { k: 'Trị riêng thực', v: 'λ = ' + fmt(2 + Math.abs(b), 1) + ', ' + fmt(2 - Math.abs(b), 1), hi: stepIdx >= 2 },
          { k: 'Hình dạng đồng mức', v: cls, hi: true }
        ];
      }
      case 'svd_2d': {
        const A = [[1.5, p], [0.4, 1.1]];
        const sv = svd2x2(A);
        return [
          { k: 'Giá trị kỳ dị σ₁', v: 'σ₁ = ' + fmt(sv.s1, 2), hi: true },
          { k: 'Giá trị kỳ dị σ₂', v: 'σ₂ = ' + fmt(sv.s2, 2), hi: true },
          { k: 'Kiểm chứng σ₁σ₂', v: fmt(sv.s1 * sv.s2, 2) + ' = |det A|', hi: stepIdx >= 2 },
          { k: 'Hạng ma trận r', v: 'rank = ' + sv.rank, hi: stepIdx >= 3 }
        ];
      }
      case 'linmap_2d': {
        const rad = p * Math.PI / 180;
        return [
          { k: 'Phép quay góc θ', v: 'θ = ' + Math.round(p) + '°', hi: true },
          { k: 'Cột 1: T(e₁)', v: '(' + fmt(Math.cos(rad), 2) + ', ' + fmt(Math.sin(rad), 2) + ')ᵀ', hi: stepIdx >= 1 },
          { k: 'Cột 2: T(e₂)', v: '(' + fmt(-Math.sin(rad), 2) + ', ' + fmt(Math.cos(rad), 2) + ')ᵀ', hi: stepIdx >= 1 },
          { k: 'Tính chất T(0)', v: 'T(0) = 0, det = +1', hi: stepIdx >= 3 }
        ];
      }
      case 'pinv_2d': {
        const s = Math.max(0.0, p);
        return [
          { k: 'Hạng 1: A = [[1,2],[3,6]]', v: 'det(A) = 0 (Không A⁻¹)', hi: stepIdx === 0 },
          { k: 'Giá trị kỳ dị σ₁', v: 'σ₁ = √50 ≈ 7.07, σ₂ = 0', hi: stepIdx >= 1 },
          { k: 'Giả nghịch đảo A⁺', v: '(1/50)[[1,3],[2,6]]', hi: true },
          { k: 'Nghiệm chuẩn min x⁺', v: 'AA⁺A = A ✓ (t=' + fmt(s, 1) + ')', hi: stepIdx >= 2 }
        ];
      }
      default:
        return [
          { k: 'Chương', v: 'Bài ' + ch.id, hi: true },
          { k: 'Tiến độ bước', v: (stepIdx + 1) + ' / 6', hi: false },
          { k: 'Trạng thái', v: 'Sẵn sàng', hi: false },
          { k: 'Chế độ', v: 'Trực quan', hi: false }
        ];
    }
  }

  function getChapterSliderConfig(ch) {
    switch (ch.simType) {
      case 'vec_add': return { label: 'Hệ số c nhân véc tơ v', min: -1, max: 2.5, step: 0.1, def: 1.0 };
      case 'sys_2d': return { label: 'Hệ số góc a của đường thẳng L₂ (a·x + y = 3)', min: -1.5, max: 2.0, step: 0.1, def: 1.0 };
      case 'det_2d': return { label: 'Hệ số d của cột 2 (kéo qua 0 để xem sụp diện tích & lật hướng!)', min: -1.5, max: 1.8, step: 0.1, def: 1.1 };
      case 'span_2d': return { label: 'Góc quay véc tơ v (°) — thử 27° hoặc 207° để thấy PTTT!', min: 0, max: 360, step: 3, def: 115 };
      case 'eigen_2d': return { label: 'Góc thử véc tơ đầu vào (°) — thử 45° (v₁) hoặc 153° (v₂)!', min: 0, max: 360, step: 3, def: 45 };
      case 'ortho_2d': return { label: 'Tiến trình trực giao hóa Gram–Schmidt (0 → 1)', min: 0, max: 1, step: 0.05, def: 1 };
      case 'proj_ols': return { label: 'Độ nhiễu điểm giữa (kéo để xem đường OLS tự tối ưu)', min: -1, max: 3, step: 0.1, def: 1 };
      case 'quad_2d': return { label: 'Phần tử hỗn hợp b của [[2, b], [b, 2]] (thử |b| < 2 vs |b| > 2)', min: -2.8, max: 2.8, step: 0.1, def: 1.0 };
      case 'svd_2d': return { label: 'Độ trượt b trong A = [[1.5, b], [0.4, 1.1]]', min: -1.5, max: 2.2, step: 0.1, def: 0.9 };
      case 'linmap_2d': return { label: 'Góc quay θ (°) — thử 90° để thấy [[0, −1], [1, 0]]', min: 0, max: 360, step: 5, def: 90 };
      case 'pinv_2d': return { label: 'Mức áp dụng phép chiếu bình phương tối thiểu (0 → 1)', min: 0, max: 1, step: 0.05, def: 1 };
      default: return { label: 'Tham số trực quan', min: 0, max: 1, step: 0.1, def: 1 };
    }
  }

  function mountChapterDiagram(canvas, ch, stepIdx, paramVal, onChangeTelemetry) {
    let curStep = stepIdx;
    let param = paramVal;
    let animT = appState.reduceMotion ? 1 : 0;
    let playing = !appState.reduceMotion;
    let rafId = null, lastTs = 0, destroyed = false;

    function drawAxesGrid(ctx, w, h, range, pal) {
      const scale = Math.min(w, h) / (range * 2.1);
      const cx = w * 0.5, cy = h * 0.53;
      const toS = (pt) => [cx + pt[0] * scale, cy - pt[1] * scale];
      ctx.fillStyle = pal.bg;
      ctx.fillRect(0, 0, w, h);
      ctx.save();
      ctx.strokeStyle = pal.grid;
      ctx.lineWidth = 1;
      for (let i = -range; i <= range; i++) {
        const a = toS([i, -range]), b = toS([i, range]);
        ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
        const c = toS([-range, i]), d = toS([range, i]);
        ctx.beginPath(); ctx.moveTo(c[0], c[1]); ctx.lineTo(d[0], d[1]); ctx.stroke();
      }
      ctx.restore();
      const xL = toS([-range, 0]), xR = toS([range, 0]);
      const yB = toS([0, -range]), yT = toS([0, range]);
      drawArrow2D(ctx, xL[0], xL[1], xR[0], xR[1], pal.axis, 1.4);
      drawArrow2D(ctx, yB[0], yB[1], yT[0], yT[1], pal.axis, 1.4);
      return { toS, scale, cx, cy, O: toS([0, 0]) };
    }

    function render() {
      if (destroyed) return;
      const { ctx, w, h } = setupHiDPI(canvas);
      const pal = getPalette();
      const a = Math.max(0.02, Math.min(1, animT));

      if (ch.simType === 'vec_add') {
        const { toS, O } = drawAxesGrid(ctx, w, h, 4, pal);
        const v = [2 * param * a, 1 * param * a];
        const wv = [1 * a, 2 * a];
        const sum = [v[0] + wv[0], v[1] + wv[1]];
        const pv = toS(v), pw = toS(wv), ps = toS(sum);
        // Parallelogram fill
        ctx.save();
        ctx.fillStyle = pal.mintFill;
        ctx.beginPath(); ctx.moveTo(O[0], O[1]); ctx.lineTo(pv[0], pv[1]); ctx.lineTo(ps[0], ps[1]); ctx.lineTo(pw[0], pw[1]); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = pal.axis; ctx.setLineDash([4, 4]);
        ctx.beginPath(); ctx.moveTo(pv[0], pv[1]); ctx.lineTo(ps[0], ps[1]); ctx.lineTo(pw[0], pw[1]); ctx.stroke();
        ctx.restore();
        drawArrow2D(ctx, O[0], O[1], pv[0], pv[1], pal.blue, 2.8);
        drawBadge(ctx, pv[0] + 6, pv[1] + 4, fmt(param,1) + 'v', pal.blue, pal.bg);
        drawArrow2D(ctx, O[0], O[1], pw[0], pw[1], pal.amber, 2.8);
        drawBadge(ctx, pw[0] + 6, pw[1] - 4, 'w=(1,2)', pal.amber, pal.bg);
        if (curStep >= 1) {
          drawArrow2D(ctx, O[0], O[1], ps[0], ps[1], pal.mint, 3.2);
          drawBadge(ctx, ps[0] + 6, ps[1] - 6, 'c·v+w (' + fmt(sum[0],1) + ',' + fmt(sum[1],1) + ')', pal.mint, pal.bg);
        }
      } else if (ch.simType === 'sys_2d') {
        const { toS } = drawAxesGrid(ctx, w, h, 5, pal);
        // L1: x - y = 1 -> y = x - 1
        const l1a = toS([-5, -6]), l1b = toS([5, 4]);
        ctx.save(); ctx.strokeStyle = pal.blue; ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.moveTo(l1a[0], l1a[1]); ctx.lineTo(l1b[0], l1b[1]); ctx.stroke(); ctx.restore();
        drawBadge(ctx, l1b[0] - 88, l1b[1] + 18, 'L₁: x − y = 1', pal.blue, pal.bg);

        // L2: param*x + y = 3 -> y = 3 - param*x
        const l2a = toS([-5, 3 - param * (-5)]), l2b = toS([5, 3 - param * 5]);
        ctx.save(); ctx.strokeStyle = pal.amber; ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.moveTo(l2a[0], l2a[1]); ctx.lineTo(l2b[0], l2b[1]); ctx.stroke(); ctx.restore();
        drawBadge(ctx, toS([-3.5, 3 - param * (-3.5)])[0], Math.max(24, Math.min(h - 20, toS([-3.5, 3 - param * (-3.5)])[1])), 'L₂: ' + fmt(param,1) + 'x + y = 3', pal.amber, pal.bg);

        const det = 1 + param;
        if (Math.abs(det) > 0.08) {
          const ix = 4 / det, iy = ix - 1;
          const ip = toS([ix * a, iy * a]);
          ctx.save();
          ctx.fillStyle = pal.mint; ctx.beginPath(); ctx.arc(ip[0], ip[1], 6.5, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = pal.ink; ctx.lineWidth = 2; ctx.stroke();
          ctx.restore();
          drawBadge(ctx, ip[0] + 9, ip[1] - 6, (ip[0] < 0 || ip[0] > w || ip[1] < 0 || ip[1] > h ? 'Nghiệm ngoài khung (' : 'Nghiệm (') + fmt(ix,2) + ', ' + fmt(iy,2) + ')', pal.mint, pal.bg);
        } else {
          drawCaption(ctx, w, h, 'Hai đường song song ⇒ Vô nghiệm!', pal.rose, pal.bg);
        }
      } else if (ch.simType === 'det_2d') {
        const { toS, O } = drawAxesGrid(ctx, w, h, 3, pal);
        const A = [[1.6, 0.4], [0, param]];
        const At = [[1 - a + a * A[0][0], a * A[0][1]], [a * A[1][0], 1 - a + a * A[1][1]]];
        const e1 = mul2v(At, [1,0]), e2 = mul2v(At, [0,1]);
        const p1 = toS(e1), p2 = toS(e2), p12 = toS([e1[0] + e2[0], e1[1] + e2[1]]);
        // Unit square dashed
        const u1 = toS([1,0]), u12 = toS([1,1]), u2 = toS([0,1]);
        ctx.save(); ctx.strokeStyle = pal.axis; ctx.setLineDash([4,4]); ctx.lineWidth = 1.3;
        ctx.beginPath(); ctx.moveTo(O[0], O[1]); ctx.lineTo(u1[0], u1[1]); ctx.lineTo(u12[0], u12[1]); ctx.lineTo(u2[0], u2[1]); ctx.closePath(); ctx.stroke(); ctx.restore();
        const d = det2(A);
        ctx.save();
        ctx.fillStyle = Math.abs(d) < 0.08 ? pal.amberFill : (d < 0 ? pal.roseFill : pal.mintFill);
        ctx.strokeStyle = Math.abs(d) < 0.08 ? pal.amber : (d < 0 ? pal.rose : pal.mint);
        ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.moveTo(O[0], O[1]); ctx.lineTo(p1[0], p1[1]); ctx.lineTo(p12[0], p12[1]); ctx.lineTo(p2[0], p2[1]); ctx.closePath();
        ctx.fill(); ctx.stroke(); ctx.restore();
        drawArrow2D(ctx, O[0], O[1], p1[0], p1[1], pal.rose, 2.8);
        drawArrow2D(ctx, O[0], O[1], p2[0], p2[1], pal.mint, 2.8);
        drawCaption(ctx, w, h, 'det(A) = ' + fmt(d, 2) + (d < 0 ? ' (Lật hướng!)' : Math.abs(d) < 0.08 ? ' (Sụp về 0!)' : ' (Diện tích ×' + fmt(Math.abs(d),2) + ')'), d < 0 ? pal.rose : pal.mint, pal.bg);
      } else if (ch.simType === 'span_2d') {
        const { toS, O } = drawAxesGrid(ctx, w, h, 3, pal);
        const u = [1.8, 0.9];
        const rad = param * Math.PI / 180;
        const v = [1.8 * Math.cos(rad), 1.8 * Math.sin(rad)];
        const d = u[0] * v[1] - u[1] * v[0];
        const dep = Math.abs(d) < 0.18;
        if (!dep) {
          ctx.save();
          ctx.fillStyle = pal.mintFill;
          ctx.globalAlpha = 0.45 * a;
          ctx.fillRect(0, 0, w, h);
          ctx.restore();
        } else {
          const pA = toS([-4, -2]), pB = toS([4, 2]);
          ctx.save(); ctx.strokeStyle = pal.rose; ctx.lineWidth = 5; ctx.globalAlpha = 0.35;
          ctx.beginPath(); ctx.moveTo(pA[0], pA[1]); ctx.lineTo(pB[0], pB[1]); ctx.stroke(); ctx.restore();
        }
        const pu = toS(u), pv = toS([v[0] * a, v[1] * a]);
        drawArrow2D(ctx, O[0], O[1], pu[0], pu[1], pal.blue, 3);
        drawBadge(ctx, pu[0] + 6, pu[1] - 4, 'u=(1.8, 0.9)', pal.blue, pal.bg);
        drawArrow2D(ctx, O[0], O[1], pv[0], pv[1], dep ? pal.rose : pal.amber, 3);
        drawBadge(ctx, pv[0] + 6, pv[1] + 12, 'v (' + Math.round(param) + '°)', dep ? pal.rose : pal.amber, pal.bg);
        drawCaption(ctx, w, h, dep ? 'PTTT: span(u, v) là đường thẳng' : 'ĐLTT: span(u, v) = ℝ² (dim = 2)', dep ? pal.rose : pal.mint, pal.bg);
      } else if (ch.simType === 'eigen_2d') {
        const { toS, O } = drawAxesGrid(ctx, w, h, 4, pal);
        const A = [[1, 4], [2, 3]]; // scaled visually by 0.55 so Av fits comfortably
        // Draw eigenlines y = x (lambda = 5) and y = -0.5x (lambda = -1)
        const e1a = toS([-4, -4]), e1b = toS([4, 4]);
        const e2a = toS([-4, 2]), e2b = toS([4, -2]);
        ctx.save();
        ctx.strokeStyle = pal.mint; ctx.setLineDash([5, 4]); ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(e1a[0], e1a[1]); ctx.lineTo(e1b[0], e1b[1]); ctx.stroke();
        ctx.strokeStyle = pal.rose;
        ctx.beginPath(); ctx.moveTo(e2a[0], e2a[1]); ctx.lineTo(e2b[0], e2b[1]); ctx.stroke();
        ctx.restore();
        drawBadge(ctx, toS([-2.5, -2.5])[0] + 10, toS([-2.5, -2.5])[1] + 6, 'Phương riêng λ₁=5', pal.mint, pal.bg);
        drawBadge(ctx, e2a[0] + 8, e2a[1] - 6, 'Phương riêng λ₂=−1', pal.rose, pal.bg);

        const rad = param * Math.PI / 180;
        const v = [Math.cos(rad), Math.sin(rad)];
        const avRaw = mul2v(A, v);
        // Scale display of Av gently by 0.68 so λ=5 stays visible in frame
        const dispAv = [v[0] + (avRaw[0] * 0.68 - v[0]) * a, v[1] + (avRaw[1] * 0.68 - v[1]) * a];
        const cross = Math.abs(v[0] * avRaw[1] - v[1] * avRaw[0]);
        const isEigen = cross < 0.25;
        const pv = toS(v), pav = toS(dispAv);
        drawArrow2D(ctx, O[0], O[1], pv[0], pv[1], pal.amber, 2.5, true);
        drawArrow2D(ctx, O[0], O[1], pav[0], pav[1], isEigen ? pal.mint : pal.violet, 3.2);
        drawBadge(ctx, pav[0] + 6, pav[1] - 4, isEigen ? 'Av // v (VÉC TƠ RIÊNG!)' : 'Av bị xoay lệch hướng', isEigen ? pal.mint : pal.violet, pal.bg);
      } else if (ch.simType === 'ortho_2d') {
        const { toS, O } = drawAxesGrid(ctx, w, h, 3, pal);
        const v1 = [2.0, 0.5], v2 = [1.0, 1.8];
        const coef = (v1[0] * v2[0] + v1[1] * v2[1]) / (v1[0] * v1[0] + v1[1] * v1[1]);
        const proj = [coef * v1[0], coef * v1[1]];
        const prog = param * a;
        const u2 = [v2[0] - prog * proj[0], v2[1] - prog * proj[1]];
        const p1 = toS(v1), p2 = toS(v2), pProj = toS(proj), pu2 = toS(u2);
        // Projection dashed line
        ctx.save(); ctx.strokeStyle = pal.axis; ctx.setLineDash([4,4]); ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(p2[0], p2[1]); ctx.lineTo(pProj[0], pProj[1]); ctx.stroke(); ctx.restore();
        drawArrow2D(ctx, O[0], O[1], p2[0], p2[1], pal.amber, 2, true);
        drawBadge(ctx, p2[0] + 6, p2[1] + 14, 'v₂ (ban đầu)', pal.amber, pal.bg);
        drawArrow2D(ctx, O[0], O[1], p1[0], p1[1], pal.blue, 3);
        drawBadge(ctx, p1[0] + 5, p1[1] + 14, 'u₁ = v₁', pal.blue, pal.bg);
        drawArrow2D(ctx, O[0], O[1], pu2[0], pu2[1], pal.mint, 3.2);
        drawBadge(ctx, pu2[0] - 85, pu2[1] - 8, prog > 0.95 ? 'u₂ ⊥ u₁ (90° ✓)' : 'Đang gọt bóng chiếu…', pal.mint, pal.bg);
      } else if (ch.simType === 'proj_ols') {
        const { toS } = drawAxesGrid(ctx, w, h, 4, pal);
        const pts = [[-2, 0.3], [-1, 0.9], [0, 1.4 + (param - 1) * 0.5], [1, 2.3], [2, 2.8]];
        const fit = fitLineOLS(pts);
        const pL = toS([-3.5, fit.C + fit.D * (-3.5)]), pR = toS([3.5, fit.C + fit.D * 3.5]);
        // Regression line
        ctx.save(); ctx.strokeStyle = pal.mint; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(pL[0], pL[1]); ctx.lineTo(pR[0], pR[1]); ctx.stroke(); ctx.restore();
        // Vertical error segments + points
        pts.forEach(([tx, ty]) => {
          const yh = fit.C + fit.D * tx;
          const ptS = toS([tx, ty]), hatS = toS([tx, yh]);
          ctx.save();
          ctx.strokeStyle = pal.rose; ctx.lineWidth = 2.2;
          ctx.beginPath(); ctx.moveTo(ptS[0], ptS[1]); ctx.lineTo(ptS[0], ptS[1] + (hatS[1] - ptS[1]) * a); ctx.stroke();
          ctx.fillStyle = pal.blue; ctx.beginPath(); ctx.arc(ptS[0], ptS[1], 5, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = pal.mint; ctx.beginPath(); ctx.arc(hatS[0], hatS[1], 3.2, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        });
        drawCaption(ctx, w, h, 'y = ' + fmt(fit.C, 2) + ' + ' + fmt(fit.D, 2) + 't  |  SSE = ' + fmt(fit.sse, 3), pal.mint, pal.bg);
      } else if (ch.simType === 'quad_2d') {
        const { toS } = drawAxesGrid(ctx, w, h, 3, pal);
        const b = param;
        const levels = [0.5, 1.0, 1.8];
        // Sample polar rays to draw smooth contour x^T A x = c (2x^2 + 2bxy + 2y^2 = c)
        levels.forEach((c, idx) => {
          ctx.save();
          ctx.strokeStyle = (4 - b * b > 0) ? pal.mint : pal.rose;
          ctx.lineWidth = idx === 1 ? 2.8 : 1.5;
          ctx.globalAlpha = idx === 1 ? 0.95 : 0.45;
          let drawing = false;
          ctx.beginPath();
          for (let deg = 0; deg <= 360; deg += 2) {
            const th = deg * Math.PI / 180;
            const cs = Math.cos(th), sn = Math.sin(th);
            const q = 2 * cs * cs + 2 * b * cs * sn + 2 * sn * sn;
            if (q > 0.05) {
              const r = Math.min(3.5, Math.sqrt(c / q) * a);
              const pt = toS([r * cs, r * sn]);
              if (!drawing) { ctx.moveTo(pt[0], pt[1]); drawing = true; }
              else ctx.lineTo(pt[0], pt[1]);
            } else {
              drawing = false;
            }
          }
          ctx.stroke();
          ctx.restore();
        });
        const spd = 4 - b * b > 0.05;
        const semi = Math.abs(4 - b * b) <= 0.05;
        drawCaption(ctx, w, h, spd ? 'Elip ⇒ Xác định dương (Δ₂ = ' + fmt(4 - b * b, 2) + ' > 0)'
          : semi ? 'Song song ⇒ Bán xác định dương (Δ₂ = 0)'
            : 'Hyperbol ⇒ Yên ngựa (Δ₂ = ' + fmt(4 - b * b, 2) + ' < 0)', spd ? pal.mint : pal.rose, pal.bg);
      } else if (ch.simType === 'svd_2d') {
        const { toS, O } = drawAxesGrid(ctx, w, h, 3, pal);
        const A = [[1.5, param], [0.4, 1.1]];
        const At = [[1 - a + a * A[0][0], a * A[0][1]], [a * A[1][0], 1 - a + a * A[1][1]]];
        const sv = svd2x2(A);
        // Unit circle dashed
        ctx.save(); ctx.strokeStyle = pal.axis; ctx.setLineDash([4,4]); ctx.lineWidth = 1.5;
        ctx.beginPath();
        for (let i = 0; i <= 72; i++) {
          const th = (i / 72) * Math.PI * 2;
          const pt = toS([Math.cos(th), Math.sin(th)]);
          if (i === 0) ctx.moveTo(pt[0], pt[1]); else ctx.lineTo(pt[0], pt[1]);
        }
        ctx.stroke(); ctx.restore();
        // Image ellipse A(S^1)
        ctx.save(); ctx.fillStyle = pal.violetFill; ctx.strokeStyle = pal.violet; ctx.lineWidth = 2.4;
        ctx.beginPath();
        for (let i = 0; i <= 72; i++) {
          const th = (i / 72) * Math.PI * 2;
          const pt = toS(mul2v(At, [Math.cos(th), Math.sin(th)]));
          if (i === 0) ctx.moveTo(pt[0], pt[1]); else ctx.lineTo(pt[0], pt[1]);
        }
        ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
        // Semi-axes sigma1 u1 and sigma2 u2
        const ax1 = toS([sv.s1 * sv.u1[0] * a, sv.s1 * sv.u1[1] * a]);
        const ax2 = toS([sv.s2 * sv.u2[0] * a, sv.s2 * sv.u2[1] * a]);
        drawArrow2D(ctx, O[0], O[1], ax1[0], ax1[1], pal.mint, 3);
        drawBadge(ctx, ax1[0] + 6, ax1[1] - 4, 'σ₁u₁ (' + fmt(sv.s1, 2) + ')', pal.mint, pal.bg);
        drawArrow2D(ctx, O[0], O[1], ax2[0], ax2[1], pal.amber, 2.8);
        drawBadge(ctx, ax2[0] + 6, ax2[1] + 10, 'σ₂u₂ (' + fmt(sv.s2, 2) + ')', pal.amber, pal.bg);
      } else if (ch.simType === 'linmap_2d') {
        const { toS, O } = drawAxesGrid(ctx, w, h, 3, pal);
        const rad = (param * a) * Math.PI / 180;
        const R = [[Math.cos(rad), -Math.sin(rad)], [Math.sin(rad), Math.cos(rad)]];
        // Dashed unit square + rotated house shape
        const house = [[0,0],[1.2,0],[1.2,0.9],[0.6,1.45],[0,0.9]];
        ctx.save(); ctx.strokeStyle = pal.axis; ctx.setLineDash([4,4]); ctx.lineWidth = 1.3;
        ctx.beginPath();
        house.forEach((p, idx) => { const s = toS(p); if (idx === 0) ctx.moveTo(s[0], s[1]); else ctx.lineTo(s[0], s[1]); });
        ctx.closePath(); ctx.stroke(); ctx.restore();
        ctx.save(); ctx.fillStyle = pal.blueFill; ctx.strokeStyle = pal.blue; ctx.lineWidth = 2.2;
        ctx.beginPath();
        house.forEach((p, idx) => { const s = toS(mul2v(R, p)); if (idx === 0) ctx.moveTo(s[0], s[1]); else ctx.lineTo(s[0], s[1]); });
        ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
        const te1 = toS(mul2v(R, [1,0])), te2 = toS(mul2v(R, [0,1]));
        drawArrow2D(ctx, O[0], O[1], te1[0], te1[1], pal.rose, 2.8);
        drawBadge(ctx, te1[0] + 5, te1[1] - 4, 'T(e₁)', pal.rose, pal.bg);
        drawArrow2D(ctx, O[0], O[1], te2[0], te2[1], pal.mint, 2.8);
        drawBadge(ctx, te2[0] + 5, te2[1] - 4, 'T(e₂)', pal.mint, pal.bg);
      } else if (ch.simType === 'pinv_2d') {
        const { toS, O } = drawAxesGrid(ctx, w, h, 3, pal);
        // Column space line of [[1,2],[3,6]] -> span of (1, 3) -> normalized (0.316, 0.949)
        const cA = toS([-1.1, -3.3]), cB = toS([1.1, 3.3]);
        ctx.save(); ctx.strokeStyle = pal.mint; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(cA[0], cA[1]); ctx.lineTo(cB[0], cB[1]); ctx.stroke(); ctx.restore();
        drawBadge(ctx, toS([-0.7, -2.1])[0] + 8, toS([-0.7, -2.1])[1], 'C(A) = span((1,3)ᵀ)', pal.mint, pal.bg);
        const b = [2.2, 1.4];
        // Projection onto (1,3): (2.2 + 4.2)/10 * (1,3) = 0.64 * (1,3) = (0.64, 1.92)
        const proj = [0.64, 1.92];
        const prog = param * a;
        const cur = [b[0] + (proj[0] - b[0]) * prog, b[1] + (proj[1] - b[1]) * prog];
        const pb = toS(b), pp = toS(proj), pc = toS(cur);
        ctx.save(); ctx.strokeStyle = pal.rose; ctx.setLineDash([4,4]); ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.moveTo(pb[0], pb[1]); ctx.lineTo(pp[0], pp[1]); ctx.stroke(); ctx.restore();
        drawArrow2D(ctx, O[0], O[1], pb[0], pb[1], pal.amber, 2.4, true);
        drawBadge(ctx, pb[0] + 6, pb[1] + 16, 'b (ngoài C(A))', pal.amber, pal.bg);
        drawArrow2D(ctx, O[0], O[1], pc[0], pc[1], pal.violet, 3.2);
        drawBadge(ctx, pc[0] + 6, pc[1] - 6, prog > 0.95 ? 'p = AA⁺b (tối ưu)' : 'Đang chiếu b lên C(A)…', pal.violet, pal.bg);
      }
    }

    function tick(ts) {
      if (destroyed) return;
      if (!lastTs) lastTs = ts;
      const dt = Math.min(0.06, (ts - lastTs) / 1000);
      lastTs = ts;
      if (playing && !appState.reduceMotion) {
        if (animT < 1) animT = Math.min(1, animT + dt * 0.85);
        else playing = false;
      }
      render();
      if (playing && !appState.reduceMotion) rafId = requestAnimationFrame(tick);
      else rafId = null;
    }

    function ensureLoop() {
      if (!rafId && playing && !appState.reduceMotion) { lastTs = 0; rafId = requestAnimationFrame(tick); }
      else render();
    }
    function onResize() { render(); }
    window.addEventListener('resize', onResize);

    if (typeof onChangeTelemetry === 'function') onChangeTelemetry(getChapterTelemetry(ch, curStep, param));
    ensureLoop();

    const api = {
      setStep(newStep) {
        curStep = newStep;
        if (!appState.reduceMotion) { animT = 0; playing = true; } else { animT = 1; playing = false; }
        if (typeof onChangeTelemetry === 'function') onChangeTelemetry(getChapterTelemetry(ch, curStep, param));
        ensureLoop();
      },
      setParam(val) {
        param = Number(val);
        animT = 1; playing = false;
        if (typeof onChangeTelemetry === 'function') onChangeTelemetry(getChapterTelemetry(ch, curStep, param));
        render();
      },
      replay() {
        if (appState.reduceMotion) { animT = 1; playing = false; } else { animT = 0; playing = true; }
        ensureLoop();
      },
      togglePlay() {
        if (appState.reduceMotion) return false;
        if (animT >= 1) animT = 0;
        playing = !playing;
        ensureLoop();
        return playing;
      },
      redraw() { render(); },
      destroy() {
        destroyed = true;
        if (rafId) cancelAnimationFrame(rafId);
        window.removeEventListener('resize', onResize);
      }
    };
    registerCleanup(api.destroy);
    return api;
  }
