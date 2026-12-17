/**
 * MathMotion AI — Phòng Lab 3D Đa Năng (GeoGebra 3D × Desmos 3D × CalcPlot3D)
 * 100% Zero-Dependency Offline HiDPI 3D Studio + Safe Recursive-Descent Math Parser (NO eval/Function)
 *
 * 4 Interactive 3D Laboratories:
 *   1. 'surface'    — Desmos 3D + CalcPlot3D: z = f(x, y) custom equation parser, sliders (a, b, c),
 *                     partial derivatives (∂z/∂x, ∂z/∂y), 3D tangent plane, normal vector n, ∇f,
 *                     and 3D Double Integral Riemann Prisms (∬ f(x,y) dA).
 *   2. 'geometry'   — GeoGebra 3D: Sphere, Cylinder, Cone, Pyramid, and Intersecting Planes with
 *                     live cross-section plane z = z_cut, exact equations, Surface Area S & Volume V.
 *   3. 'parametric' — CalcPlot3D: Parametric 3D Surfaces (Torus, Sphere, Helicoid, Möbius Strip) &
 *                     3D Space Curve Helix with animated moving Frenet T, N frame.
 *   4. 'vectors'    — CalcPlot3D + Toán 3 TLU: 3D Cross Product u × v & Parallelogram Area, plus
 *                     3D Vector Fields (Rotational Curl, Radial Divergence, Saddle).
 */
