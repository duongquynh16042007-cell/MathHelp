/**
 * MathMotion AI — Deterministic 3D Mathematical Lab Renderers
 * Renders mathematically exact, interactive 3D models for all 4 MVP Labs:
 *   1. Lab 1 (Derivative): 3D Surface z = F(x, y), slice curve, secant vector & 3D Tangent Plane
 *   2. Lab 2 (Riemann):    3D Signed Riemann Volume Prisms & 3D Solid of Revolution (Cylindrical Disks)
 *   3. Lab 3 (Linear Alg): 3D Space R^3, Transformed Unit Cube Parallelepiped (|det A|), Basis & Eigenvectors
 *   4. Lab 4 (Least Sq.):  (a) Exact Isometric 3D Column Space C(A) & Orthogonal Projection b = p + e (e ⊥ C(A))
 *                          (b) 3D Paraboloid Loss Surface z = SSE(C, D) with Global Minimum & Test Ball
 */
(function (global) {
  'use strict';

  function lerpHex(hexA, hexB, t) {
    const parse = (h) => {
      const s = h.replace('#', '');
      const n = parseInt(s, 16);
      return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    };
    const [r1, g1, b1] = parse(hexA);
    const [r2, g2, b2] = parse(hexB);
    const k = Math.max(0, Math.min(1, t));
    const toH = (v) => Math.round(v).toString(16).padStart(2, '0');
    return '#' + toH(r1 + (r2 - r1) * k) + toH(g1 + (g2 - g1) * k) + toH(b1 + (b2 - b1) * k);
  }

  /* ==================== LAB 1 (3D): SURFACE z = F(x, y) & TANGENT PLANE ==================== */
  function renderDerivative3D(canvas, state, cam, opts = {}) {
    const E = global.MathMotion.Engine3D;
    const ME = global.MathMotion.MathEngine;
    const P = E.getPalette3D();
    const { ctx, w, h } = E.prepareCanvas(canvas, opts.width || 740, opts.height || 400);
    const sc = E.createScene(ctx, w, h, cam, P);

    // Visual Z-compression keeps slope ratios faithful while fitting cleanly inside 3D stage
    const surfDefs = {
      x2: {
        label: 'z = x² + 0.5y²',
        xMin: -2.4, xMax: 3.6, yMin: -2.4, yMax: 2.4, zScale: 0.19, zBase: -0.9,
        F: (x, y) => x * x + 0.5 * y * y,
        dfy: (x, y) => y
      },
      x3: {
        label: 'z = x³ − 3x + 0.6y²',
        xMin: -2.3, xMax: 2.5, yMin: -2.2, yMax: 2.2, zScale: 0.24, zBase: -0.2,
        F: (x, y) => x * x * x - 3 * x + 0.6 * y * y,
        dfy: (x, y) => 1.2 * y
      },
      sin: {
        label: 'z = sin(x)·cos(0.5y)',
        xMin: -3.2, xMax: 3.6, yMin: -2.4, yMax: 2.4, zScale: 1.15, zBase: 0,
        F: (x, y) => Math.sin(x) * Math.cos(0.5 * y),
        dfy: (x, y) => -0.5 * Math.sin(x) * Math.sin(0.5 * y)
      },
      abs: {
        label: 'z = |x| + 0.25y²',
        xMin: -2.6, xMax: 2.6, yMin: -2.2, yMax: 2.2, zScale: 0.68, zBase: -0.8,
        F: (x, y) => Math.abs(x) + 0.25 * y * y,
        dfy: (x, y) => 0.5 * y
      }
    };
    const sd = surfDefs[state.funcId] || surfDefs.x2;
    const mapX = (x) => ((x - (sd.xMin + sd.xMax) / 2) / ((sd.xMax - sd.xMin) / 2)) * 2.7;
    const mapY = (y) => (y / sd.yMax) * 2.2;
    const mapZ = (z) => z * sd.zScale + sd.zBase;

    // Reference ground grid & axes
    sc.addFloorGrid(-3, 3, -2.5, 2.5, 1, -1.55);
    sc.addAxes([-3.1, 3.2, -2.6, 2.7, -1.55, 2.5], ['x', 'y', 'z = F(x,y)']);

    // Surface mesh (16x14 depth-sorted Lambert-lit quads)
    const nx = opts.compact ? 12 : 16;
    const ny = opts.compact ? 10 : 14;
    const dx = (sd.xMax - sd.xMin) / nx;
    const dy = (sd.yMax - sd.yMin) / ny;
    let zLo = Infinity, zHi = -Infinity;
    const gridPts = [];
    for (let i = 0; i <= nx; i++) {
      gridPts[i] = [];
      const x = sd.xMin + i * dx;
      for (let j = 0; j <= ny; j++) {
        const y = sd.yMin + j * dy;
        const z = sd.F(x, y);
        if (z < zLo) zLo = z;
        if (z > zHi) zHi = z;
        gridPts[i][j] = [mapX(x), mapY(y), mapZ(z), z];
      }
    }
    const zSpan = Math.max(0.5, zHi - zLo);
    const lowCol = P.dark ? '#115e59' : '#14b8a6';
    const highCol = P.dark ? '#3b82f6' : '#6366f1';

    for (let i = 0; i < nx; i++) {
      for (let j = 0; j < ny; j++) {
        const p00 = gridPts[i][j];
        const p10 = gridPts[i + 1][j];
        const p11 = gridPts[i + 1][j + 1];
        const p01 = gridPts[i][j + 1];
        const zAvg = (p00[3] + p10[3] + p11[3] + p01[3]) * 0.25;
        const frac = (zAvg - zLo) / zSpan;
        const col = lerpHex(lowCol, highCol, frac);
        sc.addPoly(
          [p00.slice(0, 3), p10.slice(0, 3), p11.slice(0, 3), p01.slice(0, 3)],
          {
            fillHex: col,
            alpha: P.dark ? 0.52 : 0.44,
            stroke: P.dark ? 'rgba(255,255,255,0.12)' : 'rgba(15,23,42,0.12)',
            strokeWidth: 0.65
          }
        );
      }
    }

    // Highlighted slice curve y = 0 on the 3D surface
    const sliceSteps = 44;
    for (let i = 0; i < sliceSteps; i++) {
      const xa = sd.xMin + ((sd.xMax - sd.xMin) * i) / sliceSteps;
      const xb = sd.xMin + ((sd.xMax - sd.xMin) * (i + 1)) / sliceSteps;
      sc.addLine(
        [mapX(xa), 0, mapZ(sd.F(xa, 0)) + 0.03],
        [mapX(xb), 0, mapZ(sd.F(xb, 0)) + 0.03],
        { color: P.ink, width: 2.5, zBias: -0.04 }
      );
    }

    // Point A(x0, 0, f(x0)) & B(x0+h, 0, f(x0+h))
    const x0 = Math.max(sd.xMin + 0.1, Math.min(sd.xMax - 0.1, state.x0));
    const x1 = Math.max(sd.xMin, Math.min(sd.xMax, state.x1));
    const z0 = sd.F(x0, 0);
    const z1 = sd.F(x1, 0);
    const pA = [mapX(x0), 0, mapZ(z0)];
    const pB = [mapX(x1), 0, mapZ(z1)];

    // 3D Tangent Plane at A (if differentiable — note exactSlope is null at |x| cusp x0=0)
    const exactSlope = state.exactSlope;
    if (exactSlope !== null && exactSlope !== undefined && Number.isFinite(exactSlope)) {
      const spanX = 0.85;
      const spanY = 0.95;
      const dfx = exactSlope;
      const dfy = sd.dfy(x0, 0);
      const tp = (dxp, dyp) => [
        mapX(x0 + dxp),
        mapY(dyp),
        mapZ(z0 + dfx * dxp + dfy * dyp) + 0.02
      ];
      sc.addPoly(
        [tp(-spanX, -spanY), tp(spanX, -spanY), tp(spanX, spanY), tp(-spanX, spanY)],
        {
          fillHex: P.blue,
          alpha: 0.34,
          stroke: P.blue,
          strokeWidth: 1.5,
          zBias: -0.05
        }
      );
      // Tangent line along y = 0
      sc.addLine(tp(-spanX * 1.15, 0), tp(spanX * 1.15, 0), {
        color: P.blue,
        width: 2.4,
        dash: [6, 4],
        zBias: -0.08
      });
    }

    // Secant line A -> B + Delta legs
    const dir = E.V3.sub(pB, pA);
    const lenAB = E.V3.len(dir);
    if (lenAB > 0.05) {
      const extA = E.V3.sub(pA, E.V3.scale(dir, 0.32));
      const extB = E.V3.add(pB, E.V3.scale(dir, 0.32));
      sc.addLine(extA, extB, { color: P.accent, width: 2.8, zBias: -0.09 });
      const corner = [pB[0], 0, pA[2]];
      sc.addLine(pA, corner, { color: P.teal, width: 1.6, dash: [4, 4], zBias: -0.06 });
      sc.addLine(corner, pB, { color: P.accent, width: 1.6, dash: [4, 4], zBias: -0.06 });
    }

    // Plumb drop from A to floor
    sc.addLine(pA, [pA[0], 0, -1.55], { color: P.axis, width: 1.1, dash: [3, 4] });
    sc.addSphere(pA, { radiusPx: 6, color: P.ink, ring: P.blue, zBias: -0.12 });
    sc.addSphere(pB, { radiusPx: 6.5, color: P.accent, zBias: -0.12 });

    sc.addLabel(pA, `A(${ME.fmt(x0, 1)}, 0, ${ME.fmt(z0, 1)})`, { color: P.ink, dx: -10, dy: -14, align: 'right' });
    sc.addLabel(pB, `B(x₀+h)`, { color: P.accent, dx: 10, dy: -10 });

    sc.render();
    const badge = exactSlope === null || exactSlope === undefined
      ? `${sd.label} · Không tồn tại tiếp diện tại x₀ = 0!`
      : `${sd.label} · ∂z/∂x = ${ME.fmt(exactSlope, 2)} · Δz/Δx = ${ME.fmt(state.secantSlope, 3)}`;
    sc.drawHudPill(badge, 12, 10, 'left');
    if (!opts.compact) {
      sc.drawCornerHint('3D: Kéo xoay 360° · Cuộn thu/phóng · Nháy đúp đặt lại');
    }
  }

  /* ==================== LAB 2 (3D): RIEMANN PRISMS & SOLID OF REVOLUTION ==================== */
  function renderRiemann3D(canvas, state, cam, opts = {}) {
    const E = global.MathMotion.Engine3D;
    const ME = global.MathMotion.MathEngine;
    const P = E.getPalette3D();
    const subMode = opts.subMode || 'prisms';
    const mode = ME.RIEMANN_MODES[state.modeId] || ME.RIEMANN_MODES.x2_pos;
    const { ctx, w, h } = E.prepareCanvas(canvas, opts.width || 740, opts.height || 400);
    const sc = E.createScene(ctx, w, h, cam, P);

    const a = mode.a;
    const b = mode.b;
    const xSpan = Math.max(1, b - a);
    const mapX = (x) => ((x - (a + b) / 2) / (xSpan / 2)) * 2.8;

    if (subMode === 'revolution') {
      // 3D SOLID OF REVOLUTION: n shaded cylindrical disks revolving around Ox!
      const maxR = Math.max(...state.rects.map((r) => Math.abs(r.height)), 1.2);
      const rScale = 1.9 / maxR;
      const segs = state.n > 36 ? 14 : 20;

      sc.addFloorGrid(-3.2, 3.2, -2.4, 2.4, 1, -2.15);
      sc.addAxes([-3.3, 3.4, -2.4, 2.4, -2.15, 2.4], ['x (Trục quay)', 'y', 'z']);

      // Limit drawn disks slightly only if huge; up to 60 is still super fast!
      state.rects.forEach((r) => {
        const x0 = mapX(r.xLeft);
        const x1 = mapX(r.xRight);
        const rad = Math.abs(r.height) * rScale;
        const fillHex = r.height < 0 ? P.accent : P.teal;
        if (rad < 0.02) return;

        const cap0 = [];
        const cap1 = [];
        for (let k = 0; k < segs; k++) {
          const th = (k / segs) * Math.PI * 2;
          const cy = rad * Math.cos(th);
          const cz = rad * Math.sin(th);
          cap0.push([x0, cy, cz]);
          cap1.push([x1, cy, cz]);
        }
        for (let k = 0; k < segs; k++) {
          const kn = (k + 1) % segs;
          sc.addPoly([cap0[k], cap1[k], cap1[kn], cap0[kn]], {
            fillHex,
            alpha: 0.78,
            stroke: P.dark ? 'rgba(255,255,255,0.14)' : 'rgba(15,23,42,0.14)',
            strokeWidth: 0.55
          });
        }
        sc.addPoly(cap0, { fillHex, alpha: 0.55, stroke: P.dark ? 'rgba(255,255,255,0.18)' : 'rgba(15,23,42,0.18)', strokeWidth: 0.65 });
        sc.addPoly(cap1, { fillHex, alpha: 0.68, stroke: P.dark ? 'rgba(255,255,255,0.18)' : 'rgba(15,23,42,0.18)', strokeWidth: 0.65 });
      });

      // Exact generating curve y = f(x) in z = 0 plane
      const steps = 40;
      for (let i = 0; i < steps; i++) {
        const xa = a + (xSpan * i) / steps;
        const xb = a + (xSpan * (i + 1)) / steps;
        sc.addLine([mapX(xa), 0, mode.f(xa) * rScale], [mapX(xb), 0, mode.f(xb) * rScale], {
          color: P.ink,
          width: 2.6,
          zBias: -0.15
        });
      }

      sc.render();
      sc.drawHudPill(
        `Khối tròn xoay (n=${state.n}) · Vₙ = ${ME.fmt(state.revolutionApprox, 2)} → V = ${state.revolutionExactLabel}`,
        14,
        12,
        'left'
      );
    } else {
      // 3D SIGNED RIEMANN PRISMS (thickness Δy = 1 => Volume == exact signed integral)
      const maxH = Math.max(Math.abs(mode.yRange[0]), Math.abs(mode.yRange[1]), 1.5);
      const zScale = 2.3 / maxH;

      // Translucent zero reference floor plane z = 0
      sc.addPoly(
        [[-3.2, -1.8, 0], [3.2, -1.8, 0], [3.2, 1.8, 0], [-3.2, 1.8, 0]],
        { fillHex: P.dark ? '#334155' : '#cbd5e1', alpha: 0.22, stroke: P.axis, strokeWidth: 0.9, shaded: false, zBias: 0.05 }
      );
      sc.addFloorGrid(-3, 3, -2, 2, 1, 0);
      sc.addAxes([-3.2, 3.3, -2.0, 2.2, -1.5, 2.6], ['x', 'Δy = 1', 'f(x)']);

      state.rects.forEach((r) => {
        const x0 = mapX(r.xLeft) + 0.015;
        const x1 = mapX(r.xRight) - 0.015;
        const zVal = r.height * zScale;
        const isNeg = r.height < 0;
        const z0 = isNeg ? zVal : 0;
        const z1 = isNeg ? 0 : zVal;
        if (Math.abs(z1 - z0) < 0.015) return;
        sc.addBox(x0, Math.max(x0 + 0.02, x1), -0.68, 0.68, z0, z1, {
          fillHex: isNeg ? P.accent : P.teal,
          alpha: 0.78,
          stroke: P.dark ? 'rgba(255,255,255,0.22)' : 'rgba(15,23,42,0.22)',
          strokeWidth: state.n > 32 ? 0.5 : 0.85
        });
      });

      // Exact curve ribbon on front & back edges y = ±0.68
      const steps = 40;
      for (let i = 0; i < steps; i++) {
        const xa = a + (xSpan * i) / steps;
        const xb = a + (xSpan * (i + 1)) / steps;
        const za = mode.f(xa) * zScale;
        const zb = mode.f(xb) * zScale;
        sc.addLine([mapX(xa), -0.68, za], [mapX(xb), -0.68, zb], { color: P.ink, width: 2.6, zBias: -0.09 });
        sc.addLine([mapX(xa), 0.68, za], [mapX(xb), 0.68, zb], { color: P.ink, width: 1.6, alpha: 0.6, zBias: -0.05 });
      }

      if (mode.id === 'signed_linear') {
        sc.addLabel([mapX(0.5), 0, -1.1], 'Vùng âm (−1)', { color: P.accent, align: 'center' });
        sc.addLabel([mapX(2.3), 0, 1.5], 'Vùng dương (+4)', { color: P.teal, align: 'center' });
      }

      sc.render();
      sc.drawHudPill(
        `3D Riemann (n=${state.n}) · Σ = ${ME.fmt(state.signedSum, 3)} (Đúng: ${state.exactIntegral})`,
        14,
        12,
        'left'
      );
    }

    if (!opts.compact) {
      sc.drawCornerHint('3D: Kéo chuột để xoay · Cuộn để thu/phóng · Chiều cao dương (xanh) / âm (cam)');
    }
  }

  /* ==================== LAB 3 (3D): LINEAR TRANSFORMATION R^3 & PARALLELEPIPED ==================== */
  function renderMatrix3D(canvas, state3d, cam, opts = {}) {
    const E = global.MathMotion.Engine3D;
    const ME = global.MathMotion.MathEngine;
    const P = E.getPalette3D();
    const { ctx, w, h } = E.prepareCanvas(canvas, opts.width || 740, opts.height || 400);
    const sc = E.createScene(ctx, w, h, cam, P);

    const T = (v) => state3d.applyMat(state3d.M, v);

    // Floor grid & 3D Axes
    sc.addFloorGrid(-3, 3, -3, 3, 1, 0);
    sc.addAxes([-3.2, 3.6, -3.2, 3.6, -1.6, 3.3], ['x', 'y', 'z']);

    // Reference ghost unit cube [0,1]^3 (wireframe dashed)
    const uVerts = [
      [0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0],
      [0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]
    ];
    const edges = [
      [0, 1], [1, 2], [2, 3], [3, 0],
      [4, 5], [5, 6], [6, 7], [7, 4],
      [0, 4], [1, 5], [2, 6], [3, 7]
    ];
    edges.forEach(([i, j]) => {
      sc.addLine(uVerts[i], uVerts[j], { color: P.axis, width: 1.1, dash: [3, 4], alpha: 0.65 });
    });

    // Transformed unit cube -> 3D Parallelepiped (volume == |det(A_3)|!)
    const tVerts = uVerts.map(T);
    const faces = [
      [0, 1, 2, 3],
      [4, 5, 6, 7],
      [0, 1, 5, 4],
      [2, 3, 7, 6],
      [0, 3, 7, 4],
      [1, 2, 6, 5]
    ];
    const detVal = state3d.currDet3;
    const cubeHex = Math.abs(detVal) < 0.05 ? P.danger : detVal < 0 ? P.accent : P.teal;
    faces.forEach((f) => {
      sc.addPoly(
        f.map((idx) => tVerts[idx]),
        {
          fillHex: cubeHex,
          alpha: Math.abs(detVal) < 0.05 ? 0.42 : 0.36,
          stroke: cubeHex,
          strokeWidth: 1.35
        }
      );
    });

    // Transformed 3D basis vectors î', ĵ', k̂'
    const e1 = T([1, 0, 0]);
    const e2 = T([0, 1, 0]);
    const e3 = T([0, 0, 1]);
    sc.addArrow([0, 0, 0], e1, { color: P.teal, width: 2.9, headSize: 10 });
    sc.addArrow([0, 0, 0], e2, { color: P.blue, width: 2.9, headSize: 10 });
    sc.addArrow([0, 0, 0], e3, { color: P.gold, width: 2.9, headSize: 10 });
    sc.addLabel(e1, `î′(${ME.fmt(e1[0], 1)},${ME.fmt(e1[1], 1)},${ME.fmt(e1[2], 1)})`, { color: P.teal, dx: 8, dy: 2 });
    sc.addLabel(e2, `ĵ′(${ME.fmt(e2[0], 1)},${ME.fmt(e2[1], 1)},${ME.fmt(e2[2], 1)})`, { color: P.blue, dx: 8, dy: -8 });
    sc.addLabel(e3, `k̂′(${ME.fmt(e3[0], 1)},${ME.fmt(e3[1], 1)},${ME.fmt(e3[2], 1)})`, { color: P.gold, dx: 8, dy: -6 });

    // Probe vector v & image A·v
    const v = state3d.probeVec3;
    const mv = state3d.mv;
    if (state3d.isEigenvector && state3d.t > 0.45) {
      const vn = E.V3.norm(v);
      sc.addLine(E.V3.scale(vn, -4.5), E.V3.scale(vn, 4.5), {
        color: P.gold,
        width: 2.4,
        dash: [7, 5],
        zBias: -0.06
      });
    }
    sc.addArrow([0, 0, 0], v, { color: P.violet, width: 2.7, headSize: 9 });
    sc.addArrow([0, 0, 0], mv, { color: P.accent, width: 3.1, headSize: 11 });
    sc.addSphere(v, { radiusPx: 5, color: P.violet });
    sc.addSphere(mv, { radiusPx: 5.5, color: P.accent });
    sc.addLabel(v, `v(${ME.fmt(v[0], 1)},${ME.fmt(v[1], 1)},${ME.fmt(v[2], 1)})`, { color: P.violet, dx: -10, dy: 12, align: 'right' });
    sc.addLabel(mv, `A·v`, { color: P.accent, dx: 10, dy: -6 });

    sc.render();
    const detBadge =
      Math.abs(state3d.det3) < 1e-4
        ? `det(A₃) = 0 · Khối 3D sụp phẳng (Thể tích = 0)`
        : state3d.det3 < 0
          ? `det(A₃) = ${ME.fmt(state3d.det3, 2)} · Lật định hướng 3D (V × ${ME.fmt(Math.abs(state3d.det3), 2)})`
          : `det(A₃) = ${ME.fmt(state3d.det3, 2)} · Thể tích khối ×${ME.fmt(state3d.det3, 2)}`;
    sc.drawHudPill(detBadge, 14, 12, 'left');
    if (state3d.isEigenvector && state3d.t > 0.45) {
      sc.drawHudPill(`★ VECTOR RIÊNG 3D · λ = ${ME.fmt(state3d.approxLambda, 2)}`, w - 14, 12, 'right');
    }
    if (!opts.compact) {
      sc.drawCornerHint('3D ℝ³: Kéo chuột để xoay 360° · Khối hộp biến dạng có thể tích = |det(A₃)|');
    }
  }

  /* ==================== LAB 4 (3D): COLUMN SPACE PROJECTION & SSE PARABOLOID ==================== */
  function renderLeastSquares3D(canvas, lsState, cam, opts = {}) {
    const E = global.MathMotion.Engine3D;
    const ME = global.MathMotion.MathEngine;
    const P = E.getPalette3D();
    const subMode = opts.subMode || 'projection';
    const { ctx, w, h } = E.prepareCanvas(canvas, opts.width || 740, opts.height || 400);
    const sc = E.createScene(ctx, w, h, cam, P);

    if (subMode === 'surface') {
      // 3D PARABOLOID LOSS SURFACE z = SSE(C, D)
      const cOpt = lsState.degree === 2 ? lsState.coeffs[1] : lsState.coeffs[0];
      const dOpt = lsState.degree === 2 ? lsState.coeffs[2] : lsState.coeffs[1];
      const sseMin = lsState.sse;

      const cRadius = lsState.degree === 2 ? 2.5 : 4.2;
      const dRadius = lsState.degree === 2 ? 1.6 : 1.9;
      const nx = opts.compact ? 14 : 18;
      const ny = opts.compact ? 14 : 18;

      const grid = [];
      let sseMax = sseMin + 1;
      for (let i = 0; i <= nx; i++) {
        grid[i] = [];
        const u = -1 + (2 * i) / nx;
        const cv = cOpt + u * cRadius;
        for (let j = 0; j <= ny; j++) {
          const v = -1 + (2 * j) / ny;
          const dv = dOpt + v * dRadius;
          const sse = ME.evalLeastSquaresSSE(lsState, cv, dv);
          if (sse > sseMax) sseMax = sse;
          grid[i][j] = { u, v, cv, dv, sse };
        }
      }
      // Cap dynamic range so the minimum bowl stays clearly sculpted
      const sseCap = sseMin + Math.min(sseMax - sseMin, Math.max(sseMin * 4.5, 65));
      const mapZ = (val) => {
        const clamped = Math.min(val, sseCap);
        const norm = (clamped - sseMin) / Math.max(1, sseCap - sseMin);
        return -0.75 + norm * 2.65;
      };

      sc.addFloorGrid(-2.8, 2.8, -2.8, 2.8, 0.933, -1.35);
      const axisLbl = lsState.degree === 2 ? ['C₁', 'C₂', 'SSE(C₁,C₂)'] : ['C (Tung độ)', 'D (Độ dốc)', 'SSE(C,D)'];
      sc.addAxes([-3.0, 3.1, -3.0, 3.1, -1.35, 2.3], axisLbl);

      // Shaded paraboloid mesh
      const tealCol = P.dark ? '#14b8a6' : '#0d9488';
      const midCol = P.dark ? '#f59e0b' : '#eab308';
      const highCol = P.dark ? '#fb7185' : '#f06a08';

      for (let i = 0; i < nx; i++) {
        for (let j = 0; j < ny; j++) {
          const g00 = grid[i][j], g10 = grid[i + 1][j], g11 = grid[i + 1][j + 1], g01 = grid[i][j + 1];
          const avg = (g00.sse + g10.sse + g11.sse + g01.sse) * 0.25;
          const t = Math.min(1, (avg - sseMin) / Math.max(1, sseCap - sseMin));
          const col = t < 0.45 ? lerpHex(tealCol, midCol, t / 0.45) : lerpHex(midCol, highCol, (t - 0.45) / 0.55);
          sc.addPoly(
            [
              [g00.u * 2.4, g00.v * 2.4, mapZ(g00.sse)],
              [g10.u * 2.4, g10.v * 2.4, mapZ(g10.sse)],
              [g11.u * 2.4, g11.v * 2.4, mapZ(g11.sse)],
              [g01.u * 2.4, g01.v * 2.4, mapZ(g01.sse)]
            ],
            {
              fillHex: col,
              alpha: 0.72,
              stroke: P.dark ? 'rgba(255,255,255,0.13)' : 'rgba(15,23,42,0.13)',
              strokeWidth: 0.6
            }
          );
        }
      }

      // Global minimum sphere at (0, 0, mapZ(sseMin)) + plumb line to floor
      const minPt = [0, 0, mapZ(sseMin) + 0.05];
      sc.addLine(minPt, [0, 0, -1.35], { color: P.teal, width: 1.8, dash: [4, 4], zBias: -0.06 });
      sc.addSphere(minPt, { radiusPx: 7.5, color: P.teal, ring: '#ffffff', zBias: -0.14 });
      sc.addLabel(minPt, `Đáy tối ưu (${ME.fmt(cOpt, 2)}, ${ME.fmt(dOpt, 2)}) · SSE=${ME.fmt(sseMin, 2)}`, {
        color: P.teal,
        dx: 12,
        dy: -10
      });

      // Manual test point rolling on the paraboloid bowl!
      if (lsState.manualEnabled && lsState.degree === 1 && lsState.manualSSE !== null) {
        const ut = Math.max(-1, Math.min(1, (lsState.testC - cOpt) / cRadius));
        const vt = Math.max(-1, Math.min(1, (lsState.testD - dOpt) / dRadius));
        const testPt = [ut * 2.4, vt * 2.4, mapZ(lsState.manualSSE) + 0.07];
        sc.addLine(testPt, [ut * 2.4, vt * 2.4, -1.35], { color: P.accent, width: 1.5, dash: [4, 4], zBias: -0.06 });
        sc.addLine(testPt, minPt, { color: P.accent, width: 2.2, dash: [5, 4], zBias: -0.1 });
        sc.addSphere(testPt, { radiusPx: 7.5, color: P.accent, ring: P.ink, zBias: -0.15 });
        sc.addLabel(testPt, `Thử SSE=${ME.fmt(lsState.manualSSE, 1)}`, { color: P.accent, dx: 11, dy: -8 });
      }

      sc.render();
      sc.drawHudPill(`Mặt Paraboloid 3D · ∇SSE = 0 · SSE_min = ${ME.fmt(sseMin, 3)}`, 12, 10, 'left');
      if (!opts.compact) {
        sc.drawCornerHint('3D SSE: Bật Đường thử thủ công để lăn bi cam trên chảo Paraboloid');
      }
      return;
    }

    // DEFAULT 3D MODE: EXACT ISOMETRIC COLUMN SPACE PROJECTION C(A) & b = p + e (e ⊥ C(A))
    const proj = ME.computeLeastSquares3DProjection(lsState);
    const p3 = proj.p3;
    const b3 = proj.b3;
    const origin = [0, 0, 0];

    // Translucent Column Space Plane C(A) on z = 0
    const planeR = 3.2;
    sc.addPoly(
      [[-planeR, -planeR, 0], [planeR, -planeR, 0], [planeR, planeR, 0], [-planeR, planeR, 0]],
      {
        fillHex: P.planeTint,
        alpha: P.dark ? 0.14 : 0.16,
        stroke: P.teal,
        strokeWidth: 1.4,
        shaded: false,
        zBias: 0.12
      }
    );
    sc.addFloorGrid(-3, 3, -3, 3, 1, 0);
    sc.addAxes([-3.2, 3.4, -3.2, 3.4, -0.35, 2.2], ['q₁', 'q₂', 'z ⊥ C(A)']);
    sc.addLabel([-2.6, -2.5, 0.05], 'Mặt phẳng C(A)', { color: P.teal, font: '700 11px "JetBrains Mono", monospace', align: 'left' });

    // Basis vectors of C(A) (degree 1)
    if (lsState.degree === 1) {
      sc.addArrow(origin, proj.a1Dir, { color: P.axis, width: 1.7, headSize: 7 });
      sc.addArrow(origin, proj.a2Dir, { color: P.axis, width: 1.7, headSize: 7 });
      sc.addLabel(proj.a1Dir, 'a₁', { color: P.axisLabel, dx: 6, dy: 12 });
      sc.addLabel(proj.a2Dir, 'a₂', { color: P.axisLabel, dx: -10, dy: -8, align: 'right' });
    }

    // Optimal projection p = A·x̂ in C(A)
    sc.addArrow(origin, p3, { color: P.teal, width: 3.1, headSize: 11 });
    sc.addSphere(p3, { radiusPx: 6, color: P.teal, zBias: -0.1 });

    // Observation vector b outside C(A)
    sc.addArrow(origin, b3, { color: P.blue, width: 3.1, headSize: 11 });
    sc.addSphere(b3, { radiusPx: 6.5, color: P.blue, ring: P.accent, zBias: -0.12 });

    // Orthogonal error drop e = b - p (strictly vertical along z, perpendicular to C(A)!)
    sc.addArrow(p3, b3, { color: P.accent, width: 3.2, headSize: 10 });

    // Crisp 3D 90-degree right-angle marker at foot p3!
    const pLen = Math.hypot(p3[0], p3[1]) || 1;
    const eHeight = Math.abs(b3[2]);
    if (eHeight > 0.14) {
      const sq = Math.min(0.36, eHeight * 0.45, pLen * 0.24);
      const ux = (-p3[0] / pLen) * sq;
      const uy = (-p3[1] / pLen) * sq;
      const m1 = [p3[0] + ux, p3[1] + uy, 0];
      const m2 = [p3[0] + ux, p3[1] + uy, sq];
      const m3 = [p3[0], p3[1], sq];
      sc.addPoly([p3, m1, m2, m3], {
        fillHex: P.accent,
        alpha: 0.28,
        stroke: P.accent,
        strokeWidth: 1.6,
        shaded: false,
        zBias: -0.08
      });
      sc.addLabel([p3[0] + ux * 1.55, p3[1] + uy * 1.55, sq * 0.55], '90°', {
        color: P.accent,
        font: '700 10px "JetBrains Mono", monospace',
        align: 'right',
        dx: -4
      });
    }

    // Manual test vector p_test in C(A) & 3D Pythagorean hypotenuse e_test = b - p_test!
    if (proj.pTest3) {
      const pt = proj.pTest3;
      sc.addArrow(origin, pt, { color: P.violet, width: 2.5, headSize: 9, dash: [6, 4] });
      sc.addLine(pt, p3, { color: P.violet, width: 2, dash: [4, 4] });
      sc.addArrow(pt, b3, { color: P.gold, width: 2.6, headSize: 9, dash: [6, 4] });
      sc.addSphere(pt, { radiusPx: 5.5, color: P.violet, zBias: -0.1 });
      sc.addPoly([pt, p3, b3], {
        fillHex: P.gold,
        alpha: 0.18,
        stroke: null,
        shaded: false,
        zBias: 0.02
      });
      sc.addLabel(pt, `p_thử`, { color: P.violet, dx: -10, dy: 14, align: 'right' });
      const midHyp = E.V3.lerp(pt, b3, 0.5);
      sc.addLabel(midHyp, `‖e_thử‖=${ME.fmt(proj.normETest, 2)}`, { color: P.gold, dx: -12, dy: -8, align: 'right' });
    }

    // Crisp vector labels with exact norms (well separated around the right triangle)
    sc.addLabel(b3, `b (‖b‖=${ME.fmt(proj.normB, 2)})`, { color: P.blue, dx: 10, dy: -12 });
    sc.addLabel(p3, `p = A·x̂ (‖p‖=${ME.fmt(proj.normP, 2)})`, { color: P.teal, dx: 10, dy: 14 });
    const midE = [p3[0], p3[1], b3[2] * 0.52];
    sc.addLabel(midE, `e ⊥ C(A) · ‖e‖=${ME.fmt(proj.normE, 2)}`, { color: P.accent, dx: 14, dy: 0 });

    sc.render();
    const hudText = proj.pTest3
      ? `Pythagore 3D: ‖e_thử‖² (${ME.fmt(lsState.manualSSE, 1)}) = ‖e‖² (${ME.fmt(lsState.sse, 1)}) + ${ME.fmt(proj.pythagDelta, 1)}`
      : `Phép chiếu 3D: b = p + e · Aᵀ·e = 0 · SSE = ${ME.fmt(lsState.sse, 3)}`;
    sc.drawHudPill(hudText, 12, 10, 'left');
    if (!opts.compact) {
      sc.drawCornerHint('3D Gram-Schmidt: Kéo xoay 360° xem góc vuông 90° giữa e và C(A)');
    }
  }

  global.MathMotion = global.MathMotion || {};
  global.MathMotion.LabRenderers3D = {
    renderDerivative3D,
    renderRiemann3D,
    renderMatrix3D,
    renderLeastSquares3D
  };
})(window);
