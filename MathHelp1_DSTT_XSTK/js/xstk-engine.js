/* ==========================================================================
   MathHelp — Động cơ tính toán Xác suất thống kê. Không đụng tới DOM.
   Hàm phân phối dùng gamma và beta không đầy đủ (chuỗi và liên phân số), sai số
   tuyệt đối dưới 1e-10 trong phạm vi hỗ trợ. Hàm ném Error kèm trường "field"
   khi đầu vào không hợp lệ, để giao diện báo lỗi đúng chỗ.
   ========================================================================== */
(function (global) {
  'use strict';

  const LIMITS = { n: 1000, lambda: 500, rows: 500 };

  function fail(message, field) {
    throw Object.assign(new Error(message), { field });
  }
  const need = (ok, message, field) => { if (!ok) fail(message, field); };
  const isProb = p => Number.isFinite(p) && p >= 0 && p <= 1;

  /* -------------------- Hàm đặc biệt -------------------- */
  // Lanczos (g = 7, 9 hệ số).
  const LANCZOS = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313,
    -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
  function lnGamma(x) {
    if (x < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * x)) - lnGamma(1 - x);
    const y = x - 1;
    let sum = LANCZOS[0];
    for (let i = 1; i < 9; i++) sum += LANCZOS[i] / (y + i);
    const t = y + 7.5;
    return 0.5 * Math.log(2 * Math.PI) + (y + 0.5) * Math.log(t) - t + Math.log(sum);
  }
  const lnChoose = (n, k) => lnGamma(n + 1) - lnGamma(k + 1) - lnGamma(n - k + 1);

  // Tổ hợp và chỉnh hợp chính xác khi kết quả còn nằm trong số nguyên an toàn.
  function choose(n, k) {
    if (k < 0 || k > n) return 0;
    let value = 1;
    for (let i = 1; i <= Math.min(k, n - k); i++) value = value * (n - Math.min(k, n - k) + i) / i;
    return value < Number.MAX_SAFE_INTEGER ? Math.round(value) : value;
  }
  function permutations(n, k) {
    let value = 1;
    for (let i = 0; i < k; i++) value *= n - i;
    return value;
  }

  // P(a, x) và Q(a, x) = 1 − P, tính trực tiếp phía nhỏ để đuôi phân phối không bị mất chữ số.
  function gammaPQ(a, x) {
    if (x <= 0) return [0, 1];
    const front = Math.exp(a * Math.log(x) - x - lnGamma(a));
    if (x < a + 1) {
      let term = 1 / a, sum = term;
      for (let n = 1; n < 10000 && term > sum * 1e-17; n++) sum += term *= x / (a + n);
      return [front * sum, 1 - front * sum];
    }
    let b = x + 1 - a, c = 1e300, d = 1 / b, h = d;
    for (let i = 1; i < 10000; i++) {
      const an = -i * (i - a);
      b += 2;
      d = 1 / (an * d + b || 1e-300);
      c = b + an / c || 1e-300;
      h *= d * c;
      if (Math.abs(d * c - 1) < 1e-16) break;
    }
    return [1 - front * h, front * h];
  }

  function betaCF(a, b, x) {
    let c = 1, d = 1 / (1 - (a + b) * x / (a + 1) || 1e-300), h = d;
    for (let m = 1; m < 10000; m++) {
      let an = m * (b - m) * x / ((a + 2 * m - 1) * (a + 2 * m));
      d = 1 / (1 + an * d || 1e-300);
      c = 1 + an / c || 1e-300;
      h *= d * c;
      an = -(a + m) * (a + b + m) * x / ((a + 2 * m) * (a + 2 * m + 1));
      d = 1 / (1 + an * d || 1e-300);
      c = 1 + an / c || 1e-300;
      h *= d * c;
      if (Math.abs(d * c - 1) < 1e-15) break;
    }
    return h;
  }
  function betaI(a, b, x) {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    const front = Math.exp(lnGamma(a + b) - lnGamma(a) - lnGamma(b) + a * Math.log(x) + b * Math.log1p(-x));
    return x < (a + 1) / (a + b + 2) ? front * betaCF(a, b, x) / a : 1 - front * betaCF(b, a, 1 - x) / b;
  }

  /* -------------------- Phân phối chuẩn và Student -------------------- */
  const normalPdf = (x, mu = 0, sigma = 1) =>
    Math.exp(-0.5 * ((x - mu) / sigma) ** 2) / (sigma * Math.sqrt(2 * Math.PI));
  function normalCdf(x, mu = 0, sigma = 1) {
    const z = (x - mu) / sigma;
    if (z === Infinity) return 1;
    if (z === -Infinity) return 0;
    const [p, q] = gammaPQ(0.5, z * z / 2);
    return z < 0 ? q / 2 : 0.5 + p / 2;
  }
  const tPdf = (t, df) =>
    Math.exp(lnGamma((df + 1) / 2) - lnGamma(df / 2) - (df + 1) / 2 * Math.log1p(t * t / df)) / Math.sqrt(df * Math.PI);
  function tCdf(t, df) {
    const tail = betaI(df / 2, 0.5, df / (df + t * t)) / 2;
    return t < 0 ? tail : 1 - tail;
  }
  // Nghịch đảo bằng chia đôi trên miền âm, nơi hàm phân phối còn đủ chữ số.
  function invert(cdf, p) {
    if (p === 0.5) return 0;
    if (p > 0.5) return -invert(cdf, 1 - p);
    let low = -1;
    while (cdf(low) > p) low *= 2;
    let high = 0;
    for (let i = 0; i < 200 && high - low > 1e-14 * Math.max(1, -low); i++) {
      const mid = (low + high) / 2;
      if (cdf(mid) > p) high = mid;
      else low = mid;
    }
    return (low + high) / 2;
  }
  function normalInv(p, mu = 0, sigma = 1) {
    need(p > 0 && p < 1, 'Xác suất phải nằm giữa 0 và 1.');
    return mu + sigma * invert(normalCdf, p);
  }
  function tInv(p, df) {
    need(p > 0 && p < 1, 'Xác suất phải nằm giữa 0 và 1.');
    return invert(t => tCdf(t, df), p);
  }

  /* -------------------- Phân phối rời rạc -------------------- */
  const whole = (value, max) => Number.isInteger(value) && value >= 0 && value <= max;

  function binomialPmf(k, n, p) {
    if (!Number.isInteger(k) || k < 0 || k > n) return 0;
    if (p === 0) return k === 0 ? 1 : 0;
    if (p === 1) return k === n ? 1 : 0;
    // Với n nhỏ, nhân trực tiếp cho kết quả đúng tới chữ số cuối.
    if (n <= 50) return choose(n, k) * p ** k * (1 - p) ** (n - k);
    return Math.exp(lnChoose(n, k) + k * Math.log(p) + (n - k) * Math.log1p(-p));
  }
  function poissonPmf(k, lambda) {
    if (!Number.isInteger(k) || k < 0) return 0;
    if (lambda === 0) return k === 0 ? 1 : 0;
    return Math.exp(k * Math.log(lambda) - lambda - lnGamma(k + 1));
  }
  function hypergeomPmf(x, N, n, k) {
    if (!Number.isInteger(x) || x < Math.max(0, n - N + k) || x > Math.min(n, k)) return 0;
    return Math.exp(lnChoose(k, x) + lnChoose(N - k, n - x) - lnChoose(N, n));
  }

  // Đối tượng phân phối dùng chung cho công cụ, mô phỏng trong bài và trang giới thiệu.
  function distribution(type, params) {
    if (type === 'binomial') {
      const { n, p } = params;
      need(whole(n, LIMITS.n) && n >= 1, 'n phải là số nguyên từ 1 đến ' + LIMITS.n + '.', 'n');
      need(isProb(p), 'p phải nằm trong đoạn [0; 1].', 'p');
      const pmf = k => binomialPmf(k, n, p);
      return discrete({ type, pmf, max: n, mean: n * p, variance: n * p * (1 - p) });
    }
    if (type === 'poisson') {
      const { lambda } = params;
      need(Number.isFinite(lambda) && lambda > 0 && lambda <= LIMITS.lambda, 'λ phải lớn hơn 0 và không quá ' + LIMITS.lambda + '.', 'lambda');
      const pmf = k => poissonPmf(k, lambda);
      const cdf = k => (k < 0 ? 0 : gammaPQ(Math.floor(k) + 1, lambda)[1]);
      const sf = k => (k < 0 ? 1 : gammaPQ(Math.floor(k) + 1, lambda)[0]);
      return discrete({ type, pmf, cdf, sf, max: Infinity, mean: lambda, variance: lambda });
    }
    const { mu, sigma } = params;
    need(Number.isFinite(mu), 'μ phải là một số.', 'mu');
    need(Number.isFinite(sigma) && sigma > 0, 'σ phải lớn hơn 0.', 'sigma');
    const between = (a, b) => {
      const za = (a - mu) / sigma, zb = (b - mu) / sigma;
      return za > 0 ? normalCdf(-za) - normalCdf(-zb) : normalCdf(zb) - normalCdf(za);
    };
    return { type, continuous: true, mean: mu, variance: sigma * sigma, pdf: x => normalPdf(x, mu, sigma), between,
      cdf: x => between(-Infinity, x), sf: x => between(x, Infinity),
      lo: mu - 4 * sigma, hi: mu + 4 * sigma, sample: rng => mu + sigma * normalInv(rng()) };
  }

  function discrete(d) {
    const sum = (a, b) => {
      let total = 0;
      for (let k = Math.max(0, a); k <= b; k++) total += d.pmf(k);
      return Math.min(1, total);
    };
    const sd = Math.sqrt(d.variance);
    const lo = Math.max(0, Math.floor(d.mean - 5 * sd - 2));
    const hi = Math.min(d.max, Math.ceil(d.mean + 5 * sd + 3));
    // Cộng phía có ít số hạng trước để đuôi nhỏ không bị mất chữ số.
    const cdf = d.cdf || (k => (k >= d.max ? 1 : k <= d.mean ? sum(0, Math.floor(k)) : 1 - sum(Math.floor(k) + 1, d.max)));
    const sf = d.sf || (k => (k < 0 ? 1 : k > d.mean ? sum(Math.floor(k) + 1, d.max) : 1 - sum(0, Math.floor(k))));
    const between = (a, b) => (a > b ? 0 : b === Infinity ? sf(a - 1) : sum(a, Math.min(b, d.max)));
    const sample = rng => {
      const u = rng();
      let total = cdf(lo - 1), k = lo;
      while ((total += d.pmf(k)) < u && k < hi) k++;
      return k;
    };
    return { ...d, continuous: false, cdf, sf, between, lo, hi, sample };
  }

  /* -------------------- Xác suất có điều kiện -------------------- */
  function bayes(pA, pBA, pBnA) {
    need(isProb(pA), 'P(A) phải nằm trong đoạn [0; 1].', 'pA');
    need(isProb(pBA), 'P(B|A) phải nằm trong đoạn [0; 1].', 'pBA');
    need(isProb(pBnA), 'P(B|Aᶜ) phải nằm trong đoạn [0; 1].', 'pBnA');
    const joint = { AB: pA * pBA, AnB: pA * (1 - pBA), nAB: (1 - pA) * pBnA, nAnB: (1 - pA) * (1 - pBnA) };
    const pB = joint.AB + joint.nAB;
    return { joint, pB, pAB: pB > 0 ? joint.AB / pB : null, pAnB: pB < 1 ? joint.AnB / (1 - pB) : null };
  }

  // Bảng xác suất đồng thời f(x, y): biên duyên, kỳ vọng, hiệp phương sai và hệ số tương quan.
  function joint(xs, ys, f) {
    const g = f.map(row => row.reduce((s, v) => s + v, 0));
    const h = ys.map((_, j) => f.reduce((s, row) => s + row[j], 0));
    const mean = (values, probs, power = 1) => values.reduce((s, v, i) => s + v ** power * probs[i], 0);
    const ex = mean(xs, g), ey = mean(ys, h);
    const exy = xs.reduce((s, x, i) => s + ys.reduce((r, y, j) => r + x * y * f[i][j], 0), 0);
    const vx = mean(xs, g, 2) - ex * ex, vy = mean(ys, h, 2) - ey * ey;
    const cov = exy - ex * ey;
    const rho = vx > 1e-15 && vy > 1e-15 ? cov / Math.sqrt(vx * vy) : null;
    const independent = f.every((row, i) => row.every((v, j) => Math.abs(v - g[i] * h[j]) < 1e-9));
    return { g, h, ex, ey, exy, vx, vy, cov, rho, independent };
  }

  /* -------------------- Dữ liệu mẫu -------------------- */
  // Mỗi dòng một quan sát. Hai cột ngăn bằng tab hoặc dấu chấm phẩy, vì dấu phẩy là dấu thập phân.
  function parseData(text, columns, parseNumber) {
    const lines = String(text).split(/\r?\n/).map((line, i) => ({ line: line.trim(), no: i + 1 })).filter(item => item.line);
    need(lines.length, 'Chưa có dữ liệu. Hãy nhập mỗi quan sát một dòng.', 'data');
    need(lines.length <= LIMITS.rows, 'Chỉ hỗ trợ tối đa ' + LIMITS.rows + ' dòng.', 'data');
    return lines.map(({ line, no }) => {
      const cells = line.split(/[\t;]/).map(cell => cell.trim());
      need(cells.length === columns, columns === 1
        ? 'Dòng ' + no + ' có ' + cells.length + ' cột. Kiểu này chỉ nhận một số trên mỗi dòng.'
        : 'Dòng ' + no + ' cần đúng hai số, ngăn bằng phím Tab hoặc dấu chấm phẩy. Hai cột phải dài bằng nhau.', 'data');
      return cells.map(cell => {
        const parsed = parseNumber(cell);
        need(parsed.ok, 'Dòng ' + no + ': “' + cell.slice(0, 20) + '” không phải là số hợp lệ.', 'data');
        return parsed.value;
      });
    });
  }

  function expandFrequencies(rows) {
    let total = 0;
    for (const [, count] of rows) {
      need(Number.isInteger(count) && count >= 0, 'Tần số phải là số nguyên không âm.', 'data');
      total += count;
    }
    need(total > 0, 'Tổng tần số phải lớn hơn 0.', 'data');
    need(total <= 100000, 'Tổng tần số tối đa là 100000.', 'data');
    return rows.flatMap(([value, count]) => Array(count).fill(value));
  }

  // Tứ phân vị nội suy tuyến tính tại vị trí (n − 1)q, giống QUARTILE.INC của Excel.
  function quantile(sorted, q) {
    const at = (sorted.length - 1) * q, i = Math.floor(at);
    return sorted[i] + (at - i) * ((sorted[i + 1] ?? sorted[i]) - sorted[i]);
  }

  function describe(values) {
    need(values.length > 0, 'Chưa có dữ liệu.', 'data');
    need(values.every(Number.isFinite), 'Dữ liệu chứa giá trị không phải số hữu hạn.', 'data');
    const n = values.length, sorted = values.slice().sort((a, b) => a - b);
    const sum = values.reduce((s, v) => s + v, 0), mean = sum / n;
    const ss = sorted[0] === sorted[n - 1] ? 0 : values.reduce((s, v) => s + (v - mean) ** 2, 0);
    const counts = new Map();
    for (const v of sorted) counts.set(v, (counts.get(v) || 0) + 1);
    const top = Math.max(...counts.values());
    const q1 = quantile(sorted, 0.25), q3 = quantile(sorted, 0.75);
    const fence = [q1 - 1.5 * (q3 - q1), q3 + 1.5 * (q3 - q1)];
    return {
      n, sum, mean, sorted, counts, ss, median: quantile(sorted, 0.5), q1, q3, min: sorted[0], max: sorted[n - 1],
      modes: top > 1 && counts.size > 1 || counts.size === 1 ? [...counts].filter(([, c]) => c === top).map(([v]) => v) : [],
      outliers: sorted.filter(v => v < fence[0] || v > fence[1]),
      varPop: ss / n, sdPop: Math.sqrt(ss / n),
      varSample: n > 1 ? ss / (n - 1) : null, sdSample: n > 1 ? Math.sqrt(ss / (n - 1)) : null
    };
  }

  function regression(xs, ys) {
    need(xs.length === ys.length, 'Hai cột phải dài bằng nhau.', 'data');
    need(xs.length >= 2, 'Cần ít nhất hai cặp số.', 'data');
    const dx = describe(xs), dy = describe(ys), n = xs.length;
    const sxy = xs.reduce((s, x, i) => s + (x - dx.mean) * (ys[i] - dy.mean), 0);
    const base = { n, xBar: dx.mean, yBar: dy.mean, sxx: dx.ss, syy: dy.ss, sxy, sumX2: xs.reduce((s, x) => s + x * x, 0) };
    if (dx.ss === 0) return { ...base, slope: null, intercept: null, r: null, r2: null };
    const slope = sxy / dx.ss, intercept = dy.mean - slope * dx.mean;
    const fitted = xs.map(x => intercept + slope * x);
    const residuals = ys.map((y, i) => y - fitted[i]);
    const sse = residuals.reduce((s, e) => s + e * e, 0);
    const r = dy.ss === 0 ? null : Math.max(-1, Math.min(1, sxy / Math.sqrt(dx.ss * dy.ss)));
    return { ...base, slope, intercept, fitted, residuals, sse, r, r2: r === null ? null : r * r,
      s: n > 2 ? Math.sqrt(sse / (n - 2)) : null };
  }

  // Bài 14: khoảng tin cậy cho α, β, trung bình của Y và khoảng dự đoán tại x0.
  function regressionIntervals(fit, conf, x0) {
    need(fit.n > 2 && fit.slope !== null, 'Cần ít nhất ba cặp số và các x không trùng nhau hết.', 'data');
    const df = fit.n - 2, crit = tInv((1 + checkConf(conf)) / 2, df);
    const make = (center, se) => ({ center, margin: crit * se, lo: center - crit * se, hi: center + crit * se });
    const h = 1 / fit.n + (x0 - fit.xBar) ** 2 / fit.sxx, y0 = fit.intercept + fit.slope * x0;
    return { df, crit, y0,
      beta: make(fit.slope, fit.s / Math.sqrt(fit.sxx)),
      alpha: make(fit.intercept, fit.s * Math.sqrt(fit.sumX2 / (fit.n * fit.sxx))),
      mean: make(y0, fit.s * Math.sqrt(h)), predict: make(y0, fit.s * Math.sqrt(1 + h)) };
  }

  /* -------------------- Ước lượng và kiểm định -------------------- */
  function checkConf(conf) {
    need(Number.isFinite(conf) && conf >= 0.5 && conf <= 0.9999, 'Độ tin cậy phải từ 50% đến 99,99%.', 'conf');
    return conf;
  }
  function checkAlpha(alpha) {
    need(Number.isFinite(alpha) && alpha > 0 && alpha <= 0.5, 'Mức ý nghĩa α phải lớn hơn 0 và không quá 0,5.', 'alpha');
    return alpha;
  }
  const checkSize = (n, field, min = 1) =>
    need(Number.isInteger(n) && n >= min && n <= 1e7, 'Cỡ mẫu phải là số nguyên từ ' + min + ' trở lên.', field);
  const checkCount = (x, n, field) =>
    need(Number.isInteger(x) && x >= 0 && x <= n, 'Số phần tử phải là số nguyên từ 0 đến cỡ mẫu.', field);

  const critical = (dist, df, p) => (dist === 't' ? tInv(p, df) : normalInv(p));
  const cdfOf = (dist, df) => (dist === 't' ? x => tCdf(x, df) : x => normalCdf(x));

  function interval(center, se, conf, dist, df) {
    const crit = critical(dist, df, (1 + checkConf(conf)) / 2);
    return { center, se, dist, df, crit, conf, margin: crit * se, lo: center - crit * se, hi: center + crit * se };
  }

  // side: 'two' | 'right' | 'left', tương ứng H₁: ≠, >, <.
  function decide(stat, dist, df, alpha, side) {
    checkAlpha(alpha);
    const cdf = cdfOf(dist, df);
    const left = cdf(stat), right = cdf(-stat);
    const pValue = side === 'two' ? Math.min(1, 2 * Math.min(left, right)) : side === 'right' ? right : left;
    const crit = critical(dist, df, 1 - (side === 'two' ? alpha / 2 : alpha));
    const reject = side === 'two' ? Math.abs(stat) >= crit : side === 'right' ? stat >= crit : stat <= -crit;
    return { stat, dist, df, alpha, side, pValue, crit, reject };
  }

  function meanInterval({ n, mean, sd, known, conf }) {
    checkSize(n, 'n', known ? 1 : 2);
    need(Number.isFinite(mean), 'Trung bình mẫu phải là một số.', 'mean');
    need(Number.isFinite(sd) && sd > 0, 'Độ lệch chuẩn phải lớn hơn 0.', 'sd');
    return interval(mean, sd / Math.sqrt(n), conf, known ? 'z' : 't', known ? undefined : n - 1);
  }
  function proportionInterval({ n, x, conf }) {
    checkSize(n, 'n');
    checkCount(x, n, 'x');
    const p = x / n, wald = interval(p, Math.sqrt(p * (1 - p) / n), conf, 'z');
    const z2 = wald.crit ** 2, center = (p + z2 / (2 * n)) / (1 + z2 / n);
    const margin = wald.crit / (1 + z2 / n) * Math.sqrt(p * (1 - p) / n + z2 / (4 * n * n));
    return { p, wald, wilson: { center, margin, lo: Math.max(0, center - margin), hi: Math.min(1, center + margin) } };
  }
  function meanTest({ n, mean, sd, known, mu0, alpha, side }) {
    checkSize(n, 'n', known ? 1 : 2);
    need(Number.isFinite(mean), 'Trung bình mẫu phải là một số.', 'mean');
    need(Number.isFinite(sd) && sd > 0, 'Độ lệch chuẩn phải lớn hơn 0.', 'sd');
    need(Number.isFinite(mu0), 'Giá trị μ₀ phải là một số.', 'mu0');
    const se = sd / Math.sqrt(n);
    return { se, ...decide((mean - mu0) / se, known ? 'z' : 't', known ? undefined : n - 1, alpha, side) };
  }
  function proportionTest({ n, x, p0, alpha, side }) {
    checkSize(n, 'n');
    checkCount(x, n, 'x');
    need(p0 > 0 && p0 < 1, 'p₀ phải lớn hơn 0 và nhỏ hơn 1.', 'p0');
    const p = x / n, se = Math.sqrt(p0 * (1 - p0) / n);
    return { p, se, ...decide((p - p0) / se, 'z', undefined, alpha, side) };
  }
  // Hai mẫu độc lập. method: 'known' (biết σ), 'pooled' (σ₁ = σ₂, mẫu nhỏ), 'large' (n₁, n₂ ≥ 30).
  function twoMeans({ n1, mean1, sd1, n2, mean2, sd2, method, d0 = 0, alpha, side }) {
    checkSize(n1, 'n1', method === 'known' ? 1 : 2);
    checkSize(n2, 'n2', method === 'known' ? 1 : 2);
    need(Number.isFinite(mean1), 'Trung bình mẫu 1 phải là một số.', 'mean1');
    need(Number.isFinite(mean2), 'Trung bình mẫu 2 phải là một số.', 'mean2');
    need(Number.isFinite(sd1) && sd1 > 0, 'Độ lệch chuẩn phải lớn hơn 0.', 'sd1');
    need(Number.isFinite(sd2) && sd2 > 0, 'Độ lệch chuẩn phải lớn hơn 0.', 'sd2');
    need(Number.isFinite(d0), 'd₀ phải là một số.', 'd0');
    need(method !== 'large' || (n1 >= 30 && n2 >= 30), 'Phương pháp mẫu lớn cần cả hai cỡ mẫu từ 30 trở lên.', n1 < 30 ? 'n1' : 'n2');
    const pooled = method === 'pooled', df = pooled ? n1 + n2 - 2 : undefined;
    const sp = pooled ? Math.sqrt(((n1 - 1) * sd1 ** 2 + (n2 - 1) * sd2 ** 2) / df) : null;
    const se = pooled ? sp * Math.sqrt(1 / n1 + 1 / n2) : Math.sqrt(sd1 ** 2 / n1 + sd2 ** 2 / n2);
    const diff = mean1 - mean2, dist = pooled ? 't' : 'z';
    const test = decide((diff - d0) / se, dist, df, alpha, side);
    return { diff, sp, se, ...test, interval: interval(diff, se, 1 - alpha, dist, df) };
  }
  function twoProportions({ n1, x1, n2, x2, alpha, side }) {
    checkSize(n1, 'n1'); checkCount(x1, n1, 'x1');
    checkSize(n2, 'n2'); checkCount(x2, n2, 'x2');
    const p1 = x1 / n1, p2 = x2 / n2, p = (x1 + x2) / (n1 + n2);
    need(p > 0 && p < 1, 'Hai mẫu cùng có tỷ lệ 0 hoặc cùng có tỷ lệ 1 nên không tính được thống kê z.', 'x1');
    const se = Math.sqrt(p * (1 - p) * (1 / n1 + 1 / n2));
    return { p1, p2, p, diff: p1 - p2, se, ...decide((p1 - p2) / se, 'z', undefined, alpha, side),
      interval: interval(p1 - p2, Math.sqrt(p1 * (1 - p1) / n1 + p2 * (1 - p2) / n2), 1 - alpha, 'z') };
  }

  /* -------------------- Số ngẫu nhiên có seed (mulberry32) -------------------- */
  function rng(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return (((t ^ (t >>> 14)) >>> 0) + 0.5) / 4294967296;
    };
  }

  const api = { LIMITS, lnGamma, choose, permutations, normalPdf, normalCdf, normalInv, tPdf, tCdf, tInv,
    binomialPmf, poissonPmf, hypergeomPmf, distribution, bayes, joint, parseData, expandFrequencies, quantile, describe,
    regression, regressionIntervals, meanInterval, proportionInterval, meanTest, proportionTest, twoMeans, twoProportions, rng };
  global.XstkEngine = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof window === 'undefined' ? globalThis : window);