(function (global) {
  'use strict';

  /* ==================== SAFE RECURSIVE-DESCENT MATH PARSER (ZERO eval / Function) ==================== */
  const SAFE_FUNCS = {
    sin: Math.sin,
    cos: Math.cos,
    tan: Math.tan,
    asin: Math.asin,
    acos: Math.acos,
    atan: Math.atan,
    sinh: Math.sinh,
    cosh: Math.cosh,
    tanh: Math.tanh,
    exp: Math.exp,
    ln: Math.log,
    log: Math.log10 || ((v) => Math.log(v) / Math.LN10),
    sqrt: Math.sqrt,
    abs: Math.abs
  };

  function tokenizeMath(input) {
    const src = String(input || '').trim().toLowerCase().replace(/,/g, '.');
    if (!src) throw new Error('Biểu thức đang trống.');
    if (src.length > 120) throw new Error('Biểu thức quá dài (tối đa 120 ký tự).');
    if (/__|import|eval|window|document|constructor/.test(src)) {
      throw new Error('Phát hiện cú pháp ngoài danh mục toán học cho phép.');
    }

    const raw = [];
    let i = 0;
    while (i < src.length) {
      const ch = src[i];
      if (/\s/.test(ch)) { i++; continue; }
      if (/[0-9.]/.test(ch)) {
        let numStr = '';
        while (i < src.length && /[0-9.]/.test(src[i])) numStr += src[i++];
        const val = Number(numStr);
        if (!Number.isFinite(val)) throw new Error(`Số không hợp lệ: "${numStr}"`);
        raw.push({ type: 'num', val });
        continue;
      }
      if (/[a-z]/.test(ch)) {
        let id = '';
        while (i < src.length && /[a-z]/.test(src[i])) id += src[i++];
        if (id === 'pi') raw.push({ type: 'num', val: Math.PI });
        else if (id === 'e') raw.push({ type: 'num', val: Math.E });
        else if (SAFE_FUNCS[id]) raw.push({ type: 'fn', name: id });
        else if (['x', 'y', 'a', 'b', 'c'].includes(id)) raw.push({ type: 'var', name: id });
        else throw new Error(`Biến hoặc hàm chưa hỗ trợ: "${id}" (dùng x, y, a, b, c, sin, cos, exp, sqrt, abs, ln)`);
        continue;
      }
      if ('+-*/^()'.includes(ch)) {
        raw.push({ type: ch === '(' ? 'lp' : ch === ')' ? 'rp' : 'op', val: ch });
        i++;
        continue;
      }
      throw new Error(`Ký tự không hợp lệ: "${ch}"`);
    }

    // Insert implicit multiplication (e.g., 2x, 3sin(x), (x+1)(y-1), xy -> x*y)
    const tokens = [];
    for (let k = 0; k < raw.length; k++) {
      const curr = raw[k];
      const prev = tokens[tokens.length - 1];
      if (
        prev &&
        (prev.type === 'num' || prev.type === 'var' || prev.type === 'rp') &&
        (curr.type === 'var' || curr.type === 'fn' || curr.type === 'lp' || (prev.type !== 'num' && curr.type === 'num'))
      ) {
        tokens.push({ type: 'op', val: '*' });
      }
      tokens.push(curr);
    }
    return tokens;
  }

  function compileExpression(input) {
    const tokens = tokenizeMath(input);
    let pos = 0;
    const peek = () => tokens[pos] || null;
    const consume = () => tokens[pos++];

    function parseExpr() {
      let node = parseTerm();
      while (peek() && peek().type === 'op' && (peek().val === '+' || peek().val === '-')) {
        const op = consume().val;
        const right = parseTerm();
        node = { type: 'bin', op, left: node, right };
      }
      return node;
    }

    function parseTerm() {
      let node = parseUnary();
      while (peek() && peek().type === 'op' && (peek().val === '*' || peek().val === '/')) {
        const op = consume().val;
        const right = parseUnary();
        node = { type: 'bin', op, left: node, right };
      }
      return node;
    }

    function parseUnary() {
      if (peek() && peek().type === 'op' && (peek().val === '+' || peek().val === '-')) {
        const op = consume().val;
        const arg = parseUnary();
        return op === '-' ? { type: 'neg', arg } : arg;
      }
      return parsePower();
    }

    function parsePower() {
      let base = parsePrimary();
      if (peek() && peek().type === 'op' && peek().val === '^') {
        consume();
        const exp = parseUnary(); // right-associative
        return { type: 'bin', op: '^', left: base, right: exp };
      }
      return base;
    }

    function parsePrimary() {
      const t = peek();
      if (!t) throw new Error('Biểu thức kết thúc đột ngột.');
      if (t.type === 'num') { consume(); return { type: 'num', val: t.val }; }
      if (t.type === 'var') { consume(); return { type: 'var', name: t.name }; }
      if (t.type === 'fn') {
        const fn = consume().name;
        if (!peek() || peek().type !== 'lp') throw new Error(`Thiếu dấu "(" sau hàm ${fn}.`);
        consume();
        const arg = parseExpr();
        if (!peek() || peek().type !== 'rp') throw new Error(`Thiếu dấu ")" đóng hàm ${fn}.`);
        consume();
        return { type: 'call', fn, arg };
      }
      if (t.type === 'lp') {
        consume();
        const inner = parseExpr();
        if (!peek() || peek().type !== 'rp') throw new Error('Thiếu dấu ngoặc đóng ")".');
        consume();
        return inner;
      }
      throw new Error(`Không hiểu cú pháp gần "${t.val || t.name}".`);
    }

    const ast = parseExpr();
    if (pos < tokens.length) {
      throw new Error(`Dư ký tự "${tokens[pos].val || tokens[pos].name}" ở cuối biểu thức.`);
    }

    function evalAst(node, env) {
      switch (node.type) {
        case 'num': return node.val;
        case 'var': return env[node.name] ?? 0;
        case 'neg': return -evalAst(node.arg, env);
        case 'call': return SAFE_FUNCS[node.fn](evalAst(node.arg, env));
        case 'bin': {
          const l = evalAst(node.left, env);
          const r = evalAst(node.right, env);
          if (node.op === '+') return l + r;
          if (node.op === '-') return l - r;
          if (node.op === '*') return l * r;
          if (node.op === '/') return Math.abs(r) < 1e-12 ? NaN : l / r;
          if (node.op === '^') return Math.pow(l, r);
          return NaN;
        }
        default: return NaN;
      }
    }

    return (x, y, a, b, c) => evalAst(ast, { x, y, a, b, c });
  }

  /* ==================== COLOR INTERPOLATION ==================== */
  function lerpHex(hexA, hexB, t) {
    const p = (h) => {
      const s = h.replace('#', '');
      const n = parseInt(s, 16);
      return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    };
    const [r1, g1, b1] = p(hexA);
    const [r2, g2, b2] = p(hexB);
    const k = Math.max(0, Math.min(1, t));
    const h2 = (v) => Math.round(v).toString(16).padStart(2, '0');
    return '#' + h2(r1 + (r2 - r1) * k) + h2(g1 + (g2 - g1) * k) + h2(b1 + (b2 - b1) * k);
  }

  function heightColor(frac, dark) {
    const cLow = dark ? '#0f766e' : '#0d9488';
    const cMid = dark ? '#3b82f6' : '#4f46e5';
    const cHigh = dark ? '#f97316' : '#ea580c';
    if (frac < 0.5) return lerpHex(cLow, cMid, frac * 2);
    return lerpHex(cMid, cHigh, (frac - 0.5) * 2);
  }

  /* ==================== PRESETS CATALOG ==================== */
  const SURFACE_PRESETS = [
    { id: 'paraboloid', label: 'Paraboloid Elliptic', expr: 'a*(x^2 + y^2)/4 + c', a: 1, b: 1, c: 0, note: 'Mặt lồi chuẩn Giải tích 2 & hàm mất mát SSE trong Học máy (∬ = 10.667 trên [-2,2]² khi a=1, c=0).' },
    { id: 'saddle', label: 'Yên ngựa (Saddle)', expr: 'a*(x^2 - y^2)/4 + c', a: 1, b: 1, c: 0, note: 'Điểm dừng (0,0) có ∇f = 0 nhưng không là cực đại hay cực tiểu (định thức Hessian < 0).' },
    { id: 'wave', label: 'Sóng giao thoa 3D', expr: 'a*sin(b*x)*cos(b*y) + c', a: 1.2, b: 1, c: 0, note: 'Mặt sóng tuần hoàn minh họa cực đại, cực tiểu địa phương và đường đồng mức.' },
    { id: 'gauss', label: 'Chuông Gauss 2D', expr: '2*a*exp(-b*(x^2 + y^2)/4) + c', a: 1.1, b: 1, c: 0, note: 'Hàm mật độ phân phối chuẩn 2 chiều — Xác suất Thống kê & AI.' },
    { id: 'cone', label: 'Mặt nón tròn', expr: 'a*sqrt(x^2 + y^2) + c', a: 0.9, b: 1, c: -1, note: 'Mặt liên tục tại (0,0) nhưng có đỉnh nhọn nên không tồn tại mặt phẳng tiếp xúc tại gốc O.' },
    { id: 'plane', label: 'Mặt phẳng tuyến tính', expr: 'a*x/2 + b*y/2 + c', a: 1, b: -0.6, c: 0.2, note: 'Đồ thị hàm tuyến tính 2 biến z = (a/2)x + (b/2)y + c có vector pháp tuyến không đổi.' }
  ];

  const GEOMETRY_PRESETS = [
    { id: 'sphere', label: 'Khối cầu (Sphere)', note: 'Tập hợp điểm cách tâm O đúng bằng R. Mặt phẳng z = h cắt mặt cầu theo đường tròn bán kính r = √(R² − h²).' },
    { id: 'cylinder', label: 'Hình trụ (Cylinder)', note: 'Hình trụ tròn xoay bán kính R, chiều cao H. Thiết diện vuông góc trục là đường tròn không đổi bán kính R.' },
    { id: 'cone', label: 'Hình nón (Cone)', note: 'Hình nón tròn xoay bán kính đáy R, chiều cao H, đường sinh l = √(R² + H²). Thể tích V = ⅓ πR²H.' },
    { id: 'pyramid', label: 'Hình chóp tứ giác đều', note: 'Đáy hình vuông cạnh a = 2R, đường cao SO ⊥ (ABCD) với góc vuông 90° ngay tâm đáy. V = ⅓ S_đáy · H.' },
    { id: 'planes', label: 'Giao tuyến 2 Mặt phẳng', note: 'Hai mặt phẳng không song song trong ℝ³ cắt nhau theo một đường thẳng duy nhất; góc giữa chúng xác định qua cos θ = |n₁·n₂|/(‖n₁‖‖n₂‖).' }
  ];

  const PARAMETRIC_PRESETS = [
    { id: 'torus', label: 'Mặt xuyến (Torus)', note: 'r(u,v) = ((R + r cos v)cos u, (R + r cos v)sin u, r sin v). Diện tích S = 4π²Rr, thể tích V = 2π²Rr².' },
    { id: 'sphere_p', label: 'Mặt cầu tham số', note: 'Tham số hóa kinh tuyến u ∈ [0, 2π] và vĩ tuyến v ∈ [0, π]: r(u,v) = R(sin v cos u, sin v sin u, cos v).' },
    { id: 'helicoid', label: 'Mặt xoắn ốc (Helicoid)', note: 'Mặt cực tiểu nổi tiếng trong Giải tích nhiều biến: r(u,v) = (u cos v, u sin v, a·v).' },
    { id: 'mobius', label: 'Dải Möbius (1 mặt)', note: 'Mặt không định hướng chỉ có duy nhất một mặt và một biên: r(u,v) = ((R + v cos(u/2))cos u, (R + v cos(u/2))sin u, v sin(u/2)).' },
    { id: 'helix', label: 'Đường xoắn 3D & Khung Frenet', note: 'Đường cong không gian r(t) = (R cos t, R sin t, a·t) kèm vector tiếp tuyến đơn vị T(t) và pháp tuyến chính N(t).' }
  ];

  const VECTOR_PRESETS = [
    { id: 'cross', label: 'Tích có hướng u × v', note: 'u × v vuông góc đồng thời với cả u và v (quy tắc bàn tay phải), độ dài ‖u × v‖ bằng đúng diện tích hình bình hành tạo bởi u, v.' },
    { id: 'curl', label: 'Trường xoáy 3D (Curl ≠ 0)', note: 'F(x,y,z) = (−y, x, a): dòng xoáy ngược chiều kim đồng hồ quanh trục Oz với vector xoáy ∇ × F = (0, 0, 2).' },
    { id: 'radial', label: 'Trường xuyên tâm (Div ≠ 0)', note: 'F(x,y,z) = a·(x, y, z): trường phát tỏa (a > 0) hoặc hội tụ (a < 0) với độ phân kỳ ∇ · F = 3a.' },
    { id: 'saddle_f', label: 'Trường Gradient Yên ngựa', note: 'F(x,y,z) = (x, −y, a·z): trường bảo toàn là gradient của hàm thế φ = ½(x² − y² + az²).' }
  ];

  /* ==================== MODE 1: DESMOS 3D + CALCPLOT3D SURFACE z = f(x, y) ==================== */
  function renderSurfaceMode(canvas, state, cam, opts = {}) {
    const E = global.MathMotion.Engine3D;
    const ME = global.MathMotion.MathEngine;
    const P = E.getPalette3D();
    const { ctx, w, h } = E.prepareCanvas(canvas, opts.width || 760, opts.height || 440);
    const sc = E.createScene(ctx, w, h, cam, P);

    let fn;
    let parseError = null;
    try {
      fn = compileExpression(state.expr);
    } catch (err) {
      parseError = err.message;
      fn = (x, y) => (x * x + y * y) / 4;
    }

    const { a, b, c, x0, y0, showTangent, showDoubleInt, riemannN, showWire, opacity } = state;
    const evalF = (x, y) => {
      const v = fn(x, y, a, b, c);
      return Number.isFinite(v) ? Math.max(-4.5, Math.min(4.5, v)) : NaN;
    };

    const dom = 2.4;
    const zScale = 0.72;
    const mapZ = (z) => z * zScale;

    sc.addFloorGrid(-2.6, 2.6, -2.6, 2.6, 0.866, -2.1);
    sc.addAxes([-2.8, 3.0, -2.8, 3.0, -2.1, 2.8], ['x', 'y', 'z']);

    // Optional Double Integral 3D Riemann Volume Prisms on [-2, 2] x [-2, 2]
    let doubleIntApprox = 0;
    const rDom = 2.0;
    const rN = Math.max(3, Math.min(10, Math.round(riemannN || 6)));
    const rStep = (2 * rDom) / rN;
    for (let i = 0; i < rN; i++) {
      const xc0 = -rDom + i * rStep;
      const xc1 = xc0 + rStep;
      const xm = (xc0 + xc1) * 0.5;
      for (let j = 0; j < rN; j++) {
        const yc0 = -rDom + j * rStep;
        const yc1 = yc0 + rStep;
        const ym = (yc0 + yc1) * 0.5;
        const zv = evalF(xm, ym);
        if (!Number.isFinite(zv)) continue;
        doubleIntApprox += zv * rStep * rStep;
        if (showDoubleInt) {
          const z0 = zv >= 0 ? 0 : mapZ(zv);
          const z1 = zv >= 0 ? mapZ(zv) : 0;
          if (Math.abs(z1 - z0) > 0.02) {
            sc.addBox(xc0 + 0.02, xc1 - 0.02, yc0 + 0.02, yc1 - 0.02, z0, z1, {
              fillHex: zv >= 0 ? P.teal : P.accent,
              alpha: 0.62,
              stroke: P.dark ? 'rgba(255,255,255,0.22)' : 'rgba(20,20,20,0.24)',
              strokeWidth: 0.65
            });
          }
        }
      }
    }

    // Translucent z=0 reference sheet when Double Integral is ON
    if (showDoubleInt) {
      sc.addPoly([[-2.1, -2.1, 0], [2.1, -2.1, 0], [2.1, 2.1, 0], [-2.1, 2.1, 0]], {
        fillHex: P.dark ? '#334155' : '#cbd5e1',
        alpha: 0.2,
        stroke: P.axis,
        strokeWidth: 0.9,
        shaded: false,
        zBias: 0.08
      });
    }

    // Main 3D Surface Mesh (18x18 Lambert-lit height-colored quads)
    const nGrid = 18;
    const step = (2 * dom) / nGrid;
    const pts = [];
    let zLo = Infinity, zHi = -Infinity;
    for (let i = 0; i <= nGrid; i++) {
      pts[i] = [];
      const xv = -dom + i * step;
      for (let j = 0; j <= nGrid; j++) {
        const yv = -dom + j * step;
        const zv = evalF(xv, yv);
        if (Number.isFinite(zv)) {
          if (zv < zLo) zLo = zv;
          if (zv > zHi) zHi = zv;
        }
        pts[i][j] = [xv, yv, mapZ(zv), zv];
      }
    }
    const zSpan = Math.max(0.4, zHi - zLo);
    const surfAlpha = showDoubleInt ? Math.min(0.28, opacity) : opacity;

    for (let i = 0; i < nGrid; i++) {
      for (let j = 0; j < nGrid; j++) {
        const p00 = pts[i][j], p10 = pts[i + 1][j], p11 = pts[i + 1][j + 1], p01 = pts[i][j + 1];
        if (!Number.isFinite(p00[3]) || !Number.isFinite(p10[3]) || !Number.isFinite(p11[3]) || !Number.isFinite(p01[3])) continue;
        const avg = (p00[3] + p10[3] + p11[3] + p01[3]) * 0.25;
        const frac = (avg - zLo) / zSpan;
        sc.addPoly(
          [p00.slice(0, 3), p10.slice(0, 3), p11.slice(0, 3), p01.slice(0, 3)],
          {
            fillHex: heightColor(frac, P.dark),
            alpha: surfAlpha,
            stroke: showWire ? (P.dark ? 'rgba(255,255,255,0.16)' : 'rgba(20,20,20,0.15)') : null,
            strokeWidth: 0.65
          }
        );
      }
    }

    // CalcPlot3D Partial Derivatives, Tangent Plane, Normal Vector & Gradient at (x0, y0)
    const eps = 1e-4;
    const z0 = evalF(x0, y0);
    const dfx = (evalF(x0 + eps, y0) - evalF(x0 - eps, y0)) / (2 * eps);
    const dfy = (evalF(x0, y0 + eps) - evalF(x0, y0 - eps)) / (2 * eps);

    if (showTangent && Number.isFinite(z0) && Number.isFinite(dfx) && Number.isFinite(dfy)) {
      // Surface trace curves x = x0 (blue) and y = y0 (coral)
      const traceN = 28;
      for (let k = 0; k < traceN; k++) {
        const t1 = -dom + (2 * dom * k) / traceN;
        const t2 = -dom + (2 * dom * (k + 1)) / traceN;
        const zx1 = evalF(t1, y0), zx2 = evalF(t2, y0);
        if (Number.isFinite(zx1) && Number.isFinite(zx2)) {
          sc.addLine([t1, y0, mapZ(zx1) + 0.03], [t2, y0, mapZ(zx2) + 0.03], { color: P.accent, width: 2.2, zBias: -0.05 });
        }
        const zy1 = evalF(x0, t1), zy2 = evalF(x0, t2);
        if (Number.isFinite(zy1) && Number.isFinite(zy2)) {
          sc.addLine([x0, t1, mapZ(zy1) + 0.03], [x0, t2, mapZ(zy2) + 0.03], { color: P.blue, width: 2.2, zBias: -0.05 });
        }
      }

      // Translucent Tangent Plane patch around (x0, y0, z0)
      const sp = 0.85;
      const tp = (dx, dy) => [x0 + dx, y0 + dy, mapZ(z0 + dfx * dx + dfy * dy) + 0.02];
      sc.addPoly([tp(-sp, -sp), tp(sp, -sp), tp(sp, sp), tp(-sp, sp)], {
        fillHex: P.blue,
        alpha: 0.34,
        stroke: P.blue,
        strokeWidth: 1.5,
        zBias: -0.07
      });

      const p0 = [x0, y0, mapZ(z0)];
      // Tangent vectors Tx & Ty
      const txEnd = [x0 + 0.9, y0, mapZ(z0 + dfx * 0.9)];
      const tyEnd = [x0, y0 + 0.9, mapZ(z0 + dfy * 0.9)];
      sc.addArrow(p0, txEnd, { color: P.accent, width: 2.6, headSize: 8 });
      sc.addArrow(p0, tyEnd, { color: P.blue, width: 2.6, headSize: 8 });

      // Normal vector n = (-dfx, -dfy, 1) normalized to display length 1.15
      const nRaw = [-dfx * zScale, -dfy * zScale, 1];
      const nUnit = E.V3.norm(nRaw);
      const nEnd = E.V3.add(p0, E.V3.scale(nUnit, 1.15));
      sc.addArrow(p0, nEnd, { color: P.violet, width: 2.8, headSize: 9 });
      sc.addLabel(nEnd, 'n (pháp tuyến)', { color: P.violet, dx: 8, dy: -6 });

      // Gradient vector ∇f = (dfx, dfy) on floor z = -2.1 + plumb drop
      const floorP = [x0, y0, -2.1];
      sc.addLine(p0, floorP, { color: P.axis, width: 1.2, dash: [3, 4] });
      const gLen = Math.hypot(dfx, dfy);
      if (gLen > 0.05) {
        const gScale = Math.min(1.25, gLen * 0.55) / gLen;
        const gEnd = [x0 + dfx * gScale, y0 + dfy * gScale, -2.1];
        sc.addArrow(floorP, gEnd, { color: P.teal, width: 2.4, headSize: 8 });
        sc.addLabel(gEnd, '∇f', { color: P.teal, dx: 6, dy: 8 });
      }

      sc.addSphere(p0, { radiusPx: 6, color: P.ink, ring: P.accent, zBias: -0.14 });
      sc.addLabel(p0, `P(${ME.fmt(x0, 1)}, ${ME.fmt(y0, 1)}, ${ME.fmt(z0, 2)})`, { color: P.ink, dx: -10, dy: -14, align: 'right' });
    }

    sc.render();
    sc.drawHudPill(
      parseError ? `Lỗi cú pháp: ${parseError}` : `z = ${state.expr}  ·  ∬ f dA ≈ ${ME.fmt(doubleIntApprox, 2)}`,
      12,
      10,
      'left'
    );
    sc.drawCornerHint('Desmos 3D × CalcPlot3D: Kéo xoay 360° · Cuộn thu/phóng · Nháy đúp đặt lại');

    return {
      parseError,
      kpis: [
        { label: 'z(x₀, y₀)', value: Number.isFinite(z0) ? ME.fmt(z0, 3) : '—', tone: '' },
        { label: '∂z / ∂x', value: Number.isFinite(dfx) ? ME.fmt(dfx, 3) : '—', tone: 'ok' },
        { label: '∂z / ∂y', value: Number.isFinite(dfy) ? ME.fmt(dfy, 3) : '—', tone: 'ok' },
        { label: `∬ f dA (${rN}×${rN})`, value: ME.fmt(doubleIntApprox, 3), tone: showDoubleInt ? 'ok' : '' }
      ],
      equation: `z = ${state.expr}  |  Tiếp diện: z = ${ME.fmt(z0, 2)} + (${ME.fmt(dfx, 2)})(x − ${ME.fmt(x0, 1)}) + (${ME.fmt(dfy, 2)})(y − ${ME.fmt(y0, 1)})`
    };
  }

  /* ==================== MODE 2: GEOGEBRA 3D SOLID GEOMETRY & CROSS-SECTIONS ==================== */
  function renderGeometryMode(canvas, state, cam, opts = {}) {
    const E = global.MathMotion.Engine3D;
    const ME = global.MathMotion.MathEngine;
    const P = E.getPalette3D();
    const { ctx, w, h } = E.prepareCanvas(canvas, opts.width || 760, opts.height || 440);
    const sc = E.createScene(ctx, w, h, cam, P);

    const { shape, radius, height, zCut, showSlice, opacity } = state;
    const R = radius;
    const H = height;

    sc.addFloorGrid(-2.8, 2.8, -2.8, 2.8, 0.933, shape === 'sphere' ? -2.2 : 0);
    sc.addAxes([-3.0, 3.2, -3.0, 3.2, shape === 'sphere' ? -2.3 : -0.4, 3.4], ['x', 'y', 'z']);

    let area = 0, vol = 0, eq = '', sliceInfo = '—';

    if (shape === 'sphere') {
      const nLat = 12, nLon = 20;
      for (let i = 0; i < nLat; i++) {
        const th1 = (i / nLat) * Math.PI;
        const th2 = ((i + 1) / nLat) * Math.PI;
        for (let j = 0; j < nLon; j++) {
          const ph1 = (j / nLon) * Math.PI * 2;
          const ph2 = ((j + 1) / nLon) * Math.PI * 2;
          const pt = (th, ph) => [R * Math.sin(th) * Math.cos(ph), R * Math.sin(th) * Math.sin(ph), R * Math.cos(th)];
          sc.addPoly([pt(th1, ph1), pt(th2, ph1), pt(th2, ph2), pt(th1, ph2)], {
            fillHex: P.blue,
            alpha: opacity,
            stroke: P.dark ? 'rgba(255,255,255,0.16)' : 'rgba(20,30,50,0.16)',
            strokeWidth: 0.6
          });
        }
      }
      // Radius vector from center to surface
      sc.addArrow([0, 0, 0], [R, 0, 0], { color: P.accent, width: 2.6, headSize: 9 });
      sc.addLabel([R * 0.55, 0, 0.25], `R = ${ME.fmt(R, 1)}`, { color: P.accent });

      // Cross-section plane z = zCut
      if (showSlice) {
        const zc = Math.max(-2.1, Math.min(2.1, zCut));
        sc.addPoly([[-2.5, -2.5, zc], [2.5, -2.5, zc], [2.5, 2.5, zc], [-2.5, 2.5, zc]], {
          fillHex: P.teal, alpha: 0.16, stroke: P.teal, strokeWidth: 1.2, shaded: false
        });
        if (Math.abs(zc) < R) {
          const rSlice = Math.sqrt(R * R - zc * zc);
          sliceInfo = `r = ${ME.fmt(rSlice, 2)}`;
          const ringSegs = 36;
          for (let k = 0; k < ringSegs; k++) {
            const a1 = (k / ringSegs) * Math.PI * 2;
            const a2 = ((k + 1) / ringSegs) * Math.PI * 2;
            sc.addLine([rSlice * Math.cos(a1), rSlice * Math.sin(a1), zc], [rSlice * Math.cos(a2), rSlice * Math.sin(a2), zc], {
              color: P.accent, width: 2.8, zBias: -0.1
            });
          }
          sc.addLabel([rSlice, 0, zc + 0.18], `Giao tuyến r = ${ME.fmt(rSlice, 2)}`, { color: P.accent, dx: 6 });
        } else {
          sliceInfo = 'Không cắt';
        }
      }
      area = 4 * Math.PI * R * R;
      vol = (4 / 3) * Math.PI * R * R * R;
      eq = `x² + y² + z² = ${ME.fmt(R * R, 2)}  (R = ${ME.fmt(R, 1)})`;
    } else if (shape === 'cylinder') {
      const segs = 24;
      const bot = [], top = [];
      for (let k = 0; k < segs; k++) {
        const th = (k / segs) * Math.PI * 2;
        bot.push([R * Math.cos(th), R * Math.sin(th), 0]);
        top.push([R * Math.cos(th), R * Math.sin(th), H]);
      }
      for (let k = 0; k < segs; k++) {
        const kn = (k + 1) % segs;
        sc.addPoly([bot[k], bot[kn], top[kn], top[k]], {
          fillHex: P.teal, alpha: opacity,
          stroke: P.dark ? 'rgba(255,255,255,0.16)' : 'rgba(20,30,40,0.16)', strokeWidth: 0.65
        });
      }
      sc.addPoly(bot, { fillHex: P.teal, alpha: opacity * 0.65, stroke: P.teal, strokeWidth: 1.2 });
      sc.addPoly(top, { fillHex: P.teal, alpha: opacity * 0.78, stroke: P.teal, strokeWidth: 1.3 });
      sc.addArrow([0, 0, 0], [0, 0, H], { color: P.violet, width: 2.3, headSize: 8 });
      sc.addArrow([0, 0, 0], [R, 0, 0], { color: P.accent, width: 2.4, headSize: 8 });
      sc.addLabel([R * 0.5, 0, 0.2], `R=${ME.fmt(R, 1)}`, { color: P.accent });
      sc.addLabel([0.15, 0, H * 0.55], `H=${ME.fmt(H, 1)}`, { color: P.violet });

      if (showSlice) {
        const zc = Math.max(0, Math.min(H, zCut + 1.2));
        sc.addPoly([[-2.4, -2.4, zc], [2.4, -2.4, zc], [2.4, 2.4, zc], [-2.4, 2.4, zc]], {
          fillHex: P.accent, alpha: 0.14, stroke: P.accent, strokeWidth: 1.2, shaded: false
        });
        for (let k = 0; k < segs; k++) {
          const kn = (k + 1) % segs;
          sc.addLine([bot[k][0], bot[k][1], zc], [bot[kn][0], bot[kn][1], zc], { color: P.accent, width: 2.6, zBias: -0.1 });
        }
        sliceInfo = `r = ${ME.fmt(R, 2)} (S = ${ME.fmt(Math.PI * R * R, 2)})`;
      }
      area = 2 * Math.PI * R * (R + H);
      vol = Math.PI * R * R * H;
      eq = `x² + y² = ${ME.fmt(R * R, 2)},  0 ≤ z ≤ ${ME.fmt(H, 1)}  |  V = πR²H`;
    } else if (shape === 'cone') {
      const segs = 26;
      const apex = [0, 0, H];
      const base = [];
      for (let k = 0; k < segs; k++) {
        const th = (k / segs) * Math.PI * 2;
        base.push([R * Math.cos(th), R * Math.sin(th), 0]);
      }
      sc.addPoly(base, { fillHex: P.accent, alpha: opacity * 0.65, stroke: P.accent, strokeWidth: 1.3 });
      for (let k = 0; k < segs; k++) {
        const kn = (k + 1) % segs;
        sc.addPoly([base[k], base[kn], apex], {
          fillHex: P.accent, alpha: opacity,
          stroke: P.dark ? 'rgba(255,255,255,0.16)' : 'rgba(30,20,10,0.16)', strokeWidth: 0.65
        });
      }
      sc.addArrow([0, 0, 0], apex, { color: P.blue, width: 2.3, headSize: 8 });
      sc.addLine([0, 0, 0], [R, 0, 0], { color: P.ink, width: 2 });
      sc.addLabel([0.15, 0, H * 0.55], `H=${ME.fmt(H, 1)}`, { color: P.blue });
      sc.addLabel([R * 0.55, 0, 0.2], `R=${ME.fmt(R, 1)}`, { color: P.ink });

      if (showSlice) {
        const zc = Math.max(0.1, Math.min(H - 0.1, zCut + 1.2));
        const rSlice = R * (1 - zc / H);
        sliceInfo = `r = ${ME.fmt(rSlice, 2)}`;
        sc.addPoly([[-2.4, -2.4, zc], [2.4, -2.4, zc], [2.4, 2.4, zc], [-2.4, 2.4, zc]], {
          fillHex: P.teal, alpha: 0.15, stroke: P.teal, strokeWidth: 1.2, shaded: false
        });
        for (let k = 0; k < segs; k++) {
          const a1 = (k / segs) * Math.PI * 2;
          const a2 = ((k + 1) / segs) * Math.PI * 2;
          sc.addLine([rSlice * Math.cos(a1), rSlice * Math.sin(a1), zc], [rSlice * Math.cos(a2), rSlice * Math.sin(a2), zc], {
            color: P.teal, width: 2.8, zBias: -0.1
          });
        }
      }
      const slant = Math.hypot(R, H);
      area = Math.PI * R * (R + slant);
      vol = (1 / 3) * Math.PI * R * R * H;
      eq = `x² + y² = (${ME.fmt(R / H, 2)})²(${ME.fmt(H, 1)} − z)²  |  l = ${ME.fmt(slant, 2)}`;
    } else if (shape === 'pyramid') {
      const s = R;
      const A = [-s, -s, 0], B = [s, -s, 0], C = [s, s, 0], D = [-s, s, 0], S = [0, 0, H];
      sc.addPoly([A, B, C, D], { fillHex: P.violet, alpha: opacity * 0.65, stroke: P.violet, strokeWidth: 1.4 });
      [[A, B, S], [B, C, S], [C, D, S], [D, A, S]].forEach((f) =>
        sc.addPoly(f, { fillHex: P.violet, alpha: opacity, stroke: P.ink, strokeWidth: 1.15 })
      );
      sc.addLine([0, 0, 0], S, { color: P.accent, width: 2.3, dash: [5, 4] });
      // 90 deg marker at center O
      sc.addPoly([[0, 0, 0], [0.28, 0, 0], [0.28, 0, 0.28], [0, 0, 0.28]], {
        fillHex: P.accent, alpha: 0.3, stroke: P.accent, strokeWidth: 1.3, shaded: false
      });
      sc.addLabel(S, 'S (Đỉnh)', { color: P.ink, dx: 12, dy: -6, align: 'left' });
      sc.addLabel([0.2, 0, H * 0.5], `SO = ${ME.fmt(H, 1)}`, { color: P.accent });
      const baseSide = 2 * s;
      const apothem = Math.hypot(s, H);
      area = baseSide * baseSide + 2 * baseSide * apothem;
      vol = (1 / 3) * baseSide * baseSide * H;
      sliceInfo = `Cạnh đáy a = ${ME.fmt(baseSide, 1)}`;
      eq = `Chóp S.ABCD đều: a = ${ME.fmt(baseSide, 1)}, H = ${ME.fmt(H, 1)}  |  V = ⅓ a²H`;
    } else {
      // Intersecting 2 Planes in R^3!
      const slope = Math.max(-1.2, Math.min(1.2, (R - 1.5) * 0.9));
      const d2 = zCut;
      const p1 = (x, y) => slope * x + 0.35 * y + 0.5;
      sc.addPoly([[-2.4, -2.4, p1(-2.4, -2.4)], [2.4, -2.4, p1(2.4, -2.4)], [2.4, 2.4, p1(2.4, 2.4)], [-2.4, 2.4, p1(-2.4, 2.4)]], {
        fillHex: P.blue, alpha: 0.45, stroke: P.blue, strokeWidth: 1.4
      });
      sc.addPoly([[-2.4, -2.4, d2], [2.4, -2.4, d2], [2.4, 2.4, d2], [-2.4, 2.4, d2]], {
        fillHex: P.teal, alpha: 0.42, stroke: P.teal, strokeWidth: 1.4
      });
      // Exact intersection line: slope*x + 0.35*y + 0.5 = d2
      const ptsLine = [];
      for (let yv = -2.4; yv <= 2.41; yv += 0.4) {
        let xv = Math.abs(slope) > 0.08 ? (d2 - 0.5 - 0.35 * yv) / slope : 0;
        if (xv >= -2.4 && xv <= 2.4) ptsLine.push([xv, yv, d2]);
      }
      if (ptsLine.length >= 2) {
        sc.addLine(ptsLine[0], ptsLine[ptsLine.length - 1], { color: P.accent, width: 3.2, zBias: -0.14 });
        sc.addLabel(ptsLine[Math.floor(ptsLine.length / 2)], 'Giao tuyến Δ = (P₁) ∩ (P₂)', { color: P.accent, dy: -12 });
      }
      // Normal vectors n1, n2
      const n1 = E.V3.norm([-slope, -0.35, 1]);
      const n2 = [0, 0, 1];
      sc.addArrow([0, 0, 0.5], E.V3.add([0, 0, 0.5], E.V3.scale(n1, 1.4)), { color: P.blue, width: 2.5, headSize: 9 });
      sc.addArrow([0, 0, d2], [0, 0, d2 + 1.4], { color: P.teal, width: 2.5, headSize: 9 });
      const cosT = Math.abs(E.V3.dot(n1, n2));
      const deg = (Math.acos(Math.min(1, cosT)) * 180) / Math.PI;
      area = deg;
      vol = 0;
      sliceInfo = `Góc θ = ${ME.fmt(deg, 1)}°`;
      eq = `(P₁): ${ME.fmt(slope, 2)}x + 0.35y − z + 0.5 = 0  ∩  (P₂): z = ${ME.fmt(d2, 2)}`;
    }

    sc.render();
    sc.drawHudPill(`GeoGebra 3D · ${eq}`, 12, 10, 'left');
    sc.drawCornerHint('Hình học không gian 3D: Kéo xoay 360° · Điều chỉnh R, H và mặt phẳng cắt z');

    return {
      parseError: null,
      kpis: shape === 'planes'
        ? [
            { label: 'MẶT PHẲNG (P₂)', value: `z = ${ME.fmt(zCut, 2)}`, tone: '' },
            { label: 'GÓC NHỊ DIỆN θ', value: sliceInfo, tone: 'ok' },
            { label: 'GIAO TUYẾN', value: 'Đường thẳng Δ', tone: 'ok' }
          ]
        : [
            { label: 'DIỆN TÍCH TOÀN PHẦN S', value: ME.fmt(area, 2), tone: '' },
            { label: 'THỂ TÍCH KHỐI V', value: ME.fmt(vol, 2), tone: 'ok' },
            { label: 'MẶT CẮT / ĐÁY', value: sliceInfo, tone: showSlice ? 'ok' : '' }
          ],
      equation: eq
    };
  }

  /* ==================== MODE 3: CALCPLOT3D PARAMETRIC SURFACES & SPACE CURVE ==================== */
  function renderParametricMode(canvas, state, cam, opts = {}) {
    const E = global.MathMotion.Engine3D;
    const ME = global.MathMotion.MathEngine;
    const P = E.getPalette3D();
    const { ctx, w, h } = E.prepareCanvas(canvas, opts.width || 760, opts.height || 440);
    const sc = E.createScene(ctx, w, h, cam, P);

    const { paramId, pR, pr, tPhase, opacity, showWire } = state;
    sc.addFloorGrid(-2.8, 2.8, -2.8, 2.8, 0.933, -2.1);
    sc.addAxes([-3.0, 3.2, -3.0, 3.2, -2.1, 2.8], ['x', 'y', 'z']);

    let eq = '', kpis = [];

    if (paramId === 'helix') {
      const steps = 90;
      const tMax = Math.PI * 4;
      const pitchA = pr * 0.55;
      const pt = (t) => [pR * Math.cos(t), pR * Math.sin(t), -1.7 + pitchA * (t / Math.PI) * 1.4];
      for (let i = 0; i < steps; i++) {
        const t1 = (i / steps) * tMax;
        const t2 = ((i + 1) / steps) * tMax;
        sc.addLine(pt(t1), pt(t2), { color: P.teal, width: 3 });
      }
      // Animated Frenet moving point & vectors T(t), N(t)
      const tNow = ((tPhase || 0) % 1) * tMax;
      const pNow = pt(tNow);
      const Tvec = E.V3.norm([-pR * Math.sin(tNow), pR * Math.cos(tNow), (pitchA * 1.4) / Math.PI]);
      const Nvec = [-Math.cos(tNow), -Math.sin(tNow), 0];
      const Bvec = E.V3.norm(E.V3.cross(Tvec, Nvec));

      sc.addArrow(pNow, E.V3.add(pNow, E.V3.scale(Tvec, 1.1)), { color: P.accent, width: 2.8, headSize: 9 });
      sc.addArrow(pNow, E.V3.add(pNow, E.V3.scale(Nvec, 1.0)), { color: P.blue, width: 2.6, headSize: 9 });
      sc.addArrow(pNow, E.V3.add(pNow, E.V3.scale(Bvec, 0.9)), { color: P.violet, width: 2.4, headSize: 8 });
      sc.addSphere(pNow, { radiusPx: 6.5, color: P.ink, ring: P.accent, zBias: -0.14 });
      sc.addLabel(E.V3.add(pNow, E.V3.scale(Tvec, 1.15)), 'T(t)', { color: P.accent });
      sc.addLabel(E.V3.add(pNow, E.V3.scale(Nvec, 1.05)), 'N(t)', { color: P.blue });
      sc.addLabel(E.V3.add(pNow, E.V3.scale(Bvec, 0.95)), 'B(t)', { color: P.violet });

      const kappa = pR / (pR * pR + pitchA * pitchA);
      eq = `r(t) = (${ME.fmt(pR, 1)} cos t, ${ME.fmt(pR, 1)} sin t, ${ME.fmt(pitchA, 2)} t)`;
      kpis = [
        { label: 'THAM SỐ t', value: `${ME.fmt(tNow, 2)} rad`, tone: '' },
        { label: 'ĐỘ CONG κ', value: ME.fmt(kappa, 3), tone: 'ok' },
        { label: 'KHUNG FRENET', value: 'T ⊥ N ⊥ B', tone: 'ok' }
      ];
    } else {
      let nu = 22, nv = 14, uRange = [0, Math.PI * 2], vRange = [0, Math.PI * 2], evalP;
      if (paramId === 'torus') {
        evalP = (u, v) => [
          (pR + pr * Math.cos(v)) * Math.cos(u),
          (pR + pr * Math.cos(v)) * Math.sin(u),
          pr * Math.sin(v)
        ];
        const S = 4 * Math.PI * Math.PI * pR * pr;
        const V = 2 * Math.PI * Math.PI * pR * pr * pr;
        eq = `Torus: R = ${ME.fmt(pR, 1)}, r = ${ME.fmt(pr, 2)}  |  S = 4π²Rr, V = 2π²Rr²`;
        kpis = [
          { label: 'DIỆN TÍCH S', value: ME.fmt(S, 2), tone: '' },
          { label: 'THỂ TÍCH V', value: ME.fmt(V, 2), tone: 'ok' },
          { label: 'LOẠI MẶT', value: 'Mặt xuyến (Genus 1)', tone: 'ok' }
        ];
      } else if (paramId === 'sphere_p') {
        vRange = [0.05, Math.PI - 0.05];
        evalP = (u, v) => [pR * Math.sin(v) * Math.cos(u), pR * Math.sin(v) * Math.sin(u), pR * Math.cos(v)];
        eq = `r(u,v) = ${ME.fmt(pR, 1)}(sin v cos u, sin v sin u, cos v)`;
        kpis = [
          { label: 'BÁN KÍNH R', value: ME.fmt(pR, 2), tone: '' },
          { label: 'DIỆN TÍCH 4πR²', value: ME.fmt(4 * Math.PI * pR * pR, 2), tone: 'ok' },
          { label: 'THỂ TÍCH 4/3πR³', value: ME.fmt((4 / 3) * Math.PI * pR * pR * pR, 2), tone: 'ok' }
        ];
      } else if (paramId === 'helicoid') {
        nu = 14; nv = 24; uRange = [-pR, pR]; vRange = [-Math.PI, Math.PI];
        evalP = (u, v) => [u * Math.cos(v), u * Math.sin(v), pr * 0.65 * v];
        eq = `Helicoid: r(u,v) = (u cos v, u sin v, ${ME.fmt(pr * 0.65, 2)}v)`;
        kpis = [
          { label: 'ĐỘ CONG TRUNG BÌNH', value: 'H = 0 (Cực tiểu)', tone: 'ok' },
          { label: 'BÁN KÍNH CẦU XOẮN', value: ME.fmt(pR, 1), tone: '' },
          { label: 'BƯỚC XOẮN a', value: ME.fmt(pr * 0.65, 2), tone: '' }
        ];
      } else {
        // Möbius Strip
        nu = 28; nv = 8; uRange = [0, Math.PI * 2]; vRange = [-pr, pr];
        evalP = (u, v) => [
          (pR + v * Math.cos(u / 2)) * Math.cos(u),
          (pR + v * Math.cos(u / 2)) * Math.sin(u),
          v * Math.sin(u / 2)
        ];
        eq = `Möbius: ((${ME.fmt(pR, 1)} + v cos(u/2))cos u, …, v sin(u/2))`;
        kpis = [
          { label: 'SỐ MẶT', value: '1 mặt duy nhất', tone: 'ok' },
          { label: 'ĐỊNH HƯỚNG', value: 'Không định hướng', tone: '' },
          { label: 'CHIỀU RỘNG DẢI', value: ME.fmt(2 * pr, 2), tone: '' }
        ];
      }

      const grid = [];
      for (let i = 0; i <= nu; i++) {
        grid[i] = [];
        const u = uRange[0] + ((uRange[1] - uRange[0]) * i) / nu;
        for (let j = 0; j <= nv; j++) {
          const v = vRange[0] + ((vRange[1] - vRange[0]) * j) / nv;
          grid[i][j] = evalP(u, v);
        }
      }
      for (let i = 0; i < nu; i++) {
        for (let j = 0; j < nv; j++) {
          const frac = i / nu;
          sc.addPoly([grid[i][j], grid[i + 1][j], grid[i + 1][j + 1], grid[i][j + 1]], {
            fillHex: heightColor(frac, P.dark),
            alpha: opacity,
            stroke: showWire ? (P.dark ? 'rgba(255,255,255,0.16)' : 'rgba(20,20,20,0.16)') : null,
            strokeWidth: 0.6
          });
        }
      }
    }

    sc.render();
    sc.drawHudPill(`CalcPlot3D · ${eq}`, 12, 10, 'left');
    sc.drawCornerHint('Mặt cong tham số 3D: Kéo xoay 360° · Thay đổi R, r để thấy hình học biến thiên');

    return { parseError: null, kpis, equation: eq };
  }

  /* ==================== MODE 4: 3D VECTOR FIELDS & CROSS PRODUCT ==================== */
  function renderVectorsMode(canvas, state, cam, opts = {}) {
    const E = global.MathMotion.Engine3D;
    const ME = global.MathMotion.MathEngine;
    const P = E.getPalette3D();
    const { ctx, w, h } = E.prepareCanvas(canvas, opts.width || 760, opts.height || 440);
    const sc = E.createScene(ctx, w, h, cam, P);

    const { vecMode, a, uVec, vVec } = state;
    sc.addFloorGrid(-2.6, 2.6, -2.6, 2.6, 0.866, 0);
    sc.addAxes([-2.8, 3.0, -2.8, 3.0, -2.2, 3.0], ['x', 'y', 'z']);

    if (vecMode === 'cross') {
      const u = uVec;
      const v = vVec;
      const wCross = E.V3.cross(u, v);
      const area = E.V3.len(wCross);
      const dot = E.V3.dot(u, v);
      const uLen = E.V3.len(u) || 1;
      const vLen = E.V3.len(v) || 1;
      const deg = (Math.acos(Math.max(-1, Math.min(1, dot / (uLen * vLen)))) * 180) / Math.PI;
      const uvSum = E.V3.add(u, v);

      // Shaded 3D parallelogram of area ||u x v||
      sc.addPoly([[0, 0, 0], u, uvSum, v], {
        fillHex: P.teal, alpha: 0.34, stroke: P.teal, strokeWidth: 1.5
      });

      // Scale display of u x v cleanly if very large
      const wScale = area > 2.8 ? 2.8 / area : 1;
      const wDisp = E.V3.scale(wCross, wScale);

      sc.addArrow([0, 0, 0], u, { color: P.blue, width: 3, headSize: 10 });
      sc.addArrow([0, 0, 0], v, { color: P.teal, width: 3, headSize: 10 });
      if (area > 0.05) {
        sc.addArrow([0, 0, 0], wDisp, { color: P.accent, width: 3.3, headSize: 11 });
        sc.addLabel(wDisp, `u × v = (${wCross.map((x) => ME.fmt(x, 1)).join(', ')})`, { color: P.accent, dx: 12, dy: 4 });
      }
      sc.addLabel(u, `u(${u.map((x) => ME.fmt(x, 1)).join(',')})`, { color: P.blue, dx: 8, dy: 4 });
      sc.addLabel(v, `v(${v.map((x) => ME.fmt(x, 1)).join(',')})`, { color: P.teal, dx: 8, dy: 4 });

      sc.render();
      sc.drawHudPill(`Tích có hướng 3D · ‖u × v‖ = Diện tích = ${ME.fmt(area, 2)}`, 12, 10, 'left');
      sc.drawCornerHint('Toán 3 / Giải tích Vector: Kéo xoay 360° thấy u × v vuông góc với cả u và v');

      return {
        parseError: null,
        kpis: [
          { label: 'u × v', value: `(${wCross.map((x) => ME.fmt(x, 1)).join(', ')})`, tone: 'ok' },
          { label: 'DIỆN TÍCH ‖u × v‖', value: ME.fmt(area, 3), tone: 'ok' },
          { label: 'TÍCH VÔ HƯỚNG u · v', value: ME.fmt(dot, 2), tone: '' },
          { label: 'GÓC θ(u, v)', value: `${ME.fmt(deg, 1)}°`, tone: '' }
        ],
        equation: `u × v = (${wCross.map((x) => ME.fmt(x, 2)).join(', ')})ᵀ  |  u·(u×v) = 0, v·(u×v) = 0`
      };
    }

    // 3D Vector Fields sampled on 3D lattice [-1.6, 0, 1.6]^3
    const coords = [-1.5, 0, 1.5];
    let eq = '', divTxt = '', curlTxt = '';
    const fieldFn = (x, y, z) => {
      if (vecMode === 'curl') return [-y, x, a * 0.6];
      if (vecMode === 'radial') return [a * x * 0.5, a * y * 0.5, a * z * 0.5];
      return [x * 0.5, -y * 0.5, a * z * 0.5];
    };
    if (vecMode === 'curl') { eq = `F(x,y,z) = (−y, x, ${ME.fmt(a * 0.6, 2)})`; divTxt = '∇ · F = 0'; curlTxt = '∇ × F = (0, 0, 2)'; }
    else if (vecMode === 'radial') { eq = `F(x,y,z) = ${ME.fmt(a * 0.5, 2)}·(x, y, z)`; divTxt = `∇ · F = ${ME.fmt(1.5 * a, 2)}`; curlTxt = '∇ × F = (0, 0, 0)'; }
    else { eq = `F(x,y,z) = (0.5x, −0.5y, ${ME.fmt(a * 0.5, 2)}z)`; divTxt = `∇ · F = ${ME.fmt(0.5 * a, 2)}`; curlTxt = '∇ × F = (0, 0, 0)'; }

    coords.forEach((x) => {
      coords.forEach((y) => {
        coords.forEach((z) => {
          const fv = fieldFn(x, y, z);
          const mag = E.V3.len(fv);
          if (mag < 0.04) return;
          const s = Math.min(0.85, mag * 0.45) / mag;
          const end = [x + fv[0] * s, y + fv[1] * s, z + fv[2] * s];
          const col = heightColor(Math.min(1, mag / 2.6), P.dark);
          sc.addArrow([x, y, z], end, { color: col, width: 2.1, headSize: 6.5 });
        });
      });
    });

    sc.render();
    sc.drawHudPill(`Trường Vector 3D · ${eq}`, 12, 10, 'left');
    sc.drawCornerHint('CalcPlot3D Vector Field: Kéo xoay 360° quan sát hướng dòng chảy trong không gian ℝ³');

    return {
      parseError: null,
      kpis: [
        { label: 'ĐỘ PHÂN KỲ (DIV)', value: divTxt, tone: 'ok' },
        { label: 'VECTOR XOÁY (CURL)', value: curlTxt, tone: 'ok' },
        { label: 'LƯỚI MẪU', value: '3×3×3 (27 vector)', tone: '' }
      ],
      equation: `${eq}  |  ${divTxt}  |  ${curlTxt}`
    };
  }

  global.MathMotion = global.MathMotion || {};
  global.MathMotion.Studio3D = {
    compileExpression,
    SURFACE_PRESETS,
    GEOMETRY_PRESETS,
    PARAMETRIC_PRESETS,
    VECTOR_PRESETS,
    renderSurfaceMode,
    renderGeometryMode,
    renderParametricMode,
    renderVectorsMode
  };
})(window);
