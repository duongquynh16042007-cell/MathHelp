(function () {
  window.MathMotion = window.MathMotion || {};

  function palette() {
    const dark = document.documentElement.getAttribute('data-theme') === 'dark';
    return dark
      ? {
          bg: '#16191e',
          frame: '#2a2f38',
          grid: '#232730',
          axis: '#6d7785',
          tick: '#8b95a3',
          ink: '#eef1f5',
          accent: '#ff8a2b',
          accentFill: 'rgba(255, 138, 43, 0.25)',
          teal: '#2cc7a2',
          tealFill: 'rgba(44, 199, 162, 0.24)',
          blue: '#6b97ff',
          violet: '#a78bfa',
          danger: '#f87171',
          dangerFill: 'rgba(248, 113, 113, 0.25)',
          pillBg: '#0f1115',
          pillStroke: '#363d49',
          pillText: '#f0f3f6',
          goldBg: 'rgba(235, 179, 52, 0.16)',
          goldStroke: '#e6b84c',
          goldText: '#f6d275'
        }
      : {
          bg: '#f7f4ee',
          frame: '#dfd9ce',
          grid: '#e8e2d7',
          axis: '#869098',
          tick: '#727b83',
          ink: '#161c22',
          accent: '#f7770f',
          accentFill: 'rgba(247, 119, 15, 0.22)',
          teal: '#17826a',
          tealFill: 'rgba(23, 130, 106, 0.22)',
          blue: '#3664d4',
          violet: '#6c4ed6',
          danger: '#d14338',
          dangerFill: 'rgba(209, 67, 56, 0.24)',
          pillBg: '#1f2228',
          pillStroke: '#383e49',
          pillText: '#f7f4ee',
          goldBg: '#fef6dd',
          goldStroke: '#d49a1a',
          goldText: '#7c5607'
        };
  }

  function createMapper(xMin, xMax, yMin, yMax, pad, W, H) {
    const plotW = W - pad.left - pad.right;
    const plotH = H - pad.top - pad.bottom;
    return {
      W, H, pad, plotW, plotH,
      x: (vx) => pad.left + ((vx - xMin) / (xMax - xMin)) * plotW,
      y: (vy) => pad.top + ((yMax - vy) / (yMax - yMin)) * plotH,
      invX: (px) => xMin + ((px - pad.left) / plotW) * (xMax - xMin),
      invY: (py) => yMax - ((py - pad.top) / plotH) * (yMax - yMin)
    };
  }

  function curvePath(fn, xMin, xMax, map, samples = 130) {
    let d = '';
    for (let i = 0; i <= samples; i++) {
      const vx = xMin + ((xMax - xMin) * i) / samples;
      const vy = fn(vx);
      if (!Number.isFinite(vy)) continue;
      d += `${d ? 'L' : 'M'}${map.x(vx).toFixed(2)} ${map.y(vy).toFixed(2)} `;
    }
    return d.trim();
  }

  /* ==================== LAB 1: DERIVATIVE SVG ==================== */
  function renderDerivativeSVG(state, opts = {}) {
    const ME = window.MathMotion.MathEngine;
    const P = palette();
    const def = ME.DERIVATIVE_FUNCS[state.funcId] || ME.DERIVATIVE_FUNCS.x2;
    const W = opts.compact ? 540 : 760;
    const H = opts.compact ? 290 : 390;
    const pad = { top: 24, right: 24, bottom: 34, left: 44 };
    const [xMin, xMax] = def.xRange;
    const [yMin, yMax] = def.yRange;
    const map = createMapper(xMin, xMax, yMin, yMax, pad, W, H);

    let gridSvg = '';
    for (let gx = Math.ceil(xMin); gx <= Math.floor(xMax); gx++) {
      const px = map.x(gx);
      gridSvg += `<line x1="${px.toFixed(1)}" y1="${pad.top}" x2="${px.toFixed(1)}" y2="${H - pad.bottom}" stroke="${P.grid}" stroke-width="1"/>`;
      gridSvg += `<text x="${px.toFixed(1)}" y="${H - pad.bottom + 16}" text-anchor="middle" fill="${P.tick}" font-size="10.5" font-family="JetBrains Mono, monospace">${gx}</text>`;
    }
    const ySpan = yMax - yMin;
    const yStep = ySpan > 20 ? 5 : ySpan > 8 ? 2 : 0.5;
    for (let gy = Math.ceil(yMin / yStep) * yStep; gy <= yMax; gy += yStep) {
      const py = map.y(gy);
      gridSvg += `<line x1="${pad.left}" y1="${py.toFixed(1)}" x2="${W - pad.right}" y2="${py.toFixed(1)}" stroke="${P.grid}" stroke-width="1"/>`;
      gridSvg += `<text x="${pad.left - 8}" y="${(py + 3.5).toFixed(1)}" text-anchor="end" fill="${P.tick}" font-size="10.5" font-family="JetBrains Mono, monospace">${ME.fmt(gy, 1)}</text>`;
    }

    const x0px = map.x(0);
    const y0px = map.y(0);
    let axes = '';
    if (y0px >= pad.top && y0px <= H - pad.bottom) axes += `<line x1="${pad.left}" y1="${y0px.toFixed(1)}" x2="${W - pad.right}" y2="${y0px.toFixed(1)}" stroke="${P.axis}" stroke-width="1.4"/>`;
    if (x0px >= pad.left && x0px <= W - pad.right) axes += `<line x1="${x0px.toFixed(1)}" y1="${pad.top}" x2="${x0px.toFixed(1)}" y2="${H - pad.bottom}" stroke="${P.axis}" stroke-width="1.4"/>`;

    const curveD = curvePath(def.f, xMin, xMax, map);
    const tangentD = curvePath((x) => state.exactSlope * (x - state.x0) + state.y0, xMin, xMax, map, 4);
    const secantD = curvePath((x) => state.secantSlope * (x - state.x0) + state.y0, xMin, xMax, map, 4);

    const ax = map.x(state.x0);
    const ay = map.y(state.y0);
    const bx = map.x(state.x1);
    const by = map.y(state.y1);

    const showDelta = Math.abs(bx - ax) > 10 || Math.abs(by - ay) > 10;
    const deltaSvg = showDelta
      ? `
        <line x1="${ax.toFixed(1)}" y1="${ay.toFixed(1)}" x2="${bx.toFixed(1)}" y2="${ay.toFixed(1)}" stroke="${P.teal}" stroke-width="1.7" stroke-dasharray="4 4"/>
        <line x1="${bx.toFixed(1)}" y1="${ay.toFixed(1)}" x2="${bx.toFixed(1)}" y2="${by.toFixed(1)}" stroke="${P.accent}" stroke-width="1.7" stroke-dasharray="4 4"/>
        <text x="${((ax + bx) / 2).toFixed(1)}" y="${(ay + (by < ay ? 15 : -8)).toFixed(1)}" text-anchor="middle" fill="${P.teal}" font-size="10.5" font-weight="600" font-family="JetBrains Mono, monospace">Δx=${ME.fmt(state.dx, 2)}</text>
        <text x="${(bx + (bx >= ax ? 8 : -8)).toFixed(1)}" y="${((ay + by) / 2 + 4).toFixed(1)}" text-anchor="${bx >= ax ? 'start' : 'end'}" fill="${P.accent}" font-size="10.5" font-weight="600" font-family="JetBrains Mono, monospace">Δy=${ME.fmt(state.dy, 2)}</text>
      `
      : '';

    const uid = `clip-d-${opts.uid || (opts.compact ? 'm' : 'f')}`;
    const bAnchor = bx > W - 125 ? 'end' : 'start';
    const bShift = bx > W - 125 ? -11 : 11;

    return `
      <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Đồ thị ${def.label}, A(${ME.fmt(state.x0)}, ${ME.fmt(state.y0)}), h=${ME.fmt(state.h)}, độ dốc cát tuyến=${ME.fmt(state.secantSlope)}">
        <defs><clipPath id="${uid}"><rect x="${pad.left}" y="${pad.top}" width="${map.plotW}" height="${map.plotH}" rx="5"/></clipPath></defs>
        <rect x="${pad.left}" y="${pad.top}" width="${map.plotW}" height="${map.plotH}" fill="${P.bg}" stroke="${P.frame}" rx="5"/>
        ${gridSvg}${axes}
        <g clip-path="url(#${uid})">
          <path d="${tangentD}" fill="none" stroke="${P.blue}" stroke-width="2.1" stroke-dasharray="6 5" opacity="0.9"/>
          <path d="${curveD}" fill="none" stroke="${P.ink}" stroke-width="3" stroke-linecap="round"/>
          <path d="${secantD}" fill="none" stroke="${P.accent}" stroke-width="2.6" stroke-linecap="round"/>
          ${deltaSvg}
          <circle cx="${ax.toFixed(1)}" cy="${ay.toFixed(1)}" r="6" fill="${P.ink}" stroke="${P.bg}" stroke-width="2.4"/>
          <circle cx="${bx.toFixed(1)}" cy="${by.toFixed(1)}" r="6.5" fill="${P.accent}" stroke="${P.bg}" stroke-width="2.4"/>
        </g>
        <text x="${(ax - 10).toFixed(1)}" y="${Math.max(pad.top + 16, ay - 12).toFixed(1)}" text-anchor="end" fill="${P.ink}" paint-order="stroke" stroke="${P.bg}" stroke-width="3.5" font-size="11" font-weight="600" font-family="JetBrains Mono, monospace">A(${ME.fmt(state.x0, 1)},${ME.fmt(state.y0, 1)})</text>
        <text x="${(bx + bShift).toFixed(1)}" y="${Math.max(pad.top + 18, by - 16).toFixed(1)}" text-anchor="${bAnchor}" fill="${P.accent}" paint-order="stroke" stroke="${P.bg}" stroke-width="3.5" font-size="11" font-weight="600" font-family="JetBrains Mono, monospace">B(${ME.fmt(state.x1, 2)},${ME.fmt(state.y1, 1)})</text>
        <rect x="${pad.left + 10}" y="${pad.top + 10}" width="168" height="26" rx="8" fill="${P.pillBg}" stroke="${P.pillStroke}"/>
        <text x="${pad.left + 20}" y="${pad.top + 27}" fill="${P.pillText}" font-size="10.5" font-weight="600" font-family="JetBrains Mono, monospace">Δy/Δx = ${ME.fmt(state.secantSlope, 3)} (h=${ME.fmt(state.h, 2)})</text>
      </svg>
    `;
  }

  /* ==================== LAB 2: RIEMANN INTEGRAL SVG ==================== */
  function renderRiemannSVG(state, opts = {}) {
    const ME = window.MathMotion.MathEngine;
    const P = palette();
    const mode = ME.RIEMANN_MODES[state.modeId] || ME.RIEMANN_MODES.x2_pos;
    const W = opts.compact ? 540 : 760;
    const H = opts.compact ? 290 : 390;
    const pad = { top: 24, right: 24, bottom: 34, left: 44 };
    const map = createMapper(mode.a - 0.35, mode.b + 0.45, mode.yRange[0], mode.yRange[1], pad, W, H);

    let gridSvg = '';
    for (let gx = 0; gx <= 3; gx += 0.5) {
      const px = map.x(gx);
      gridSvg += `<line x1="${px.toFixed(1)}" y1="${pad.top}" x2="${px.toFixed(1)}" y2="${H - pad.bottom}" stroke="${P.grid}" stroke-width="1"/>`;
      if (Number.isInteger(gx)) {
        gridSvg += `<text x="${px.toFixed(1)}" y="${H - pad.bottom + 16}" text-anchor="middle" fill="${P.tick}" font-size="10.5" font-family="JetBrains Mono, monospace">${gx}</text>`;
      }
    }
    const yStep = mode.yRange[1] - mode.yRange[0] > 8 ? 2 : 1;
    for (let gy = Math.ceil(mode.yRange[0]); gy <= Math.floor(mode.yRange[1]); gy += yStep) {
      const py = map.y(gy);
      gridSvg += `<line x1="${pad.left}" y1="${py.toFixed(1)}" x2="${W - pad.right}" y2="${py.toFixed(1)}" stroke="${P.grid}" stroke-width="1"/>`;
      gridSvg += `<text x="${pad.left - 8}" y="${(py + 3.5).toFixed(1)}" text-anchor="end" fill="${P.tick}" font-size="10.5" font-family="JetBrains Mono, monospace">${gy}</text>`;
    }

    const yZero = map.y(0);
    const xZero = map.x(0);
    let rectsSvg = '';
    state.rects.forEach((r) => {
      const x1 = map.x(r.xLeft);
      const x2 = map.x(r.xRight);
      const yVal = map.y(r.height);
      const top = Math.min(yZero, yVal);
      const rectH = Math.abs(yZero - yVal);
      const isNeg = r.height < 0;
      const fill = isNeg ? P.accentFill : P.tealFill;
      const stroke = isNeg ? P.accent : P.teal;
      rectsSvg += `<rect x="${x1.toFixed(2)}" y="${top.toFixed(2)}" width="${Math.max(1, x2 - x1).toFixed(2)}" height="${rectH.toFixed(2)}" fill="${fill}" stroke="${stroke}" stroke-width="${state.n > 35 ? 0.6 : 1.15}"/>`;
      if (state.n <= 24) {
        rectsSvg += `<circle cx="${map.x(r.xSample).toFixed(1)}" cy="${yVal.toFixed(1)}" r="2.6" fill="${stroke}"/>`;
      }
    });

    const curveD = curvePath(mode.f, mode.a - 0.15, mode.b + 0.15, map);
    const uid = `clip-r-${opts.uid || (opts.compact ? 'm' : 'f')}`;
    const signNotes =
      mode.id === 'signed_linear'
        ? `
          <text x="${map.x(0.45).toFixed(1)}" y="${map.y(-0.9).toFixed(1)}" text-anchor="middle" fill="${P.accent}" font-size="11.5" font-weight="700" font-family="JetBrains Mono, monospace">Vùng âm (−1)</text>
          <text x="${map.x(2.25).toFixed(1)}" y="${map.y(1.3).toFixed(1)}" text-anchor="middle" fill="${P.teal}" font-size="11.5" font-weight="700" font-family="JetBrains Mono, monospace">Vùng dương (+4)</text>
        `
        : '';

    return `
      <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Tổng Riemann cho ${mode.label}, n=${state.n}, tổng=${ME.fmt(state.signedSum, 3)}">
        <defs><clipPath id="${uid}"><rect x="${pad.left}" y="${pad.top}" width="${map.plotW}" height="${map.plotH}" rx="5"/></clipPath></defs>
        <rect x="${pad.left}" y="${pad.top}" width="${map.plotW}" height="${map.plotH}" fill="${P.bg}" stroke="${P.frame}" rx="5"/>
        ${gridSvg}
        <g clip-path="url(#${uid})">
          ${rectsSvg}
          <line x1="${pad.left}" y1="${yZero.toFixed(1)}" x2="${W - pad.right}" y2="${yZero.toFixed(1)}" stroke="${P.axis}" stroke-width="1.6"/>
          <line x1="${xZero.toFixed(1)}" y1="${pad.top}" x2="${xZero.toFixed(1)}" y2="${H - pad.bottom}" stroke="${P.axis}" stroke-width="1.5"/>
          <path d="${curveD}" fill="none" stroke="${P.ink}" stroke-width="3" stroke-linecap="round"/>
          ${signNotes}
        </g>
        <rect x="${pad.left + 10}" y="${pad.top + 10}" width="186" height="26" rx="8" fill="${P.pillBg}" stroke="${P.pillStroke}"/>
        <text x="${pad.left + 20}" y="${pad.top + 27}" fill="${P.pillText}" font-size="10.5" font-weight="600" font-family="JetBrains Mono, monospace">n=${state.n} · Σ = ${ME.fmt(state.signedSum, 3)} (đúng: ${state.exactIntegral})</text>
      </svg>
    `;
  }

  /* ==================== LAB 3: LINEAR TRANSFORM 2D SVG ==================== */
  function getMatrixMapper(compact) {
    const W = compact ? 540 : 760;
    const H = compact ? 290 : 390;
    const scale = compact ? 31 : 41;
    const cx = W / 2;
    const cy = H / 2;
    return {
      W, H, cx, cy, scale,
      x: (vx) => cx + vx * scale,
      y: (vy) => cy - vy * scale,
      invX: (px) => (px - cx) / scale,
      invY: (py) => (cy - py) / scale
    };
  }

  function arrowLine(x1, y1, x2, y2, color, width) {
    const len = Math.hypot(x2 - x1, y2 - y1);
    if (len < 3) return `<circle cx="${x1.toFixed(1)}" cy="${y1.toFixed(1)}" r="4" fill="${color}"/>`;
    const ang = Math.atan2(y2 - y1, x2 - x1);
    const head = Math.min(11, len * 0.35);
    const ax1 = x2 - head * Math.cos(ang - Math.PI / 6);
    const ay1 = y2 - head * Math.sin(ang - Math.PI / 6);
    const ax2 = x2 - head * Math.cos(ang + Math.PI / 6);
    const ay2 = y2 - head * Math.sin(ang + Math.PI / 6);
    return `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${color}" stroke-width="${width}" stroke-linecap="round"/><polygon points="${x2.toFixed(1)},${y2.toFixed(1)} ${ax1.toFixed(1)},${ay1.toFixed(1)} ${ax2.toFixed(1)},${ay2.toFixed(1)}" fill="${color}"/>`;
  }

  function renderMatrixSVG(state, opts = {}) {
    const ME = window.MathMotion.MathEngine;
    const P = palette();
    const map = getMatrixMapper(opts.compact);
    const [a, b, c, d] = state.mt;
    const tx = (x, y) => a * x + b * y;
    const ty = (x, y) => c * x + d * y;

    let baseGrid = '';
    for (let k = -8; k <= 8; k++) {
      baseGrid += `<line x1="${map.x(k).toFixed(1)}" y1="0" x2="${map.x(k).toFixed(1)}" y2="${map.H}" stroke="${P.grid}" stroke-width="1"/>`;
      baseGrid += `<line x1="0" y1="${map.y(k).toFixed(1)}" x2="${map.W}" y2="${map.y(k).toFixed(1)}" stroke="${P.grid}" stroke-width="1"/>`;
    }

    let warpedGrid = '';
    for (let k = -6; k <= 6; k++) {
      const isAxis = k === 0;
      const stroke = isAxis ? P.teal : P.tealFill;
      const sw = isAxis ? 1.5 : 1;
      warpedGrid += `<line x1="${map.x(tx(k, -6)).toFixed(1)}" y1="${map.y(ty(k, -6)).toFixed(1)}" x2="${map.x(tx(k, 6)).toFixed(1)}" y2="${map.y(ty(k, 6)).toFixed(1)}" stroke="${stroke}" stroke-width="${sw}"/>`;
      warpedGrid += `<line x1="${map.x(tx(-6, k)).toFixed(1)}" y1="${map.y(ty(-6, k)).toFixed(1)}" x2="${map.x(tx(6, k)).toFixed(1)}" y2="${map.y(ty(6, k)).toFixed(1)}" stroke="${stroke}" stroke-width="${sw}"/>`;
    }

    const p0 = `${map.x(0).toFixed(1)},${map.y(0).toFixed(1)}`;
    const pi = `${map.x(a).toFixed(1)},${map.y(c).toFixed(1)}`;
    const pij = `${map.x(a + b).toFixed(1)},${map.y(c + d).toFixed(1)}`;
    const pj = `${map.x(b).toFixed(1)},${map.y(d).toFixed(1)}`;
    const currDet = a * d - b * c;
    const polyFill = Math.abs(currDet) < 0.05 ? P.dangerFill : currDet < 0 ? P.accentFill : P.tealFill;
    const polyStroke = Math.abs(currDet) < 0.05 ? P.danger : currDet < 0 ? P.accent : P.teal;

    const [vx, vy] = state.probeVec;
    const mvx = tx(vx, vy);
    const mvy = ty(vx, vy);

    let eigenHighlight = '';
    if (state.isEigenvector && state.t > 0.45) {
      const len = Math.hypot(vx, vy) || 1;
      const ux = (vx / len) * 9;
      const uy = (vy / len) * 9;
      eigenHighlight = `
        <line x1="${map.x(-ux).toFixed(1)}" y1="${map.y(-uy).toFixed(1)}" x2="${map.x(ux).toFixed(1)}" y2="${map.y(uy).toFixed(1)}" stroke="${P.goldStroke}" stroke-width="2.5" stroke-dasharray="7 5"/>
        <rect x="12" y="12" width="218" height="26" rx="8" fill="${P.goldBg}" stroke="${P.goldStroke}"/>
        <text x="22" y="29" fill="${P.goldText}" font-size="11" font-weight="700" font-family="JetBrains Mono, monospace">★ VECTOR RIÊNG! A·v = ${ME.fmt(state.approxLambda, 2)}·v</text>
      `;
    }

    const vTipX = map.x(vx);
    const vTipY = map.y(vy);
    const dragHandle = opts.compact
      ? ''
      : `<circle cx="${vTipX.toFixed(1)}" cy="${vTipY.toFixed(1)}" r="12" fill="rgba(108, 78, 214, 0.18)" stroke="${P.violet}" stroke-width="1.8" style="cursor:grab"/>`;

    const badge = Math.abs(state.det) < 1e-5 ? 'det = 0 · Suy biến 1D' : state.det < 0 ? `det = ${ME.fmt(state.det, 2)} · Lật hướng` : `det = ${ME.fmt(state.det, 2)} · Diện tích ×${ME.fmt(state.det, 2)}`;
    const nearJ = Math.hypot(vx - b, vy - d) < 0.55;
    const vLblX = nearJ ? vTipX - 12 : vTipX + 13;
    const vLblY = nearJ ? vTipY + 18 : vTipY + 4;
    const vLblAnchor = nearJ ? 'end' : 'start';

    return `
      <svg viewBox="0 0 ${map.W} ${map.H}" data-matrix-svg="true" role="img" aria-label="Biến đổi tuyến tính 2D, det=${ME.fmt(state.det, 2)}">
        <rect x="0" y="0" width="${map.W}" height="${map.H}" fill="${P.bg}" stroke="${P.frame}" rx="6"/>
        ${baseGrid}${warpedGrid}
        <polygon points="${p0} ${pi} ${pij} ${pj}" fill="${polyFill}" stroke="${polyStroke}" stroke-width="1.8"/>
        ${eigenHighlight}
        ${arrowLine(map.x(0), map.y(0), map.x(a), map.y(c), P.teal, 2.7)}
        ${arrowLine(map.x(0), map.y(0), map.x(b), map.y(d), P.blue, 2.7)}
        ${arrowLine(map.x(0), map.y(0), map.x(mvx), map.y(mvy), P.accent, 3)}
        ${arrowLine(map.x(0), map.y(0), vTipX, vTipY, P.violet, 2.6)}
        ${dragHandle}
        <circle cx="${map.x(0)}" cy="${map.y(0)}" r="3.5" fill="${P.ink}"/>
        <text x="${(map.x(a) + 8).toFixed(1)}" y="${(map.y(c) - 7).toFixed(1)}" fill="${P.teal}" paint-order="stroke" stroke="${P.bg}" stroke-width="3.2" font-size="11" font-weight="700" font-family="JetBrains Mono, monospace">î′</text>
        <text x="${(map.x(b) + 8).toFixed(1)}" y="${(map.y(d) - 8).toFixed(1)}" fill="${P.blue}" paint-order="stroke" stroke="${P.bg}" stroke-width="3.2" font-size="11" font-weight="700" font-family="JetBrains Mono, monospace">ĵ′</text>
        <text x="${vLblX.toFixed(1)}" y="${vLblY.toFixed(1)}" text-anchor="${vLblAnchor}" fill="${P.violet}" paint-order="stroke" stroke="${P.bg}" stroke-width="3.5" font-size="11" font-weight="700" font-family="JetBrains Mono, monospace">v(${ME.fmt(vx, 1)},${ME.fmt(vy, 1)})</text>
        <text x="${(map.x(mvx) + 10).toFixed(1)}" y="${(map.y(mvy) - 7).toFixed(1)}" fill="${P.accent}" paint-order="stroke" stroke="${P.bg}" stroke-width="3.2" font-size="11" font-weight="700" font-family="JetBrains Mono, monospace">Av</text>
        <rect x="${map.W - 212}" y="${map.H - 38}" width="200" height="26" rx="8" fill="${P.pillBg}" stroke="${P.pillStroke}"/>
        <text x="${map.W - 112}" y="${map.H - 21}" text-anchor="middle" fill="${P.pillText}" font-size="10.5" font-weight="600" font-family="JetBrains Mono, monospace">${badge}</text>
        ${opts.compact ? '' : `<text x="14" y="${map.H - 12}" fill="${P.tick}" font-size="10.5" font-family="JetBrains Mono, monospace">Mẹo: Kéo vòng tròn tím đầu mũi tên v để săn Vector riêng</text>`}
      </svg>
    `;
  }

  /* ==================== LAB 4 (NEW): LEAST SQUARES & PROJECTION SVG ==================== */
  function getLeastSquaresMapper(state, compact) {
    const W = compact ? 540 : 760;
    const H = compact ? 290 : 390;
    const pad = { top: 24, right: 24, bottom: 36, left: 46 };
    return createMapper(state.xRange[0], state.xRange[1], state.yRange[0], state.yRange[1], pad, W, H);
  }

  function renderLeastSquaresSVG(state, opts = {}) {
    const ME = window.MathMotion.MathEngine;
    const P = palette();
    const map = getLeastSquaresMapper(state, opts.compact);
    const [xMin, xMax] = state.xRange;
    const [yMin, yMax] = state.yRange;

    let gridSvg = '';
    for (let gx = Math.ceil(xMin); gx <= Math.floor(xMax); gx++) {
      const px = map.x(gx);
      gridSvg += `<line x1="${px.toFixed(1)}" y1="${map.pad.top}" x2="${px.toFixed(1)}" y2="${map.H - map.pad.bottom}" stroke="${P.grid}" stroke-width="1"/>`;
      gridSvg += `<text x="${px.toFixed(1)}" y="${map.H - map.pad.bottom + 16}" text-anchor="middle" fill="${P.tick}" font-size="10.5" font-family="JetBrains Mono, monospace">${gx}</text>`;
    }
    const yStep = yMax - yMin > 18 ? 4 : 3;
    for (let gy = Math.ceil(yMin / yStep) * yStep; gy <= yMax; gy += yStep) {
      const py = map.y(gy);
      gridSvg += `<line x1="${map.pad.left}" y1="${py.toFixed(1)}" x2="${map.W - map.pad.right}" y2="${py.toFixed(1)}" stroke="${P.grid}" stroke-width="1"/>`;
      gridSvg += `<text x="${map.pad.left - 8}" y="${(py + 3.5).toFixed(1)}" text-anchor="end" fill="${P.tick}" font-size="10.5" font-family="JetBrains Mono, monospace">${gy}</text>`;
    }

    const yZero = map.y(0);
    const xZero = map.x(0);
    let axes = '';
    if (yZero >= map.pad.top && yZero <= map.H - map.pad.bottom) axes += `<line x1="${map.pad.left}" y1="${yZero.toFixed(1)}" x2="${map.W - map.pad.right}" y2="${yZero.toFixed(1)}" stroke="${P.axis}" stroke-width="1.4"/>`;
    if (xZero >= map.pad.left && xZero <= map.W - map.pad.right) axes += `<line x1="${xZero.toFixed(1)}" y1="${map.pad.top}" x2="${xZero.toFixed(1)}" y2="${map.H - map.pad.bottom}" stroke="${P.axis}" stroke-width="1.4"/>`;

    // Optimal regression curve (line or parabola)
    const optCurveD = curvePath(state.evalCurve, xMin, xMax, map, 100);

    // Optional manual test line
    let manualLineSvg = '';
    const refFn = state.manualEnabled ? (t) => state.testC + state.testD * t : state.evalCurve;
    if (state.manualEnabled) {
      const manD = curvePath(refFn, xMin, xMax, map, 8);
      manualLineSvg = `<path d="${manD}" fill="none" stroke="${P.accent}" stroke-width="2.6" stroke-dasharray="7 5"/>`;
    }

    // Residual segments e_i & translucent squared-error squares e_i^2
    let residualsSvg = '';
    let pointsSvg = '';
    state.points.forEach(([ti, yi], idx) => {
      const predY = refFn(ti);
      const px = map.x(ti);
      const pyData = map.y(yi);
      const pyPred = map.y(predY);
      const sidePx = Math.abs(pyData - pyPred);
      const topY = Math.min(pyData, pyPred);
      const sqX = idx % 2 === 0 ? px : px - sidePx;
      const errColor = state.manualEnabled ? P.accent : P.accent;
      const errFill = state.manualEnabled ? P.accentFill : P.accentFill;

      // Squared-error square visually illustrating e_i^2
      if (sidePx > 2) {
        residualsSvg += `<rect x="${sqX.toFixed(1)}" y="${topY.toFixed(1)}" width="${sidePx.toFixed(1)}" height="${sidePx.toFixed(1)}" fill="${errFill}" stroke="${errColor}" stroke-width="1" stroke-dasharray="3 3" opacity="0.85"/>`;
      }
      // Vertical error segment e_i
      residualsSvg += `<line x1="${px.toFixed(1)}" y1="${pyData.toFixed(1)}" x2="${px.toFixed(1)}" y2="${pyPred.toFixed(1)}" stroke="${errColor}" stroke-width="2.2"/>`;
      // Projected point p_i on curve
      residualsSvg += `<circle cx="${px.toFixed(1)}" cy="${pyPred.toFixed(1)}" r="3.6" fill="${state.manualEnabled ? P.accent : P.teal}"/>`;

      // Draggable data point (t_i, y_i)
      const halo = opts.compact
        ? ''
        : `<circle cx="${px.toFixed(1)}" cy="${pyData.toFixed(1)}" r="12" fill="rgba(108, 78, 214, 0.16)" stroke="${P.violet}" stroke-width="1.6" style="cursor:ns-resize" data-pt-idx="${idx}"/>`;
      pointsSvg += `
        ${halo}
        <circle cx="${px.toFixed(1)}" cy="${pyData.toFixed(1)}" r="5.8" fill="${P.ink}" stroke="${P.bg}" stroke-width="2.2" style="pointer-events:none"/>
        <text x="${(px + 9).toFixed(1)}" y="${(pyData - 9).toFixed(1)}" fill="${P.ink}" font-size="10.5" font-weight="600" font-family="JetBrains Mono, monospace">(${ME.fmt(ti, 1)},${ME.fmt(yi, 1)})</text>
      `;
    });

    const uid = `clip-ls-${opts.uid || (opts.compact ? 'm' : 'f')}`;
    const pillText = state.manualEnabled
      ? `SSE thử = ${ME.fmt(state.manualSSE, 2)}  ≥  SSE min = ${ME.fmt(state.sse, 2)}`
      : `${state.eqText} · SSE = ${ME.fmt(state.sse, 2)}`;

    return `
      <svg viewBox="0 0 ${map.W} ${map.H}" data-ls-svg="true" role="img" aria-label="Bình phương tối thiểu: ${state.eqText}, SSE=${ME.fmt(state.sse, 2)}">
        <defs><clipPath id="${uid}"><rect x="${map.pad.left}" y="${map.pad.top}" width="${map.plotW}" height="${map.plotH}" rx="5"/></clipPath></defs>
        <rect x="${map.pad.left}" y="${map.pad.top}" width="${map.plotW}" height="${map.plotH}" fill="${P.bg}" stroke="${P.frame}" rx="5"/>
        ${gridSvg}${axes}
        <g clip-path="url(#${uid})">
          ${residualsSvg}
          <path d="${optCurveD}" fill="none" stroke="${P.teal}" stroke-width="3" stroke-linecap="round"/>
          ${manualLineSvg}
          ${pointsSvg}
        </g>
        <rect x="${map.pad.left + 10}" y="${map.pad.top + 10}" width="${state.manualEnabled ? 278 : 262}" height="26" rx="8" fill="${P.pillBg}" stroke="${P.pillStroke}"/>
        <text x="${map.pad.left + 20}" y="${map.pad.top + 27}" fill="${P.pillText}" font-size="10.5" font-weight="600" font-family="JetBrains Mono, monospace">${pillText}</text>
        ${opts.compact ? '' : `<text x="${map.W - map.pad.right - 6}" y="${map.H - map.pad.bottom - 8}" text-anchor="end" fill="${P.tick}" font-size="10.5" font-family="JetBrains Mono, monospace">Mẹo: Kéo chấm tròn tím lên/xuống để thay đổi điểm dữ liệu (tᵢ, yᵢ)</text>`}
      </svg>
    `;
  }

  /* ==================== DIRECT POINTER DRAG BINDINGS ==================== */
  function bindMatrixPointerDrag(containerEl, onVecUpdate) {
    const svg = containerEl.querySelector('svg[data-matrix-svg="true"]');
    if (!svg) return;
    const map = getMatrixMapper(false);
    let dragging = false;

    function clientToMath(ev) {
      const rect = svg.getBoundingClientRect();
      const px = ((ev.clientX - rect.left) / rect.width) * map.W;
      const py = ((ev.clientY - rect.top) / rect.height) * map.H;
      let vx = Math.round(Math.max(-4, Math.min(4, map.invX(px))) * 4) / 4;
      let vy = Math.round(Math.max(-3.5, Math.min(3.5, map.invY(py))) * 4) / 4;
      if (Math.hypot(vx, vy) < 0.25) vx = 0.5;
      return [vx, vy];
    }

    svg.addEventListener('pointerdown', (ev) => {
      dragging = true;
      svg.setPointerCapture?.(ev.pointerId);
      onVecUpdate(clientToMath(ev));
    });
    svg.addEventListener('pointermove', (ev) => {
      if (dragging) onVecUpdate(clientToMath(ev));
    });
    const end = () => { dragging = false; };
    svg.addEventListener('pointerup', end);
    svg.addEventListener('pointercancel', end);
  }

  function bindLeastSquaresPointDrag(containerEl, state, onPointYUpdate) {
    const svg = containerEl.querySelector('svg[data-ls-svg="true"]');
    if (!svg) return;
    const map = getLeastSquaresMapper(state, false);
    let activeIdx = -1;

    function clientToY(ev) {
      const rect = svg.getBoundingClientRect();
      const py = ((ev.clientY - rect.top) / rect.height) * map.H;
      const rawY = map.invY(py);
      const clamped = Math.max(state.yRange[0] + 0.5, Math.min(state.yRange[1] - 0.5, rawY));
      return Math.round(clamped * 2) / 2;
    }

    svg.addEventListener('pointerdown', (ev) => {
      const handle = ev.target.closest('[data-pt-idx]');
      if (!handle) return;
      activeIdx = Number(handle.dataset.ptIdx);
      svg.setPointerCapture?.(ev.pointerId);
      onPointYUpdate(activeIdx, clientToY(ev));
    });
    svg.addEventListener('pointermove', (ev) => {
      if (activeIdx >= 0) onPointYUpdate(activeIdx, clientToY(ev));
    });
    const end = () => { activeIdx = -1; };
    svg.addEventListener('pointerup', end);
    svg.addEventListener('pointercancel', end);
  }

  window.MathMotion.Renderers = {
    renderDerivativeSVG,
    renderRiemannSVG,
    renderMatrixSVG,
    renderLeastSquaresSVG,
    bindMatrixPointerDrag,
    bindLeastSquaresPointDrag
  };
})();
