/**
 * MathMotion AI — Zero-Dependency HiDPI 3D Mathematical Graphics Engine
 * Perspective/Orbit Camera, Painter's Algorithm Depth Sorting, Lambert Shading,
 * 3D Vectors/Arrows, Shaded Quads, Translucent Planes, Spheres, and Pinned Labels.
 * Runs 100% offline at 60fps on HTML5 Canvas with Light/Dark theme synchronization.
 */
(function (global) {
  'use strict';

  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

  /* ==================== 3D VECTOR ALGEBRA ==================== */
  const V3 = {
    add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
    sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
    scale: (a, s) => [a[0] * s, a[1] * s, a[2] * s],
    dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
    cross: (a, b) => [
      a[1] * b[2] - a[2] * b[1],
      a[2] * b[0] - a[0] * b[2],
      a[0] * b[1] - a[1] * b[0]
    ],
    len: (a) => Math.hypot(a[0], a[1], a[2]),
    norm: (a) => {
      const l = Math.hypot(a[0], a[1], a[2]) || 1;
      return [a[0] / l, a[1] / l, a[2] / l];
    },
    lerp: (a, b, t) => [
      a[0] + (b[0] - a[0]) * t,
      a[1] + (b[1] - a[1]) * t,
      a[2] + (b[2] - a[2]) * t
    ]
  };

  /* ==================== COLOR HELPERS FOR LAMBERT SHADING ==================== */
  function parseHex(hex) {
    const h = hex.replace('#', '');
    const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function shadeColor(hex, intensity, alpha = 1) {
    const [r, g, b] = parseHex(hex);
    const k = clamp(intensity, 0.28, 1.32);
    const nr = clamp(Math.round(r * k), 0, 255);
    const ng = clamp(Math.round(g * k), 0, 255);
    const nb = clamp(Math.round(b * k), 0, 255);
    return alpha >= 0.999 ? `rgb(${nr},${ng},${nb})` : `rgba(${nr},${ng},${nb},${alpha.toFixed(3)})`;
  }

  /* ==================== THEME PALETTE (SYNCED WITH CSS VARIABLES) ==================== */
  function getPalette3D() {
    const dark = document.documentElement.getAttribute('data-theme') === 'dark';
    return dark
      ? {
          dark: true,
          bg: '#161a1f',
          bgGradTop: '#1b2028',
          bgGradBot: '#12151a',
          frame: '#2b323b',
          grid: 'rgba(255,255,255,0.08)',
          gridSub: 'rgba(255,255,255,0.04)',
          axis: 'rgba(203,213,225,0.48)',
          axisLabel: '#9ca8b8',
          ink: '#f1f5f9',
          accent: '#ff8524',
          accentSoft: 'rgba(255,133,36,0.28)',
          teal: '#2dd4bf',
          tealDark: '#0f766e',
          blue: '#60a5fa',
          violet: '#a78bfa',
          danger: '#f87171',
          gold: '#fbbf24',
          planeTint: '#2dd4bf',
          pillBg: 'rgba(13,16,21,0.9)',
          pillStroke: 'rgba(255,255,255,0.12)',
          pillText: '#f1f5f9',
          labelHalo: 'rgba(22,26,31,0.92)'
        }
      : {
          dark: false,
          bg: '#f7f4ec',
          bgGradTop: '#faf8f2',
          bgGradBot: '#efebe0',
          frame: '#dcd5c6',
          grid: 'rgba(24,33,42,0.11)',
          gridSub: 'rgba(24,33,42,0.055)',
          axis: 'rgba(42,56,70,0.52)',
          axisLabel: '#596877',
          ink: '#161d24',
          accent: '#f06a08',
          accentSoft: 'rgba(240,106,8,0.22)',
          teal: '#0d9488',
          tealDark: '#0f766e',
          blue: '#2563eb',
          violet: '#6c4ed6',
          danger: '#dc2626',
          gold: '#d97706',
          planeTint: '#0d9488',
          pillBg: 'rgba(22,27,34,0.92)',
          pillStroke: 'rgba(255,255,255,0.14)',
          pillText: '#f8fafc',
          labelHalo: 'rgba(247,244,236,0.92)'
        };
  }

  /* ==================== ORBIT CAMERA (Z-UP RIGHT-HANDED MATH COORDS) ==================== */
  function createCamera(opts = {}) {
    return {
      yaw: opts.yaw !== undefined ? opts.yaw : 0.68,       // azimuth around Z axis (rad)
      pitch: opts.pitch !== undefined ? opts.pitch : 0.44, // elevation above XY plane (rad)
      dist: opts.dist !== undefined ? opts.dist : 8.5,
      fov: opts.fov !== undefined ? opts.fov : 520,
      target: opts.target ? opts.target.slice() : [0, 0, 0],
      autoSpin: !!opts.autoSpin,
      baseYaw: opts.yaw !== undefined ? opts.yaw : 0.68,
      basePitch: opts.pitch !== undefined ? opts.pitch : 0.44,
      baseDist: opts.dist !== undefined ? opts.dist : 8.5
    };
  }

  function buildCameraBasis(cam) {
    const cy = Math.cos(cam.yaw);
    const sy = Math.sin(cam.yaw);
    const cp = Math.cos(cam.pitch);
    const sp = Math.sin(cam.pitch);

    // Eye position around target in Z-up right-handed space
    const eye = [
      cam.target[0] + cam.dist * cp * cy,
      cam.target[1] + cam.dist * cp * sy,
      cam.target[2] + cam.dist * sp
    ];
    const forward = V3.norm(V3.sub(cam.target, eye));
    const worldUp = [0, 0, 1];
    let right = V3.cross(forward, worldUp);
    if (V3.len(right) < 1e-5) {
      right = [-sy, cy, 0];
    } else {
      right = V3.norm(right);
    }
    const up = V3.cross(right, forward);
    const lightDir = V3.norm([0.45, -0.35, 0.82]);

    return { eye, forward, right, up, lightDir };
  }

  /* ==================== 3D SCENE COLLECTOR & PAINTER'S RENDERER ==================== */
  function createScene(ctx, w, h, cam, palette) {
    const basis = buildCameraBasis(cam);
    const scaleFactor = Math.min(w, h) / 400;
    const focal = cam.fov * scaleFactor;
    const cx = w / 2;
    const cy = h / 2;
    const items = [];
    const overlayLabels = [];

    function project(pt) {
      const rel = V3.sub(pt, basis.eye);
      const depth = V3.dot(rel, basis.forward);
      if (depth <= 0.15) return null;
      const rx = V3.dot(rel, basis.right);
      const ry = V3.dot(rel, basis.up);
      const k = focal / depth;
      return {
        x: cx + rx * k,
        y: cy - ry * k,
        z: depth,
        scale: k
      };
    }

    function addLine(p1, p2, style = {}) {
      const a = project(p1);
      const b = project(p2);
      if (!a || !b) return;
      items.push({
        type: 'line',
        z: (a.z + b.z) * 0.5 + (style.zBias || 0),
        a,
        b,
        color: style.color || palette.axis,
        width: style.width || 1.4,
        dash: style.dash || null,
        alpha: style.alpha !== undefined ? style.alpha : 1
      });
    }

    function addArrow(p1, p2, style = {}) {
      const a = project(p1);
      const b = project(p2);
      if (!a || !b) return;
      items.push({
        type: 'arrow',
        z: (a.z + b.z) * 0.5 + (style.zBias || -0.02),
        a,
        b,
        color: style.color || palette.accent,
        width: style.width || 2.6,
        headSize: style.headSize || 10,
        dash: style.dash || null
      });
    }

    function addPoly(pts, style = {}) {
      const proj = [];
      let zSum = 0;
      for (let i = 0; i < pts.length; i++) {
        const p = project(pts[i]);
        if (!p) return;
        proj.push(p);
        zSum += p.z;
      }
      // Compute Lambert lighting from first 3 vertices
      let shade = 1;
      if (pts.length >= 3 && style.shaded !== false) {
        const e1 = V3.sub(pts[1], pts[0]);
        const e2 = V3.sub(pts[2], pts[0]);
        const n = V3.norm(V3.cross(e1, e2));
        const ndl = Math.abs(V3.dot(n, basis.lightDir));
        shade = 0.52 + 0.58 * ndl;
      }
      const fillHex = style.fillHex || null;
      const fill = fillHex
        ? shadeColor(fillHex, shade, style.alpha !== undefined ? style.alpha : 1)
        : style.fill || 'transparent';

      items.push({
        type: 'poly',
        z: zSum / pts.length + (style.zBias || 0),
        proj,
        fill,
        stroke: style.stroke || null,
        strokeWidth: style.strokeWidth || 0.9
      });
    }

    function addSphere(pt, style = {}) {
      const p = project(pt);
      if (!p) return;
      const r = style.radiusPx || clamp((style.radiusWorld || 0.12) * p.scale, 3.5, 14);
      items.push({
        type: 'sphere',
        z: p.z + (style.zBias || -0.05),
        p,
        r,
        color: style.color || palette.accent,
        ring: style.ring || null
      });
    }

    function addLabel(pt, text, style = {}) {
      const p = project(pt);
      if (!p) return;
      overlayLabels.push({
        x: p.x + (style.dx || 0),
        y: p.y + (style.dy || 0),
        z: p.z,
        text,
        color: style.color || palette.ink,
        font: style.font || '600 11px "JetBrains Mono", monospace',
        align: style.align || 'left'
      });
    }

    /** Draw a clean 3D Cartesian axes triad with labels */
    function addAxes(bounds, labels = ['x', 'y', 'z']) {
      const [xMin, xMax, yMin, yMax, zMin, zMax] = bounds;
      addArrow([xMin, 0, 0], [xMax, 0, 0], { color: palette.axis, width: 1.5, headSize: 7, zBias: 0.02 });
      addArrow([0, yMin, 0], [0, yMax, 0], { color: palette.axis, width: 1.5, headSize: 7, zBias: 0.02 });
      addArrow([0, 0, zMin], [0, 0, zMax], { color: palette.axis, width: 1.5, headSize: 7, zBias: 0.02 });
      addLabel([xMax + 0.25, 0, 0], labels[0], { color: palette.axisLabel, dx: 4, dy: 3 });
      addLabel([0, yMax + 0.25, 0], labels[1], { color: palette.axisLabel, dx: 4, dy: 3 });
      addLabel([0, 0, zMax + 0.25], labels[2], { color: palette.axisLabel, dx: 4, dy: -2 });
    }

    /** Draw a subtle ground grid on plane z = zLevel */
    function addFloorGrid(xMin, xMax, yMin, yMax, step = 1, zLevel = 0) {
      for (let x = xMin; x <= xMax + 1e-6; x += step) {
        addLine([x, yMin, zLevel], [x, yMax, zLevel], { color: palette.grid, width: 1, zBias: 0.08 });
      }
      for (let y = yMin; y <= yMax + 1e-6; y += step) {
        addLine([xMin, y, zLevel], [xMax, y, zLevel], { color: palette.grid, width: 1, zBias: 0.08 });
      }
    }

    /** Draw a solid 3D rectangular prism [x0..x1] x [y0..y1] x [z0..z1] */
    function addBox(x0, x1, y0, y1, z0, z1, style = {}) {
      const p000 = [x0, y0, z0], p100 = [x1, y0, z0], p110 = [x1, y1, z0], p010 = [x0, y1, z0];
      const p001 = [x0, y0, z1], p101 = [x1, y0, z1], p111 = [x1, y1, z1], p011 = [x0, y1, z1];
      const faces = [
        [p000, p100, p110, p010], // bottom
        [p001, p101, p111, p011], // top
        [p000, p100, p101, p001], // front
        [p010, p110, p111, p011], // back
        [p000, p010, p011, p001], // left
        [p100, p110, p111, p101]  // right
      ];
      faces.forEach((f) => addPoly(f, style));
    }

    /** Draw a crisp HUD pill inside the canvas (auto-fits width cleanly) */
    function drawHudPill(text, x, y, align = 'left') {
      ctx.save();
      const maxPillW = w - 20;
      let fontSize = w < 420 ? 9.5 : 10.5;
      ctx.font = `600 ${fontSize}px "JetBrains Mono", monospace`;
      let label = text;
      while (ctx.measureText(label).width + 20 > maxPillW && fontSize > 8.5) {
        fontSize -= 0.5;
        ctx.font = `600 ${fontSize}px "JetBrains Mono", monospace`;
      }
      if (ctx.measureText(label).width + 20 > maxPillW) {
        while (label.length > 10 && ctx.measureText(label + '…').width + 20 > maxPillW) {
          label = label.slice(0, -1);
        }
        label += '…';
      }
      const tw = ctx.measureText(label).width;
      const pw = Math.min(maxPillW, tw + 20);
      const ph = 25;
      let rx = align === 'right' ? x - pw : x;
      rx = clamp(rx, 10, Math.max(10, w - pw - 10));
      ctx.fillStyle = palette.pillBg;
      ctx.strokeStyle = palette.pillStroke;
      ctx.lineWidth = 1;
      roundRect(ctx, rx, y, pw, ph, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = palette.pillText;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, rx + 10, y + ph / 2 + 0.5);
      ctx.restore();
    }

    function drawCornerHint(text) {
      ctx.save();
      const maxW = w - 24;
      ctx.font = '500 9.5px "JetBrains Mono", monospace';
      let label = text;
      if (ctx.measureText(label).width > maxW) {
        while (label.length > 10 && ctx.measureText(label + '…').width > maxW) {
          label = label.slice(0, -1);
        }
        label += '…';
      }
      ctx.fillStyle = palette.axisLabel;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'bottom';
      ctx.fillText(label, 12, h - 9);
      ctx.restore();
    }

    function render() {
      // Background warm architectural drafting plate gradient
      const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
      bgGrad.addColorStop(0, palette.bgGradTop);
      bgGrad.addColorStop(1, palette.bgGradBot);
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);

      // Subtle outer hairline frame
      ctx.strokeStyle = palette.frame;
      ctx.lineWidth = 1;
      roundRect(ctx, 0.5, 0.5, w - 1, h - 1, 6);
      ctx.stroke();

      // Painter's algorithm: farthest depth drawn first
      items.sort((a, b) => b.z - a.z);

      for (let i = 0; i < items.length; i++) {
        const it = items[i];
        if (it.type === 'poly') {
          ctx.beginPath();
          ctx.moveTo(it.proj[0].x, it.proj[0].y);
          for (let j = 1; j < it.proj.length; j++) ctx.lineTo(it.proj[j].x, it.proj[j].y);
          ctx.closePath();
          if (it.fill && it.fill !== 'transparent') {
            ctx.fillStyle = it.fill;
            ctx.fill();
          }
          if (it.stroke) {
            ctx.strokeStyle = it.stroke;
            ctx.lineWidth = it.strokeWidth;
            ctx.lineJoin = 'round';
            ctx.stroke();
          }
        } else if (it.type === 'line') {
          ctx.save();
          ctx.globalAlpha = it.alpha;
          ctx.strokeStyle = it.color;
          ctx.lineWidth = it.width;
          ctx.lineCap = 'round';
          if (it.dash) ctx.setLineDash(it.dash);
          ctx.beginPath();
          ctx.moveTo(it.a.x, it.a.y);
          ctx.lineTo(it.b.x, it.b.y);
          ctx.stroke();
          ctx.restore();
        } else if (it.type === 'arrow') {
          const dx = it.b.x - it.a.x;
          const dy = it.b.y - it.a.y;
          const len = Math.hypot(dx, dy);
          ctx.save();
          ctx.strokeStyle = it.color;
          ctx.fillStyle = it.color;
          ctx.lineWidth = it.width;
          ctx.lineCap = 'round';
          if (it.dash) ctx.setLineDash(it.dash);
          ctx.beginPath();
          ctx.moveTo(it.a.x, it.a.y);
          ctx.lineTo(it.b.x, it.b.y);
          ctx.stroke();
          if (len > 4) {
            ctx.setLineDash([]);
            const ang = Math.atan2(dy, dx);
            const hs = Math.min(it.headSize, len * 0.36);
            ctx.beginPath();
            ctx.moveTo(it.b.x, it.b.y);
            ctx.lineTo(it.b.x - hs * Math.cos(ang - Math.PI / 6), it.b.y - hs * Math.sin(ang - Math.PI / 6));
            ctx.lineTo(it.b.x - hs * Math.cos(ang + Math.PI / 6), it.b.y - hs * Math.sin(ang + Math.PI / 6));
            ctx.closePath();
            ctx.fill();
          }
          ctx.restore();
        } else if (it.type === 'sphere') {
          ctx.save();
          if (it.ring) {
            ctx.beginPath();
            ctx.arc(it.p.x, it.p.y, it.r + 3.5, 0, Math.PI * 2);
            ctx.strokeStyle = it.ring;
            ctx.lineWidth = 1.6;
            ctx.stroke();
          }
          const grad = ctx.createRadialGradient(
            it.p.x - it.r * 0.32,
            it.p.y - it.r * 0.32,
            it.r * 0.12,
            it.p.x,
            it.p.y,
            it.r
          );
          grad.addColorStop(0, '#ffffff');
          grad.addColorStop(0.32, it.color);
          grad.addColorStop(1, shadeColor(it.color, 0.55));
          ctx.beginPath();
          ctx.arc(it.p.x, it.p.y, it.r, 0, Math.PI * 2);
          ctx.fillStyle = grad;
          ctx.fill();
          ctx.restore();
        }
      }

      // Draw crisp haloed 3D labels on top (clamped cleanly inside canvas safe area)
      overlayLabels.sort((a, b) => b.z - a.z);
      for (let i = 0; i < overlayLabels.length; i++) {
        const lb = overlayLabels[i];
        ctx.save();
        ctx.font = lb.font;
        const tw = ctx.measureText(lb.text).width;
        let lx = lb.x;
        let ly = clamp(lb.y, 44, h - 26);
        let align = lb.align;
        if (align === 'left' && lx + tw > w - 10) {
          lx = Math.max(10, w - 10 - tw);
        } else if (align === 'right' && lx - tw < 10) {
          lx = Math.min(w - 10, 10 + tw);
        } else if (align === 'center') {
          lx = clamp(lx, 10 + tw / 2, w - 10 - tw / 2);
        }
        ctx.textAlign = align;
        ctx.textBaseline = 'middle';
        ctx.lineJoin = 'round';
        ctx.lineWidth = 3.6;
        ctx.strokeStyle = palette.labelHalo;
        ctx.strokeText(lb.text, lx, ly);
        ctx.fillStyle = lb.color;
        ctx.fillText(lb.text, lx, ly);
        ctx.restore();
      }
    }

    return {
      project,
      addLine,
      addArrow,
      addPoly,
      addSphere,
      addLabel,
      addAxes,
      addFloorGrid,
      addBox,
      drawHudPill,
      drawCornerHint,
      render
    };
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  /* ==================== INTERACTIVE ORBIT DRAG + WHEEL ZOOM ==================== */
  function attachOrbitControls(canvas, getCam, onChange) {
    let dragging = false;
    let lastX = 0;
    let lastY = 0;

    canvas.style.cursor = 'grab';

    const onDown = (e) => {
      e.preventDefault();
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
      canvas.style.cursor = 'grabbing';
      const cam = getCam();
      if (cam) cam.autoSpin = false;
      if (canvas.setPointerCapture) {
        try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
      }
    };

    const onMove = (e) => {
      if (!dragging) return;
      const cam = getCam();
      if (!cam) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      cam.yaw -= dx * 0.009;
      cam.pitch = clamp(cam.pitch + dy * 0.0075, -1.28, 1.42);
      onChange();
    };

    const onUp = () => {
      dragging = false;
      canvas.style.cursor = 'grab';
    };

    const onWheel = (e) => {
      e.preventDefault();
      const cam = getCam();
      if (!cam) return;
      cam.dist = clamp(cam.dist * (1 + Math.sign(e.deltaY) * 0.08), 3.6, 18);
      onChange();
    };

    const onDblClick = () => {
      const cam = getCam();
      if (!cam) return;
      cam.yaw = cam.baseYaw;
      cam.pitch = cam.basePitch;
      cam.dist = cam.baseDist;
      onChange();
    };

    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerup', onUp);
    canvas.addEventListener('pointercancel', onUp);
    canvas.addEventListener('wheel', onWheel, { passive: false });
    canvas.addEventListener('dblclick', onDblClick);

    return () => {
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerup', onUp);
      canvas.removeEventListener('pointercancel', onUp);
      canvas.removeEventListener('wheel', onWheel);
      canvas.removeEventListener('dblclick', onDblClick);
    };
  }

  /** Setup crisp HiDPI backing store for a canvas */
  function prepareCanvas(canvas, cssWidth, cssHeight) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(240, Math.round(cssWidth));
    const h = Math.max(180, Math.round(cssHeight));
    const targetW = Math.round(w * dpr);
    const targetH = Math.round(h * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, w, h };
  }

  global.MathMotion = global.MathMotion || {};
  global.MathMotion.Engine3D = {
    V3,
    shadeColor,
    getPalette3D,
    createCamera,
    createScene,
    attachOrbitControls,
    prepareCanvas
  };
})(window);
