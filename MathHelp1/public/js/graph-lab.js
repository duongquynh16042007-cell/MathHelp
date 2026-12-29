/* ==========================================================================
   MathHelp — Đồ thị chỉnh được trong phần Tiện ích
   LABS[mã bài] = { params, build }:
     params: danh sách [tên, nhãn, nhỏ nhất, lớn nhất, bước, giá trị đầu] hoặc [tên, nhãn, { giá trị: chữ hiện ra }, giá trị đầu].
     build(p): nhận giá trị các tham số, trả về { caption, facts, plot | surface } để lesson-kit.js vẽ.
   Tệp này không dùng document ở mức ngoài cùng nên kiểm thử được bằng Node.
   ========================================================================== */
(function (global) {
  'use strict';

  const Kit = global.MathHelpLessonKit;
  const { PI, cos, sin, sqrt, abs, exp, log, max, min, hypot } = Math;
  const TURN = 2 * PI;
  const DEG = PI / 180;

  /* -------------------- Viết số và công thức -------------------- */
  function num(v, digits = 3) {
    if (v === Infinity) return '+∞';
    if (v === -Infinity) return '−∞';
    if (!Number.isFinite(v)) return 'không xác định';
    const text = String(Number(v.toFixed(digits)) || 0);
    return text.replace('.', ',').replace('-', '−');
  }
  const point = (x, y) => '(' + num(x, 2) + '; ' + num(y, 2) + ')';
  const pct = (v) => num(v * 100, 2) + '%';

  /** expr([[1, 'x³'], [-2, 'x'], [1, '']]) → "x³ − 2x + 1" */
  function expr(terms) {
    const parts = terms.filter(([c]) => num(c) !== '0');
    if (!parts.length) return '0';
    return parts.map(([c, name], i) => {
      const size = num(abs(c)) === '1' && name ? name : num(abs(c)) + name;
      return (i ? (c < 0 ? ' − ' : ' + ') : c < 0 ? '−' : '') + size;
    }).join('');
  }

  /* -------------------- Công cụ tính -------------------- */
  function bisect(f, a, b) {
    let lo = a;
    let hi = b;
    const rising = f(b) > f(a);
    for (let i = 0; i < 70; i++) {
      const m = (lo + hi) / 2;
      if ((f(m) > 0) === rising) hi = m; else lo = m;
    }
    return (lo + hi) / 2;
  }
  function integrate(f, a, b, n = 400) { // Simpson
    const h = (b - a) / n;
    let s = f(a) + f(b);
    for (let i = 1; i < n; i++) s += f(a + i * h) * (i % 2 ? 4 : 2);
    return (s * h) / 3;
  }
  const normal = (mean, sd) => (x) => exp(-((x - mean) ** 2) / (2 * sd * sd)) / (sd * sqrt(TURN));
  const phi = normal(0, 1);
  const Phi = (z) => (z > 8 ? 1 : z < -8 ? 0 : 0.5 + integrate(phi, 0, z));
  const zUpper = (tail) => bisect((z) => tail - (1 - Phi(z)), 0, 8);         // P(Z > z) = tail
  const t3cdf = (t) => 0.5 + (t / sqrt(3) / (1 + (t * t) / 3) + Math.atan(t / sqrt(3))) / PI; // Student, 3 bậc tự do
  const t3Upper = (tail) => bisect((t) => t3cdf(t) - (1 - tail), 0, 400);

  /** Dãy số chuẩn N(0, 1) cố định theo hạt giống: kéo thanh trượt thì các điểm không nhảy lung tung. */
  function randomNormals(seed, count) {
    let s = (seed * 7919 + 12345) >>> 0;
    const next = () => {
      s = (s + 0x6d2b79f5) >>> 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    return Array.from({ length: count }, () => sqrt(-2 * log(1 - next())) * cos(TURN * next()));
  }

  /* -------------------- Mảnh ghép hình -------------------- */
  const ellipse = (cx, cy, rx, ry, c, dash) => ({ p: (t) => [cx + rx * cos(t), cy + ry * sin(t)], from: 0, to: TURN, c, dash });
  const plot = (x, y, rest) => Object.assign({ grid: true, x, y }, rest);
  const vline = (x, y, c = 'ink') => [[x, 0], [x, y], c, 1];
  /** Đường thẳng ax + by = k, kéo dài hết khung hình. */
  function straight(a, b, k, c, dash) {
    const n = hypot(a, b);
    const [px, py] = [(a * k) / (n * n), (b * k) / (n * n)];
    return [[px - (b / n) * 60, py + (a / n) * 60], [px + (b / n) * 60, py - (a / n) * 60], c, dash];
  }
  const ring = (r, z, c) => ({ p: (t) => [r * cos(t), r * sin(t), z], from: 0, to: TURN, c });

  const LABS = {
    /* ==================== Giải tích một biến ==================== */
    28: {
      params: [['a', 'Vị trí lỗ hổng a', -5, 5, 0.1, 3], ['k', 'Hệ số k', -2, 2, 0.1, 1], ['h', 'Khoảng cách tới a (h)', -2, 2, 0.01, 1]],
      build: ({ a, k, h }) => {
        const f = (x) => k * (x + a);
        const x = a + h;
        return {
          caption: 'y = ' + (k === 1 ? '' : num(k) + '·') + '(x² − ' + num(a * a) + ')/(x − ' + (a < 0 ? '(' + num(a) + ')' : num(a)) + '). Kéo h về 0 để thấy giá trị hàm tiến tới giới hạn.',
          facts: [['Giới hạn khi x → a', num(f(a))], ['Giá trị tại x = a', 'không xác định'], ['f(a + h) = f(' + num(x) + ')', h === 0 ? 'không xác định' : num(f(x))]],
          plot: plot([-6, 6], [-13, 13], {
            curves: [{ f }], segs: [vline(a, f(a)), [[0, f(a)], [a, f(a)], 'ink', 1]],
            points: (h === 0 ? [] : [[x, f(x)]]).concat([[a, f(a), point(a, f(a)), true]])
          })
        };
      }
    },
    29: {
      params: [['p', 'Hệ số p', -4, 4, 0.1, 1], ['q', 'Hệ số q', -4, 4, 0.1, -1], ['a', 'Đầu mút a', -3, 3, 0.1, 0], ['b', 'Đầu mút b', -3, 3, 0.1, 1]],
      build: ({ p, q, a, b }) => {
        const f = (x) => x ** 3 + p * x + q;
        const change = f(a) * f(b) < 0;
        const root = change ? bisect(f, min(a, b), max(a, b)) : null;
        return {
          caption: 'f(x) = ' + expr([[1, 'x³'], [p, 'x'], [q, '']]) + '. Hai đầu mút trái dấu thì đồ thị liên tục phải cắt trục Ox ở giữa.',
          facts: [['f(a)', num(f(a))], ['f(b)', num(f(b))], ['Kết luận', change ? 'trái dấu, chắc chắn có nghiệm' : 'chưa kết luận được'], ['Một nghiệm', change ? 'x ≈ ' + num(root, 4) : '–']],
          plot: plot([-3.2, 3.2], [-7, 7], {
            curves: [{ f }], segs: [vline(a, f(a)), vline(b, f(b))],
            points: [[a, f(a), 'f(a)'], [b, f(b), 'f(b)']].concat(change ? [[root, 0, 'nghiệm', true, true]] : [])
          })
        };
      }
    },
    30: {
      params: [['a', 'Hệ số a của x³', -2, 2, 0.1, 1], ['b', 'Hệ số b của x²', -4, 4, 0.1, 0], ['c', 'Hệ số c của x', -6, 6, 0.1, -2], ['x0', 'Tiếp điểm x₀', -3, 3, 0.05, 2]],
      build: ({ a, b, c, x0 }) => {
        const f = (x) => a * x ** 3 + b * x * x + c * x;
        const slope = 3 * a * x0 * x0 + 2 * b * x0 + c;
        const m = f(x0) - slope * x0;
        return {
          caption: 'Đường nét đứt là tiếp tuyến của y = ' + expr([[a, 'x³'], [b, 'x²'], [c, 'x']]) + ' tại x = ' + num(x0) + '.',
          facts: [['f(x₀)', num(f(x0))], ['Hệ số góc f′(x₀)', num(slope)], ['Tiếp tuyến', 'y = ' + expr([[slope, 'x'], [m, '']])], ['Tại x₀ hàm đang', abs(slope) < 1e-9 ? 'nằm ngang' : slope > 0 ? 'tăng' : 'giảm']],
          plot: plot([-4, 4], [-12, 12], { curves: [{ f }, { f: (x) => slope * x + m, dash: true, c: 'b' }], points: [[x0, f(x0), point(x0, f(x0))]] })
        };
      }
    },
    31: {
      params: [['a', 'Cơ số a', 0.2, 5, 0.01, 2.72], ['x0', 'Điểm x₀ trên aˣ', -2, 2, 0.05, 1]],
      build: ({ a, x0 }) => {
        const y0 = a ** x0;
        const flat = abs(a - 1) < 1e-9; // 1ˣ là hằng số nên không có hàm ngược
        const slope = y0 * log(a);
        return {
          caption: flat ? 'a = 1 thì aˣ luôn bằng 1, không có hàm ngược. Hãy đổi cơ số.' : 'Hàm ' + num(a) + 'ˣ và hàm ngược logₐx đối xứng nhau qua đường thẳng y = x.',
          facts: [['Điểm trên aˣ', point(x0, y0)], ['Điểm đối xứng', flat ? '–' : point(y0, x0)], ['Đạo hàm của aˣ tại x₀', num(slope)], ['Đạo hàm của hàm ngược', flat ? '–' : num(1 / slope)]],
          plot: plot([-6.6, 6.6], [-3, 3.4], {
            equal: true,
            curves: [{ f: (x) => a ** x }, { f: (x) => x, c: 'ink', dash: true }].concat(flat ? [] : [{ f: (x) => (x > 0 ? log(x) / log(a) : NaN), c: 'b', from: 0.001 }]),
            segs: flat ? [] : [[[x0, y0], [y0, x0], 'ink', 1]],
            points: [[x0, y0, 'aˣ']].concat(flat ? [] : [[y0, x0, 'logₐx']])
          })
        };
      }
    },
    32: {
      params: [['p', 'Hệ số p', -6, 6, 0.1, -3], ['q', 'Hệ số q', -5, 5, 0.1, 1], ['a', 'Đầu đoạn a', -4, 4, 0.1, 0], ['b', 'Cuối đoạn b', -4, 4, 0.1, 3]],
      build: (v) => {
        const { p, q } = v;
        const [a, b] = [min(v.a, v.b), max(v.a, v.b)];
        const f = (x) => x ** 3 + p * x + q;
        const r = p < 0 ? sqrt(-p / 3) : null;
        const inside = r === null ? [] : [-r, r].filter((x) => x > a && x < b);
        const all = [a, b].concat(inside).sort((s, t) => f(s) - f(t));
        const low = all[0];
        const high = all[all.length - 1];
        return {
          caption: 'f(x) = ' + expr([[1, 'x³'], [p, 'x'], [q, '']]) + ' trên [' + num(a) + '; ' + num(b) + ']. So giá trị ở hai đầu mút và ở các điểm có f′(x) = 0.',
          facts: [['Cực đại', r === null ? 'không có' : point(-r, f(-r))], ['Cực tiểu', r === null ? 'không có' : point(r, f(r))], ['Lớn nhất trên đoạn', num(f(high)) + ' tại x = ' + num(high)], ['Nhỏ nhất trên đoạn', num(f(low)) + ' tại x = ' + num(low)]],
          plot: plot([-4.3, 4.3], [-24, 24], {
            curves: [{ f, c: 'ink', dash: true }, { f, from: a, to: b }],
            points: [[low, f(low), 'nhỏ nhất'], [high, f(high), 'lớn nhất']].concat(inside.filter((x) => x !== low && x !== high).map((x) => [x, f(x)]))
          })
        };
      }
    },
    33: {
      params: [['a', 'Hệ số a của f(x) = ax + b', -3, 3, 0.1, 1], ['b', 'Hệ số b', -3, 3, 0.1, 0], ['C', 'Hằng số C', -5, 5, 0.1, 1.5]],
      build: ({ a, b, C }) => {
        const F = (x) => (a * x * x) / 2 + b * x;
        return {
          caption: 'Nguyên hàm của f(x) = ' + expr([[a, 'x'], [b, '']]) + '. Đổi C chỉ làm đồ thị dịch lên hoặc xuống.',
          facts: [['F(x)', expr([[a / 2, 'x²'], [b, 'x'], [C, '']])], ['F′(x)', expr([[a, 'x'], [b, '']])], ['F(2) − F(0)', num(F(2)) + ' (không phụ thuộc C)']],
          plot: plot([-5, 5], [-7, 9], { curves: [{ f: (x) => a * x + b, c: 'ink', dash: true }, { f: F, c: 'b' }, { f: (x) => F(x) + C }], points: [[0, C, 'C = ' + num(C)]] })
        };
      }
    },
    34: {
      params: [['n', 'Số hình chữ nhật n', 1, 80, 1, 8], ['a', 'Cận dưới a', 0, 8, 0.1, 0], ['b', 'Cận trên b', 0, 8, 0.1, 4], ['k', 'Độ gợn sóng k', 0, 2, 0.1, 1]],
      build: (v) => {
        const [a, b] = [min(v.a, v.b), max(v.a, v.b)];
        const f = (x) => 1 + v.k * sin(x) + x / 4;
        const w = (b - a) / v.n;
        const mids = Array.from({ length: v.n }, (_, i) => a + (i + 0.5) * w);
        const sum = mids.reduce((s, x) => s + f(x) * w, 0);
        const exact = (b - a) - v.k * (cos(b) - cos(a)) + (b * b - a * a) / 8;
        return {
          caption: 'y = ' + expr([[1, ''], [v.k, 'sin x']]) + ' + x/4. Tăng n để tổng các hình chữ nhật sát dần với diện tích thật.',
          facts: [['Tổng hình chữ nhật', num(sum, 5)], ['Tích phân từ ' + num(a) + ' đến ' + num(b), num(exact, 5)], ['Sai số', num(abs(sum - exact), 5)]],
          plot: plot([-0.4, 8.4], [-0.4, 5.2], { bars: w ? mids.map((x) => [x, f(x), 'b', w / 2]) : [], curves: [{ f, c: 'ink', dash: true, from: 0 }, { f, from: a, to: b }] })
        };
      }
    },
    35: {
      params: [['p', 'Số mũ p', 0.2, 4, 0.05, 2], ['B', 'Cận trên B', 1, 50, 0.5, 6]],
      build: ({ p, B }) => {
        const F = (t) => (abs(p - 1) < 1e-9 ? log(t) : (t ** (1 - p) - 1) / (1 - p));
        const right = max(8, B * 1.05);
        return {
          caption: 'Diện tích dưới y = 1/x^' + num(p) + ' từ 1 đến B. Nét đứt là 1/x để so sánh: p > 1 thì diện tích hữu hạn, p ≤ 1 thì vô hạn.',
          facts: [['Diện tích từ 1 đến ' + num(B), num(F(B), 4)], ['Khi B → +∞', p > 1 ? num(1 / (p - 1), 4) : '+∞'], ['Kết luận', p > 1 ? 'hội tụ' : 'phân kỳ']],
          plot: plot([0, right], [0, 1.7], { areas: [{ f: (x) => x ** -p, from: 1, to: B }], curves: [{ f: (x) => 1 / x, c: 'b', dash: true, from: 0.4 }, { f: (x) => x ** -p, from: 0.3 }], points: [[1, 1, '(1; 1)']] })
        };
      }
    },
    36: {
      params: [['a', 'Hệ số a', -2, 2, 0.1, 1], ['b', 'Hệ số b', -2, 2, 0.1, 1], ['k', 'Số cánh k', 1, 8, 1, 1], ['t', 'Góc φ (độ)', 0, 360, 1, 60]],
      build: ({ a, b, k, t }) => {
        const r = (u) => a + b * cos(k * u);
        const at = (u) => [r(u) * cos(u), r(u) * sin(u)];
        const size = max(1.6, (abs(a) + abs(b)) * 1.12);
        const [x, y] = at(t * DEG);
        return {
          caption: 'Đường r = ' + expr([[a, ''], [b, 'cos ' + (k === 1 ? '' : k) + 'φ']]) + '. Kéo góc φ để điểm chạy dọc theo đường. Nét đứt là đường tròn r = 1.',
          facts: [['r tại φ = ' + num(t) + '°', num(r(t * DEG))], ['Tọa độ (x; y)', point(x, y)], ['½∫r²dφ trên một vòng', num(PI * (a * a + (b * b) / 2))]],
          plot: plot([-size * 2.1, size * 2.1], [-size, size], { equal: true, params: [ellipse(0, 0, 1, 1, 'b', true), { p: at, from: 0, to: TURN }], segs: [[[0, 0], [x, y], 'c']], points: [[x, y, 'φ = ' + num(t) + '°']] })
        };
      }
    },
    37: {
      params: [['k', 'Hệ số k của y = kx²', 0.2, 3, 0.1, 1], ['m', 'Hệ số góc m', -3, 3, 0.1, 1], ['n', 'Tung độ gốc n', -2, 6, 0.1, 2]],
      build: ({ k, m, n }) => {
        const d = m * m + 4 * k * n;
        const cut = d > 1e-9;
        const x1 = (m - sqrt(max(d, 0))) / (2 * k);
        const x2 = (m + sqrt(max(d, 0))) / (2 * k);
        const g = (x) => m * x + n;
        return {
          caption: cut ? 'Miền giữa đường thẳng y = ' + expr([[m, 'x'], [n, '']]) + ' (trên) và parabol y = ' + expr([[k, 'x²']]) + ' (dưới).' : 'Đường thẳng không cắt parabol tại hai điểm nên không tạo thành miền kín.',
          facts: [['Giao điểm trái', cut ? point(x1, g(x1)) : 'không có'], ['Giao điểm phải', cut ? point(x2, g(x2)) : 'không có'], ['Diện tích', cut ? num(d ** 1.5 / (6 * k * k), 4) : '0']],
          plot: plot([-5, 5], [-3, 11], { areas: cut ? [{ f: g, g: (x) => k * x * x, from: x1, to: x2 }] : [], curves: [{ f: g, c: 'b' }, { f: (x) => k * x * x }], points: cut ? [[x1, g(x1)], [x2, g(x2)]] : [] })
        };
      }
    },
    38: {
      params: [['c', 'Hệ số c', 0.2, 1.5, 0.05, 1], ['p', 'Số mũ p', 0, 1.5, 0.05, 0.5], ['b', 'Chiều dài b', 0.5, 4, 0.1, 4], ['x0', 'Vị trí lát cắt x₀', 0, 4, 0.05, 2.25]],
      build: ({ c, p, b, x0 }) => {
        const f = (x) => c * x ** p;
        const x = min(x0, b);
        const R = max(2, f(b));
        return {
          caption: 'Khối tròn xoay tạo bởi y = ' + num(c) + '·x^' + num(p) + ' quay quanh Ox. Đường xanh là lát cắt tại x = ' + num(x) + '. Kéo ngang để xoay.',
          facts: [['Bán kính lát cắt', num(f(x))], ['Diện tích lát cắt', num(PI * f(x) ** 2)], ['Thể tích khối', num((PI * c * c * b ** (2 * p + 1)) / (2 * p + 1))]],
          surface: { x: [0.0001, b], y: [0, TURN], n: 26, equal: true, box: [[0, 4], [-R, R], [-R, R]].map((r) => r.map((v) => Number(v.toFixed(1)))), par: (u, t) => [u, f(u) * cos(t), f(u) * sin(t)],
            lines: [{ p: (t) => [x, f(x) * cos(t), f(x) * sin(t)], from: 0, to: TURN, c: 'b' }, { p: (t) => [t, 0, 0], from: 0, to: 4, c: 'ink' }] }
        };
      }
    },
    39: {
      params: [['a', 'Số hạng đầu a', -2, 2, 0.1, 0.5], ['q', 'Công bội q', -1.2, 1.2, 0.01, 0.5], ['n', 'Số số hạng n', 1, 40, 1, 8]],
      build: ({ a, q, n }) => {
        const sums = [];
        for (let i = 0, term = a, s = 0; i < n; i++, term *= q) { s += term; sums.push(s); }
        const converges = abs(q) < 1;
        const S = converges ? a / (1 - q) : null;
        const lo = min(0, ...sums, S || 0);
        const hi = max(0, ...sums, S || 0);
        const pad = (hi - lo || 1) * 0.12;
        return {
          caption: 'Tổng riêng của chuỗi cấp số nhân ' + num(a) + ' + ' + num(a) + '·q + ' + num(a) + '·q² + … với q = ' + num(q) + '.',
          facts: [['Tổng ' + n + ' số hạng đầu', num(sums[n - 1], 5)], ['Tổng cả chuỗi', converges ? num(S, 5) : a === 0 ? '0' : 'không có'], ['Kết luận', converges || a === 0 ? 'hội tụ vì |q| < 1' : 'phân kỳ vì |q| ≥ 1']],
          plot: plot([0, n + 1], [lo - (lo < 0 ? pad : 0), hi + pad], { xName: 'n', yName: 'Sₙ', xStep: 1, bars: sums.map((s, i) => [i + 1, s, 'a', 0.34]), segs: converges ? [[[0, S], [n + 1, S], 'b', 1]] : [] })
        };
      }
    },
    40: {
      params: [['fn', 'Hàm số', { sin: 'sin x', cos: 'cos x', exp: 'eˣ', ln: 'ln(1 + x)' }, 'sin'], ['n', 'Bậc đa thức n', 0, 15, 1, 5], ['c', 'Khai triển quanh c', -3, 3, 0.1, 0], ['x1', 'Điểm so sánh x', -6, 6, 0.1, 2]],
      build: (v) => {
        const c = v.fn === 'ln' ? max(v.c, -0.5) : v.c;
        const f = { sin, cos, exp, ln: (x) => (x > -1 ? log(1 + x) : NaN) }[v.fn];
        const coef = (k) => { // f⁽ᵏ⁾(c) / k!
          let fact = 1;
          for (let i = 2; i <= k; i++) fact *= i;
          if (v.fn === 'sin') return sin(c + (k * PI) / 2) / fact;
          if (v.fn === 'cos') return cos(c + (k * PI) / 2) / fact;
          if (v.fn === 'exp') return exp(c) / fact;
          return k ? (k % 2 ? 1 : -1) / (k * (1 + c) ** k) : log(1 + c);
        };
        const cs = Array.from({ length: v.n + 1 }, (_, k) => coef(k));
        const T = (x) => cs.reduceRight((s, a) => s * (x - c) + a, 0);
        return {
          caption: 'Đường đậm là đa thức Taylor bậc ' + v.n + ' quanh x = ' + num(c) + ', nét đứt là hàm gốc. ' + (v.fn === 'ln' ? 'Hàm này chỉ khớp khi |x − c| < ' + num(1 + c) + '.' : 'Bậc càng cao, khớp càng xa.'),
          facts: [['Hàm gốc tại x', num(f(v.x1), 5)], ['Đa thức tại x', num(T(v.x1), 5)], ['Sai số', Number.isNaN(f(v.x1)) ? 'không xác định' : num(abs(f(v.x1) - T(v.x1)), 5)]],
          plot: plot([-7, 7], [-4, 4], { curves: [{ f, c: 'ink', dash: true }, { f: T }], points: [[c, f(c), 'c', true], [v.x1, T(v.x1)]].filter((q) => abs(q[1]) < 50) })
        };
      }
    },

    /* ==================== Giải tích nhiều biến ==================== */
    41: {
      params: [['A', 'Hệ số A của x²', -1, 1, 0.05, 1], ['B', 'Hệ số B của y²', -1, 1, 0.05, 1], ['k', 'Độ cao vết cắt ngang k', -4, 4, 0.05, 1.2], ['y0', 'Vết cắt dọc y₀', -1.5, 1.5, 0.05, 0]],
      build: ({ A, B, k, y0 }) => {
        const f = (x, y) => A * x * x + B * y * y;
        const kind = A * B > 0 ? 'paraboloit eliptic' : A * B < 0 ? 'paraboloit hypebolic (yên ngựa)' : A || B ? 'mặt trụ parabol' : 'mặt phẳng';
        const cut = Kit.contour(f, k, [-1.5, 1.5], [-1.5, 1.5], 60, 60);
        return {
          caption: 'Mặt z = ' + expr([[A, 'x²'], [B, 'y²']]) + '. Đường xanh là vết cắt ngang z = k, đường tím là vết cắt dọc y = y₀. Kéo ngang để xoay.',
          facts: [['Loại mặt', kind], ['Vết cắt z = ' + num(k), !cut.length ? 'không cắt trong khung' : A * B > 0 ? (A === B ? 'đường tròn' : 'elip') : A * B < 0 ? (k ? 'hypebol' : 'hai đường thẳng') : 'đường thẳng'], ['Vết cắt y = ' + num(y0), 'z = ' + expr([[A, 'x²'], [B * y0 * y0, '']])]],
          surface: { x: [-1.5, 1.5], y: [-1.5, 1.5], n: 22, box: [[-1.5, 1.5], [-1.5, 1.5], [min(0, A, B) < 0 ? -4.5 : 0, max(A, B) > 0 || !min(A, B) ? 4.5 : 0]], f,
            segs: [{ list: cut.map((s) => s.map(([x, y]) => [x, y, k])), c: 'b' }], lines: [{ p: (t) => [t, y0, f(t, y0)], from: -1.5, to: 1.5, c: 'c' }] }
        };
      }
    },
    42: {
      params: [['a', 'Hệ số a của x²', 0.2, 5, 0.1, 1], ['b', 'Hệ số b của y²', 0.2, 5, 0.1, 3], ['s', 'Khoảng cách giữa hai mức', 0.2, 5, 0.1, 2], ['x0', 'Điểm x₀', -4, 4, 0.1, 1.5], ['y0', 'Điểm y₀', -2, 2, 0.1, 0.5]],
      build: ({ a, b, s, x0, y0 }) => ({
        caption: 'Các đường mức f = ' + num(s) + ', ' + num(2 * s) + ', ' + num(3 * s) + ', … của f = ' + expr([[a, 'x²'], [b, 'y²']]) + '. Chỗ đường mức sát nhau là chỗ mặt dốc.',
        facts: [['f(x₀, y₀)', num(a * x0 * x0 + b * y0 * y0)], ['∂f/∂x tại điểm', num(2 * a * x0)], ['∂f/∂y tại điểm', num(2 * b * y0)]],
        plot: plot([-5, 5], [-2.3, 2.3], { equal: true, params: [1, 2, 3, 4, 5, 6, 7, 8].map((i) => ellipse(0, 0, sqrt((i * s) / a), sqrt((i * s) / b), i % 2 ? 'a' : 'b')), points: [[x0, y0, '(x₀; y₀)']] })
      })
    },
    43: {
      params: [['a', 'Hệ số a của x²', -2, 2, 0.1, 1], ['b', 'Hệ số b của y²', -2, 2, 0.1, 1], ['x0', 'Điểm x₀', -3, 3, 0.05, 1.2], ['y0', 'Điểm y₀', -2, 2, 0.05, 0.8], ['t', 'Hướng đi θ (độ)', 0, 360, 1, 0]],
      build: ({ a, b, x0, y0, t }) => {
        const f = (x, y) => a * x * x + b * y * y;
        const g = [2 * a * x0, 2 * b * y0];
        const size = hypot(...g);
        const u = [cos(t * DEG), sin(t * DEG)];
        return {
          caption: 'f = ' + expr([[a, 'x²'], [b, 'y²']]) + '. Mũi tên đỏ là hướng gradient, luôn vuông góc với đường mức qua điểm; mũi tên tím là hướng đi θ.',
          facts: [['Gradient ∇f', point(...g)], ['Độ dốc lớn nhất |∇f|', num(size)], ['Đạo hàm theo hướng θ', num(g[0] * u[0] + g[1] * u[1])]],
          plot: plot([-5, 5], [-2.3, 2.3], { equal: true, field: (x, y) => [2 * a * x, 2 * b * y], fieldN: 11, fieldScale: 0.7,
            levels: size ? [{ f, k: f(x0, y0), c: 'ink' }] : [], arrows: [[[x0, y0], [x0 + 1.1 * u[0], y0 + 1.1 * u[1]], 'c']].concat(size ? [[[x0, y0], [x0 + (1.1 * g[0]) / size, y0 + (1.1 * g[1]) / size], 'a']] : []), points: [[x0, y0]] })
        };
      }
    },
    44: {
      params: [['t', 'Thời điểm t', -3, 3, 0.1, 1], ['a', 'a trong x = a·t', -3, 3, 0.1, 2], ['b', 'b trong y = b·t²', -3, 3, 0.1, 1], ['p', 'p trong f = p·x² + q·y²', -3, 3, 0.1, 1], ['q', 'q', -3, 3, 0.1, 1]],
      build: ({ t, a, b, p, q }) => {
        const [x, y, fx, fy, dx, dy] = [a * t, b * t * t, 2 * p * a * t, 2 * q * b * t * t, a, 2 * b * t];
        return {
          caption: 'Sơ đồ cây của f(x(t), y(t)): nhân dọc mỗi nhánh, cộng hai nhánh.',
          facts: [['Nhánh x', num(fx) + ' × ' + num(dx) + ' = ' + num(fx * dx)], ['Nhánh y', num(fy) + ' × ' + num(dy) + ' = ' + num(fy * dy)], ['df/dt', num(fx * dx + fy * dy)]],
          plot: { x: [0, 10], y: [0, 6], axes: false, segs: [[[5, 5.2], [2.5, 3], 'a'], [[5, 5.2], [7.5, 3], 'b'], [[2.5, 2.5], [2.5, 0.8], 'a'], [[7.5, 2.5], [7.5, 0.8], 'b']], points: [[5, 5.2], [2.5, 2.75], [7.5, 2.75], [2.5, 0.6], [7.5, 0.6]],
            texts: [[4.3, 5.75, 'f = ' + num(p * x * x + q * y * y)], [0.9, 2.65, 'x = ' + num(x)], [7.75, 2.65, 'y = ' + num(y)], [2.75, 0.4, 't = ' + num(t)], [7.75, 0.4, 't = ' + num(t)], [1.7, 4.25, '∂f/∂x = ' + num(fx)], [6.5, 4.25, '∂f/∂y = ' + num(fy)], [0.75, 1.6, 'x′ = ' + num(dx)], [7.75, 1.6, 'y′ = ' + num(dy)]] }
        };
      }
    },
    45: {
      params: [['a', 'Hệ số a của x²', -1, 1, 0.05, 1], ['b', 'Hệ số b của y²', -1, 1, 0.05, -1], ['c', 'Hệ số c của xy', -2, 2, 0.05, 0]],
      build: ({ a, b, c }) => {
        const f = (x, y) => a * x * x + b * y * y + c * x * y;
        const D = 4 * a * b - c * c;
        const kind = abs(D) < 1e-9 ? 'chưa kết luận được' : D < 0 ? 'điểm yên ngựa' : a > 0 ? 'cực tiểu' : 'cực đại';
        return {
          caption: 'Mặt z = ' + expr([[a, 'x²'], [b, 'y²'], [c, 'xy']]) + ' quanh điểm dừng (0; 0). Kéo ngang để xoay.',
          facts: [['A = f″xx', num(2 * a)], ['B = f″xy', num(c)], ['C = f″yy', num(2 * b)], ['AC − B²', num(D)], ['Gốc tọa độ là', kind]],
          surface: { x: [-1, 1], y: [-1, 1], n: 20, box: [[-1, 1], [-1, 1], [-2, 2]], f, lines: [{ p: (t) => [t, 0, a * t * t], from: -1, to: 1 }, { p: (t) => [0, t, b * t * t], from: -1, to: 1, c: 'c' }], points: [[0, 0, 0, kind]] }
        };
      }
    },
    46: {
      params: [['a', 'Hệ số a của f = ax + by', -5, 5, 0.1, 3], ['b', 'Hệ số b', -5, 5, 0.1, 4], ['R', 'Bán kính R', 1, 6, 0.1, 5], ['k', 'Mức k đang xét', -45, 45, 0.5, 10]],
      build: ({ a, b, R, k }) => {
        const n = hypot(a, b);
        const best = n * R;
        const [x, y] = n ? [(R * a) / n, (R * b) / n] : [0, 0];
        return {
          caption: n ? 'f = ' + expr([[a, 'x'], [b, 'y']]) + ' trên đường tròn x² + y² = ' + num(R * R) + '. f lớn nhất khi đường mức vừa chạm đường tròn (đường xanh).' : 'a = b = 0 thì f luôn bằng 0. Hãy đổi hệ số.',
          facts: [['Lớn nhất', num(best) + (n ? ' tại ' + point(x, y) : '')], ['Nhỏ nhất', num(-best) + (n ? ' tại ' + point(-x, -y) : '')], ['Nhân tử λ tại điểm lớn nhất', num(n / (2 * R))], ['Đường mức f = ' + num(k), !n ? '–' : abs(k) > best + 1e-9 ? 'không gặp đường tròn' : abs(abs(k) - best) < 1e-9 ? 'tiếp xúc' : 'cắt tại hai điểm']],
          plot: plot([-14, 14], [-6.4, 6.4], { equal: true, params: [ellipse(0, 0, R, R)], segs: n ? [straight(a, b, best, 'b'), straight(a, b, -best, 'b'), straight(a, b, k, 'ink', 1)] : [],
            arrows: n ? [[[x, y], [x + (2.4 * a) / n, y + (2.4 * b) / n], 'c']] : [], points: n ? [[x, y, 'lớn nhất'], [-x, -y, 'nhỏ nhất']] : [] })
        };
      }
    },
    47: {
      params: [['m', 'Hệ số góc m của y = mx', 0.5, 1.6, 0.05, 1], ['k', 'Hệ số k của y = kx²', 0.8, 2, 0.05, 1], ['x0', 'Vị trí x đang xét', 0, 2, 0.01, 0.6]],
      build: ({ m, k, x0 }) => {
        const end = m / k;
        const x = min(x0, end);
        return {
          caption: 'Miền giữa y = ' + expr([[k, 'x²']]) + ' và y = ' + expr([[m, 'x']]) + '. Mũi tên đi từ cận dưới tới cận trên của y tại x đang xét.',
          facts: [['Cận của x', 'từ 0 đến ' + num(end)], ['Cận của y tại x = ' + num(x), 'từ ' + num(k * x * x) + ' đến ' + num(m * x)], ['Diện tích miền', num(m ** 3 / (6 * k * k), 4)], ['∬ xy dA', num((m * m * end ** 4) / 8 - (k * k * end ** 6) / 12, 4)]],
          plot: plot([-0.2, 2.2], [-0.2, 3.3], { areas: [{ f: (u) => m * u, g: (u) => k * u * u, from: 0, to: end }], curves: [{ f: (u) => m * u, c: 'b', from: 0 }, { f: (u) => k * u * u, from: 0 }], arrows: [[[x, k * x * x], [x, m * x], 'c']], points: [[end, m * end, point(end, m * end)]] })
        };
      }
    },
    48: {
      params: [['r', 'Bán kính trong r', 0, 2, 0.05, 1.5], ['dr', 'Bề dày dr', 0.05, 1, 0.05, 0.5], ['t', 'Góc φ (độ)', 0, 360, 1, 30], ['dt', 'Độ mở dφ (độ)', 1, 90, 1, 30]],
      build: ({ r, dr, t, dt }) => {
        const [a, d] = [t * DEG, dt * DEG];
        const cell = (s) => {
          const [R, u] = s < 1 ? [r, a + s * d] : [r + dr, a + (2 - s) * d];
          return [R * cos(u), R * sin(u)];
        };
        const middle = [(r + dr / 2) * cos(a + d / 2), (r + dr / 2) * sin(a + d / 2)];
        return {
          caption: 'Một ô trong tọa độ cực. Đưa ô ra xa tâm (tăng r) thì ô to lên dù dr và dφ giữ nguyên, vì vậy dA = r·dr·dφ.',
          facts: [['Diện tích thật của ô', num((r + dr / 2) * dr * d, 4)], ['Xấp xỉ r·dr·dφ', num(r * dr * d, 4)], ['Chênh lệch', num((dr * dr * d) / 2, 4) + ' (nhỏ dần khi dr nhỏ)']],
          plot: plot([-6, 6], [-3.1, 3.1], { equal: true, params: [0.5, 1, 1.5, 2, 2.5, 3].map((R) => ellipse(0, 0, R, R, 'thin')), segs: Array.from({ length: 12 }, (_, i) => [[0, 0], [3 * cos((i * PI) / 6), 3 * sin((i * PI) / 6)], 'thin']), fills: [{ p: cell, from: 0, to: 2 }], points: [[...middle]] })
        };
      }
    },
    49: {
      params: [['a', 'Cắt trục x tại a', 0.5, 2, 0.05, 1], ['b', 'Cắt trục y tại b', 0.5, 2, 0.05, 1], ['c', 'Cắt trục z tại c', 0.5, 2, 0.05, 1], ['x', 'Vị trí mũi tên x', 0, 2, 0.05, 0.25], ['y', 'Vị trí mũi tên y', 0, 2, 0.05, 0.25]],
      build: ({ a, b, c, x, y }) => {
        const top = c * (1 - x / a - y / b);
        const inside = top > 1e-9;
        return {
          caption: 'Tứ diện x/' + num(a) + ' + y/' + num(b) + ' + z/' + num(c) + ' ≤ 1. ' + (inside ? 'Mũi tên đi từ z = 0 lên mặt nghiêng, đó là hai cận của z.' : 'Điểm (x; y) đang nằm ngoài đáy nên không có mũi tên.') + ' Kéo ngang để xoay.',
          facts: [['Cận trên của z tại (x; y)', inside ? num(top) : 'ngoài miền'], ['Diện tích đáy', num((a * b) / 2)], ['Thể tích', num((a * b * c) / 6, 4)]],
          surface: { x: [0, 1], y: [0, 1], n: 12, equal: true, box: [[0, 2], [0, 2], [0, 2]], par: (u, v) => [a * u, b * v * (1 - u), c * (1 - u) * (1 - v)],
            lines: [{ p: (t) => [a * t, 0, 0], from: 0, to: 1, c: 'ink' }, { p: (t) => [0, b * t, 0], from: 0, to: 1, c: 'ink' }, { p: (t) => [0, 0, c * t], from: 0, to: 1, c: 'ink' }, { p: (t) => [a * t, b * (1 - t), 0], from: 0, to: 1, c: 'b' }],
            arrows: inside ? [[[x, y, 0], [x, y, top], 'c']] : [], points: [[a, 0, 0, 'a'], [0, b, 0, 'b'], [0, 0, c, 'c']] }
        };
      }
    },
    50: {
      params: [['R', 'Bán kính cầu R', 0.4, 1.5, 0.05, 1], ['t', 'Góc nón θ₀ (độ)', 5, 90, 1, 45]],
      build: ({ R, t }) => {
        const o = t * DEG;
        return {
          caption: 'Khối nằm trong hình cầu bán kính ' + num(R) + ' và phía trên mặt nón, 0 ≤ θ ≤ ' + num(t) + '°. Kéo ngang để xoay.',
          facts: [['Bán kính miệng nón', num(R * sin(o))], ['Độ cao miệng nón', num(R * cos(o))], ['Thể tích', num((TURN * R ** 3 * (1 - cos(o))) / 3, 4)], ['So với cả hình cầu', pct((1 - cos(o)) / 2)]],
          surface: { x: [0, 2], y: [0, TURN], n: 24, equal: true, box: [[-1.5, 1.5], [-1.5, 1.5], [0, 1.5]], par: (s, u) => { const [r, h] = s < 1 ? [s * R * sin(o), s * R * cos(o)] : [R * sin((2 - s) * o), R * cos((2 - s) * o)]; return [r * cos(u), r * sin(u), h]; },
            lines: [ring(R * sin(o), R * cos(o)), { p: (u) => [0, 0, u], from: 0, to: 1.5, c: 'ink' }] }
        };
      }
    },
    51: {
      params: [['p', 'p trong F = (−p·y, q·x)', -2, 2, 0.1, 1], ['q', 'q', -2, 2, 0.1, 1], ['R', 'Bán kính đường đi R', 0.2, 2, 0.05, 1.2], ['cx', 'Tâm đường đi theo x', -2.5, 2.5, 0.1, 0]],
      build: ({ p, q, R, cx }) => {
        const work = (p + q) * PI * R * R;
        return {
          caption: 'Trường F = (−p·y, q·x) và một vòng đi ngược chiều kim đồng hồ. Dịch tâm đường tròn thì công không đổi, đổi bán kính thì công đổi.',
          facts: [['Công trên một vòng', num(work)], ['Độ xoáy q + p', num(p + q)], ['Trường', abs(p + q) < 1e-9 ? 'bảo toàn, công bằng 0' : work > 0 ? 'đẩy theo chiều đi' : 'cản lại chiều đi']],
          plot: plot([-5, 5], [-2.3, 2.3], { equal: true, field: (x, y) => [-p * y, q * x], fieldN: 11, fieldScale: 0.9, params: [ellipse(cx, 0, R, R)], arrows: [[[cx + R, -0.12], [cx + R, 0.12], 'a'], [[cx - R, 0.12], [cx - R, -0.12], 'a']] })
        };
      }
    },
    52: {
      params: [['a', 'Nửa trục ngang a', 0.5, 4, 0.1, 2.6], ['b', 'Nửa trục dọc b', 0.5, 2, 0.05, 1.75], ['c', 'Độ xoáy c', -3, 3, 0.1, 2], ['n', 'Số ô theo chiều ngang', 2, 10, 1, 4]],
      build: ({ a, b, c, n }) => {
        const h = (2 * a) / n;
        const swirls = [];
        for (let x = -a + h / 2; x < a; x += h) {
          for (let y = (Math.round(-b / h) + 0.5) * h; y < b; y += h) if ((x / a) ** 2 + (y / b) ** 2 < 0.8) swirls.push([x, y]);
        }
        const r = min(h * 0.33, 0.5);
        const way = Math.sign(c);
        const at = ([x, y], u) => [x + r * cos(way * u), y + r * sin(way * u)];
        return {
          caption: 'Trường có độ xoáy đều c. Các vòng xoáy nhỏ triệt tiêu nhau ở cạnh chung, nên tổng xoáy trong miền bằng tích phân dọc đường biên C.',
          facts: [['Diện tích miền', num(PI * a * b)], ['∬ (độ xoáy) dA', num(c * PI * a * b)], ['∮ dọc theo C', num(c * PI * a * b) + ' (bằng nhau)']],
          plot: plot([-5, 5], [-2.3, 2.3], { equal: true, fills: [ellipse(0, 0, a, b)], params: [ellipse(0, 0, a, b)].concat(way ? swirls.map((s) => ({ p: (u) => at(s, u), from: 0.3, to: 5.9, c: 'b' })) : []),
            arrows: (way ? swirls.map((s) => [at(s, 5.3), at(s, 5.9), 'b']) : []).concat([[[a, -0.12], [a, 0.12], 'a'], [[-a, 0.12], [-a, -0.12], 'a']]) })
        };
      }
    },
    53: {
      params: [['R', 'Bán kính mặt cầu R', 0.3, 1.2, 0.05, 1], ['k', 'Độ mạnh k của F = k(x, y, z)', -0.8, 0.8, 0.05, 0.4]],
      build: ({ R, k }) => ({
        caption: 'Mặt cầu kín trong trường F = k(x, y, z). k > 0 thì dòng chảy ra, k < 0 thì chảy vào. Kéo ngang để xoay.',
        facts: [['Độ phân kỳ div F', num(3 * k)], ['Thể tích hình cầu', num((4 / 3) * PI * R ** 3)], ['Thông lượng qua mặt', num(4 * PI * k * R ** 3)], ['Dòng chảy', k > 0 ? 'đi ra ngoài' : k < 0 ? 'đi vào trong' : 'không có']],
        surface: { x: [0.001, PI], y: [0, TURN], n: 22, equal: true, box: [[-2, 2], [-2, 2], [-2, 2]], zoom: 1.25, par: (a, t) => [R * sin(a) * cos(t), R * sin(a) * sin(t), R * cos(a)],
          arrows: k ? [[0.8, 0.5], [0.8, 2.6], [0.8, 4.7], [1.6, 1.4], [1.6, 3.6], [1.6, 5.7], [0.01, 0]].map(([a, t]) => {
            const v = [R * sin(a) * cos(t), R * sin(a) * sin(t), R * cos(a)];
            const far = v.map((w) => w * (1 + abs(k)));
            return k > 0 ? [v, far, 'c'] : [far, v, 'c'];
          }) : [] }
      })
    },
    54: {
      params: [['h', 'Độ phồng h của mặt S', -1.2, 1.2, 0.05, 0.8], ['R', 'Bán kính vành C', 0.4, 1.2, 0.05, 1], ['c', 'Tốc độ xoáy c', -2, 2, 0.1, 1]],
      build: ({ h, R, c }) => ({
        caption: 'Trường F = c(−y, x, 0). Đổi độ phồng h bao nhiêu thì thông lượng của curl F qua S vẫn bằng tích phân dọc vành C. Kéo ngang để xoay.',
        facts: [['curl F', '(0; 0; ' + num(2 * c) + ')'], ['∬ curl F qua S', num(TURN * c * R * R)], ['∮ F dọc theo C', num(TURN * c * R * R) + ' (bằng nhau)']],
        surface: { x: [0, 1], y: [0, TURN], n: 22, equal: true, box: [[-1.2, 1.2], [-1.2, 1.2], [-1.2, 1.2]], zoom: 1.15, par: (r, t) => [R * r * cos(t), R * r * sin(t), h * (1 - r * r)], lines: [ring(R, 0)],
          arrows: [[[0, 0, h], [0, 0, h + 0.5], 'c', 'n']].concat(c ? [0.6, 2.7, 4.8].map((u) => [[R * cos(u), R * sin(u), 0], [R * cos(u + 0.22 * c), R * sin(u + 0.22 * c), 0], 'b']) : []) }
      })
    },

    /* ==================== Xác suất thống kê ==================== */
    14: {
      params: [['a', 'P(A)', 0.05, 0.9, 0.01, 0.5], ['b', 'P(B)', 0.05, 0.9, 0.01, 0.5], ['c', 'P(A∩B)', 0, 0.9, 0.01, 0.2]],
      build: (v) => {
        const { a, b } = v;
        const c = min(max(v.c, a + b - 1), a, b); // xác suất phần giao phải nằm trong khoảng cho phép
        const radius = (p) => 2.6 * sqrt(p / 0.9);
        const [r, s] = [radius(a), radius(b)];
        const lens = (d) => {
          if (d >= r + s) return 0;
          if (d <= abs(r - s)) return PI * min(r, s) ** 2;
          const u = Math.acos((d * d + r * r - s * s) / (2 * d * r));
          const w = Math.acos((d * d + s * s - r * r) / (2 * d * s));
          return r * r * (u - sin(2 * u) / 2) + s * s * (w - sin(2 * w) / 2);
        };
        const goal = (c * PI * 2.6 * 2.6) / 0.9;
        const d = c < 1e-9 ? r + s + 0.1 : bisect((x) => goal - lens(x), abs(r - s), r + s);
        const left = 5 - (r + d + s) / 2 + r;
        const right = left + d;
        const circles = [ellipse(left, 3, r, r, 'a'), ellipse(right, 3, s, s, 'b')];
        return {
          caption: 'Diện tích mỗi hình tỷ lệ với xác suất.' + (abs(c - v.c) > 1e-9 ? ' P(A∩B) được đưa về ' + num(c) + ' vì giá trị bạn chọn không thể xảy ra với P(A), P(B) này.' : ''),
          facts: [['P(A∪B)', num(a + b - c)], ['P(không A, không B)', num(1 - a - b + c)], ['P(A | B)', num(c / b)], ['P(A)·P(B)', num(a * b, 4)], ['A và B', abs(c - a * b) < 1e-9 ? 'độc lập' : c < 1e-9 ? 'xung khắc' : 'không độc lập']],
          plot: { x: [0, 10], y: [0, 6], equal: true, axes: false, fills: circles, params: circles, segs: [[[0.2, 0.2], [9.8, 0.2]], [[9.8, 0.2], [9.8, 5.8]], [[9.8, 5.8], [0.2, 5.8]], [[0.2, 5.8], [0.2, 0.2]]],
            texts: [[left - r * 0.75, 3, 'A'], [right + s * 0.6, 3, 'B'], [0.45, 0.6, 'Ω']] }
        };
      }
    },
    15: {
      params: [['a', 'Tỷ lệ hàng của máy 1', 0, 1, 0.01, 0.6], ['x', 'Tỷ lệ lỗi máy 1', 0, 1, 0.005, 0.02], ['y', 'Tỷ lệ lỗi máy 2', 0, 1, 0.005, 0.05]],
      build: ({ a, x, y }) => {
        const [e1, e2] = [a * x, (1 - a) * y];
        const bad = e1 + e2;
        return {
          caption: 'Sơ đồ cây: nhân dọc theo nhánh, cộng các nhánh cùng dẫn tới “lỗi”. Công thức Bayes trả lời: gặp hàng lỗi thì nó từ máy nào?',
          facts: [['P(lỗi)', num(bad, 4)], ['P(máy 1 | lỗi)', bad ? num(e1 / bad, 4) : '–'], ['P(máy 2 | lỗi)', bad ? num(e2 / bad, 4) : '–']],
          plot: { x: [0, 10], y: [0, 6], axes: false,
            segs: [[[0.6, 3], [4, 4.7], 'a'], [[0.6, 3], [4, 1.3], 'b'], [[4.2, 4.7], [7.2, 5.5], 'a'], [[4.2, 4.7], [7.2, 4], 'ink', 1], [[4.2, 1.3], [7.2, 2.1], 'b'], [[4.2, 1.3], [7.2, 0.5], 'ink', 1]], points: [[0.6, 3], [4.1, 4.7], [4.1, 1.3]],
            texts: [[1.5, 4.2, num(a)], [1.5, 1.7, num(1 - a)], [3.7, 5.1, 'Máy 1'], [3.7, 0.75, 'Máy 2'], [5.2, 5.4, num(x)], [5.2, 2.05, num(y)], [7.4, 5.4, 'Lỗi: ' + num(e1, 4)], [7.4, 3.9, 'Tốt: ' + num(a - e1, 4), 'muted'], [7.4, 2, 'Lỗi: ' + num(e2, 4)], [7.4, 0.4, 'Tốt: ' + num(1 - a - e2, 4), 'muted']] }
        };
      }
    },
    16: {
      params: [['b', 'Miền giá trị [0; b], b', 1, 5, 0.1, 3], ['k', 'Số mũ k của f(x) = c·xᵏ', 0, 5, 0.1, 2], ['u', 'Từ', 0, 5, 0.05, 1], ['v', 'Đến', 0, 5, 0.05, 2]],
      build: ({ b, k, u, v }) => {
        const c = (k + 1) / b ** (k + 1);
        const f = (x) => c * x ** k;
        const [lo, hi] = [min(u, v, b), min(max(u, v), b)];
        const mean = (b * (k + 1)) / (k + 2);
        return {
          caption: 'Mật độ f(x) = c·x^' + num(k) + ' trên [0; ' + num(b) + ']. Phần tô là P(' + num(lo) + ' < X < ' + num(hi) + ').',
          facts: [['Hằng số c', num(c, 4)], ['Xác suất phần tô', num((hi ** (k + 1) - lo ** (k + 1)) / b ** (k + 1), 4)], ['Kỳ vọng E(X)', num(mean)], ['Phương sai Var(X)', num((b * b * (k + 1)) / (k + 3) - mean ** 2)]],
          plot: plot([0, 5.3], [0, f(b) * 1.1], { yName: 'f(x)', areas: [{ f, from: lo, to: hi }], curves: [{ f, from: 0, to: b }], segs: [vline(b, f(b)), vline(mean, f(mean), 'c')], points: [[mean, f(mean), 'E(X)']] })
        };
      }
    },
    17: {
      params: [0, 1, 2, 3].map((x) => ['w' + x, 'Số phần của X = ' + x, 0, 10, 0.5, [1, 3, 4, 2][x]]),
      build: (v) => {
        const w = [v.w0, v.w1, v.w2, v.w3];
        const total = w[0] + w[1] + w[2] + w[3];
        const p = w.map((x) => (total ? x / total : 0.25)); // tất cả bằng 0 thì coi như chia đều
        const mean = p[1] + 2 * p[2] + 3 * p[3];
        const variance = p.reduce((s, q, x) => s + q * (x - mean) ** 2, 0);
        return {
          caption: 'Chia xác suất cho bốn giá trị theo “số phần” bạn chọn, tổng luôn bằng 1. Đường tím là kỳ vọng, điểm cân bằng của bảng.',
          facts: [['Xác suất lần lượt', p.map((q) => num(q)).join(' · ')], ['Kỳ vọng E(X)', num(mean)], ['Phương sai Var(X)', num(variance)], ['Độ lệch chuẩn', num(sqrt(variance))]],
          plot: plot([-0.8, 3.9], [0, max(...p) * 1.2], { yName: '', xStep: 1, bars: p.map((q, x) => [x, q]), segs: [vline(mean, max(...p) * 1.1, 'c')], texts: [[mean + 0.06, max(...p) * 1.12, 'E(X) = ' + num(mean, 2)]] })
        };
      }
    },
    18: {
      params: [['a', 'Hệ số a', 0.1, 3, 0.1, 1], ['b', 'Hệ số b', 0.1, 3, 0.1, 1], ['u', 'X ≤ u', 0, 1, 0.01, 0.5], ['v', 'Y ≤ v', 0, 1, 0.01, 0.5]],
      build: ({ a, b, u, v }) => {
        const s = a + b;
        const f = (x, y) => (2 * (a * x + b * y)) / s;
        const edge = (p, q) => ({ p: (t) => { const x = p[0] + (q[0] - p[0]) * t; const y = p[1] + (q[1] - p[1]) * t; return [x, y, f(x, y)]; }, from: 0, to: 1, c: 'c' });
        return {
          caption: 'Mật độ chung f(x, y) = c(' + expr([[a, 'x'], [b, 'y']]) + ') trên hình vuông, c được chọn để thể tích bằng 1. Đường tím giới hạn vùng X ≤ u, Y ≤ v. Kéo ngang để xoay.',
          facts: [['Hằng số c', num(2 / s, 4)], ['P(X ≤ u, Y ≤ v)', num((a * u * u * v + b * u * v * v) / s, 4)], ['E(X)', num((2 * (a / 3 + b / 4)) / s)], ['E(Y)', num((2 * (a / 4 + b / 3)) / s)]],
          surface: { x: [0, 1], y: [0, 1], n: 14, box: [[0, 1], [0, 1], [0, 2]], f, lines: [edge([u, 0], [u, v]), edge([0, v], [u, v])] }
        };
      }
    },
    19: {
      params: [['r', 'Hệ số tương quan ρ', -1, 1, 0.01, 0.9], ['s', 'Độ lệch chuẩn của Y', 0.3, 1.5, 0.05, 1], ['n', 'Số điểm n', 5, 300, 5, 40], ['seed', 'Bộ số ngẫu nhiên', 1, 50, 1, 1]],
      build: ({ r, s, n, seed }) => {
        const z = randomNormals(seed, 2 * n);
        const pts = Array.from({ length: n }, (_, i) => [z[2 * i], s * (r * z[2 * i] + sqrt(max(0, 1 - r * r)) * z[2 * i + 1])]);
        const mean = (k) => pts.reduce((t, p) => t + p[k], 0) / n;
        const [mx, my] = [mean(0), mean(1)];
        const S = (i, j) => pts.reduce((t, p) => t + (p[i] - [mx, my][i]) * (p[j] - [mx, my][j]), 0) / n;
        return {
          caption: 'Các điểm được lấy ngẫu nhiên với tương quan ρ. ρ gần ±1 thì các điểm nằm sát một đường thẳng, ρ = 0 thì tản đều.',
          facts: [['Tương quan tính từ mẫu', num(S(0, 1) / sqrt(S(0, 0) * S(1, 1)))], ['Hiệp phương sai lý thuyết', num(r * s)], ['Chiều hướng', r > 0 ? 'cùng tăng' : r < 0 ? 'một tăng một giảm' : 'không tương quan']],
          plot: plot([-4, 4], [-4, 4], { curves: [{ f: (x) => r * s * x, dash: true, c: 'b' }], points: pts.map((p) => [p[0], p[1]]), dot: n > 100 ? 2.6 : 3.6 })
        };
      }
    },
    20: {
      params: [['m', 'Trung bình µ', -4, 4, 0.1, 0], ['s', 'Độ lệch chuẩn σ', 0.3, 3, 0.05, 1], ['a', 'Từ a', -10, 10, 0.05, -1], ['b', 'Đến b', -10, 10, 0.05, 1]],
      build: ({ m, s, a, b }) => {
        const f = normal(m, s);
        const [lo, hi] = [min(a, b), max(a, b)];
        const [z1, z2] = [(lo - m) / s, (hi - m) / s];
        return {
          caption: 'Phân phối chuẩn N(µ, σ²). Đổi µ thì đường cong dịch ngang, tăng σ thì đường cong thấp và bè ra. Phần tô là P(' + num(lo) + ' < X < ' + num(hi) + ').',
          facts: [['Xác suất phần tô', pct(max(0, Phi(z2) - Phi(z1)))], ['z của hai cận', num(z1, 2) + ' và ' + num(z2, 2)], ['Đỉnh đường cong', num(f(m))]],
          plot: plot([-10, 10], [0, max(0.45, f(m) * 1.08)], { yName: '', areas: [{ f, from: max(lo, -10), to: min(hi, 10) }], curves: [{ f }], segs: [vline(m, f(m), 'c')], points: [[m, 0, 'µ']] })
        };
      }
    },
    21: {
      params: [['m', 'Trung bình µ', -2, 2, 0.1, 0], ['s', 'Độ lệch chuẩn σ', 0.5, 2, 0.05, 1], ['n', 'Cỡ mẫu n', 1, 100, 1, 10]],
      build: ({ m, s, n }) => {
        const e = s / sqrt(n);
        return {
          caption: 'Nét đứt là phân phối của từng giá trị X, đường đậm là phân phối của trung bình ' + n + ' giá trị. n càng lớn, đường cong càng hẹp quanh µ.',
          facts: [['Sai số chuẩn σ/√n', num(e, 4)], ['95% trung bình mẫu nằm trong', point(m - 1.96 * e, m + 1.96 * e)], ['Muốn hẹp đi một nửa', 'cần n = ' + 4 * n]],
          plot: plot([-6, 6], [0, normal(0, e)(0) * 1.1], { yName: '', areas: [{ f: normal(m, e), from: m - 1.96 * e, to: m + 1.96 * e }], curves: [{ f: normal(m, s), c: 'ink', dash: true }, { f: normal(m, e), from: max(-6, m - 5 * e), to: min(6, m + 5 * e) }], points: [[m, 0, 'µ']] })
        };
      }
    },
    22: {
      params: [['s', 'Độ lệch chuẩn σ', 0.5, 3, 0.1, 2], ['n', 'Cỡ mẫu n', 5, 200, 1, 25], ['g', 'Độ tin cậy (%)', 50, 99.5, 0.5, 95], ['count', 'Số mẫu lấy thử', 5, 100, 1, 20], ['seed', 'Bộ mẫu ngẫu nhiên', 1, 50, 1, 1]],
      build: ({ s, n, g, count, seed }) => {
        const e = s / sqrt(n);
        const half = zUpper((1 - g / 100) / 2) * e;
        const means = randomNormals(seed, count).map((z) => z * e);
        const y = (i) => 10 - ((i + 0.5) * 10) / count;
        const hit = (x) => abs(x) <= half;
        return {
          caption: 'Mỗi đoạn ngang là khoảng tin cậy của một mẫu, µ = 0. Đoạn đỏ là khoảng bị trượt, không chứa µ.',
          facts: [['Nửa độ rộng khoảng', num(half)], ['Số khoảng chứa µ', means.filter(hit).length + ' / ' + count], ['Tỷ lệ chứa µ', pct(means.filter(hit).length / count) + ' (lý thuyết ' + num(g) + '%)']],
          plot: plot([-4, 4], [0, 10.4], { yName: 'µ', yTicks: false, segs: means.map((x, i) => [[x - half, y(i)], [x + half, y(i)], hit(x) ? 'b' : 'a']), points: means.map((x, i) => [x, y(i)]), dot: 2.6 })
        };
      }
    },
    23: {
      params: [['p', 'Tỷ lệ dự đoán p', 0.01, 0.99, 0.01, 0.5], ['e', 'Sai số cho phép (%)', 0.5, 10, 0.1, 3], ['g', 'Độ tin cậy (%)', 80, 99.5, 0.5, 95]],
      build: ({ p, e, g }) => {
        const z = zUpper((1 - g / 100) / 2);
        const size = (q) => Math.ceil((z * z * q) / (e / 100) ** 2 - 1e-9);
        return {
          caption: 'Đường p(1 − p) cao nhất tại p = 0,5. Vì vậy chưa biết p thì lấy 1/4 cho an toàn, cỡ mẫu sẽ luôn đủ.',
          facts: [['p(1 − p)', num(p * (1 - p), 4)], ['Hệ số z', num(z)], ['Cỡ mẫu cần với p này', String(size(p * (1 - p)))], ['Cỡ mẫu an toàn (p = 0,5)', String(size(0.25))]],
          plot: plot([0, 1.06], [0, 0.3], { xName: 'p', yName: 'p(1 − p)', curves: [{ f: (x) => x * (1 - x), from: 0, to: 1 }], segs: [vline(p, p * (1 - p)), [[0, p * (1 - p)], [p, p * (1 - p)], 'ink', 1]], points: [[p, p * (1 - p), point(p, p * (1 - p))]] })
        };
      }
    },
    24: {
      params: [['al', 'Mức ý nghĩa α (%)', 0.5, 20, 0.5, 5], ['m0', 'µ₀ trong giả thuyết H₀', -10, 10, 0.1, 0], ['x', 'Trung bình mẫu x̄', -10, 10, 0.1, 0.5], ['s', 'Độ lệch chuẩn σ', 0.2, 10, 0.1, 2], ['n', 'Cỡ mẫu n', 1, 200, 1, 36]],
      build: ({ al, m0, x, s, n }) => {
        const z = ((x - m0) * sqrt(n)) / s;
        const c = zUpper(al / 200);
        const reject = abs(z) > c;
        const shown = min(max(z, -4.8), 4.8);
        return {
          caption: 'Kiểm định hai phía H₀: µ = ' + num(m0) + '. Hai đuôi tô màu là miền bác bỏ, ngoài ±' + num(c) + '.' + (shown === z ? '' : ' Giá trị z nằm ngoài khung nên được vẽ ở mép.'),
          facts: [['Giá trị kiểm định z', num(z)], ['Ngưỡng', '±' + num(c)], ['p-value', num(2 * (1 - Phi(abs(z))), 4)], ['Kết luận', reject ? 'bác bỏ H₀' : 'chưa bác bỏ H₀']],
          plot: plot([-5, 5], [0, 0.45], { xName: 'z', yName: '', areas: [{ f: phi, from: -5, to: -c }, { f: phi, from: c, to: 5 }], curves: [{ f: phi, c: 'ink' }], segs: [vline(shown, 0.3, 'c')], points: [[shown, 0]], texts: [[shown + 0.12, 0.3, 'z = ' + num(z, 2)]] })
        };
      }
    },
    25: {
      params: [['al', 'Mức ý nghĩa α (%)', 0.5, 20, 0.5, 5], ['p0', 'Tỷ lệ p₀ trong H₀ (%)', 1, 99, 0.5, 5], ['f', 'Tỷ lệ trong mẫu (%)', 0, 100, 0.5, 7], ['n', 'Cỡ mẫu n', 10, 2000, 10, 400]],
      build: ({ al, p0, f, n }) => {
        const p = p0 / 100;
        const z = (f / 100 - p) / sqrt((p * (1 - p)) / n);
        const c = zUpper(al / 100);
        const shown = min(max(z, -4.8), 4.8);
        return {
          caption: 'Kiểm định bên phải: tỷ lệ thật có lớn hơn ' + num(p0) + '% không? Phần tô là miền bác bỏ z > ' + num(c) + '.' + (shown === z ? '' : ' Giá trị z nằm ngoài khung nên được vẽ ở mép.'),
          facts: [['Giá trị kiểm định z', num(z)], ['Ngưỡng', num(c)], ['p-value', num(1 - Phi(z), 4)], ['Kết luận', z > c ? 'bác bỏ H₀' : 'chưa bác bỏ H₀']],
          plot: plot([-5, 5], [0, 0.45], { xName: 'z', yName: '', areas: [{ f: phi, from: c, to: 5 }], curves: [{ f: phi, c: 'ink' }], segs: [vline(shown, 0.3, 'c')], points: [[shown, 0]], texts: [[shown + 0.12, 0.3, 'z = ' + num(z, 2)]] })
        };
      }
    },
    26: {
      params: [1, 2, 3, 4, 5].map((x) => ['y' + x, 'Giá trị y khi x = ' + x, 0, 10, 0.1, [3, 5, 6, 8, 8][x - 1]]),
      build: (v) => {
        const y = [v.y1, v.y2, v.y3, v.y4, v.y5];
        const mean = y.reduce((s, t) => s + t, 0) / 5;
        const slope = y.reduce((s, t, i) => s + (i - 2) * t, 0) / 10;
        const start = mean - 3 * slope;
        const fit = (x) => start + slope * x;
        const sse = y.reduce((s, t, i) => s + (t - fit(i + 1)) ** 2, 0);
        const sst = y.reduce((s, t) => s + (t - mean) ** 2, 0);
        return {
          caption: 'Kéo từng điểm lên xuống, đường hồi quy tự tính lại để tổng bình phương phần dư (các đoạn tím) nhỏ nhất.',
          facts: [['Đường hồi quy', 'ŷ = ' + expr([[start, ''], [slope, 'x']])], ['Tổng bình phương phần dư', num(sse)], ['Hệ số xác định R²', sst > 1e-9 ? num(1 - sse / sst) : '–']],
          plot: plot([0, 6], [-1, 11], { curves: [{ f: fit }], points: y.map((t, i) => [i + 1, t]), segs: y.map((t, i) => [[i + 1, t], [i + 1, fit(i + 1)], 'c']) })
        };
      }
    },
    27: {
      params: [['g', 'Độ tin cậy (%)', 50, 99.5, 0.5, 95], ['k', 'Mức nhiễu của dữ liệu', 0, 2, 0.05, 1], ['x0', 'Dự báo tại x₀', 0, 6, 0.1, 4]],
      build: ({ g, k, x0 }) => {
        const fit = (x) => 2.1 + 1.3 * x;
        const residual = [-0.4, 0.3, 0, 0.7, -0.6]; // phần dư của ví dụ trong bài; nhân k để dữ liệu nhiễu hơn hay ít hơn
        const s = k * sqrt(1.1 / 3);
        const t = t3Upper((1 - g / 100) / 2);
        const half = (one) => (x) => t * s * sqrt(one + 0.2 + (x - 3) ** 2 / 10);
        const band = (one, c) => ({ f: (x) => fit(x) + half(one)(x), g: (x) => fit(x) - half(one)(x), from: 0, to: 6, c });
        const range = (h) => '(' + num(fit(x0) - h) + '; ' + num(fit(x0) + h) + ')';
        return {
          caption: 'Dải trong là khoảng tin cậy cho trung bình, dải ngoài là khoảng dự đoán cho một giá trị. Cả hai nở ra khi xa x̄ = 3.',
          facts: [['Hệ số t (3 bậc tự do)', num(t)], ['Dự báo tại x₀', num(fit(x0))], ['Khoảng cho trung bình', range(half(0)(x0))], ['Khoảng dự đoán', range(half(1)(x0))]],
          plot: plot([0, 6.2], [-3, 15], { areas: [band(1, 'b'), band(0, 'a')], curves: [{ f: fit, from: 0, to: 6 }], points: residual.map((r, i) => [i + 1, fit(i + 1) + k * r]), segs: [[[x0, fit(x0) - half(1)(x0)], [x0, fit(x0) + half(1)(x0)], 'c']] })
        };
      }
    }
  };

  /** Giá trị ban đầu của các tham số. */
  const defaults = (id) => Object.fromEntries(LABS[id].params.map((p) => [p[0], p[p.length - 1]]));

  /** Hình với bộ tham số cho trước; zoom > 1 là phóng to quanh tâm khung nhìn. */
  function figure(id, values, zoom = 1) {
    const out = LABS[id].build(values);
    if (out.surface) out.surface.zoom = (out.surface.zoom || 1) * zoom;
    else if (out.plot.grid && zoom !== 1) {
      for (const axis of ['x', 'y']) {
        const [a, b] = out.plot[axis];
        const anchor = min(max(0, a), b) === 0 && !out.plot.equal && axis === 'y' ? 0 : (a + b) / 2; // trục y giữ mốc 0 để đáy đồ thị không trôi
        out.plot[axis] = [anchor + (a - anchor) / zoom, anchor + (b - anchor) / zoom];
      }
    }
    return out;
  }

  const remembered = new Map(); // nhớ giá trị đã chỉnh khi chuyển qua lại giữa các đồ thị

  /** Đặt đồ thị và bảng tham số vào trang. Trả về false nếu bài không có đồ thị chỉnh được. */
  function mount(root, id) {
    const lab = LABS[id];
    if (!lab) return false;
    const esc = global.MathRender.escapeHTML;
    const saved = remembered.get(id) || { values: defaults(id), zoom: 1 };
    remembered.set(id, saved);
    const { values } = saved;

    root.innerHTML =
      '<div class="lab-grid">' +
      '<figure class="figure-inline lab-figure"><div class="lab-zoom" role="group" aria-label="Phóng to, thu nhỏ">' +
      '<button type="button" class="btn btn-secondary btn-sm" data-lab-zoom="1.25" aria-label="Phóng to">+</button>' +
      '<button type="button" class="btn btn-secondary btn-sm" data-lab-zoom="0.8" aria-label="Thu nhỏ">−</button></div>' +
      '<div id="lesson-figure"></div><figcaption></figcaption></figure>' +
      '<div class="lab-panel"><form class="lab-params" autocomplete="off"><div class="lab-panel-head"><h2>Tham số</h2>' +
      '<button type="button" class="btn btn-secondary btn-sm" data-lab-reset>Đặt lại</button></div>' +
      lab.params.map((p) => {
        const [name, text, low, high, step] = p;
        const field = 'lab-' + name;
        if (typeof low === 'object') {
          return '<div class="lab-param"><label for="' + field + '">' + esc(text) + '</label><select id="' + field + '" class="select" data-lab-param="' + name + '">' +
            Object.entries(low).map(([value, shown]) => '<option value="' + value + '">' + esc(shown) + '</option>').join('') + '</select></div>';
        }
        const limits = ' min="' + low + '" max="' + high + '" step="' + step + '" data-lab-param="' + name + '"';
        return '<div class="lab-param"><label for="' + field + '">' + esc(text) + '</label>' +
          '<input id="' + field + '" class="input" type="number" inputmode="decimal" title="Từ ' + num(low) + ' đến ' + num(high) + '"' + limits + '>' +
          '<input type="range" aria-label="' + esc(text) + '"' + limits + '></div>';
      }).join('') +
      '</form><div class="lab-facts" aria-live="polite"><h2>Kết quả</h2><dl></dl></div></div></div>';

    const caption = root.querySelector('figcaption');
    const list = root.querySelector('dl');
    const host = root.querySelector('#lesson-figure');
    let update = null;

    function draw() {
      const fig = figure(id, values, saved.zoom);
      if (update) update(fig); else update = Kit.mountFigure(host, fig);
      caption.textContent = fig.caption;
      list.innerHTML = fig.facts.map(([name, value]) => '<div><dt>' + esc(name) + '</dt><dd>' + esc(value) + '</dd></div>').join('');
    }
    /** Ghi giá trị vào thanh kéo và ô nhập; except là ô người dùng đang gõ dở. */
    function show(except) {
      root.querySelectorAll('[data-lab-param]').forEach((el) => { if (el !== except) el.value = values[el.dataset.labParam]; });
    }

    root.querySelector('form').addEventListener('submit', (e) => e.preventDefault());
    root.addEventListener('input', (e) => {
      const name = e.target.dataset.labParam;
      if (!name) return;
      if (e.target.tagName === 'SELECT') values[name] = e.target.value;
      else {
        const [, , low, high, step] = lab.params.find((p) => p[0] === name);
        const typed = e.target.value === '' ? NaN : Number(e.target.value);
        if (!Number.isFinite(typed)) return; // đang gõ dở: giữ hình cũ
        const value = min(max(typed, low), high);
        values[name] = step === 1 ? Math.round(value) : value;
      }
      show(e.target);
      draw();
    });
    root.addEventListener('change', () => show()); // gõ quá giới hạn thì ô hiện lại giá trị đang dùng
    root.addEventListener('click', (e) => {
      const button = e.target.closest('button');
      if (!button) return;
      if (button.dataset.labZoom) saved.zoom = min(max(saved.zoom * Number(button.dataset.labZoom), 0.2), 10);
      else if (button.hasAttribute('data-lab-reset')) {
        Object.assign(values, defaults(id));
        saved.zoom = 1;
      } else return;
      show();
      draw();
    });
    show();
    draw();
    const first = figure(id, values); // sơ đồ không có trục thì không cần phóng to
    root.querySelector('.lab-zoom').hidden = !first.surface && !first.plot.grid;
    return true;
  }

  global.MathHelpGraphLab = { LABS, defaults, figure, mount };
  if (typeof module !== 'undefined' && module.exports) module.exports = global.MathHelpGraphLab;
})(typeof window !== 'undefined' ? window : { MathHelpLessonKit: require('./lesson-kit.js') });
