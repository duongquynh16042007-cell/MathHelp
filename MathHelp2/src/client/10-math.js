  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function fmt(n, d) {
    if (!Number.isFinite(n)) return '—';
    const dec = d === undefined ? 2 : d;
    const clean = Math.abs(n) < 1e-9 ? 0 : Number(n.toFixed(dec));
    return clean < 0 ? '−' + Math.abs(clean) : String(clean);
  }

  /** So với cỡ của ma trận để phân biệt định thức nhỏ thật sự với sai số làm tròn. */
  function isZeroDet(d, M) {
    const scale = Math.max(...M.flat().map(Math.abs));
    return Math.abs(d) <= 1e-12 * Math.pow(scale, M.length);
  }
  /** Định thức nhỏ nhưng khác 0 không được hiện thành 0. */
  function fmtDet(d, M) {
    if (isZeroDet(d, M)) return '0';
    return Math.abs(d) < 0.01 ? fmt(Number(d.toPrecision(2)), 8) : fmt(d, 2);
  }

  function matHTML(rows) {
    let h = '<span class="mat-wrap"><table class="mat-tbl" aria-label="Ma trận">';
    for (let r = 0; r < rows.length; r++) {
      h += '<tr>';
      for (let c = 0; c < rows[r].length; c++) {
        const val = rows[r][c];
        h += '<td>' + (typeof val === 'number' ? fmt(val, 2) : esc(val)) + '</td>';
      }
      h += '</tr>';
    }
    return h + '</table></span>';
  }

  // Real 3x3 matrix operations (column-vector convention)
  function mul3v(M, v) {
    return [
      M[0][0] * v[0] + M[0][1] * v[1] + M[0][2] * v[2],
      M[1][0] * v[0] + M[1][1] * v[1] + M[1][2] * v[2],
      M[2][0] * v[0] + M[2][1] * v[1] + M[2][2] * v[2]
    ];
  }

  function det3(M) {
    return (
      M[0][0] * (M[1][1] * M[2][2] - M[1][2] * M[2][1]) -
      M[0][1] * (M[1][0] * M[2][2] - M[1][2] * M[2][0]) +
      M[0][2] * (M[1][0] * M[2][1] - M[1][1] * M[2][0])
    );
  }

  function rankMatrix(M) {
    const m = M.length, n = M[0].length;
    const A = M.map((r) => r.slice());
    let rank = 0;
    const tol = 1e-12 * Math.max(...M.flat().map(Math.abs));
    for (let col = 0; col < n && rank < m; col++) {
      let piv = rank;
      for (let r = rank + 1; r < m; r++) {
        if (Math.abs(A[r][col]) > Math.abs(A[piv][col])) piv = r;
      }
      if (Math.abs(A[piv][col]) <= tol) continue;
      const tmp = A[rank]; A[rank] = A[piv]; A[piv] = tmp;
      const pv = A[rank][col];
      for (let r = rank + 1; r < m; r++) {
        const f = A[r][col] / pv;
        for (let c = col; c < n; c++) A[r][c] -= f * A[rank][c];
      }
      rank++;
    }
    return rank;
  }

  // Real 2x2 column-vector multiplication: A = [[a,b],[c,d]], v = (x,y) -> (ax+by, cx+dy)
  function mul2v(A, v) {
    return [A[0][0] * v[0] + A[0][1] * v[1], A[1][0] * v[0] + A[1][1] * v[1]];
  }
  function det2(A) { return A[0][0] * A[1][1] - A[0][1] * A[1][0]; }

  // Exact analytic 2x2 SVD for real-time ellipse visualization
  function svd2x2(A) {
    const a = A[0][0], b = A[0][1], c = A[1][0], d = A[1][1];
    const g11 = a * a + c * c, g12 = a * b + c * d, g22 = b * b + d * d;
    const tr = g11 + g22;
    const disc = Math.sqrt(Math.max(0, (g11 - g22) * (g11 - g22) + 4 * g12 * g12));
    const l1 = Math.max(0, 0.5 * (tr + disc));
    const l2 = Math.max(0, 0.5 * (tr - disc));
    const s1 = Math.sqrt(l1), s2 = Math.sqrt(l2);
    const theta = Math.abs(g12) < 1e-10 ? (g11 >= g22 ? 0 : Math.PI / 2) : 0.5 * Math.atan2(2 * g12, g11 - g22);
    const v1 = [Math.cos(theta), Math.sin(theta)];
    const v2 = [-Math.sin(theta), Math.cos(theta)];
    const av1 = mul2v(A, v1);
    const av2 = mul2v(A, v2);
    const u1 = s1 > 1e-8 ? [av1[0] / s1, av1[1] / s1] : [1, 0];
    const u2 = s2 > 1e-8 ? [av2[0] / s2, av2[1] / s2] : [-u1[1], u1[0]];
    return { s1, s2, u1, u2, v1, v2, rank: (s1 > 1e-6 ? 1 : 0) + (s2 > 1e-6 ? 1 : 0) };
  }

  // Ordinary least squares line y = C + Dt
  function fitLineOLS(pts) {
    let n = pts.length, st = 0, sy = 0, stt = 0, sty = 0;
    pts.forEach(([t, y]) => { st += t; sy += y; stt += t * t; sty += t * y; });
    const det = n * stt - st * st;
    if (Math.abs(det) < 1e-9) return { C: 0, D: 0, sse: 0 };
    const C = (stt * sy - st * sty) / det;
    const D = (n * sty - st * sy) / det;
    let sse = 0;
    pts.forEach(([t, y]) => { const r = y - (C + D * t); sse += r * r; });
    return { C, D, sse };
  }
