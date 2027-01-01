/* ==========================================================================
   MathHelp — Bốn công cụ Xác suất thống kê (#/xstk/tools/...).
   Khung chung lo phần ô nhập, báo lỗi đúng ô, đặt lại và bỏ kết quả cũ khi đầu
   vào thay đổi. Mỗi công cụ chỉ khai báo ô nhập và cách trình bày kết quả.
   ========================================================================== */
(function (global) {
  'use strict';

  const E = global.XstkEngine;
  const C = global.XstkCharts;
  const F = global.MathRender.fracHTML;
  const { fmt, pct, esc } = C;

  const RATIO = 'Nhập 0,05 hoặc 5% hoặc 1/20';
  const SIDES = [['two', 'H₁: khác (≠)'], ['right', 'H₁: lớn hơn (>)'], ['left', 'H₁: nhỏ hơn (<)']];
  const SIGN = { two: '≠', right: '>', left: '<' };
  const num = (name, label, hint) => ({ name, label, hint });
  const pick = (name, label, options, structural) => ({ name, label, options, structural });

  const steps = items => '<div class="result-block"><h3>Từng bước</h3><ol class="step-list">' + items.map(s => '<li><div class="math-scroll">' + s + '</div></li>').join('') + '</ol></div>';
  const note = (title, html) => '<div class="result-block"><h3>' + title + '</h3>' + html + '</div>';
  const cards = items => '<div class="kv-grid">' + items.map(([k, v]) => '<div class="kv-item"><span>' + k + '</span><strong>' + v + '</strong></div>').join('') + '</div>';
  // Phần duy nhất trợ lý AI được đọc. Không đặt dữ liệu thô vào đây.
  const conclusion = (title, html, tone = 'ok') => '<div class="callout callout-' + tone + '" id="xs-summary"><div class="callout-title">' + title + '</div><div>' + html + '</div></div>';
  const CHART = '<div class="xs-plot" data-chart></div>';

  function fail(message, field) {
    throw Object.assign(new Error(message), { field });
  }

  const TOOLS = {};

  /* -------------------- 1. Cây xác suất và Bayes -------------------- */
  TOOLS.bayes = {
    title: 'Cây xác suất và Bayes',
    lead: 'A là nguyên nhân, B là kết quả quan sát được. Aᶜ là biến cố đối của A.',
    presets: {
      loi_san_pham: { label: 'Kiểm tra sản phẩm', values: { pA: '0,01', pBA: '0,99', pBnA: '0,05' }, a: ['sản phẩm lỗi', 'sản phẩm tốt'], b: ['máy báo lỗi', 'máy không báo'] },
      ty_le_nen_cao: { label: 'Tỷ lệ lỗi 10%', values: { pA: '0,1', pBA: '0,99', pBnA: '0,05' }, a: ['sản phẩm lỗi', 'sản phẩm tốt'], b: ['máy báo lỗi', 'máy không báo'] },
      chuyen_bay: { label: 'Chuyến bay (Bài 2)', values: { pA: '0,9', pBA: '8/9', pBnA: '0,5' }, a: ['khởi hành đúng giờ', 'khởi hành trễ'], b: ['đến đúng giờ', 'đến trễ'] },
      mau_so_khong: { label: 'Khi P(B) = 0', values: { pA: '0,3', pBA: '0', pBnA: '0' } }
    },
    fields: () => [num('pA', 'P(A)', RATIO), num('pBA', 'P(B|A)'), num('pBnA', 'P(B|Aᶜ)')],
    run({ pA, pBA, pBnA }, { preset }) {
      const r = E.bayes(pA, pBA, pBnA), j = r.joint;
      const story = preset?.a ? '<p>A: ' + preset.a[0] + '. B: ' + preset.b[0] + '.</p>' : '';
      const count = v => fmt(v * 10000, 2);
      const rows = [['A và B', pct(pA) + ' × ' + pct(pBA), fmt(j.AB, 6), count(j.AB)], ['A và Bᶜ', pct(pA) + ' × ' + pct(1 - pBA), fmt(j.AnB, 6), count(j.AnB)],
        ['Aᶜ và B', pct(1 - pA) + ' × ' + pct(pBnA), fmt(j.nAB, 6), count(j.nAB)], ['Aᶜ và Bᶜ', pct(1 - pA) + ' × ' + pct(1 - pBnA), fmt(j.nAnB, 6), count(j.nAnB)]];
      return {
        html: (r.pAB === null
          ? conclusion('P(A|B) không xác định', 'P(B) = 0 nên B không bao giờ xảy ra. Công thức P(A|B) = P(AB)/P(B) có mẫu số bằng 0. Không thể đặt điều kiện trên một biến cố có xác suất 0.', 'warn')
          : conclusion('P(A|B) = ' + fmt(r.pAB) + ' ≈ ' + pct(r.pAB), 'Biết B đã xảy ra, khả năng của A là ' + pct(r.pAB) + '. Trước khi biết B, khả năng của A là ' + pct(pA) + '.' + story)) + CHART +
          C.altTable(['Nhánh', 'Phép nhân', 'Xác suất', 'Trong 10 000'], rows, 'Bốn nhánh của cây xác suất') +
          steps(['Nhân dọc nhánh: P(AB) = P(A)·P(B|A) = ' + fmt(pA, 6) + '·' + fmt(pBA, 6) + ' = <strong>' + fmt(j.AB, 6) + '</strong>.',
            'P(AᶜB) = P(Aᶜ)·P(B|Aᶜ) = ' + fmt(1 - pA, 6) + '·' + fmt(pBnA, 6) + ' = <strong>' + fmt(j.nAB, 6) + '</strong>.',
            'Xác suất đầy đủ: P(B) = P(AB) + P(AᶜB) = <strong>' + fmt(r.pB, 6) + '</strong>.',
            r.pAB === null ? 'P(B) = 0 nên dừng ở đây.' : 'Bayes: P(A|B) = ' + F('P(AB)', 'P(B)') + ' = ' + F(fmt(j.AB, 6), fmt(r.pB, 6)) + ' ≈ <strong>' + fmt(r.pAB) + '</strong>.',
            ...(r.pAnB === null ? [] : ['Nếu B không xảy ra: P(A|Bᶜ) = ' + F(fmt(j.AnB, 6), fmt(1 - r.pB, 6)) + ' ≈ ' + fmt(r.pAnB, 6) + '.'])]) +
          note('Đọc đúng chiều điều kiện', '<p>P(B|A) = ' + pct(pBA) + ' chỉ xét những trường hợp A. P(A|B) xét những trường hợp B. Hai số này thường khác nhau, nhất là khi P(A) rất nhỏ.</p>'),
        draw: w => C.tree(w, { alt: 'Cây xác suất: P(A) = ' + fmt(pA) + ', P(B) = ' + fmt(r.pB) + '. Bảng số nằm ngay dưới hình.',
          root: { name: 'Tất cả', value: '100%' }, mids: [{ name: 'A', edge: pct(pA), value: pct(pA) }, { name: 'Aᶜ', edge: pct(1 - pA), value: pct(1 - pA) }],
          leaves: [['A ∩ B', pBA, j.AB], ['A ∩ Bᶜ', 1 - pBA, j.AnB], ['Aᶜ ∩ B', pBnA, j.nAB], ['Aᶜ ∩ Bᶜ', 1 - pBnA, j.nAnB]].map(([name, edge, v]) => ({ name, edge: pct(edge), value: pct(v, 3) })) })
      };
    }
  };

  /* -------------------- 2. Khám phá phân phối -------------------- */
  const DISCRETE = [['ge', 'P(X ≥ k)'], ['gt', 'P(X > k)'], ['le', 'P(X ≤ k)'], ['lt', 'P(X < k)'], ['eq', 'P(X = k)'], ['between', 'P(a ≤ X ≤ b)']];
  const CONTINUOUS = [['between', 'P(a < X < b)'], ['lt', 'P(X < x)'], ['gt', 'P(X > x)'], ['eq', 'P(X = x)']];
  TOOLS.distributions = {
    title: 'Khám phá phân phối',
    lead: 'Tính xác suất chính xác, rồi chạy mô phỏng để đối chiếu.',
    presets: {
      benh_nhan: { label: 'Bệnh nhân (Bài 7)', values: { type: 'binomial', n: '15', p: '0,4', ask: 'ge', k: '10' } },
      dong_xu: { label: '10 lần tung xu', values: { type: 'binomial', n: '10', p: '0,5', ask: 'eq', k: '5' } },
      poisson_2: { label: 'Poisson λ = 2', values: { type: 'poisson', lambda: '2', ask: 'le', k: '3' } },
      bong_den: { label: 'Bóng đèn (Bài 7)', values: { type: 'normal', mu: '800', sigma: '40', ask: 'between', a: '778', b: '834' } },
      chuan_tac: { label: 'Chuẩn tắc', values: { type: 'normal', mu: '0', sigma: '1', ask: 'between', a: '−1,96', b: '1,96' } }
    },
    fields(raw) {
      const normal = raw.type === 'normal', asks = normal ? CONTINUOUS : DISCRETE;
      if (!asks.some(([id]) => id === raw.ask)) raw.ask = asks[0][0];
      return [
        pick('type', 'Phân phối', [['binomial', 'Nhị thức b(x; n; p)'], ['poisson', 'Poisson (λ)'], ['normal', 'Chuẩn N(μ; σ)']], true),
        ...(normal ? [num('mu', 'Kỳ vọng μ'), num('sigma', 'Độ lệch chuẩn σ', 'Nhập σ, không nhập σ²')]
          : raw.type === 'poisson' ? [num('lambda', 'Số sự kiện trung bình λ')] : [num('n', 'Số phép thử n'), num('p', 'Xác suất thành công p', RATIO)]),
        pick('ask', 'Cần tính', asks, true),
        ...(raw.ask === 'between' ? [num('a', 'Mốc a'), num('b', 'Mốc b')] : [num('k', normal ? 'Mốc x' : 'Mốc k')])
      ];
    },
    run(v, { chart }) {
      const d = E.distribution(v.type, v), ask = v.ask;
      const whole = (x, field) => (d.continuous || Number.isInteger(x) ? x : fail('X chỉ nhận giá trị nguyên nên mốc phải là số nguyên.', field));
      const k = ask === 'between' ? null : whole(v.k, 'k');
      let lo = -Infinity, hi = Infinity;
      if (ask === 'between') { [lo, hi] = [whole(v.a, 'a'), whole(v.b, 'b')]; if (lo > hi) fail('Mốc b phải lớn hơn hoặc bằng mốc a.', 'b'); }
      if (ask === 'eq') lo = hi = k;
      if (ask === 'ge') lo = k;
      if (ask === 'gt') lo = d.continuous ? k : k + 1;
      if (ask === 'le') hi = k;
      if (ask === 'lt') hi = d.continuous ? k : k - 1;
      const label = (d.continuous ? CONTINUOUS : DISCRETE).find(([id]) => id === ask)[1].replace(/\b[kx]\b/, fmt(k)).replace(/\ba\b/, fmt(lo)).replace(/\bb\b/, fmt(hi));
      const p = lo > hi ? 0 : lo === -Infinity ? (hi === Infinity ? 1 : d.cdf(hi)) : hi === Infinity ? (d.continuous ? d.sf(lo) : d.sf(lo - 1)) : d.between(lo, hi);
      const inside = x => x >= lo && x <= hi;
      const sd = Math.sqrt(d.variance);

      let how;
      if (d.continuous) {
        const z = x => (x - v.mu) / v.sigma;
        how = ask === 'eq' ? ['X liên tục. Diện tích trên một điểm có bề rộng 0 nên P(X = ' + fmt(k) + ') = <strong>0</strong>.', 'Độ cao f(' + fmt(k) + ') = ' + fmt(d.pdf(k), 6) + ' là mật độ, không phải xác suất. Hãy hỏi xác suất của một khoảng.']
          : [...[lo, hi].filter(Number.isFinite).map((x, i, all) => 'Chuẩn hóa: z' + (all.length > 1 ? '₁₂'[i] : '') + ' = ' + F(fmt(x) + ' − ' + fmt(v.mu), fmt(v.sigma)) + ' = ' + fmt(z(x)) + ', Φ(' + fmt(z(x)) + ') = ' + fmt(d.cdf(x), 6) + '.'),
            ask === 'between' ? label + ' = Φ(z₂) − Φ(z₁) = <strong>' + fmt(p, 6) + '</strong>.' : ask === 'gt' ? label + ' = 1 − Φ(z) = <strong>' + fmt(p, 6) + '</strong>.' : label + ' = Φ(z) = <strong>' + fmt(p, 6) + '</strong>.',
            'Vì P(X = x) = 0, dùng dấu &lt; hay ≤ đều cho cùng kết quả.'];
      } else {
        const formula = v.type === 'binomial' ? 'P(X = x) = C(' + v.n + '; x)·' + fmt(v.p) + '<sup>x</sup>·' + fmt(1 - v.p) + '<sup>' + v.n + ' − x</sup>' : 'P(X = x) = e<sup>−' + fmt(v.lambda) + '</sup>·' + fmt(v.lambda) + '<sup>x</sup>/x!';
        const other = { ge: 'gt', gt: 'ge', le: 'lt', lt: 'le' }[ask];
        how = [formula + '.', ask === 'ge' || ask === 'gt' ? label + ' = 1 − P(X ≤ ' + (lo - 1) + ') = 1 − ' + fmt(d.cdf(lo - 1), 6) + ' = <strong>' + fmt(p, 6) + '</strong>.' : label + ' là ' + (ask === 'eq' ? 'một cột' : 'tổng các cột được tô') + ', bằng <strong>' + fmt(p, 6) + '</strong>.',
          ...(other ? ['Phân biệt dấu bằng: ' + DISCRETE.find(([id]) => id === other)[1].replace('k', k) + ' = ' + fmt({ gt: d.sf(k), ge: d.sf(k - 1), lt: d.cdf(k - 1), le: d.cdf(k) }[other], 6) + '. Hai kết quả lệch nhau đúng P(X = ' + k + ') = ' + fmt(d.pmf(k), 6) + '.'] : [])];
      }

      let sim = null; // { total, hit, counts }
      const bins = 24, width = (d.hi - d.lo) / bins;
      const simShape = () => (!sim ? null : d.continuous
        ? sim.counts.map((c, i) => ({ a: d.lo + i * width, b: d.lo + (i + 1) * width, freq: c / sim.total, density: c / sim.total / width }))
        : new Map(sim.counts.map((c, i) => [d.lo + i, c / sim.total])));
      const range = ask === 'eq' && d.continuous ? null : [lo, hi];
      const table = d.continuous
        ? [['x', 'f(x)', 'P(X < x)'], Array.from({ length: 9 }, (_, i) => v.mu + (i - 4) * v.sigma).map(x => [fmt(x), fmt(d.pdf(x), 6), fmt(d.cdf(x), 6)])]
        : [['x', 'P(X = x)', 'P(X ≤ x)'], Array.from({ length: d.hi - d.lo + 1 }, (_, i) => d.lo + i).slice(0, 200).map(x => [x, fmt(d.pmf(x), 6), fmt(d.cdf(x), 6)])];
      return {
        html: conclusion(label + ' = ' + fmt(p, 6), 'Khoảng ' + pct(p) + '. ' + (v.type === 'binomial' ? 'Mô hình đúng khi ' + v.n + ' phép thử độc lập và cùng xác suất p.' : v.type === 'poisson' ? 'Mô hình đúng khi các sự kiện độc lập và cường độ λ không đổi.' : 'Mô hình đúng khi dữ liệu xấp xỉ dạng chuông đối xứng.')) +
          CHART + '<div class="xs-legend" data-legend></div>' + C.altTable(table[0], table[1], 'Bảng xác suất') +
          '<div class="result-block xs-sim"><h3>So với mô phỏng</h3><div class="xs-row"><label>Cỡ mẫu <select class="select" data-size>' + [100, 1000, 10000, 100000].map(n => '<option value="' + n + '"' + (n === 1000 ? ' selected' : '') + '>' + fmt(n) + '</option>').join('') + '</select></label>' +
          '<button type="button" class="btn btn-primary btn-sm" data-run>Chạy mô phỏng</button><button type="button" class="btn btn-secondary btn-sm" data-stop disabled>Dừng</button></div><p role="status" data-sim>Mô phỏng là kết quả ngẫu nhiên, thay đổi sau mỗi lần chạy.</p></div>' +
          steps(how) + cards([['Kỳ vọng', fmt(d.mean)], ['Phương sai', fmt(d.variance)], ['Độ lệch chuẩn', fmt(sd)]]),
        draw: w => C.distribution(w, d, { on: inside, range, marks: [lo, hi].filter(Number.isFinite).filter((x, i, all) => all.indexOf(x) === i).map(x => [x, fmt(x)]), sim: simShape(), label: d.continuous ? 'x' : 'Số lần x', alt: 'Phân phối với phần ' + label + ' được tô, xác suất ' + fmt(p) }),
        bind(out, onStop) {
          const get = s => out.querySelector(s);
          const legend = () => { get('[data-legend]').outerHTML = C.legend([['c1' + (d.continuous ? ' rule' : ''), 'Lý thuyết'], ['c2', 'Phần đang tính'], ...(sim ? [[d.continuous ? 'soft' : 'ink dot', 'Mô phỏng']] : [])]).replace('<div', '<div data-legend'); };
          legend();
          let halt = null;
          const done = () => { halt?.(); halt = null; get('[data-run]').disabled = false; get('[data-stop]').disabled = true; };
          onStop(() => halt?.());
          get('[data-stop]').addEventListener('click', done);
          get('[data-run]').addEventListener('click', () => {
            const size = Number(get('[data-size]').value), random = E.rng(Math.floor(Math.random() * 2 ** 31));
            sim = { total: 0, hit: 0, counts: Array(d.continuous ? bins : d.hi - d.lo + 1).fill(0) };
            get('[data-run]').disabled = true;
            get('[data-stop]').disabled = false;
            legend();
            halt = global.XstkLab.animate(() => {
              const until = performance.now() + 10;
              do {
                for (let i = 0; i < 20 && sim.total < size; i++) {
                  const x = d.sample(random), at = d.continuous ? Math.floor((x - d.lo) / width) : x - d.lo;
                  sim.total++;
                  if (inside(x)) sim.hit++;
                  if (at >= 0 && at < sim.counts.length) sim.counts[at]++;
                }
              } while (sim.total < size && performance.now() < until);
              chart().redraw();
              get('[data-sim]').textContent = 'Đã lấy ' + fmt(sim.total) + ' giá trị · tần suất ' + fmt(sim.hit / sim.total) + ' · lý thuyết ' + fmt(p) + ' · lệch ' + fmt(Math.abs(sim.hit / sim.total - p));
              if (sim.total < size) return true;
              done();
              return false;
            });
          });
        }
      };
    }
  };

  /* -------------------- 3. Phân tích dữ liệu -------------------- */
  const RAIN = global.XstkLab.RAIN;
  TOOLS.descriptive = {
    title: 'Phân tích dữ liệu',
    lead: 'Mỗi dòng là một quan sát. Dữ liệu chỉ được xử lý trên trình duyệt của bạn.',
    presets: {
      ca_ngu: { label: 'Cá ngừ (Bài 8)', values: { kind: 'one', data: '1,8\n2,1\n1,7\n1,6\n0,9\n2,7\n1,8' } },
      trung_ga: { label: 'Trứng gà (Bài 8)', values: { kind: 'freq', data: '150\t4\n160\t16\n165\t25\n170\t30\n180\t15\n185\t10' } },
      day_mau: { label: 'Có ngoại lệ', values: { kind: 'one', data: '2\n4\n4\n4\n5\n5\n7\n9\n30' } },
      luong_mua: { label: 'Lượng mưa (Bài 13)', values: { kind: 'pairs', data: RAIN.map(row => row.map(x => fmt(x)).join('\t')).join('\n') } }
    },
    fields: raw => [
      pick('kind', 'Kiểu dữ liệu', [['one', 'Một cột số'], ['freq', 'Bảng tần số: giá trị, số lần'], ['pairs', 'Cặp số: x, y']], true),
      { name: 'data', label: raw.kind === 'one' ? 'Dữ liệu, mỗi dòng một số' : raw.kind === 'freq' ? 'Dữ liệu, mỗi dòng: giá trị rồi tần số' : 'Dữ liệu, mỗi dòng: x rồi y', area: true,
        hint: raw.kind === 'one' ? 'Dấu phẩy là dấu thập phân. Tối đa ' + E.LIMITS.rows + ' dòng.' : 'Ngăn hai cột bằng dấu chấm phẩy hoặc dán từ Excel (phím Tab). Dấu phẩy là dấu thập phân.' }
    ],
    run({ kind, data }) {
      const rows = E.parseData(data, kind === 'one' ? 1 : 2, global.MathHelpCourses.parseNumber);
      return kind === 'pairs' ? pairs(rows) : single(kind === 'freq' ? E.expandFrequencies(rows) : rows.map(row => row[0]));
    }
  };

  const QUARTILE = 'Tứ phân vị nội suy tuyến tính tại vị trí 1 + (n − 1)q, giống QUARTILE.INC của Excel. Sách khác có thể dùng quy ước khác.';
  function single(values) {
    const d = E.describe(values), flat = d.min === d.max;
    const warn = d.n === 1 ? 'Mẫu chỉ có một giá trị nên không tính được phương sai mẫu s² (mẫu số n − 1 = 0).' : flat ? 'Mọi giá trị bằng nhau nên phương sai bằng 0.' : '';
    const bins = flat ? 1 : Math.min(20, Math.max(4, Math.ceil(Math.log2(d.n) + 1))), size = flat ? 1 : (d.max - d.min) / bins, start = flat ? d.min - 0.5 : d.min;
    const count = Array(bins).fill(0);
    values.forEach(v => count[Math.min(bins - 1, Math.floor((v - start) / size))]++);
    const inside = d.sorted.filter(v => !d.outliers.includes(v)), pad = (flat ? 1 : d.max - d.min) * 0.05;
    const x = [start - pad, start + bins * size + pad];
    return {
      html: conclusion('x̄ = ' + fmt(d.mean) + (d.sdSample === null ? '' : ', s = ' + fmt(d.sdSample)), (warn ? warn + ' ' : '') + 'Trung vị là ' + fmt(d.median) + '. ' + (d.outliers.length ? 'Có ' + d.outliers.length + ' giá trị nằm ngoài hai râu của biểu đồ hộp. Chúng kéo trung bình mạnh hơn trung vị.' : 'Không có giá trị nào nằm ngoài hai râu của biểu đồ hộp.'), warn ? 'warn' : 'ok') +
        '<h3 class="xs-chart-title">Biểu đồ tần số và biểu đồ hộp</h3>' + CHART + C.altTable(['Khoảng', 'Tần số', 'Tần suất'], count.map((c, i) => [flat ? fmt(d.min) : '[' + fmt(start + i * size) + '; ' + fmt(start + (i + 1) * size) + (i === bins - 1 ? ']' : ')'), c, pct(c / d.n)]), 'Tần số theo khoảng') +
        cards([['Cỡ mẫu n', d.n], ['Tổng Σx', fmt(d.sum)], ['Trung bình x̄', fmt(d.mean)], ['Trung vị', fmt(d.median)], ['Mốt', d.modes.length ? d.modes.slice(0, 5).map(v => fmt(v)).join('; ') : 'Không có'], ['Nhỏ nhất, lớn nhất', fmt(d.min) + '; ' + fmt(d.max)],
          ['Tứ phân vị Q₁, Q₃', fmt(d.q1) + '; ' + fmt(d.q3)], ['Phương sai mẫu s² (n − 1)', fmt(d.varSample)], ['Độ lệch chuẩn mẫu s', fmt(d.sdSample)], ['Phương sai tổng thể σ² (n)', fmt(d.varPop)]]) +
        steps(['x̄ = ' + F('Σxᵢ', 'n') + ' = ' + F(fmt(d.sum), d.n) + ' = <strong>' + fmt(d.mean) + '</strong>.', 'Tổng bình phương độ lệch: Σ(xᵢ − x̄)² = ' + fmt(d.ss) + '.',
          d.n > 1 ? 's² = ' + F(fmt(d.ss), d.n + ' − 1') + ' = <strong>' + fmt(d.varSample) + '</strong>, s = √s² = <strong>' + fmt(d.sdSample) + '</strong>.' : 'n = 1 nên không tính được s².',
          'Dữ liệu là mẫu thì chia cho n − 1. Chỉ khi có toàn bộ tổng thể mới chia cho n: σ² = ' + fmt(d.varPop) + '.']) + note('Quy ước', '<p>' + QUARTILE + ' Râu dài tối đa 1,5 lần khoảng Q₃ − Q₁.</p>'),
      draw: w => C.plot(w, { x, y: [0, Math.max(...count) * 1.12], xLabel: '', yLabel: 'Tần số', h: 220, alt: 'Biểu đồ tần số ' + bins + ' khoảng' }, g => count.map((c, i) => g.bar(start + i * size, start + (i + 1) * size, c, 'c1', 'Từ ' + fmt(start + i * size) + ' đến ' + fmt(start + (i + 1) * size) + ': ' + c)).join('')) +
        C.plot(w, { x, y: [0, 1], noY: 'keep', xLabel: 'Giá trị', h: 110, top: 8, alt: 'Biểu đồ hộp: Q₁ = ' + fmt(d.q1) + ', trung vị ' + fmt(d.median) + ', Q₃ = ' + fmt(d.q3) }, g =>
          g.seg(inside[0], 0.5, inside.at(-1), 0.5, 'ink thin') + '<rect class="node hot" x="' + g.X(d.q1) + '" y="' + g.Y(0.85) + '" width="' + Math.max(1, g.X(d.q3) - g.X(d.q1)) + '" height="' + (g.Y(0.15) - g.Y(0.85)) + '"/>' +
          g.seg(d.median, 0.15, d.median, 0.85, 'ink') + g.dot(d.mean, 0.5, 'c1', 'Trung bình ' + fmt(d.mean)) + d.outliers.map(v => g.dot(v, 0.5, 'c2', 'Ngoại lệ ' + fmt(v))).join('')) +
        C.legend([['ink rule', 'Trung vị'], ['c1 dot', 'Trung bình'], ...(d.outliers.length ? [['c2 dot', 'Ngoại lệ']] : [])])
    };
  }

  function pairs(rows) {
    const xs = rows.map(r => r[0]), ys = rows.map(r => r[1]);
    const f = E.regression(xs, ys), dx = E.describe(xs), dy = E.describe(ys), ok = f.slope !== null;
    const equation = ok && 'ŷ = ' + fmt(f.intercept) + (f.slope < 0 ? ' − ' : ' + ') + fmt(Math.abs(f.slope)) + 'x';
    const pad = (a, b) => { const p = (b - a) * 0.08 || 1; return [a - p, b + p]; };
    const x = pad(dx.min, dx.max), line = v => f.intercept + f.slope * v;
    const y = pad(Math.min(dy.min, ...(ok ? x.map(line) : [])), Math.max(dy.max, ...(ok ? x.map(line) : [])));
    const summary = !ok ? conclusion('Không có đường hồi quy', 'Mọi x bằng nhau nên S<sub>xx</sub> = 0. Không tính được hệ số góc và hệ số tương quan.', 'warn')
      : f.r === null ? conclusion(equation, 'Mọi y bằng nhau nên không tính được hệ số tương quan r. Đường hồi quy nằm ngang.', 'warn')
        : conclusion(equation, 'r = ' + fmt(f.r) + ', R² = ' + fmt(f.r2) + '. Đường thẳng giải thích khoảng ' + pct(f.r2, 1) + ' biến động của y trong mẫu.' + (f.n === 2 ? ' Với hai điểm, đường thẳng luôn đi qua cả hai nên R² = 1 không có ý nghĩa.' : '') + ' Tương quan không chứng minh x gây ra y.', f.n === 2 ? 'warn' : 'ok');
    return {
      html: summary + CHART + C.altTable(['x', 'y', ...(ok ? ['ŷ', 'Phần dư y − ŷ'] : [])], rows.map(([a, b], i) => [fmt(a), fmt(b), ...(ok ? [fmt(f.fitted[i]), fmt(f.residuals[i])] : [])]), 'Dữ liệu và phần dư') +
        cards([['Cỡ mẫu n', f.n], ['x̄; ȳ', fmt(f.xBar) + '; ' + fmt(f.yBar)], ['s của x; của y', fmt(dx.sdSample) + '; ' + fmt(dy.sdSample)], ['Sxx', fmt(f.sxx)], ['Syy', fmt(f.syy)], ['Sxy', fmt(f.sxy)], ...(ok ? [['SSE', fmt(f.sse)], ['s = √(SSE/(n − 2))', f.s === null ? 'Cần n ≥ 3' : fmt(f.s)]] : [])]) +
        (ok ? steps(['b = ' + F('S<sub>xy</sub>', 'S<sub>xx</sub>') + ' = ' + F(fmt(f.sxy), fmt(f.sxx)) + ' = <strong>' + fmt(f.slope) + '</strong>.', 'a = ȳ − b·x̄ = ' + fmt(f.yBar) + ' − (' + fmt(f.slope) + ')·' + fmt(f.xBar) + ' = <strong>' + fmt(f.intercept) + '</strong>.', 'Đường hồi quy: <strong>' + equation + '</strong>.',
          ...(f.r === null ? [] : ['r = ' + F('S<sub>xy</sub>', '√(S<sub>xx</sub>·S<sub>yy</sub>)') + ' = <strong>' + fmt(f.r) + '</strong>.']), 'Chỉ dự đoán trong khoảng x đã quan sát: từ ' + fmt(dx.min) + ' đến ' + fmt(dx.max) + '.']) : ''),
      draw: w => C.plot(w, { x, y, xLabel: 'x', yLabel: 'y', alt: 'Biểu đồ phân tán ' + f.n + ' điểm' + (ok ? ' và đường ' + equation : '') }, g =>
        (ok ? g.line(x.map(v => [v, line(v)])) + rows.map(([a, b]) => g.seg(a, b, a, line(a), 'c2 dash')).join('') : '') + rows.map(([a, b], i) => g.dot(a, b, 'ink', '(' + fmt(a) + '; ' + fmt(b) + ')' + (ok ? '\nphần dư ' + fmt(f.residuals[i]) : ''))).join('')) +
        C.legend([['ink dot', 'Quan sát'], ...(ok ? [['c1 rule', 'Đường hồi quy'], ['c2 rule dash', 'Phần dư']] : [])])
    };
  }

  /* -------------------- 4. Ước lượng và kiểm định -------------------- */
  const KNOWN = pick('known', 'Độ lệch chuẩn lấy từ', [['yes', 'Đã biết σ của tổng thể'], ['no', 'Tính từ mẫu (s)']], true);
  const CONF = num('conf', 'Độ tin cậy', 'Nhập 0,95 hoặc 95%');
  const ALPHA = num('alpha', 'Mức ý nghĩa α', RATIO);
  const SIDE = pick('side', 'Đối thuyết H₁', SIDES);
  const TYPES = [['meanCI', 'Khoảng tin cậy: trung bình'], ['propCI', 'Khoảng tin cậy: tỷ lệ'], ['meanTest', 'Kiểm định: trung bình'], ['propTest', 'Kiểm định: tỷ lệ'], ['twoMeans', 'So sánh hai trung bình'], ['twoProps', 'So sánh hai tỷ lệ']];
  TOOLS.inference = {
    title: 'Ước lượng và kiểm định',
    lead: 'Chọn bài toán trước, sau đó nhập số liệu tóm tắt của mẫu.',
    presets: {
      ham_luong_kem: { label: 'Hàm lượng kẽm (Bài 9)', values: { type: 'meanCI', known: 'yes', n: '35', mean: '2,5', sd: '0,3', conf: '95%' } },
      mau_nho: { label: 'Mẫu nhỏ (Bài 9)', values: { type: 'meanCI', known: 'no', n: '7', mean: '10', sd: '0,2828427', conf: '95%' } },
      hbo: { label: 'Xem HBO (Bài 10)', values: { type: 'propCI', n: '500', x: '340', conf: '95%' } },
      day_cau: { label: 'Dây câu (Bài 11)', values: { type: 'meanTest', known: 'yes', n: '50', mean: '7,8', sd: '0,5', mu0: '8', alpha: '0,01', side: 'two' } },
      may_hut_bui: { label: 'Máy hút bụi (Bài 11)', values: { type: 'meanTest', known: 'no', n: '12', mean: '42', sd: '11,9', mu0: '46', alpha: '0,05', side: 'two' } },
      mai_mon: { label: 'Mài mòn (Bài 11)', values: { type: 'twoMeans', method: 'pooled', n1: '12', mean1: '84', sd1: '4', n2: '10', mean2: '81', sd2: '5', d0: '0', alpha: '0,05', side: 'right' } },
      thuoc_moi: { label: 'Thuốc mới (Bài 12)', values: { type: 'propTest', n: '100', x: '70', p0: '0,6', alpha: '0,04', side: 'right' } },
      cu_tri: { label: 'Cử tri (Bài 12)', values: { type: 'twoProps', n1: '200', x1: '120', n2: '500', x2: '240', alpha: '0,025', side: 'two' } }
    },
    defaults: { known: 'no', side: 'two', method: 'pooled', conf: '95%', alpha: '0,05', d0: '0' },
    fields(raw) {
      const sd = i => num('sd' + i, raw.method === 'known' ? 'σ' + '₁₂'[i - 1] : 's' + '₁₂'[i - 1]);
      return [pick('type', 'Bài toán', TYPES, true), ...{
        meanCI: () => [KNOWN, num('n', 'Cỡ mẫu n'), num('mean', 'Trung bình mẫu x̄'), num('sd', raw.known === 'yes' ? 'Độ lệch chuẩn σ' : 'Độ lệch chuẩn mẫu s'), CONF],
        propCI: () => [num('n', 'Cỡ mẫu n'), num('x', 'Số phần tử có tính chất x'), CONF],
        meanTest: () => [KNOWN, num('n', 'Cỡ mẫu n'), num('mean', 'Trung bình mẫu x̄'), num('sd', raw.known === 'yes' ? 'Độ lệch chuẩn σ' : 'Độ lệch chuẩn mẫu s'), num('mu0', 'Giá trị μ₀ trong H₀'), SIDE, ALPHA],
        propTest: () => [num('n', 'Cỡ mẫu n'), num('x', 'Số phần tử có tính chất x'), num('p0', 'Giá trị p₀ trong H₀', RATIO), SIDE, ALPHA],
        twoMeans: () => [pick('method', 'Điều kiện', [['pooled', 'Chưa biết σ, giả thiết σ₁ = σ₂'], ['large', 'Chưa biết σ, n₁ và n₂ từ 30'], ['known', 'Đã biết σ₁, σ₂']], true), num('n1', 'Cỡ mẫu n₁'), num('n2', 'Cỡ mẫu n₂'), num('mean1', 'Trung bình x̄₁'), num('mean2', 'Trung bình x̄₂'), sd(1), sd(2), num('d0', 'Hiệu d₀ trong H₀'), SIDE, ALPHA],
        twoProps: () => [num('n1', 'Cỡ mẫu n₁'), num('n2', 'Cỡ mẫu n₂'), num('x1', 'Số phần tử x₁'), num('x2', 'Số phần tử x₂'), SIDE, ALPHA]
      }[raw.type]()];
    },
    run(v) {
      v.known = v.known === 'yes';
      return { meanCI, propCI, meanTest, propTest, twoMeans, twoProps }[v.type](v);
    }
  };

  const small = n => (n < 30 ? ' Cỡ mẫu dưới 30 nên cần giả thiết tổng thể chuẩn hoặc xấp xỉ chuẩn.' : '');
  const boundsTable = items => C.altTable(['Khoảng', 'Cận dưới', 'Tâm', 'Cận trên'], items.map(i => [i.label, fmt(i.lo), fmt(i.center), fmt(i.hi)]), 'Các khoảng tin cậy');

  function meanCI(v) {
    const r = E.meanInterval(v), s = v.known ? 'σ' : 's', stat = r.dist;
    const slide = !v.known && v.n >= 30 ? E.meanInterval({ ...v, known: true }) : null;
    const items = [{ label: 'Theo ' + (v.known ? 'z' : 't bậc ' + r.df), lo: r.lo, hi: r.hi, center: r.center }, ...(slide ? [{ label: 'Theo z (giáo án, n ≥ 30)', lo: slide.lo, hi: slide.hi, center: slide.center, cls: 'c2' }] : [])];
    return {
      html: conclusion(fmt(r.lo) + ' < μ < ' + fmt(r.hi), 'Với độ tin cậy ' + pct(r.conf) + ', trung bình tổng thể nằm trong khoảng này. Nếu lặp lại cách lấy mẫu nhiều lần, khoảng ' + pct(r.conf) + ' số khoảng thu được chứa μ.') + CHART + boundsTable(items) +
        steps([(v.known ? 'Đã biết σ nên dùng phân phối chuẩn tắc.' : 'Chưa biết σ nên dùng t với n − 1 = ' + r.df + ' bậc tự do.') + small(v.n), 'Giá trị tới hạn ' + stat + '<sub>α/2</sub> = ' + fmt(r.crit) + ', với α/2 = ' + fmt((1 - r.conf) / 2) + '.',
          'Sai số ε = ' + fmt(r.crit) + '·' + F(fmt(v.sd), '√' + v.n) + ' = <strong>' + fmt(r.margin) + '</strong>.', 'x̄ ± ε = ' + fmt(v.mean) + ' ± ' + fmt(r.margin) + '.',
          ...(slide ? ['Giáo án dùng z khi n ≥ 30: ' + fmt(slide.lo) + ' &lt; μ &lt; ' + fmt(slide.hi) + '. Hai kết quả gần nhau vì t tiến về z.'] : [])]),
      draw: w => C.intervals(w, items, { ref: v.mean, refLabel: 'x̄ = ' + fmt(v.mean), xLabel: 'Giá trị của μ', alt: 'Khoảng tin cậy từ ' + fmt(r.lo) + ' đến ' + fmt(r.hi) })
    };
  }
  function propCI(v) {
    const r = E.proportionInterval(v), a = r.wilson, b = r.wald, z = b.crit;
    const items = [{ label: 'Wilson', ...a }, { label: 'Công thức giáo án', ...b, cls: 'c2' }];
    const risky = Math.min(v.x, v.n - v.x) < 5;
    return {
      html: conclusion('Wilson: ' + fmt(a.lo) + ' < p < ' + fmt(a.hi), 'Với độ tin cậy ' + pct(b.conf) + ', tỷ lệ tổng thể nằm trong khoảng từ ' + pct(a.lo) + ' đến ' + pct(a.hi) + '. Công thức trong giáo án cho ' + fmt(b.lo) + ' &lt; p &lt; ' + fmt(b.hi) + '.' + (risky ? ' Có ít hơn 5 phần tử ở một phía nên công thức giáo án kém chính xác. Hãy ưu tiên Wilson.' : ''), risky ? 'warn' : 'ok') + CHART + boundsTable(items) +
        steps(['p̂ = ' + F(v.x, v.n) + ' = <strong>' + fmt(r.p) + '</strong>, z<sub>α/2</sub> = ' + fmt(z) + '.', 'Giáo án (Wald): ε = ' + fmt(z) + '·√(' + fmt(r.p) + '·' + fmt(1 - r.p) + '/' + v.n + ') = ' + fmt(b.margin) + ', khoảng ' + fmt(b.lo) + ' đến ' + fmt(b.hi) + '.',
          'Wilson, tâm: ' + F('p̂ + z²/(2n)', '1 + z²/n') + ' = ' + fmt(a.center) + '.', 'Wilson, sai số: ' + F('z', '1 + z²/n') + '·√(p̂q̂/n + z²/(4n²)) = ' + fmt(a.margin) + '.', 'Khoảng Wilson luôn nằm trong [0; 1] và giữ độ tin cậy tốt hơn khi p̂ gần 0 hoặc 1. Làm bài theo giáo án thì dùng công thức giáo án.']),
      draw: w => C.intervals(w, items, { ref: r.p, refLabel: 'p̂ = ' + fmt(r.p), xLabel: 'Giá trị của p', alt: 'Hai khoảng tin cậy cho tỷ lệ' })
    };
  }

  // Phần chung của bốn kiểm định.
  function testResult(r, { h0, h1, formula, reason, claim, extra = [] }) {
    const s = r.dist, crit = fmt(r.crit);
    const region = { two: '(−∞; −' + crit + '] ∪ [' + crit + '; +∞)', right: '[' + crit + '; +∞)', left: '(−∞; −' + crit + ']' }[r.side];
    const tail = r.side === 'two' ? 'α/2' : 'α';
    return {
      html: conclusion(r.reject ? 'Bác bỏ H₀' : 'Chưa đủ bằng chứng bác bỏ H₀', 'Với mức ý nghĩa α = ' + fmt(r.alpha) + ', ' + (r.reject ? 'dữ liệu ủng hộ ' + claim + '.' : 'dữ liệu chưa cho thấy ' + claim + '. Điều này không chứng minh H₀ đúng.'), r.reject ? 'ok' : 'info') +
        CHART + C.legend([['c1 rule', 'Phân phối của ' + s + ' khi H₀ đúng'], ['c2', 'Miền bác bỏ'], ['ink rule', 'Giá trị tính được']]) +
        C.altTable(['Đại lượng', 'Giá trị'], [['Chỉ tiêu ' + s, fmt(r.stat)], ...(r.df ? [['Bậc tự do', r.df]] : []), ['Giá trị tới hạn', crit], ['Miền bác bỏ', region], ['p-value', fmt(r.pValue, 6)], ['α', fmt(r.alpha)]], 'Số liệu của kiểm định') +
        steps(['H₀: ' + h0 + ' &nbsp;và&nbsp; H₁: ' + h1 + '.', reason, s + ' = ' + formula + ' = <strong>' + fmt(r.stat) + '</strong>.', 'Miền bác bỏ với ' + s + '<sub>' + tail + '</sub> = ' + crit + ': D = ' + region + '. ' + s + (r.reject ? ' ∈ D.' : ' ∉ D.'),
          'p-value = ' + fmt(r.pValue, 6) + (r.reject ? ' ≤ ' : ' > ') + fmt(r.alpha) + ', cho cùng kết luận.', ...extra]) +
        note('Đọc p-value', '<p>Nếu H₀ đúng, xác suất gặp một mẫu cho ' + s + ' ít nhất cực đoan như vậy là ' + pct(r.pValue) + '. Đây không phải xác suất H₀ đúng.</p>'),
      draw: w => C.rejection(w, r, s)
    };
  }
  function meanTest(v) {
    const r = E.meanTest(v), h1 = 'μ ' + SIGN[v.side].replace('<', '&lt;') + ' ' + fmt(v.mu0);
    const slide = !v.known && v.n >= 30 ? E.meanTest({ ...v, known: true }) : null;
    return testResult(r, { h0: 'μ = ' + fmt(v.mu0), h1, claim: h1, formula: F(fmt(v.mean) + ' − ' + fmt(v.mu0), fmt(v.sd) + '/√' + v.n),
      reason: (v.known ? 'Đã biết σ nên dùng z.' : 'Chưa biết σ nên dùng t với ' + r.df + ' bậc tự do.') + small(v.n),
      extra: slide ? ['Giáo án dùng z khi n ≥ 30: mốc ' + fmt(slide.crit) + ', ' + (slide.reject === r.reject ? 'cho cùng kết luận.' : 'cho kết luận khác. Khi hai cách lệch nhau, kết quả nằm sát ngưỡng.')] : [] });
  }
  function propTest(v) {
    const r = E.proportionTest(v), h1 = 'p ' + SIGN[v.side].replace('<', '&lt;') + ' ' + fmt(v.p0), low = Math.min(v.n * v.p0, v.n * (1 - v.p0)) < 5;
    return testResult(r, { h0: 'p = ' + fmt(v.p0), h1, claim: h1, formula: F(fmt(r.p) + ' − ' + fmt(v.p0), '√(' + fmt(v.p0) + '·' + fmt(1 - v.p0) + '/' + v.n + ')'),
      reason: low ? '<strong>Cảnh báo:</strong> np₀ hoặc nq₀ nhỏ hơn 5 nên xấp xỉ chuẩn kém tin cậy.' : 'np₀ = ' + fmt(v.n * v.p0, 1) + ' và nq₀ = ' + fmt(v.n * (1 - v.p0), 1) + ' đều từ 5 trở lên nên dùng được xấp xỉ chuẩn.' });
  }
  const gap = r => 'Khoảng tin cậy ' + pct(r.interval.conf) + ' cho hiệu: ' + fmt(r.interval.lo) + ' đến ' + fmt(r.interval.hi) + '.';
  function twoMeans(v) {
    const r = E.twoMeans(v), h1 = 'μ₁ − μ₂ ' + SIGN[v.side].replace('<', '&lt;') + ' ' + fmt(v.d0);
    return testResult(r, { h0: 'μ₁ − μ₂ = ' + fmt(v.d0), h1, claim: h1, formula: F(fmt(v.mean1) + ' − ' + fmt(v.mean2) + ' − ' + fmt(v.d0), fmt(r.se)),
      reason: 'Cần hai mẫu <strong>độc lập</strong>. Đo cùng đối tượng hai lần thì lấy hiệu từng cặp rồi dùng bài toán một trung bình. ' + (r.sp ? 'Độ lệch chuẩn gộp s<sub>p</sub> = ' + fmt(r.sp) + ', bậc tự do ' + r.df + '.' + small(Math.min(v.n1, v.n2)) : 'Sai số chuẩn = √(' + fmt(v.sd1) + '²/' + v.n1 + ' + ' + fmt(v.sd2) + '²/' + v.n2 + ').'), extra: [gap(r)] });
  }
  function twoProps(v) {
    const r = E.twoProportions(v), h1 = 'p₁ ' + SIGN[v.side].replace('<', '&lt;') + ' p₂';
    return testResult(r, { h0: 'p₁ = p₂', h1, claim: h1, formula: F(fmt(r.p1) + ' − ' + fmt(r.p2), fmt(r.se)),
      reason: 'Hai mẫu độc lập. p̂₁ = ' + fmt(r.p1) + ', p̂₂ = ' + fmt(r.p2) + ', tỷ lệ gộp p̂ = ' + F((v.x1 + v.x2), (v.n1 + v.n2)) + ' = ' + fmt(r.p) + '.', extra: [gap(r)] });
  }

  /* -------------------- Khung chung -------------------- */
  const REASONS = { empty: 'Ô này đang trống.', nan: 'Hãy nhập một số, ví dụ 0,25 hoặc 1/4.', zero: 'Mẫu số phải khác 0.', range: 'Số quá lớn.' };

  function mount(host, toolId, presetId, tabsHTML) {
    const tool = TOOLS[toolId];
    const first = tool.presets[presetId] ? presetId : Object.keys(tool.presets)[0];
    let raw, active, chart = null, cleanups = [];
    const load = id => { active = id; raw = { ...tool.defaults, ...tool.presets[id].values }; };

    host.innerHTML = '<div class="xs-tool">' + tabsHTML + '<div class="card" style="margin-bottom:1.1rem;"><h1 style="font-size:1.45rem; margin:0 0 .25rem;">' + tool.title + '</h1><p class="course-line" style="margin:0;">' + tool.lead + '</p></div>' +
      '<div class="tool-grid"><form class="card" novalidate><div class="xs-presets" role="group" aria-label="Dữ liệu mẫu">' + Object.entries(tool.presets).map(([id, p]) => '<button type="button" class="btn btn-sm btn-secondary" data-preset="' + id + '">' + p.label + '</button>').join('') + '</div>' +
      '<div class="xs-fields"></div><div class="xs-row"><button type="submit" class="btn btn-primary">Tính</button><button type="button" class="btn btn-secondary" data-reset>Đặt lại</button></div></form><section class="card xs-output" aria-label="Kết quả"></section></div></div>';
    const form = host.querySelector('form'), out = host.querySelector('.xs-output'), box = host.querySelector('.xs-fields');
    out.setAttribute('aria-live', 'polite');

    function clear() {
      cleanups.forEach(run => run());
      cleanups = [];
      chart?.destroy();
      chart = null;
    }
    function paintFields() {
      box.innerHTML = tool.fields(raw).map(f => {
        const id = 'xs-' + f.name, value = esc(raw[f.name] ?? '');
        const described = ' id="' + id + '" name="' + f.name + '" aria-describedby="' + id + '-hint ' + id + '-err"';
        const control = f.options ? '<select class="select"' + described + '>' + f.options.map(([v, label]) => '<option value="' + v + '"' + (v === raw[f.name] ? ' selected' : '') + '>' + esc(label) + '</option>').join('') + '</select>'
          : f.area ? '<textarea class="textarea" rows="9" spellcheck="false"' + described + '>' + value + '</textarea>'
            : '<input class="input" type="text" inputmode="text" autocomplete="off"' + described + ' value="' + value + '">';
        return '<div class="xs-field' + (f.options || f.area ? ' is-wide' : '') + '"><label for="' + id + '">' + f.label + '</label>' + control + '<small id="' + id + '-hint">' + (f.hint || '') + '</small><small class="xs-error" id="' + id + '-err" role="alert"></small></div>';
      }).join('');
      host.querySelectorAll('[data-preset]').forEach(b => b.setAttribute('aria-pressed', b.dataset.preset === active));
    }
    function stale() {
      if (!out.querySelector('.xs-stale')) { clear(); out.innerHTML = '<p class="xs-stale">Đầu vào đã thay đổi. Bấm <strong>Tính</strong> để xem kết quả mới.</p>'; }
    }
    function showError(message, field) {
      const control = form.elements[field];
      if (!control) { out.innerHTML = '<div class="callout callout-err">' + esc(message) + '</div>'; return; }
      control.classList.add('is-invalid');
      control.setAttribute('aria-invalid', 'true');
      document.getElementById('xs-' + field + '-err').textContent = message;
    }
    function compute(focusError) {
      clear();
      form.querySelectorAll('.is-invalid').forEach(el => { el.classList.remove('is-invalid'); el.removeAttribute('aria-invalid'); });
      form.querySelectorAll('.xs-error').forEach(el => { el.textContent = ''; });
      const values = {};
      let bad = null;
      for (const f of tool.fields(raw)) {
        if (f.options || f.area) { values[f.name] = raw[f.name]; continue; }
        const parsed = global.MathHelpCourses.parseNumber(raw[f.name] ?? '');
        if (parsed.ok) values[f.name] = parsed.value;
        else { showError(REASONS[parsed.reason], f.name); bad = bad || f.name; }
      }
      let result;
      if (!bad) {
        try {
          result = tool.run(values, { preset: tool.presets[active], chart: () => chart });
        } catch (error) {
          if (!('field' in error)) throw error;
          showError(error.message, error.field);
          bad = error.field;
        }
      }
      if (bad) {
        out.innerHTML = '<p class="xs-stale">Chưa có kết quả. Hãy sửa ô được đánh dấu.</p>';
        if (focusError) form.elements[bad]?.focus();
        return;
      }
      out.innerHTML = result.html;
      chart = C.mount(out.querySelector('[data-chart]'), result.draw);
      result.bind?.(out, stop => cleanups.push(stop));
      if (focusError && innerWidth <= 980) out.scrollIntoView({ block: 'start' });
    }

    form.addEventListener('input', e => {
      if (!e.target.name) return;
      raw[e.target.name] = e.target.value;
      if (active) { active = null; host.querySelectorAll('[data-preset]').forEach(b => b.setAttribute('aria-pressed', 'false')); }
      stale();
      if (tool.fields(raw).find(f => f.name === e.target.name)?.structural) {
        const { name } = e.target;
        paintFields();
        form.elements[name].focus({ preventScroll: true });
      }
    });
    form.addEventListener('submit', e => { e.preventDefault(); compute(true); });
    form.addEventListener('click', e => {
      const preset = e.target.closest('[data-preset]')?.dataset.preset;
      if (!preset && !e.target.closest('[data-reset]')) return;
      load(preset || first);
      paintFields();
      compute();
    });
    load(first);
    paintFields();
    compute();
    return { destroy: clear };
  }

  global.XstkTools = { mount, presets: Object.fromEntries(Object.entries(TOOLS).map(([id, tool]) => [id, Object.keys(tool.presets)])), TOOLS };
})(window);
