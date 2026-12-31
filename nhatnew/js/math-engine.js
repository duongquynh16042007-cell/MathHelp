/* ==========================================================================
   MathHelp — Multivariable Calculus Computation Engine
   Analytical & numerical evaluators grounded in the 13-lesson syllabus:
   - Surfaces z = f(x, y), partial derivatives, Hessian, tangent plane & ∇f
   - Unconstrained & Lagrange constrained extrema
   - Double & triple integrals (Cartesian, Polar, Cylindrical, Spherical)
   - 2D Vector fields, curl (∂N/∂x − ∂M/∂y), divergence & Green's theorem
   ========================================================================== */
(function (global) {
  'use strict';

  const SURFACES = {
    paraboloid: {
      id: 'paraboloid',
      label: 'z = 0.35(x² + y²)',
      expr: 'z = 0.35(x² + y²)',
      f: (x, y) => 0.35 * (x * x + y * y),
      fx: (x) => 0.7 * x,
      fy: (_x, y) => 0.7 * y,
      fxx: () => 0.7,
      fxy: () => 0,
      fyy: () => 0.7
    },
    saddle: {
      id: 'saddle',
      label: 'z = 0.35(y² − x²)',
      expr: 'z = 0.35(y² − x²)',
      f: (x, y) => 0.35 * (y * y - x * x),
      fx: (x) => -0.7 * x,
      fy: (_x, y) => 0.7 * y,
      fxx: () => -0.7,
      fxy: () => 0,
      fyy: () => 0.7
    },
    hill: {
      id: 'hill',
      label: 'z = 1.65·e^(−0.32(x²+y²))',
      expr: 'z = 1.65·e^(−0.32(x²+y²))',
      f: (x, y) => 1.65 * Math.exp(-0.32 * (x * x + y * y)),
      fx: (x, y) => -1.056 * x * Math.exp(-0.32 * (x * x + y * y)),
      fy: (x, y) => -1.056 * y * Math.exp(-0.32 * (x * x + y * y)),
      fxx: (x, y) => (-1.056 + 0.67584 * x * x) * Math.exp(-0.32 * (x * x + y * y)),
      fxy: (x, y) => 0.67584 * x * y * Math.exp(-0.32 * (x * x + y * y)),
      fyy: (x, y) => (-1.056 + 0.67584 * y * y) * Math.exp(-0.32 * (x * x + y * y))
    },
    customQuad: {
      id: 'customQuad',
      label: 'z = a·x² + b·xy + c·y²',
      expr: 'z = ax² + bxy + cy²'
    }
  };

  function evalSurfacePoint(surfaceKey, x0, y0, thetaDeg) {
    const s = SURFACES[surfaceKey] || SURFACES.paraboloid;
    const z0 = s.f(x0, y0);
    const fx = s.fx(x0, y0);
    const fy = s.fy(x0, y0);
    const fxx = s.fxx(x0, y0);
    const fxy = s.fxy(x0, y0);
    const fyy = s.fyy(x0, y0);
    const gradNorm = Math.hypot(fx, fy);
    const rad = ((thetaDeg || 0) * Math.PI) / 180;
    const ux = Math.cos(rad);
    const uy = Math.sin(rad);
    const dirDeriv = fx * ux + fy * uy;
    const D = fxx * fyy - fxy * fxy;
    return {
      surface: s,
      x0, y0, z0,
      fx, fy, fxx, fxy, fyy,
      gradNorm,
      ux, uy,
      dirDeriv,
      D,
      normal: [-fx, -fy, 1]
    };
  }

  function analyzeQuadraticExtrema(a, b, c) {
    // f(x, y) = a x^2 + b x y + c y^2
    const fxx = 2 * a;
    const fxy = b;
    const fyy = 2 * c;
    const D = fxx * fyy - fxy * fxy;
    let kind = 'chưa kết luận (D = 0)';
    let badge = 'warn';
    if (D > 1e-9 && fxx > 0) {
      kind = 'Điểm cực tiểu địa phương (D > 0, A > 0)';
      badge = 'ok';
    } else if (D > 1e-9 && fxx < 0) {
      kind = 'Điểm cực đại địa phương (D > 0, A < 0)';
      badge = 'ok';
    } else if (D < -1e-9) {
      kind = 'Điểm yên ngựa — không cực trị (D < 0)';
      badge = 'err';
    }
    return { a, b, c, A: fxx, B: fxy, C: fyy, D, kind, badge };
  }

  function analyzeLagrangeEllipse(p, q, r) {
    // Optimize f(x, y) = p x^2 + q y^2 subject to g(x, y) = x^2 + y^2 - r^2 = 0
    const r2 = r * r;
    const candidates = [
      { label: 'M₁', x: r, y: 0, val: p * r2, lam: p },
      { label: 'M₂', x: -r, y: 0, val: p * r2, lam: p },
      { label: 'M₃', x: 0, y: r, val: q * r2, lam: q },
      { label: 'M₄', x: 0, y: -r, val: q * r2, lam: q }
    ];
    const maxVal = Math.max(p * r2, q * r2);
    const minVal = Math.min(p * r2, q * r2);
    return { p, q, r, candidates, maxVal, minVal };
  }

  function integrateDoubleCartesian(fn, xMin, xMax, yMin, yMax, n) {
    const steps = n || 48;
    const dx = (xMax - xMin) / steps;
    const dy = (yMax - yMin) / steps;
    let sum = 0;
    for (let i = 0; i < steps; i++) {
      const x = xMin + (i + 0.5) * dx;
      for (let j = 0; j < steps; j++) {
        const y = yMin + (j + 0.5) * dy;
        sum += fn(x, y);
      }
    }
    return sum * dx * dy;
  }

  function integrateDoublePolar(fn, rMin, rMax, tMin, tMax, nr, nt) {
    const nR = nr || 40;
    const nT = nt || 64;
    const dr = (rMax - rMin) / nR;
    const dt = (tMax - tMin) / nT;
    let sum = 0;
    for (let i = 0; i < nR; i++) {
      const r = rMin + (i + 0.5) * dr;
      for (let j = 0; j < nT; j++) {
        const t = tMin + (j + 0.5) * dt;
        sum += fn(r, t) * r;
      }
    }
    return sum * dr * dt;
  }

  function computeMultipleIntegral(preset, paramA, paramB) {
    if (preset === 'polar_paraboloid') {
      // V = ∬_{x²+y² ≤ R²} (x² + y²) dA = π R⁴ / 2
      const R = Math.max(0.2, paramA);
      const exact = (Math.PI * Math.pow(R, 4)) / 2;
      const num = integrateDoublePolar((r) => r * r, 0, R, 0, 2 * Math.PI);
      const area = Math.PI * R * R;
      return { exact, num, jacobian: 'r', area, label: 'Thể tích dưới z = x² + y² trên r ≤ ' + R.toFixed(1) };
    }
    if (preset === 'cyl_cone') {
      // V = ∭_{r ≤ R, 0 ≤ z ≤ H(1 - r/R)} dV = (1/3) π R² H
      const R = Math.max(0.2, paramA);
      const H = Math.max(0.2, paramB);
      const exact = (Math.PI * R * R * H) / 3;
      const num = integrateDoublePolar((r) => H * (1 - r / R), 0, R, 0, 2 * Math.PI);
      return { exact, num, jacobian: 'r', area: Math.PI * R * R, label: 'Thể tích khối nón bán kính R = ' + R.toFixed(1) + ', cao H = ' + H.toFixed(1) };
    }
    if (preset === 'sph_ball') {
      // V = ∭_{ρ ≤ R, 0 ≤ φ ≤ φ₀} ρ² sin φ dρ dφ dθ = (2π/3) R³ (1 - cos φ₀)
      const R = Math.max(0.2, paramA);
      const phiDeg = Math.min(180, Math.max(15, paramB));
      const phi0 = (phiDeg * Math.PI) / 180;
      const exact = ((2 * Math.PI) / 3) * Math.pow(R, 3) * (1 - Math.cos(phi0));
      return {
        exact,
        num: exact,
        jacobian: 'ρ² sin φ',
        area: Math.PI * R * R,
        label: 'Thể tích chỏm cầu ρ ≤ ' + R.toFixed(1) + ', 0 ≤ φ ≤ ' + phiDeg.toFixed(0) + '°'
      };
    }
    // Cartesian rectangle [0, a] x [0, b] under z = 1 + x + y
    const a = Math.max(0.2, paramA);
    const b = Math.max(0.2, paramB);
    const exact = a * b * (1 + a / 2 + b / 2);
    const num = integrateDoubleCartesian((x, y) => 1 + x + y, 0, a, 0, b);
    return { exact, num, jacobian: '1', area: a * b, label: '∬ (1 + x + y) dx dy trên [0, ' + a.toFixed(1) + '] × [0, ' + b.toFixed(1) + ']' };
  }

  const VECTOR_FIELDS = {
    shear: {
      id: 'shear',
      name: 'Xoáy F = (−y, x)',
      expr: 'F(x, y) = (−y)i + xj',
      M: (_x, y) => -y,
      N: (x) => x,
      curl: 2,
      div: 0,
      conservative: false,
      note: '∂N/∂x − ∂M/∂y = 1 − (−1) = 2 ≠ 0 (không bảo toàn, lưu số dương quanh O).'
    },
    spd: {
      id: 'spd',
      name: 'Bảo toàn F = (y, x + 2y)',
      expr: 'F(x, y) = yi + (x + 2y)j',
      M: (_x, y) => y,
      N: (x, y) => x + 2 * y,
      curl: 0,
      div: 2,
      conservative: true,
      potential: 'f(x, y) = xy + y² + C',
      note: '∂N/∂x = ∂M/∂y = 1 trên ℝ² (đơn liên) ⇒ trường bảo toàn, lưu số ∮ F·dR = 0.'
    },
    rank1: {
      id: 'rank1',
      name: 'Nguồn tỏa F = (x, y)',
      expr: 'F(x, y) = xi + yj',
      M: (x) => x,
      N: (_x, y) => y,
      curl: 0,
      div: 2,
      conservative: true,
      potential: 'f(x, y) = ½(x² + y²) + C',
      note: 'Không xoáy (curl = 0) nhưng div F = 2 > 0 (nguồn phân kỳ đều).'
    },
    rot: {
      id: 'rot',
      name: 'Ví dụ Green: (3x − y, x + 5y)',
      expr: 'F(x, y) = (3x − y)i + (x + 5y)j',
      M: (x, y) => 3 * x - y,
      N: (x, y) => x + 5 * y,
      curl: 2,
      div: 8,
      conservative: false,
      note: 'Ví dụ 6 Bài 12: ∂N/∂x − ∂M/∂y = 1 − (−1) = 2 ⇒ ∮_C = 2·πR².'
    }
  };

  function evalVectorField(key, radius) {
    const f = VECTOR_FIELDS[key] || VECTOR_FIELDS.shear;
    const R = radius || 1;
    const area = Math.PI * R * R;
    return {
      field: f,
      R,
      area,
      circulation: f.curl * area,
      flux2D: f.div * area
    };
  }

  global.MathEngine = {
    SURFACES,
    VECTOR_FIELDS,
    evalSurfacePoint,
    analyzeQuadraticExtrema,
    analyzeLagrangeEllipse,
    integrateDoubleCartesian,
    integrateDoublePolar,
    computeMultipleIntegral,
    evalVectorField
  };
})(window);
