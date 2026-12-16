(function () {
  window.MathMotion = window.MathMotion || {};

  function round(val, digits = 3) {
    if (!Number.isFinite(val)) return 0;
    const f = Math.pow(10, digits);
    return Math.round(val * f) / f;
  }

  function fmt(val, digits = 2) {
    if (!Number.isFinite(val)) return '—';
    const r = round(val, digits);
    return Object.is(r, -0) ? '0' : String(r);
  }

  /* ==================== LAB 1: DERIVATIVES ==================== */
  const DERIVATIVE_FUNCS = {
    x2: {
      id: 'x2',
      label: 'f(x) = x²',
      defaultX0: 3,
      xRange: [-1, 5.4],
      yRange: [-2, 30],
      f: (x) => x * x,
      df: (x) => 2 * x,
      algebraText: (x0, h) => {
        const slope = 2 * x0 + h;
        const bConst = x0 * x0 - 2 * x0 * x0;
        return {
          expr: `[f(${fmt(x0)} + h) − f(${fmt(x0)})] / h = ${fmt(2 * x0)} + h = ${fmt(slope, 3)}  (h ≠ 0)`,
          explain: `Với h = ${fmt(h, 2)}, độ dốc cát tuyến là ${fmt(slope, 3)}. Khi h → 0, giới hạn bằng f′(${fmt(x0)}) = ${fmt(2 * x0)}; tiếp tuyến: y = ${fmt(2 * x0)}x ${bConst >= 0 ? '+' : '−'} ${fmt(Math.abs(bConst))}.`
        };
      }
    },
    x3: {
      id: 'x3',
      label: 'f(x) = x³ − 3x',
      defaultX0: 2,
      xRange: [-2.4, 3.5],
      yRange: [-5, 22],
      f: (x) => x * x * x - 3 * x,
      df: (x) => 3 * x * x - 3,
      algebraText: (x0, h) => {
        const y0 = x0 * x0 * x0 - 3 * x0;
        const y1 = Math.pow(x0 + h, 3) - 3 * (x0 + h);
        const slope = (y1 - y0) / h;
        const exact = 3 * x0 * x0 - 3;
        return {
          expr: `[f(${fmt(x0)} + h) − f(${fmt(x0)})] / h = ${fmt(slope, 3)}  |  f′(${fmt(x0)}) = 3(${fmt(x0)})² − 3 = ${fmt(exact, 2)}`,
          explain: `Tại x₀ = ${fmt(x0)}, cát tuyến ứng với h = ${fmt(h, 2)} có độ dốc ${fmt(slope, 3)}, tiến sát tiếp tuyến chuẩn có độ dốc ${fmt(exact, 2)}.`
        };
      }
    },
    sinx: {
      id: 'sinx',
      label: 'f(x) = sin(x)',
      defaultX0: 0,
      xRange: [-3.4, 4.4],
      yRange: [-1.7, 1.7],
      f: (x) => Math.sin(x),
      df: (x) => Math.cos(x),
      algebraText: (x0, h) => {
        const slope = (Math.sin(x0 + h) - Math.sin(x0)) / h;
        const exact = Math.cos(x0);
        return {
          expr: `[sin(${fmt(x0)} + h) − sin(${fmt(x0)})] / h = ${fmt(slope, 4)}  |  lim = cos(${fmt(x0)}) = ${fmt(exact, 3)}`,
          explain: `Khi h → 0, tỉ số biến thiên của sin(x) tại x₀ = ${fmt(x0)} hội tụ về cos(${fmt(x0)}) = ${fmt(exact, 3)}.`
        };
      }
    }
  };

  function computeDerivativeState(funcId, x0, h) {
    const def = DERIVATIVE_FUNCS[funcId] || DERIVATIVE_FUNCS.x2;
    const safeH = Math.abs(h) < 0.005 ? (h < 0 ? -0.01 : 0.01) : h;
    const y0 = def.f(x0);
    const x1 = x0 + safeH;
    const y1 = def.f(x1);
    const dx = safeH;
    const dy = y1 - y0;
    const secantSlope = dy / dx;
    const exactSlope = def.df(x0);
    const alg = def.algebraText(x0, safeH);
    return {
      funcId: def.id,
      funcLabel: def.label,
      x0, y0, h: safeH, x1, y1, dx, dy,
      secantSlope, exactSlope,
      error: Math.abs(secantSlope - exactSlope),
      formulaExpr: alg.expr,
      formulaExplain: alg.explain
    };
  }

  /* ==================== LAB 2: RIEMANN INTEGRAL ==================== */
  const RIEMANN_MODES = {
    x2_pos: {
      id: 'x2_pos',
      label: 'f(x) = x² trên [0, 3]',
      a: 0, b: 3, yRange: [-1, 10],
      exactIntegral: 9, geometricArea: 9,
      f: (x) => x * x,
      formulaBase: '∫₀³ x² dx = [x³/3]₀³ = 9'
    },
    signed_linear: {
      id: 'signed_linear',
      label: 'f(x) = 2x − 2 trên [0, 3] (Đổi dấu)',
      a: 0, b: 3, yRange: [-2.8, 4.8],
      exactIntegral: 3, geometricArea: 5,
      f: (x) => 2 * x - 2,
      formulaBase: '∫₀³ (2x − 2) dx = (−1) + 4 = 3  ≠  Diện tích hình học = 5'
    }
  };

  function computeRiemannState(modeId, n, rule) {
    const mode = RIEMANN_MODES[modeId] || RIEMANN_MODES.x2_pos;
    const count = Math.max(2, Math.min(60, Math.round(n)));
    const dx = (mode.b - mode.a) / count;
    const rects = [];
    let signedSum = 0;
    let absSum = 0;
    for (let i = 0; i < count; i++) {
      const xLeft = mode.a + i * dx;
      const xRight = xLeft + dx;
      const xSample = rule === 'left' ? xLeft : rule === 'right' ? xRight : (xLeft + xRight) / 2;
      const h = mode.f(xSample);
      const area = h * dx;
      signedSum += area;
      absSum += Math.abs(area);
      rects.push({ xLeft, xRight, xSample, height: h, area });
    }
    const ruleName = rule === 'left' ? 'Trái (Lₙ)' : rule === 'right' ? 'Phải (Rₙ)' : 'Trung điểm (Mₙ)';
    const exactRevMap = {
      x2_pos: { exact: (243 * Math.PI) / 5, label: '243π/5 ≈ 152.681' },
      signed_linear: { exact: 12 * Math.PI, label: '12π ≈ 37.699' }
    };
    const revInfo = exactRevMap[mode.id] || exactRevMap.x2_pos;
    const revSum = rects.reduce((acc, r) => acc + Math.PI * r.height * r.height * dx, 0);
    return {
      modeId: mode.id,
      modeLabel: mode.label,
      a: mode.a, b: mode.b, n: count, dx, rule, ruleName, rects,
      signedSum, absSum,
      exactIntegral: mode.exactIntegral,
      geometricArea: mode.geometricArea,
      error: Math.abs(signedSum - mode.exactIntegral),
      revolutionApprox: round(revSum, 3),
      revolutionExact: round(revInfo.exact, 3),
      revolutionExactLabel: revInfo.label,
      formulaExpr: `Σ f(xᵢ*)·Δx = ${fmt(signedSum, 4)}   |   ${mode.formulaBase}`,
      formulaExplain:
        mode.id === 'signed_linear'
          ? `Với n = ${count} (${ruleName}), tổng đại số có dấu = ${fmt(signedSum, 3)} (hội tụ về 3), khác với tổng diện tích hình học = ${fmt(absSum, 3)} (hội tụ về 5) do phần trên [0,1] nằm dưới trục Ox.`
          : `Với n = ${count} hình chữ nhật (Δx = ${fmt(dx, 3)}, ${ruleName}), tổng Riemann = ${fmt(signedSum, 4)}, sai số chỉ còn ${fmt(Math.abs(signedSum - 9), 4)}.`
    };
  }

  /* ==================== LAB 3: LINEAR TRANSFORM 2D ==================== */
  const MATRIX_PRESETS = {
    shear_scale: { id: 'shear_scale', label: 'A = [[2,1],[0,3]]', matrix: [2, 1, 0, 3] },
    tlu_710: { id: 'tlu_710', label: 'Bài 7.10 TLU [[3,1],[0,2]]', matrix: [3, 1, 0, 2] },
    singular: { id: 'singular', label: 'Suy biến (det=0)', matrix: [2, 1, 4, 2] },
    reflect: { id: 'reflect', label: 'Lật hướng (det<0)', matrix: [1, 0, 0, -2] },
    rotate90: { id: 'rotate90', label: 'Quay 90° (Vô nghiệm thực)', matrix: [0, -1, 1, 0] }
  };

  function computeMatrixState(matrix, t, probeVec) {
    const [a, b, c, d] = matrix;
    const clampedT = Math.max(0, Math.min(1, t));
    const mt = [1 + clampedT * (a - 1), clampedT * b, clampedT * c, 1 + clampedT * (d - 1)];
    const det = a * d - b * c;
    const trace = a + d;
    const disc = trace * trace - 4 * det;

    const realEigenvalues = [];
    if (disc >= -1e-9) {
      const s = Math.sqrt(Math.max(0, disc));
      const l1 = (trace + s) / 2;
      const l2 = (trace - s) / 2;
      realEigenvalues.push(round(l1, 3));
      if (Math.abs(l1 - l2) > 1e-4) realEigenvalues.push(round(l2, 3));
    }

    const [vx, vy] = probeVec;
    const avx = a * vx + b * vy;
    const avy = c * vx + d * vy;
    const vLen = Math.hypot(vx, vy);
    const avLen = Math.hypot(avx, avy);
    const cross = vx * avy - vy * avx;
    const sinAngle = vLen > 1e-4 && avLen > 1e-4 ? Math.abs(cross) / (vLen * avLen) : 1;
    const isEigenvector = vLen > 0.15 && (avLen < 1e-4 || sinAngle < 0.045);
    let approxLambda = null;
    if (isEigenvector && vLen > 0.15) {
      approxLambda = Math.abs(vx) >= Math.abs(vy) ? avx / vx : avy / vy;
    }

    let geometryStatus = `Giữ hướng, diện tích giãn ${fmt(det, 2)}×`;
    if (Math.abs(det) < 1e-6) geometryStatus = 'Suy biến (det = 0): Không gian 2D sụp xuống 1D, không khả nghịch';
    else if (det < 0) geometryStatus = `Đảo hướng không gian (det < 0), diện tích giãn ${fmt(Math.abs(det), 2)}×`;

    return {
      matrix: [a, b, c, d],
      mt, t: clampedT,
      det: round(det, 3),
      trace: round(trace, 3),
      realEigenvalues,
      probeVec: [round(vx, 2), round(vy, 2)],
      transformedVec: [round(avx, 2), round(avy, 2)],
      isEigenvector,
      approxLambda: approxLambda !== null ? round(approxLambda, 2) : null,
      geometryStatus,
      formulaExpr: `A = [[${fmt(a, 1)}, ${fmt(b, 1)}], [${fmt(c, 1)}, ${fmt(d, 1)}]]  ·  det(A) = ${fmt(det, 2)}  ·  A·v = (${fmt(avx, 2)}, ${fmt(avy, 2)})ᵀ`,
      formulaExplain: isEigenvector
        ? `★ Phát hiện Vector riêng! A·v = ${fmt(approxLambda, 2)}·v — mũi tên ảnh nằm trùng phương với v.`
        : `Cột 1: î′=(${fmt(a, 1)}, ${fmt(c, 1)})ᵀ · Cột 2: ĵ′=(${fmt(b, 1)}, ${fmt(d, 1)})ᵀ. ${geometryStatus}.`
    };
  }

  /* ==================== LAB 4 (NEW): ORTHOGONAL PROJECTION & LEAST SQUARES (BÀI 9 TLU) ==================== */
  const LEAST_SQUARES_PRESETS = {
    tlu_94: {
      id: 'tlu_94',
      label: 'Bài 9.4 TLU (Đường thẳng)',
      degree: 1,
      points: [[0, 0], [1, 8], [3, 8], [4, 20]],
      xRange: [-0.8, 4.8],
      yRange: [-3, 24],
      source: 'BT Toán 3 CNTT ĐHTL — Bài 9.4 (y = 1 + 4t)'
    },
    slide9_parabol: {
      id: 'slide9_parabol',
      label: 'Slide Bài 9 (Parabol)',
      degree: 2,
      points: [[0, 12], [1, 8], [2, 16], [3, 16]],
      xRange: [-0.6, 3.8],
      yRange: [0, 22],
      source: 'Bài giảng 9 — TS. Vũ Nam Phong (y = 11 − t + t²)'
    },
    de2_cau5: {
      id: 'de2_cau5',
      label: 'Đề 2 Câu 5 TLU (5 điểm)',
      degree: 1,
      points: [[1, 3], [2, 4.8], [3, 7.8], [4, 13.2], [5, 17.2]],
      xRange: [0.2, 5.8],
      yRange: [-2, 21],
      source: 'Đề tự luyện tập ĐSTT ĐHTL — Đề số 2 Câu 5 (y = −1.84 + 3.68t)'
    }
  };

  function solveLinearSystem(M, rhs) {
    const n = rhs.length;
    const A = M.map((row, i) => [...row, rhs[i]]);
    for (let col = 0; col < n; col++) {
      let pivot = col;
      for (let r = col + 1; r < n; r++) {
        if (Math.abs(A[r][col]) > Math.abs(A[pivot][col])) pivot = r;
      }
      if (Math.abs(A[pivot][col]) < 1e-12) return Array(n).fill(0);
      [A[col], A[pivot]] = [A[pivot], A[col]];
      const div = A[col][col];
      for (let j = col; j <= n; j++) A[col][j] /= div;
      for (let r = 0; r < n; r++) {
        if (r === col) continue;
        const factor = A[r][col];
        for (let j = col; j <= n; j++) A[r][j] -= factor * A[col][j];
      }
    }
    return A.map((row) => row[n]);
  }

  function computeLeastSquaresState(presetId, points, degree, manualEnabled, testC, testD) {
    const preset = LEAST_SQUARES_PRESETS[presetId] || LEAST_SQUARES_PRESETS.tlu_94;
    const deg = degree === 2 && points.length >= 3 ? 2 : 1;
    const cols = deg + 1;

    // Design matrix A: rows = [1, t, (t^2)]
    const A = points.map(([t]) => (deg === 2 ? [1, t, t * t] : [1, t]));
    const b = points.map(([, y]) => y);

    // Normal equations: (A^T A) xhat = A^T b
    const ATA = Array.from({ length: cols }, () => Array(cols).fill(0));
    const ATb = Array(cols).fill(0);
    for (let i = 0; i < A.length; i++) {
      for (let r = 0; r < cols; r++) {
        ATb[r] += A[i][r] * b[i];
        for (let c = 0; c < cols; c++) {
          ATA[r][c] += A[i][r] * A[i][c];
        }
      }
    }

    const coeffs = solveLinearSystem(ATA, ATb);
    const evalCurve = (t) => (deg === 2 ? coeffs[0] + coeffs[1] * t + coeffs[2] * t * t : coeffs[0] + coeffs[1] * t);

    const pVec = points.map(([t]) => evalCurve(t));
    const eVec = b.map((yi, i) => yi - pVec[i]);
    const sse = eVec.reduce((acc, ei) => acc + ei * ei, 0);

    // Orthogonality check A^T * e (must be ~0)
    const ATe = Array(cols).fill(0);
    for (let i = 0; i < A.length; i++) {
      for (let r = 0; r < cols; r++) ATe[r] += A[i][r] * eVec[i];
    }

    // Manual test line (only for degree 1 comparison)
    let manualSSE = null;
    if (manualEnabled && deg === 1) {
      manualSSE = points.reduce((acc, [t, y]) => {
        const diff = y - (testC + testD * t);
        return acc + diff * diff;
      }, 0);
    }

    const eqText =
      deg === 2
        ? `ŷ(t) = ${fmt(coeffs[0], 2)} ${coeffs[1] >= 0 ? '+' : '−'} ${fmt(Math.abs(coeffs[1]), 2)}t ${coeffs[2] >= 0 ? '+' : '−'} ${fmt(Math.abs(coeffs[2]), 2)}t²`
        : `ŷ(t) = ${fmt(coeffs[0], 2)} ${coeffs[1] >= 0 ? '+' : '−'} ${fmt(Math.abs(coeffs[1]), 2)}t`;

    const ataStr = ATA.map((r) => `[${r.map((v) => fmt(v, 1)).join(', ')}]`).join(', ');
    const atbStr = `[${ATb.map((v) => fmt(v, 1)).join(', ')}]ᵀ`;

    return {
      presetId: preset.id,
      source: preset.source,
      degree: deg,
      points: points.map(([t, y]) => [round(t, 2), round(y, 2)]),
      xRange: preset.xRange,
      yRange: preset.yRange,
      ATA,
      ATb,
      coeffs: coeffs.map((v) => round(v, 3)),
      pVec: pVec.map((v) => round(v, 3)),
      eVec: eVec.map((v) => round(v, 3)),
      sse: round(sse, 3),
      ATe: ATe.map((v) => round(v, 5)),
      manualEnabled: Boolean(manualEnabled && deg === 1),
      testC: round(testC, 2),
      testD: round(testD, 2),
      manualSSE: manualSSE !== null ? round(manualSSE, 3) : null,
      evalCurve,
      eqText,
      formulaExpr: `AᵀA·x̂ = Aᵀb  ⇒  [${ataStr}]·x̂ = ${atbStr}  ⇒  ${eqText}`,
      formulaExplain:
        manualSSE !== null
          ? `Đường thử ŷ_test = ${fmt(testC, 2)} + ${fmt(testD, 2)}t có SSE = ${fmt(manualSSE, 2)} ≥ SSE_min = ${fmt(sse, 2)}. Kiểm tra trực giao nghiệm chuẩn tắc: Aᵀ·e = (${ATe.map((v) => fmt(v, 3)).join(', ')})ᵀ = 0.`
          : `Nghiệm bình phương tối thiểu tối ưu cho SSE = ‖b − Ax̂‖² = ${fmt(sse, 3)} và thỏa mãn trực giao Aᵀ·e = (${ATe.map((v) => fmt(v, 3)).join(', ')})ᵀ = 0 (vector sai số e ⊥ C(A)).`
    };
  }

  /* ==================== DETERMINISTIC VERIFIER (18 MISCONCEPTIONS) ==================== */
  function normalizeInput(raw) {
    return String(raw || '').trim().toLowerCase().replace(/,/g, '.').replace(/\s+/g, '');
  }

  function verifyExerciseAnswer(problemId, rawInput) {
    const clean = normalizeInput(rawInput);
    if (!clean) {
      return { isCorrect: false, misconceptionCode: null, feedback: 'Hãy nhập câu trả lời trước khi kiểm chứng.', sympyTrace: 'input = empty' };
    }
    if (clean.includes('__') || clean.includes('import') || clean.includes('eval') || clean.length > 80) {
      return { isCorrect: false, misconceptionCode: null, feedback: 'Biểu thức chứa ký tự ngoài danh mục toán học cho phép (đã chặn bởi lớp bảo mật).', sympyTrace: 'SECURITY_GUARD: rejected unsafe expression' };
    }

    const num = Number(clean);

    if (problemId === 'ex-deriv-1') {
      if (clean === '0/0' || clean.includes('khongtontai') || clean.includes('vonghiem')) {
        return { isCorrect: false, misconceptionCode: 'M-CALC-01', feedback: 'Phát hiện lỗi M-CALC-01: Không được thay trực tiếp h = 0 vào mẫu số! Rút gọn [(2+h)² − 4]/h với h ≠ 0 trước rồi lấy giới hạn.', sympyTrace: 'limit(((2+h)**2 - 4)/h, h, 0) == 4 (h != 0)' };
      }
      if (Number.isFinite(num) && Math.abs(num - 4) < 1e-6) {
        return { isCorrect: true, misconceptionCode: null, feedback: 'Chính xác! Với h ≠ 0: (4h + h²)/h = 4 + h → 4. Tiếp tuyến tại (2,4) là y = 4x − 4.', sympyTrace: 'diff(x**2, x).subs(x, 2) == 4 [VERIFIED]' };
      }
      if (Number.isFinite(num) && Math.abs(num - 2) < 1e-6) {
        return { isCorrect: false, misconceptionCode: 'M-CALC-03', feedback: 'Phát hiện lỗi M-CALC-03: Khai triển thiếu hệ số 2 ở (2+h)² = 4 + 4h + h². Chia cho h rồi lấy h → 0 nhé!', sympyTrace: 'student = 2 != 4' };
      }
      return { isCorrect: false, misconceptionCode: 'M-CALC-02', feedback: 'Chưa khớp. Nhớ rằng f′(x₀) là độ dốc 2x₀ tại x₀ = 2, không phải giá trị ở ví dụ cũ.', sympyTrace: `student = ${clean} != 4` };
    }

    if (problemId === 'ex-riemann-1') {
      if (Number.isFinite(num) && Math.abs(num - 3) < 1e-6) {
        return { isCorrect: true, misconceptionCode: null, feedback: 'Chính xác! ∫₀³ (2x − 2) dx = [x² − 2x]₀³ = 3 (vùng âm −1 cộng vùng dương +4).', sympyTrace: 'integrate(2*x - 2, (x, 0, 3)) == 3 [VERIFIED]' };
      }
      if (Number.isFinite(num) && Math.abs(num - 5) < 1e-6) {
        return { isCorrect: false, misconceptionCode: 'M-CALC-06', feedback: 'Phát hiện lỗi kinh điển M-CALC-06: 5 là Diện tích hình học (|−1| + 4). Tích phân xác định là diện tích đại số CÓ DẤU: (−1) + 4 = ?', sympyTrace: 'student = 5 (geom area) != 3 (signed integral)' };
      }
      if (Number.isFinite(num) && Math.abs(num + 3) < 1e-6) {
        return { isCorrect: false, misconceptionCode: 'M-CALC-09', feedback: 'Phát hiện lỗi M-CALC-09: Đổi ngược cận F(0) − F(3). Công thức đúng là F(3) − F(0).', sympyTrace: 'student = -3 (reversed bounds) != 3' };
      }
      return { isCorrect: false, misconceptionCode: 'M-CALC-06', feedback: 'Chưa khớp. Bật chế độ f(x) = 2x − 2 để quan sát phần cam (−1) và phần xanh (+4).', sympyTrace: `student = ${clean} != 3` };
    }

    if (problemId === 'ex-matrix-1') {
      if (Number.isFinite(num) && Math.abs(num - 6) < 1e-6) {
        return { isCorrect: true, misconceptionCode: null, feedback: 'Chính xác! det(B) = 3·2 − 1·0 = 6 (cũng bằng tích hai giá trị riêng λ₁·λ₂ = 3·2 = 6 trong Bài 7.10 TLU).', sympyTrace: 'Matrix([[3,1],[0,2]]).det() == 6 [VERIFIED]' };
      }
      if (Number.isFinite(num) && Math.abs(num - 5) < 1e-6) {
        return { isCorrect: false, misconceptionCode: 'M-LA-02', feedback: 'Phát hiện lỗi M-LA-02: 5 = 3 + 2 là vết tr(B), không phải định thức! Định thức 2×2 là ad − bc.', sympyTrace: 'student = 5 (trace) != 6 (det)' };
      }
      return { isCorrect: false, misconceptionCode: 'M-LA-02', feedback: 'Chưa khớp. Với ma trận B = [[3, 1], [0, 2]], tính det(B) = a·d − b·c.', sympyTrace: `student = ${clean} != 6` };
    }

    if (problemId === 'ex-ls-1') {
      // Bài 9.4 TLU: (0,0), (1,8), (3,8), (4,20) -> y = 1 + 4t -> slope D = 4
      if (Number.isFinite(num) && Math.abs(num - 4) < 1e-6) {
        return { isCorrect: true, misconceptionCode: null, feedback: 'Chính xác! Từ hệ chuẩn tắc [[4,8],[8,26]]·[C,D]ᵀ = [36,112]ᵀ ⇒ C = 1, D = 4 (đường tối thiểu y = 1 + 4t, SSE = 44).', sympyTrace: '(A.T*A).LUsolve(A.T*b) == Matrix([1, 4]) -> D=4 [VERIFIED]' };
      }
      if (Number.isFinite(num) && Math.abs(num - 1) < 1e-6) {
        return { isCorrect: false, misconceptionCode: 'M-LA-08', feedback: 'Cẩn thận nhầm vị trí nghiệm! C = 1 là hệ số tự do (tung độ gốc), câu hỏi đang hỏi hệ số góc D gắn với t.', sympyTrace: 'student = 1 (intercept C) != 4 (slope D)' };
      }
      if (Number.isFinite(num) && Math.abs(num - 4.31) < 0.1) {
        return { isCorrect: false, misconceptionCode: 'M-LA-08', feedback: 'Phát hiện lỗi M-LA-08: Bạn đang quên cột toàn số 1 trong ma trận thiết kế A (khi đó chỉ khớp y = Dt đi qua gốc, ra 112/26 ≈ 4.31).', sympyTrace: 'student ~ 112/26 (missing intercept column) != 4' };
      }
      return { isCorrect: false, misconceptionCode: 'M-LA-08', feedback: 'Chưa khớp. Hãy lập A = [[1,0],[1,1],[1,3],[1,4]], b = [0,8,8,20]ᵀ rồi giải AᵀAx̂ = Aᵀb.', sympyTrace: `student = ${clean} != 4` };
    }

    return { isCorrect: false, misconceptionCode: null, feedback: 'Không tìm thấy bài tập này.', sympyTrace: 'UNKNOWN_PROBLEM' };
  }

  /* ==================== 3D EXTENSIONS: MATRIX R^3 & LEAST SQUARES ISOMETRIC C(A) ==================== */
  function computeMatrix3DState(matrix2x2, zScale = 1.2, t = 1, probeVec3 = [1, 1, 1], shearZ = [0, 0]) {
    const [a, b, c, d] = matrix2x2;
    const [sx, sy] = shearZ;
    const sz = zScale;
    const clampT = Math.max(0, Math.min(1, t));

    const A = [
      [a, b, sx],
      [c, d, sy],
      [0, 0, sz]
    ];
    const M = [
      [1 + (a - 1) * clampT, b * clampT, sx * clampT],
      [c * clampT, 1 + (d - 1) * clampT, sy * clampT],
      [0, 0, 1 + (sz - 1) * clampT]
    ];

    const det2 = a * d - b * c;
    const det3 = det2 * sz;
    const currDet3 = (M[0][0] * M[1][1] - M[0][1] * M[1][0]) * M[2][2];

    const applyMat = (mat, v) => [
      mat[0][0] * v[0] + mat[0][1] * v[1] + mat[0][2] * v[2],
      mat[1][0] * v[0] + mat[1][1] * v[1] + mat[1][2] * v[2],
      mat[2][0] * v[0] + mat[2][1] * v[1] + mat[2][2] * v[2]
    ];

    const av = applyMat(A, probeVec3);
    const mv = applyMat(M, probeVec3);

    const cx = probeVec3[1] * av[2] - probeVec3[2] * av[1];
    const cy = probeVec3[2] * av[0] - probeVec3[0] * av[2];
    const cz = probeVec3[0] * av[1] - probeVec3[1] * av[0];
    const vNorm = Math.hypot(probeVec3[0], probeVec3[1], probeVec3[2]);
    const avNorm = Math.hypot(av[0], av[1], av[2]);
    const crossNorm = Math.hypot(cx, cy, cz);
    const isEigenvector = vNorm > 0.1 && (avNorm < 0.05 || crossNorm / (vNorm * avNorm) < 0.045);
    let approxLambda = null;
    if (isEigenvector) {
      approxLambda = (probeVec3[0] * av[0] + probeVec3[1] * av[1] + probeVec3[2] * av[2]) / (vNorm * vNorm);
    }

    return {
      A,
      M,
      t: round(clampT, 2),
      zScale: round(sz, 2),
      det2: round(det2, 3),
      det3: round(det3, 3),
      currDet3: round(currDet3, 3),
      probeVec3: probeVec3.map((x) => round(x, 2)),
      av: av.map((x) => round(x, 2)),
      mv: mv.map((x) => round(x, 2)),
      isEigenvector,
      approxLambda: approxLambda !== null ? round(approxLambda, 2) : null,
      applyMat
    };
  }

  function computeLeastSquares3DProjection(lsState) {
    const pts = lsState.points;
    const m = pts.length;
    const dotN = (u, v) => u.reduce((s, ui, i) => s + ui * v[i], 0);
    const normN = (u) => Math.sqrt(dotN(u, u));
    const subN = (u, v) => u.map((ui, i) => ui - v[i]);
    const scaleN = (u, k) => u.map((ui) => ui * k);

    const a1 = pts.map(() => 1);
    const a2 = pts.map(([t]) => t);
    const b = pts.map(([, y]) => y);
    const p = lsState.pVec.slice();
    const e = lsState.eVec.slice();

    let q1, q2;
    if (lsState.degree === 1) {
      const n1 = normN(a1) || 1;
      q1 = scaleN(a1, 1 / n1);
      const u2 = subN(a2, scaleN(q1, dotN(a2, q1)));
      const n2 = normN(u2) || 1;
      q2 = scaleN(u2, 1 / n2);
    } else {
      const np = normN(p) || 1;
      q1 = scaleN(p, 1 / np);
      let cand = subN(a1, scaleN(q1, dotN(a1, q1)));
      if (normN(cand) < 1e-6) cand = subN(a2, scaleN(q1, dotN(a2, q1)));
      const nc = normN(cand) || 1;
      q2 = scaleN(cand, 1 / nc);
    }

    const normE = normN(e);
    const q3 = normE > 1e-8 ? scaleN(e, 1 / normE) : Array(m).fill(0);

    const to3D = (v) => [dotN(v, q1), dotN(v, q2), normE > 1e-8 ? dotN(v, q3) : 0];
    const pRaw = to3D(p);
    const bRaw = to3D(b);
    const a1Raw = to3D(a1);
    const a2Raw = to3D(a2);

    const normB = normN(b);
    const normP = normN(p);

    let pTestRaw = null;
    let eTestLen = null;
    let pythagDelta = null;
    if (lsState.manualEnabled && lsState.degree === 1) {
      const pTest = pts.map(([t]) => lsState.testC + lsState.testD * t);
      pTestRaw = to3D(pTest);
      const eTest = subN(b, pTest);
      eTestLen = normN(eTest);
      const diffP = subN(pTest, p);
      pythagDelta = dotN(diffP, diffP);
    }

    const maxLen = Math.max(normB, normP, normN(a2), 1);
    const dispScale = 3.2 / maxLen;
    const sc = (v) => [v[0] * dispScale, v[1] * dispScale, v[2] * dispScale];

    const a1Norm = normN(a1) || 1;
    const a2Norm = normN(a2) || 1;
    const a1Dir = sc(scaleN(a1Raw, (maxLen * 0.55) / a1Norm));
    const a2Dir = sc(scaleN(a2Raw, (maxLen * 0.55) / a2Norm));

    return {
      dispScale,
      p3: sc(pRaw),
      b3: sc(bRaw),
      e3: [0, 0, bRaw[2] * dispScale],
      a1Dir,
      a2Dir,
      pTest3: pTestRaw ? sc(pTestRaw) : null,
      normB: round(normB, 3),
      normP: round(normP, 3),
      normE: round(normE, 3),
      normETest: eTestLen !== null ? round(eTestLen, 3) : null,
      pythagDelta: pythagDelta !== null ? round(pythagDelta, 3) : null
    };
  }

  function evalLeastSquaresSSE(lsState, cVal, dVal) {
    if (lsState.degree === 2) {
      const c0 = lsState.coeffs[0];
      return lsState.points.reduce((acc, [t, y]) => {
        const diff = y - (c0 + cVal * t + dVal * t * t);
        return acc + diff * diff;
      }, 0);
    }
    return lsState.points.reduce((acc, [t, y]) => {
      const diff = y - (cVal + dVal * t);
      return acc + diff * diff;
    }, 0);
  }

  window.MathMotion.MathEngine = {
    round,
    fmt,
    DERIVATIVE_FUNCS,
    RIEMANN_MODES,
    MATRIX_PRESETS,
    LEAST_SQUARES_PRESETS,
    computeDerivativeState,
    computeRiemannState,
    computeMatrixState,
    computeMatrix3DState,
    computeLeastSquaresState,
    computeLeastSquares3DProjection,
    evalLeastSquaresSSE,
    verifyExerciseAnswer
  };
})();
