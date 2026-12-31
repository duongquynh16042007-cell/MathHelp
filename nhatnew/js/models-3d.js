/* ==========================================================================
   MathHelp — Interactive Real-Time 3D Isometric Mathematical Model Engine
   Styled after Algo Lab's Tactile Architectural Paper + Swiss Isometric Diagrams:
   - Radial-vignetted isometric diamond grid on warm paper (#f9f7f2 / #0f1012)
   - High-contrast charcoal ink strokes, cream/blush planes, coral accents
   - Rounded pill callout labels (dark ink & coral badges)
   - Full drag-to-orbit 3D perspective camera + 4 Multivariable Calculus scenes:
     1. 'projection3d' — Surface z = f(x, y), Tangent Plane & Gradient ∇f (Bài 2–3)
     2. 'svd3d'        — Multiple Integral Regions: Cartesian / Cylindrical / Spherical (Bài 7–10)
     3. 'quadratic3d'  — Constrained Extrema & Lagrange Multipliers (Bài 5–6)
     4. 'crystal3d'    — 2D Vector Field, Closed Curve C & Green/Divergence (Bài 11–13)
   ========================================================================== */
(function (global) {
  'use strict';

  function rotY(p, a) {
    const c = Math.cos(a), s = Math.sin(a);
    return [p[0] * c + p[2] * s, p[1], -p[0] * s + p[2] * c];
  }

  function rotX(p, a) {
    const c = Math.cos(a), s = Math.sin(a);
    return [p[0], p[1] * c - p[2] * s, p[1] * s + p[2] * c];
  }

  function dot3(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function add3(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
  function mul3(a, s) { return [a[0] * s, a[1] * s, a[2] * s]; }
  function norm3(a) { return Math.hypot(a[0], a[1], a[2]) || 1e-9; }
  function unit3(a) { const n = norm3(a); return [a[0] / n, a[1] / n, a[2] / n]; }

  function mount(canvas, options) {
    if (!canvas) return null;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    const opts = Object.assign(
      {
        scene: 'projection3d',
        preset: 'default',
        autoRotate: true,
        interactive: true,
        morph: null,
        onStats: null
      },
      options || {}
    );

    const state = {
      scene: opts.scene,
      preset: opts.preset,
      yaw: 0.72,
      pitch: 0.46,
      zoom: 1.0,
      time: 0,
      morph: opts.morph,
      dragging: false,
      lastX: 0,
      lastY: 0,
      destroyed: false,
      rafId: 0
    };

    const reduced = global.matchMedia('(prefers-reduced-motion: reduce)');
    let paused = reduced.matches;
    let settings = readSettings();
    function getSettings() { return settings; }
    function readSettings() {
      if (global.MathHelpStorage && global.MathHelpStorage.getSettings) {
        return global.MathHelpStorage.getSettings();
      }
      return { motion3d: true, animations: true, rotationSpeed: 1.0, theme: 'light', accent: 'coral' };
    }

    const buttonColor = () => getComputedStyle(document.documentElement).getPropertyValue('--grad-primary').trim() || '#94351f';
    let badgeColor = buttonColor();
    function getPalette() {
      const isDark = document.documentElement.dataset.theme === 'dark';
      const s = getSettings();
      const accentHex = {
        coral: isDark ? '#e8694e' : '#e2705a',
        blue: isDark ? '#60a5fa' : '#2563eb',
        cyan: isDark ? '#22d3ee' : '#0e7490',
        violet: isDark ? '#a78bfa' : '#6d28d9',
        emerald: isDark ? '#34d399' : '#059669'
      }[s.accent || 'coral'] || (isDark ? '#e8694e' : '#e2705a');

      if (isDark) {
        return {
          isDark: true,
          stage: '#0f1012',
          grid: 'rgba(255, 255, 255, 0.075)',
          axis: 'rgba(200, 197, 191, 0.32)',
          axisText: '#908d87',
          ink: '#f2f0eb',
          inkSoft: '#c8c5bf',
          accent: accentHex,
          accentFill: 'rgba(232, 105, 78, 0.24)',
          accentSoft: 'rgba(234, 200, 187, 0.16)',
          teal: '#5eead4',
          amber: '#fbbf24',
          pillBg: '#24262b',
          pillFg: '#f2f0eb',
          pillAccentBg: badgeColor,
          pillAccentFg: '#ffffff'
        };
      }
      return {
        isDark: false,
        stage: '#f9f7f2',
        grid: 'rgba(180, 170, 155, 0.36)',
        axis: 'rgba(42, 43, 47, 0.26)',
        axisText: '#77746f',
        ink: '#2a2b2f',
        inkSoft: '#434247',
        accent: accentHex,
        accentFill: 'rgba(226, 112, 90, 0.18)',
        accentSoft: 'rgba(247, 206, 192, 0.52)',
        teal: '#0f766e',
        amber: '#b45309',
        pillBg: '#2a2b2f',
        pillFg: '#f9f7f2',
        pillAccentBg: badgeColor,
        pillAccentFg: '#ffffff'
      };
    }

    function project(pt, w, h) {
      const r1 = rotY(pt, state.yaw);
      const r2 = rotX(r1, state.pitch);
      const camDist = 6.7 / state.zoom;
      const fov = Math.min(w, h) * 0.94;
      const z = r2[2] + camDist;
      const scale = fov / Math.max(1.2, z);
      return {
        x: w * 0.5 + r2[0] * scale,
        y: h * 0.52 - r2[1] * scale,
        z: r2[2],
        scale
      };
    }

    const occupied = [];
    function drawPillBadge(x, y, text, bg, fg) {
      ctx.save();
      ctx.font = '700 11.5px "Inter", "Segoe UI", system-ui, sans-serif';
      const tw = ctx.measureText(text).width;
      const pw = tw + 16;
      const ph = 22;
      const w = canvas.clientWidth, h = canvas.clientHeight;
      x = Math.max(pw / 2 + 3, Math.min(w - pw / 2 - 3, x));
      y = Math.max(14, Math.min(h - 14, y));
      for (const dy of [0, 26, -26, 52, -52, 78, -78]) {
        const row = y + dy;
        if (row < 12 || row > h - 12) continue;
        if (occupied.every((r) => Math.abs(row - r.y) >= 24 || Math.abs(x - r.x) >= (pw + r.pw) / 2 + 2)) {
          y = row;
          break;
        }
      }
      occupied.push({ x, y, pw });
      ctx.fillStyle = bg;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(x - pw / 2, y - ph / 2, pw, ph, 11);
      else ctx.rect(x - pw / 2, y - ph / 2, pw, ph);
      ctx.fill();
      ctx.fillStyle = fg;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, x, y + 0.5);
      ctx.restore();
    }

    function drawLine3D(a, b, w, h, color, width, dash) {
      const pa = project(a, w, h);
      const pb = project(b, w, h);
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = width || 1.5;
      ctx.lineCap = 'round';
      if (dash) ctx.setLineDash(dash);
      ctx.beginPath();
      ctx.moveTo(pa.x, pa.y);
      ctx.lineTo(pb.x, pb.y);
      ctx.stroke();
      ctx.restore();
      return { pa, pb };
    }

    function drawArrow3D(from, to, w, h, color, width, label, pillStyle) {
      const pa = project(from, w, h);
      const pb = project(to, w, h);
      const dx = pb.x - pa.x;
      const dy = pb.y - pa.y;
      const len = Math.hypot(dx, dy);

      ctx.save();
      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      ctx.lineWidth = width || 2.4;
      ctx.lineCap = 'round';

      if (len < 3) {
        ctx.beginPath();
        ctx.arc(pa.x, pa.y, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        return;
      }

      const ang = Math.atan2(dy, dx);
      const head = 9.5;
      ctx.beginPath();
      ctx.moveTo(pa.x, pa.y);
      ctx.lineTo(pb.x - Math.cos(ang) * 6.5, pb.y - Math.sin(ang) * 6.5);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(pb.x, pb.y);
      ctx.lineTo(pb.x - head * Math.cos(ang - 0.44), pb.y - head * Math.sin(ang - 0.44));
      ctx.lineTo(pb.x - head * Math.cos(ang + 0.44), pb.y - head * Math.sin(ang + 0.44));
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      if (label) {
        const pal = getPalette();
        const lx = pb.x + Math.cos(ang) * 20;
        const ly = pb.y + Math.sin(ang) * 16;
        if (pillStyle === 'accent') {
          drawPillBadge(lx, ly, label, pal.pillAccentBg, pal.pillAccentFg);
        } else if (pillStyle === 'dark') {
          drawPillBadge(lx, ly, label, pal.pillBg, pal.pillFg);
        } else {
          ctx.save();
          ctx.font = '700 11.5px "Inter", "Segoe UI", system-ui, sans-serif';
          ctx.fillStyle = color;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(label, pb.x + Math.cos(ang) * 14, pb.y + Math.sin(ang) * 14);
          ctx.restore();
        }
      }
    }

    function drawIsometricBackdrop(w, h, pal) {
      ctx.fillStyle = pal.stage;
      ctx.fillRect(0, 0, w, h);

      const step = 30;
      const slope = Math.tan(Math.PI / 6);
      ctx.save();
      ctx.strokeStyle = pal.grid;
      ctx.lineWidth = 1;
      ctx.beginPath();
      const span = w + h * 2;
      for (let x = -span; x <= span; x += step) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x + h / slope, h);
        ctx.moveTo(x, 0);
        ctx.lineTo(x - h / slope, h);
      }
      ctx.stroke();

      const vig = ctx.createRadialGradient(
        w * 0.5, h * 0.5, Math.min(w, h) * 0.16,
        w * 0.5, h * 0.5, Math.max(w, h) * 0.58
      );
      vig.addColorStop(0, 'rgba(0,0,0,0)');
      vig.addColorStop(0.75, pal.isDark ? 'rgba(15,16,18,0.45)' : 'rgba(249,247,242,0.52)');
      vig.addColorStop(1, pal.stage);
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }

    function drawAxes(w, h, range, pal) {
      const r = range || 2.15;
      drawLine3D([-r, 0, 0], [r, 0, 0], w, h, pal.axis, 1.15);
      drawLine3D([0, -r * 0.72, 0], [0, r, 0], w, h, pal.axis, 1.15);
      drawLine3D([0, 0, -r], [0, 0, r], w, h, pal.axis, 1.15);

      const labels = [
        { p: [r + 0.2, 0, 0], t: 'x' },
        { p: [0, r + 0.2, 0], t: 'z' },
        { p: [0, 0, r + 0.2], t: 'y' }
      ];
      ctx.save();
      ctx.font = '600 11px "JetBrains Mono", Consolas, monospace';
      ctx.fillStyle = pal.axisText;
      ctx.textAlign = 'center';
      labels.forEach((item) => {
        const pt = project(item.p, w, h);
        ctx.fillText(item.t, pt.x, pt.y);
      });
      ctx.restore();
    }

    /* --------- Scene 1 ('projection3d'): Surface + Tangent Plane + Gradient ∇f --------- */
    function renderProjection3D(w, h, pal) {
      drawAxes(w, h, 2.25, pal);
      const s = getSettings();
      const evalZ = (x, y) => 0.42 * (x * x + y * y) - 0.65;
      const fx = (x) => 0.84 * x;
      const fy = (y) => 0.84 * y;

      // Contour rings on z = -0.78 floor
      [0.55, 0.98, 1.35].forEach((rad) => {
        ctx.save();
        ctx.strokeStyle = pal.isDark ? 'rgba(94,234,212,0.28)' : 'rgba(15,118,110,0.28)';
        ctx.lineWidth = 1.1;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        for (let j = 0; j <= 40; j++) {
          const a = (j / 40) * Math.PI * 2;
          const pr = project([rad * Math.cos(a), -0.78, rad * Math.sin(a)], w, h);
          if (j === 0) ctx.moveTo(pr.x, pr.y);
          else ctx.lineTo(pr.x, pr.y);
        }
        ctx.stroke();
        ctx.restore();
      });

      // Paraboloid surface mesh
      const N = 12;
      const lim = 1.45;
      const step = (lim * 2) / N;
      const cells = [];
      for (let i = 0; i < N; i++) {
        for (let j = 0; j < N; j++) {
          const x0 = -lim + i * step, x1 = x0 + step;
          const y0 = -lim + j * step, y1 = y0 + step;
          const pts = [
            [x0, evalZ(x0, y0), y0],
            [x1, evalZ(x1, y0), y0],
            [x1, evalZ(x1, y1), y1],
            [x0, evalZ(x0, y1), y1]
          ];
          const pr = pts.map((p) => project(p, w, h));
          const avgZ = (pr[0].z + pr[1].z + pr[2].z + pr[3].z) * 0.25;
          const avgH = (pts[0][1] + pts[1][1] + pts[2][1] + pts[3][1]) * 0.25;
          cells.push({ pr, avgZ, avgH });
        }
      }
      cells.sort((a, b) => b.avgZ - a.avgZ);
      cells.forEach((c) => {
        const normH = Math.max(0, Math.min(1, (c.avgH + 0.7) / 2.2));
        const a = 0.14 + normH * 0.30;
        ctx.fillStyle = pal.isDark ? 'rgba(94, 234, 212, ' + (a * 0.6).toFixed(2) + ')' : 'rgba(15, 118, 110, ' + (a * 0.42).toFixed(2) + ')';
        ctx.strokeStyle = pal.isDark ? 'rgba(242,240,235,0.20)' : 'rgba(42,43,47,0.22)';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(c.pr[0].x, c.pr[0].y);
        c.pr.slice(1).forEach((pt) => ctx.lineTo(pt.x, pt.y));
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      });

      // Moving point P₀ on surface
      const phase = s.motion3d && s.animations ? state.time * 0.55 : 0.7;
      const x0 = 0.88 * Math.cos(phase);
      const y0 = 0.88 * Math.sin(phase);
      const z0 = evalZ(x0, y0);
      const gx = fx(x0);
      const gy = fy(y0);

      // Tangent plane slab at P₀
      const d = 0.68;
      const tpCorners = [
        [x0 - d, z0 + gx * (-d) + gy * (-d), y0 - d],
        [x0 + d, z0 + gx * d + gy * (-d), y0 - d],
        [x0 + d, z0 + gx * d + gy * d, y0 + d],
        [x0 - d, z0 + gx * (-d) + gy * d, y0 + d]
      ].map((p) => project(p, w, h));

      ctx.save();
      ctx.fillStyle = pal.isDark ? 'rgba(232,105,78,0.24)' : 'rgba(226,112,90,0.22)';
      ctx.strokeStyle = pal.accent;
      ctx.lineWidth = 1.65;
      ctx.beginPath();
      ctx.moveTo(tpCorners[0].x, tpCorners[0].y);
      tpCorners.slice(1).forEach((pt) => ctx.lineTo(pt.x, pt.y));
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Drop dashed line from P₀ to Oxy plane
      drawLine3D([x0, z0, y0], [x0, -0.78, y0], w, h, pal.axisText, 1.3, [4, 3]);

      // Point P₀
      const p0s = project([x0, z0, y0], w, h);
      ctx.fillStyle = pal.accent;
      ctx.strokeStyle = pal.ink;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(p0s.x, p0s.y, 4.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Normal vector n = (−fx, −fy, 1) and horizontal gradient ∇f
      const nVec = mul3(unit3([-gx, 1, -gy]), 1.15);
      drawArrow3D([x0, z0, y0], add3([x0, z0, y0], nVec), w, h, pal.accent, 2.7, 'n = (−fₓ, −fᵧ, 1)', 'accent');
      drawArrow3D([x0, -0.78, y0], add3([x0, -0.78, y0], [gx * 0.9, 0, gy * 0.9]), w, h, pal.teal, 2.5, '∇f(x₀,y₀)', 'dark');

      if (opts.onStats) {
        opts.onStats(
          '<strong>P₀</strong>(' + x0.toFixed(2) + ', ' + y0.toFixed(2) + ', ' + z0.toFixed(2) + ')' +
          ' · <strong>∇f</strong> = (' + gx.toFixed(2) + ', ' + gy.toFixed(2) + ')' +
          ' · <strong>|∇f|</strong> = ' + Math.hypot(gx, gy).toFixed(2)
        );
      }
    }

    /* --------- Scene 2 ('svd3d'): Multiple Integral Regions (Cart / Cyl / Sph) --------- */
    function renderSvd3D(w, h, pal) {
      drawAxes(w, h, 2.25, pal);
      const mode = state.preset === 'pancake' || state.preset === 'needle' ? state.preset : 'ellipsoid';
      const s = getSettings();
      const pulse = state.morph !== null
        ? state.morph
        : (s.motion3d && s.animations ? 0.55 + 0.35 * Math.sin(state.time * 0.7) : 0.85);

      if (mode === 'needle') {
        // Spherical coordinate wedge ρ ∈ [0, R], φ ∈ [0, φ₀], θ ∈ [0, θ₀]
        const R = 1.55;
        const phiMax = 0.45 + 0.85 * pulse;
        const thMax = Math.PI * 0.58;
        // Faint full sphere wireframe
        for (let i = 1; i < 6; i++) {
          const phi = -Math.PI / 2 + (i / 6) * Math.PI;
          ctx.save();
          ctx.strokeStyle = pal.axis;
          ctx.setLineDash([3, 3]);
          ctx.lineWidth = 0.9;
          ctx.beginPath();
          for (let j = 0; j <= 32; j++) {
            const th = (j / 32) * Math.PI * 2;
            const pr = project([R * Math.cos(phi) * Math.cos(th), R * Math.sin(phi), R * Math.cos(phi) * Math.sin(th)], w, h);
            if (j === 0) ctx.moveTo(pr.x, pr.y); else ctx.lineTo(pr.x, pr.y);
          }
          ctx.stroke();
          ctx.restore();
        }
        // Highlighted spherical cap surface patch
        const uN = 8, vN = 8;
        const quads = [];
        const sPt = (phi, th) => [R * Math.sin(phi) * Math.cos(th), R * Math.cos(phi), R * Math.sin(phi) * Math.sin(th)];
        for (let i = 0; i < uN; i++) {
          const p0 = (i / uN) * phiMax, p1 = ((i + 1) / uN) * phiMax;
          for (let j = 0; j < vN; j++) {
            const t0 = (j / vN) * thMax, t1 = ((j + 1) / vN) * thMax;
            const pr = [sPt(p0, t0), sPt(p0, t1), sPt(p1, t1), sPt(p1, t0)].map((p) => project(p, w, h));
            const avgZ = (pr[0].z + pr[1].z + pr[2].z + pr[3].z) * 0.25;
            quads.push({ pr, avgZ, stripe: (i + j) % 2 === 0 });
          }
        }
        quads.sort((a, b) => b.avgZ - a.avgZ);
        quads.forEach((q) => {
          ctx.fillStyle = q.stripe
            ? (pal.isDark ? 'rgba(232,105,78,0.42)' : 'rgba(226,112,90,0.42)')
            : (pal.isDark ? 'rgba(94,234,212,0.22)' : 'rgba(15,118,110,0.20)');
          ctx.strokeStyle = pal.isDark ? 'rgba(242,240,235,0.28)' : 'rgba(42,43,47,0.32)';
          ctx.lineWidth = 0.85;
          ctx.beginPath();
          ctx.moveTo(q.pr[0].x, q.pr[0].y);
          q.pr.slice(1).forEach((pt) => ctx.lineTo(pt.x, pt.y));
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        });
        // Radial edges to origin
        [0, thMax].forEach((th) => {
          const edge = sPt(phiMax, th);
          drawLine3D([0, 0, 0], edge, w, h, pal.accent, 2.2);
        });
        drawArrow3D([0, 0, 0], sPt(phiMax * 0.55, thMax * 0.5), w, h, pal.ink, 2.4, 'ρ² sin φ', 'accent');
        if (opts.onStats) {
          const vol = ((2 * Math.PI) / 3) * R * R * R * (1 - Math.cos(phiMax)) * (thMax / (2 * Math.PI));
          opts.onStats('<strong>Tọa độ cầu</strong> · dV = ρ² sin φ dρ dφ dθ · <strong>V</strong> ≈ ' + vol.toFixed(2));
        }
      } else if (mode === 'pancake') {
        // Cylindrical volume wedge r ∈ [0, R], z ∈ [0, H]
        const R = 1.28;
        const H = 0.8 + 0.9 * pulse;
        const tMax = Math.PI * 1.35;
        const steps = 20;
        for (let i = 0; i < steps; i++) {
          const t0 = (i / steps) * tMax, t1 = ((i + 1) / steps) * tMax;
          const b0 = project([R * Math.cos(t0), -0.45, R * Math.sin(t0)], w, h);
          const b1 = project([R * Math.cos(t1), -0.45, R * Math.sin(t1)], w, h);
          const u1 = project([R * Math.cos(t1), -0.45 + H, R * Math.sin(t1)], w, h);
          const u0 = project([R * Math.cos(t0), -0.45 + H, R * Math.sin(t0)], w, h);
          ctx.fillStyle = i % 2 === 0
            ? (pal.isDark ? 'rgba(94,234,212,0.28)' : 'rgba(15,118,110,0.22)')
            : (pal.isDark ? 'rgba(232,105,78,0.22)' : 'rgba(226,112,90,0.20)');
          ctx.strokeStyle = pal.isDark ? 'rgba(242,240,235,0.25)' : 'rgba(42,43,47,0.26)';
          ctx.lineWidth = 0.9;
          ctx.beginPath();
          ctx.moveTo(b0.x, b0.y);
          ctx.lineTo(b1.x, b1.y);
          ctx.lineTo(u1.x, u1.y);
          ctx.lineTo(u0.x, u0.y);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
        // Highlighted differential wedge dV = r dr dθ dz
        const rA = 0.55, rB = 1.05, thA = 0.3, thB = 0.78;
        const cPts = [
          [rA * Math.cos(thA), -0.45, rA * Math.sin(thA)],
          [rB * Math.cos(thA), -0.45, rB * Math.sin(thA)],
          [rB * Math.cos(thB), -0.45, rB * Math.sin(thB)],
          [rA * Math.cos(thB), -0.45, rA * Math.sin(thB)]
        ];
        cPts.forEach((p, idx) => {
          const next = cPts[(idx + 1) % 4];
          drawLine3D(p, next, w, h, pal.accent, 2.2);
          drawLine3D([p[0], -0.45 + H, p[2]], [next[0], -0.45 + H, next[2]], w, h, pal.accent, 2.2);
          drawLine3D(p, [p[0], -0.45 + H, p[2]], w, h, pal.accent, 1.8);
        });
        const topBadge = project([0.8 * Math.cos(0.54), -0.45 + H + 0.16, 0.8 * Math.sin(0.54)], w, h);
        drawPillBadge(topBadge.x, topBadge.y, 'dV = r dr dθ dz', pal.pillAccentBg, pal.pillAccentFg);
        if (opts.onStats) {
          const vol = 0.5 * tMax * R * R * H;
          opts.onStats('<strong>Tọa độ trụ</strong> · J = r · H = ' + H.toFixed(2) + ' · <strong>V</strong> ≈ ' + vol.toFixed(2));
        }
      } else {
        // Cartesian double-integral solid under z = 1.35 − 0.25(x² + y²) over [−1,1]²
        const n = 5;
        const lo = -1.1, hi = 1.1;
        const st = (hi - lo) / n;
        const cols = [];
        for (let i = 0; i < n; i++) {
          for (let j = 0; j < n; j++) {
            const x = lo + (i + 0.5) * st;
            const y = lo + (j + 0.5) * st;
            const zTop = Math.max(0.25, 1.45 - 0.34 * (x * x + y * y) * (0.65 + 0.55 * pulse));
            const base = project([x, -0.5, y], w, h);
            cols.push({ x, y, zTop, zOrder: base.z });
          }
        }
        cols.sort((a, b) => b.zOrder - a.zOrder);
        cols.forEach(({ x, y, zTop }) => {
          const hw = st * 0.44;
          const b = [
            [x - hw, -0.5, y - hw], [x + hw, -0.5, y - hw],
            [x + hw, -0.5, y + hw], [x - hw, -0.5, y + hw]
          ].map((p) => project(p, w, h));
          const u = [
            [x - hw, zTop - 0.5, y - hw], [x + hw, zTop - 0.5, y - hw],
            [x + hw, zTop - 0.5, y + hw], [x - hw, zTop - 0.5, y + hw]
          ].map((p) => project(p, w, h));
          // Side faces
          ctx.fillStyle = pal.isDark ? 'rgba(232,105,78,0.22)' : 'rgba(226,112,90,0.22)';
          ctx.strokeStyle = pal.isDark ? 'rgba(242,240,235,0.26)' : 'rgba(42,43,47,0.32)';
          ctx.lineWidth = 0.85;
          for (let k = 0; k < 4; k++) {
            const nk = (k + 1) % 4;
            ctx.beginPath();
            ctx.moveTo(b[k].x, b[k].y); ctx.lineTo(b[nk].x, b[nk].y);
            ctx.lineTo(u[nk].x, u[nk].y); ctx.lineTo(u[k].x, u[k].y);
            ctx.closePath(); ctx.fill(); ctx.stroke();
          }
          // Top face
          ctx.fillStyle = pal.isDark ? 'rgba(94,234,212,0.32)' : 'rgba(15,118,110,0.28)';
          ctx.beginPath();
          ctx.moveTo(u[0].x, u[0].y); u.slice(1).forEach((pt) => ctx.lineTo(pt.x, pt.y));
          ctx.closePath(); ctx.fill(); ctx.stroke();
        });
        const badgePt = project([0, 1.15, 0], w, h);
        drawPillBadge(badgePt.x, badgePt.y, '∑ f(xₖ,yₖ) ΔAₖ', pal.pillBg, pal.pillFg);
        if (opts.onStats) {
          opts.onStats('<strong>Tổng Riemann</strong> · ∬<sub>D</sub> f(x,y) dA · Phân hoạch 5×5 cột mỏng');
        }
      }
    }

    /* --------- Scene 3 ('quadratic3d'): Extrema & Lagrange Multipliers --------- */
    function renderQuadratic3D(w, h, pal) {
      drawAxes(w, h, 2.2, pal);
      const mode = state.preset === 'saddle' || state.preset === 'semidef' ? state.preset : 'spd';

      function evalZ(x, y) {
        if (mode === 'saddle') return 0.52 * (y * y - x * x);
        if (mode === 'semidef') return 0.62 * x * x - 0.52;
        return 0.42 * (x * x + 1.55 * y * y) - 0.78;
      }

      // Level curves on Oxy floor
      [0.45, 0.85, 1.25].forEach((rad) => {
        ctx.save();
        ctx.strokeStyle = pal.isDark ? 'rgba(232,105,78,0.38)' : 'rgba(226,112,90,0.42)';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        for (let j = 0; j <= 44; j++) {
          const a = (j / 44) * Math.PI * 2;
          const pr = mode === 'spd'
            ? project([rad * Math.cos(a), -0.92, (rad / Math.sqrt(1.55)) * Math.sin(a)], w, h)
            : project([rad * Math.cos(a), -0.92, rad * Math.sin(a)], w, h);
          if (j === 0) ctx.moveTo(pr.x, pr.y); else ctx.lineTo(pr.x, pr.y);
        }
        ctx.stroke();
        ctx.restore();
      });

      const N = 14;
      const lim = 1.42;
      const step = (lim * 2) / N;
      const cells = [];
      for (let i = 0; i < N; i++) {
        for (let j = 0; j < N; j++) {
          const x0 = -lim + i * step, x1 = x0 + step;
          const y0 = -lim + j * step, y1 = y0 + step;
          const pts = [
            [x0, evalZ(x0, y0), y0], [x1, evalZ(x1, y0), y0],
            [x1, evalZ(x1, y1), y1], [x0, evalZ(x0, y1), y1]
          ];
          const pr = pts.map((p) => project(p, w, h));
          const avgZ = (pr[0].z + pr[1].z + pr[2].z + pr[3].z) * 0.25;
          const avgH = (pts[0][1] + pts[1][1] + pts[2][1] + pts[3][1]) * 0.25;
          cells.push({ pr, avgZ, avgH });
        }
      }
      cells.sort((a, b) => b.avgZ - a.avgZ);
      cells.forEach((c) => {
        const normH = Math.max(0, Math.min(1, (c.avgH + 0.95) / 2.1));
        if (mode === 'saddle') {
          ctx.fillStyle = c.avgH >= 0
            ? (pal.isDark ? 'rgba(232,105,78,0.34)' : 'rgba(226,112,90,0.34)')
            : (pal.isDark ? 'rgba(94,234,212,0.22)' : 'rgba(15,118,110,0.20)');
        } else {
          const a = 0.14 + normH * 0.30;
          ctx.fillStyle = pal.isDark ? 'rgba(232,105,78,' + a.toFixed(2) + ')' : 'rgba(226,112,90,' + a.toFixed(2) + ')';
        }
        ctx.strokeStyle = pal.isDark ? 'rgba(242,240,235,0.24)' : 'rgba(42,43,47,0.26)';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(c.pr[0].x, c.pr[0].y);
        c.pr.slice(1).forEach((pt) => ctx.lineTo(pt.x, pt.y));
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      });

      if (mode === 'spd') {
        // Constraint circle x² + y² = 1 lifted onto surface (Lagrange example Bài 6!)
        ctx.save();
        ctx.strokeStyle = pal.teal;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        for (let j = 0; j <= 60; j++) {
          const a = (j / 60) * Math.PI * 2;
          const x = Math.cos(a), y = Math.sin(a);
          const pr = project([x, evalZ(x, y) + 0.02, y], w, h);
          if (j === 0) ctx.moveTo(pr.x, pr.y); else ctx.lineTo(pr.x, pr.y);
        }
        ctx.stroke();
        ctx.restore();

        // Floor projection of constraint g(x, y) = 0
        ctx.save();
        ctx.strokeStyle = pal.teal;
        ctx.setLineDash([4, 3]);
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        for (let j = 0; j <= 60; j++) {
          const a = (j / 60) * Math.PI * 2;
          const pr = project([Math.cos(a), -0.92, Math.sin(a)], w, h);
          if (j === 0) ctx.moveTo(pr.x, pr.y); else ctx.lineTo(pr.x, pr.y);
        }
        ctx.stroke();
        ctx.restore();

        // Constrained maxima M(0, ±1) & minima m(±1, 0)
        const maxPt = project([0, evalZ(0, 1) + 0.02, 1], w, h);
        const minPt = project([1, evalZ(1, 0) + 0.02, 0], w, h);
        drawPillBadge(maxPt.x, maxPt.y - 20, 'Max (0,1)', pal.pillAccentBg, pal.pillAccentFg);
        drawPillBadge(minPt.x, minPt.y - 18, 'Min (1,0)', pal.pillBg, pal.pillFg);
        drawArrow3D([0, -0.92, 1], [0, -0.92, 1.55], w, h, pal.accent, 2.3, '∇f ∥ ∇g');
      } else {
        const org = project([0, evalZ(0, 0), 0], w, h);
        ctx.fillStyle = pal.accent;
        ctx.strokeStyle = pal.ink;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(org.x, org.y, 5.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        drawPillBadge(org.x, org.y - 22, mode === 'saddle' ? 'Điểm yên ngựa' : 'Cực tiểu dọc x = 0', pal.pillBg, pal.pillFg);
      }

      if (opts.onStats) {
        if (mode === 'saddle') {
          opts.onStats('<strong>z = y² − x²</strong> · D = AC − B² &lt; 0 (Điểm yên ngựa, Bài 5 VD2)');
        } else if (mode === 'semidef') {
          opts.onStats('<strong>z = x²</strong> · D = 0 (Cần xét trực tiếp Δz quanh điểm dừng)');
        } else {
          opts.onStats('<strong>Lagrange</strong> · f = x² + 1.55y² trên x² + y² = 1 · ∇f = λ∇g');
        }
      }
    }

    /* --------- Scene 4 ('crystal3d'): 2D Vector Field + Closed Curve C (Green/Div) --------- */
    function renderCrystal3D(w, h, pal) {
      drawAxes(w, h, 2.2, pal);
      const s = getSettings();
      const t = s.motion3d && s.animations ? state.time : 0;

      // Ground plane frame
      const corners = [[-1.65, 0, -1.65], [1.65, 0, -1.65], [1.65, 0, 1.65], [-1.65, 0, 1.65]].map((p) => project(p, w, h));
      ctx.save();
      ctx.fillStyle = pal.isDark ? 'rgba(234,200,187,0.06)' : 'rgba(250,224,214,0.34)';
      ctx.strokeStyle = pal.axis;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(corners[0].x, corners[0].y);
      corners.slice(1).forEach((p) => ctx.lineTo(p.x, p.y));
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Rotational vector field F(x, y) = (−y, x) drawn on Oxy
      for (let ix = -1.3; ix <= 1.31; ix += 0.65) {
        for (let iy = -1.3; iy <= 1.31; iy += 0.65) {
          if (Math.hypot(ix, iy) < 0.25) continue;
          const vx = -iy * 0.28;
          const vy = ix * 0.28;
          drawArrow3D([ix, 0, iy], [ix + vx, 0, iy + vy], w, h, pal.teal, 1.65);
        }
      }

      // Closed oriented boundary curve C: x² + y² = R²
      const R = 1.18;
      ctx.save();
      ctx.strokeStyle = pal.accent;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      for (let j = 0; j <= 64; j++) {
        const a = (j / 64) * Math.PI * 2;
        const pr = project([R * Math.cos(a), 0.02, R * Math.sin(a)], w, h);
        if (j === 0) ctx.moveTo(pr.x, pr.y); else ctx.lineTo(pr.x, pr.y);
      }
      ctx.stroke();
      ctx.restore();

      // Vertical curl vector curl(F)·k = 2k representing Green's theorem integrand
      drawArrow3D([0, 0, 0], [0, 1.35, 0], w, h, pal.accent, 3, 'curl F = 2k', 'accent');

      // Animated particle moving CCW along C
      const ang = t * 0.9;
      const px = R * Math.cos(ang), py = R * Math.sin(ang);
      const pt = project([px, 0.02, py], w, h);
      ctx.fillStyle = pal.ink;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 4.5, 0, Math.PI * 2);
      ctx.fill();
      drawArrow3D([px, 0.02, py], [px - 0.55 * Math.sin(ang), 0.02, py + 0.55 * Math.cos(ang)], w, h, pal.ink, 2.2, 'dR');

      const cTag = project([-R, 0.02, 0.5], w, h);
      drawPillBadge(cTag.x, cTag.y - 16, '∮_C F·dR = 2πR²', pal.pillBg, pal.pillFg);

      if (opts.onStats) {
        opts.onStats('<strong>Định lý Green</strong> · F = (−y, x) · ∂N/∂x − ∂M/∂y = 2 · ∮ = ∬ 2 dA');
      }
    }

    function drawFrame() {
      const rect = canvas.getBoundingClientRect();
      if (rect.width < 10 || rect.height < 10) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const tw = Math.round(rect.width * dpr);
      const th = Math.round(rect.height * dpr);
      if (canvas.width !== tw || canvas.height !== th) {
        canvas.width = tw;
        canvas.height = th;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const w = rect.width;
      const h = rect.height;
      occupied.length = 0;
      const pal = getPalette();
      drawIsometricBackdrop(w, h, pal);

      if (state.scene === 'svd3d') renderSvd3D(w, h, pal);
      else if (state.scene === 'quadratic3d') renderQuadratic3D(w, h, pal);
      else if (state.scene === 'crystal3d') renderCrystal3D(w, h, pal);
      else renderProjection3D(w, h, pal);
    }

    let lastTs = 0;
    function tick(ts) {
      if (state.destroyed) return;
      const dt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 0.016;
      lastTs = ts;

      const s = getSettings();
      const canSpin = visible && !paused && opts.autoRotate && s.motion3d && s.animations && !state.dragging && !document.hidden;
      if (canSpin) {
        state.yaw += dt * 0.42 * (s.rotationSpeed || 1);
        state.time += dt * (s.rotationSpeed || 1);
      }
      if (canSpin) drawFrame();
      state.rafId = global.requestAnimationFrame(tick);
    }

    let visible = true;
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) drawFrame();
    });
    observer.observe(canvas);
    const resize = new ResizeObserver(drawFrame);
    resize.observe(canvas);
    const refresh = () => { settings = readSettings(); badgeColor = buttonColor(); drawFrame(); };
    const syncMotion = () => { paused = reduced.matches; };
    global.addEventListener('mathhelp:statechange', refresh);
    reduced.addEventListener('change', syncMotion);
    if (opts.interactive) {
      canvas.tabIndex = 0;
      canvas.setAttribute('aria-description', 'Dùng các phím mũi tên để xoay. Phím cách để dừng hoặc tiếp tục.');
      canvas.addEventListener('keydown', (e) => {
        if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(e.key)) return;
        e.preventDefault();
        if (e.key === ' ') paused = !paused;
        else {
          paused = true;
          if (e.key === 'ArrowLeft') state.yaw -= 0.14;
          if (e.key === 'ArrowRight') state.yaw += 0.14;
          if (e.key === 'ArrowUp') state.pitch = Math.max(-1.15, state.pitch - 0.1);
          if (e.key === 'ArrowDown') state.pitch = Math.min(1.15, state.pitch + 0.1);
        }
        drawFrame();
      });
      canvas.style.cursor = 'grab';
      canvas.addEventListener('pointerdown', (e) => {
        state.dragging = true;
        state.lastX = e.clientX;
        state.lastY = e.clientY;
        canvas.style.cursor = 'grabbing';
        try { canvas.setPointerCapture(e.pointerId); } catch (_err) {}
      });
      canvas.addEventListener('pointermove', (e) => {
        if (!state.dragging) return;
        const dx = e.clientX - state.lastX;
        const dy = e.clientY - state.lastY;
        state.lastX = e.clientX;
        state.lastY = e.clientY;
        state.yaw += dx * 0.01;
        state.pitch = Math.max(-1.15, Math.min(1.15, state.pitch + dy * 0.0085));
        drawFrame();
      });
      const stopDrag = () => {
        state.dragging = false;
        canvas.style.cursor = 'grab';
      };
      canvas.addEventListener('pointerup', stopDrag);
      canvas.addEventListener('pointercancel', stopDrag);
    }

    state.rafId = global.requestAnimationFrame(tick);

    return {
      setScene(name, preset) {
        state.scene = name;
        if (preset) state.preset = preset;
        drawFrame();
      },
      setPreset(preset) {
        state.preset = preset;
        drawFrame();
      },
      setMorph(val) {
        state.morph = val;
        drawFrame();
      },
      setZoom(z) {
        state.zoom = Math.max(0.65, Math.min(1.55, z));
        drawFrame();
      },
      resetView() {
        state.yaw = 0.72;
        state.pitch = 0.46;
        state.zoom = 1.0;
        drawFrame();
      },
      redraw: drawFrame,
      destroy() {
        state.destroyed = true;
        resize.disconnect();
        observer.disconnect();
        global.removeEventListener('mathhelp:statechange', refresh);
        reduced.removeEventListener('change', syncMotion);
        global.cancelAnimationFrame(state.rafId);
      }
    };
  }

  global.MathHelp3D = { mount };
})(window);
