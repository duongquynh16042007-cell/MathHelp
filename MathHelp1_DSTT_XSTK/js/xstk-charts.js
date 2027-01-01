/* ==========================================================================
   MathHelp — Biểu đồ SVG cho Xác suất thống kê.
   Mọi biểu đồ vẽ theo chiều rộng thật của khung nên chữ không bị thu nhỏ trên
   điện thoại. Màu lấy từ css/xstk.css nên đổi sáng/tối không cần vẽ lại.
   ========================================================================== */
(function (global) {
  'use strict';

  const E = global.XstkEngine;
  const esc = value => String(value).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

  // Số hiển thị theo kiểu Việt Nam: dấu phẩy thập phân, dấu trừ thật, bỏ số 0 thừa.
  function fmt(value, digits = 4) {
    if (value === Infinity) return '+∞';
    if (value === -Infinity) return '−∞';
    if (!Number.isFinite(value)) return '—';
    const size = Math.abs(value);
    let text;
    if (size && (size < 0.5 * 10 ** -digits || size >= 1e9)) {
      const [base, power] = value.toExponential(2).split('e');
      text = base + '·10' + [...String(Number(power))].map(c => '⁻⁰¹²³⁴⁵⁶⁷⁸⁹'['-0123456789'.indexOf(c)]).join('');
    } else {
      text = value.toFixed(digits);
      if (text.includes('.')) text = text.replace(/\.?0+$/, '');
      if (text === '-0') text = '0';
      // Tách nhóm nghìn bằng khoảng trắng từ 10 000 trở lên, như cách viết trong bài.
      if (size >= 1e4) text = text.replace(/^-?\d+/, int => int.replace(/\B(?=(\d{3})+$)/g, '\u00a0'));
    }
    return text.replace('.', ',').replace('-', '−');
  }
  const pct = (value, digits = 2) => fmt(value * 100, digits) + '%';

  function ticks(min, max, count) {
    const raw = (max - min) / Math.max(1, count);
    const unit = 10 ** Math.floor(Math.log10(raw));
    const step = unit * [1, 2, 5, 10].find(m => m * unit >= raw * 0.999);
    const list = [];
    for (let i = Math.ceil(min / step - 1e-9); i * step <= max + step * 1e-9; i++) list.push(Number((i * step).toPrecision(12)));
    return list;
  }

  /* Vẽ một hệ trục. paint(g) trả về chuỗi SVG của phần dữ liệu.
     o: { x:[a,b], y:[a,b], h, xLabel, yLabel, alt, xTicks, noY } */
  function plot(w, o, paint) {
    const h = o.h || Math.round(Math.max(210, Math.min(310, w * 0.56)));
    const [x0, x1] = o.x, [y0, y1] = o.y;
    const L = o.noY === true ? 14 : 48, R = 14, T = o.top || 26, B = 42;
    const X = v => L + (v - x0) / (x1 - x0) * (w - L - R);
    const Y = v => h - B - (v - y0) / (y1 - y0) * (h - B - T);
    const xs = o.xTicks || ticks(x0, x1, Math.max(3, Math.floor((w - L) / 62)));
    const ys = o.noY ? [] : ticks(y0, y1, 4);
    const n = v => v.toFixed(1);
    const tip = text => (text ? ' data-tip="' + esc(text) + '"' : '');
    const path = pts => pts.map(([x, y], i) => (i ? 'L' : 'M') + n(X(x)) + ' ' + n(Y(y))).join('');
    const g = {
      X, Y, w, h,
      line: (pts, cls = 'c1') => '<path class="ln ' + cls + '" d="' + path(pts) + '"/>',
      area: (pts, cls = 'c2', base = y0) => (pts.length < 2 ? '' :
        '<path class="fill ' + cls + '" d="' + path([[pts[0][0], base], ...pts, [pts.at(-1)[0], base]]) + 'Z"/>'),
      // Cột chừa 1 px mỗi bên. Vùng nhận con trỏ rộng hơn cột.
      bar: (a, b, y, cls = 'c1', text = '') => {
        const gap = X(b) - X(a) > 6 ? 1 : 0;
        const top = Math.min(Y(y), Y(y0));
        return '<rect class="fill ' + cls + '" x="' + n(X(a) + gap) + '" y="' + n(top) + '" width="' + n(Math.max(0.6, X(b) - X(a) - 2 * gap)) +
          '" height="' + n(Math.max(0, Y(y0) - top)) + '"/><rect class="hit"' + tip(text) + ' x="' + n(X(a)) + '" y="' + T + '" width="' + n(X(b) - X(a)) + '" height="' + (h - B - T) + '"/>';
      },
      dot: (x, y, cls = 'c1', text = '', r = 4.5) =>
        '<circle class="dot ' + cls + '" cx="' + n(X(x)) + '" cy="' + n(Y(y)) + '" r="' + r + '"/>' +
        (text ? '<circle class="hit"' + tip(text) + ' cx="' + n(X(x)) + '" cy="' + n(Y(y)) + '" r="13"/>' : ''),
      seg: (xa, ya, xb, yb, cls = 'c1') => '<line class="ln ' + cls + '" x1="' + n(X(xa)) + '" y1="' + n(Y(ya)) + '" x2="' + n(X(xb)) + '" y2="' + n(Y(yb)) + '"/>',
      text: (x, y, label, cls = '', anchor = 'middle', dy = 0) =>
        '<text class="' + cls + '" x="' + n(X(x)) + '" y="' + n(Y(y) + dy) + '" text-anchor="' + anchor + '">' + esc(label) + '</text>',
      // Mốc dọc có nhãn phía trên. Nhãn tự lùi vào trong khung khi sát mép.
      mark: (x, label, cls = 'c2', row = 0) => {
        const px = X(x), anchor = px < L + 46 ? 'start' : px > w - R - 46 ? 'end' : 'middle';
        return '<line class="ln thin ' + cls + '" x1="' + n(px) + '" x2="' + n(px) + '" y1="' + (T - 2 + row * 14) + '" y2="' + (h - B) + '"/>' +
          '<text class="strong halo" x="' + n(px) + '" y="' + (T - 7 + row * 14) + '" text-anchor="' + anchor + '">' + esc(label) + '</text>';
      }
    };
    const grid = ys.map(v => '<line class="grid" x1="' + L + '" x2="' + (w - R) + '" y1="' + n(Y(v)) + '" y2="' + n(Y(v)) + '"/><text x="' + (L - 6) + '" y="' + n(Y(v) + 4) + '" text-anchor="end">' + fmt(v, 6) + '</text>').join('');
    const axis = '<line class="axis" x1="' + L + '" x2="' + (w - R) + '" y1="' + (h - B) + '" y2="' + (h - B) + '"/>' +
      xs.map(v => '<text x="' + n(X(v)) + '" y="' + (h - B + 16) + '" text-anchor="middle">' + (o.xText ? esc(o.xText(v)) : fmt(v, 6)) + '</text>').join('') +
      (o.xLabel ? '<text class="label" x="' + n((L + w - R) / 2) + '" y="' + (h - 6) + '" text-anchor="middle">' + esc(o.xLabel) + '</text>' : '') +
      (o.yLabel ? '<text class="label" x="4" y="12">' + esc(o.yLabel) + '</text>' : '');
    return svg(w, h, o.alt, grid + paint(g) + axis);
  }

  const svg = (w, h, alt, body) =>
    '<svg class="xs-svg" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="' + esc(alt || 'Biểu đồ') + '">' + body + '</svg>';

  const curve = (f, a, b, steps = 160) => Array.from({ length: steps + 1 }, (_, i) => { const x = a + (b - a) * i / steps; return [x, f(x)]; });

  const legend = items => '<div class="xs-legend">' + items.map(([cls, label]) => '<span><i class="' + cls + '"></i>' + esc(label) + '</span>').join('') + '</div>';

  // Bảng số thay cho biểu đồ. Ô được chuyển thành chữ thuần.
  const table = (head, rows, caption) =>
    '<div class="xs-scroll" tabindex="0" role="region" aria-label="' + esc(caption) + '"><table class="xs-table"><caption>' + esc(caption) + '</caption><thead><tr>' +
    head.map(c => '<th scope="col">' + esc(c) + '</th>').join('') + '</tr></thead><tbody>' +
    rows.map(row => '<tr>' + row.map(c => '<td>' + esc(c) + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>';
  const altTable = (head, rows, caption) => '<details class="xs-alt"><summary>Xem bảng số của biểu đồ</summary>' + table(head, rows, caption) + '</details>';

  /* Gắn biểu đồ vào khung, vẽ lại khi khung đổi chiều rộng. draw(w) trả về chuỗi HTML. */
  function mount(host, draw) {
    host.classList.add('xs-chart');
    const stage = document.createElement('div');
    const tip = document.createElement('div');
    tip.className = 'xs-tip';
    tip.hidden = true;
    host.replaceChildren(stage, tip);
    let width = 0;
    const redraw = () => {
      width = Math.floor(stage.clientWidth);
      tip.hidden = true;
      if (width > 40) stage.innerHTML = draw(width);
    };
    const observer = new ResizeObserver(() => { if (Math.floor(stage.clientWidth) !== width) redraw(); });
    observer.observe(stage);
    host.addEventListener('pointermove', e => {
      const text = e.target.dataset?.tip;
      tip.hidden = !text;
      if (!text) return;
      tip.textContent = text;
      const box = host.getBoundingClientRect();
      tip.style.left = Math.max(0, Math.min(box.width - tip.offsetWidth, e.clientX - box.left - tip.offsetWidth / 2)) + 'px';
      tip.style.top = Math.max(0, e.clientY - box.top - tip.offsetHeight - 12) + 'px';
    });
    host.addEventListener('pointerleave', () => { tip.hidden = true; });
    redraw();
    return { redraw, destroy: () => observer.disconnect() };
  }

  /* -------------------- Các hình dùng lại ở nhiều nơi -------------------- */

  // Phân phối rời rạc hoặc liên tục. on(k) hoặc [a, b] là phần được tô. sim: Map giá trị → tần suất.
  function distribution(w, d, { on, range, marks = [], sim, label = 'x', alt }) {
    if (d.continuous) {
      const top = d.pdf(d.mean) * 1.15;
      const peak = sim ? Math.max(top, ...sim.map(b => b.density * 1.05)) : top;
      return plot(w, { x: [d.lo, d.hi], y: [0, peak], xLabel: label, yLabel: 'Mật độ', alt, top: 30 }, g =>
        (sim ? sim.map(b => g.bar(b.a, b.b, b.density, 'soft', 'Mô phỏng ' + fmt(b.a, 3) + ' đến ' + fmt(b.b, 3) + ': ' + pct(b.freq))).join('') : '') +
        (range ? g.area(curve(d.pdf, Math.max(d.lo, range[0]), Math.min(d.hi, range[1])).filter(([x]) => x >= d.lo && x <= d.hi)) : '') +
        g.line(curve(d.pdf, d.lo, d.hi)) + marks.filter(m => m[0] >= d.lo && m[0] <= d.hi).map((m, i) => g.mark(m[0], m[1], 'c2', i)).join(''));
    }
    const ks = [];
    for (let k = d.lo; k <= d.hi; k++) ks.push(k);
    const top = Math.max(...ks.map(d.pmf), ...(sim ? ks.map(k => sim.get(k) || 0) : [])) * 1.12 || 1;
    const whole = ticks(d.lo, d.hi, Math.min(ks.length, Math.max(3, Math.floor(w / 46)))).filter(Number.isInteger);
    return plot(w, { x: [d.lo - 0.6, d.hi + 0.6], y: [0, top], xTicks: whole, xLabel: label, yLabel: 'Xác suất', alt }, g =>
      ks.map(k => g.bar(k - 0.42, k + 0.42, d.pmf(k), on?.(k) ? 'c2' : 'c1', 'P(X = ' + k + ') = ' + fmt(d.pmf(k)) + (sim ? '\nMô phỏng: ' + fmt(sim.get(k) || 0) : ''))).join('') +
      (sim ? ks.map(k => g.dot(k, sim.get(k) || 0, 'ink', '', 3.5)).join('') : ''));
  }

  /* Cây xác suất hai tầng. leaves là bốn nhánh theo thứ tự: A∩B, A∩Bᶜ, Aᶜ∩B, Aᶜ∩Bᶜ.
     node: { name, edge, value }, hidden: số nhánh lá đã mở (mặc định mở hết). */
  function tree(w, { root, mids, leaves, open = 4, alt }) {
    const h = 306, small = w < 430;
    const x = [6, w * (small ? 0.3 : 0.32), w * (small ? 0.655 : 0.66)];
    const boxW = [w * (small ? 0.2 : 0.2), w * (small ? 0.235 : 0.22), w - x[2] - 6];
    const midY = [78, 232], leafY = [40, 116, 194, 270], bh = 46;
    const box = (cx, cy, bw, name, value, cls) =>
      '<rect class="node ' + cls + '" x="' + cx + '" y="' + (cy - bh / 2) + '" width="' + bw + '" height="' + bh + '" rx="8"/>' +
      '<text class="strong" x="' + (cx + bw / 2) + '" y="' + (cy - 3) + '" text-anchor="middle">' + esc(name) + '</text>' +
      '<text x="' + (cx + bw / 2) + '" y="' + (cy + 14) + '" text-anchor="middle">' + esc(value) + '</text>';
    const edge = (xa, ya, xb, yb, label, up) =>
      '<line class="axis" x1="' + xa + '" y1="' + ya + '" x2="' + xb + '" y2="' + yb + '"/>' +
      '<text class="edge halo" x="' + ((xa + xb) / 2) + '" y="' + ((ya + yb) / 2 + (up ? -7 : 15)) + '" text-anchor="middle">' + esc(label) + '</text>';
    let body = '';
    mids.forEach((m, i) => { body += edge(x[0] + boxW[0], 155, x[1], midY[i], m.edge, i === 0); });
    leaves.forEach((leaf, i) => { body += edge(x[1] + boxW[1], midY[i >> 1], x[2], leafY[i], leaf.edge, i % 2 === 0); });
    body += box(x[0], 155, boxW[0], root.name, root.value, '');
    mids.forEach((m, i) => { body += box(x[1], midY[i], boxW[1], m.name, m.value, ''); });
    leaves.forEach((leaf, i) => { body += box(x[2], leafY[i], boxW[2], leaf.name, i < open ? leaf.value : '?', i < open ? (i % 2 ? 'off' : 'hot') : 'closed'); });
    return svg(w, h, alt, body);
  }

  // Đường mật độ của z hoặc t với miền bác bỏ và giá trị kiểm định.
  function rejection(w, r, statName) {
    const pdf = r.dist === 't' ? x => E.tPdf(x, r.df) : x => E.normalPdf(x);
    const m = Math.min(12, Math.max(4, r.crit * 1.35, Math.abs(r.stat) * 1.12));
    const at = Math.max(-m, Math.min(m, r.stat));
    return plot(w, { x: [-m, m], y: [0, pdf(0) * 1.12], noY: true, top: 44, xLabel: 'Giá trị ' + statName + ' khi H₀ đúng', alt: 'Mật độ của ' + statName + ', miền bác bỏ được tô, giá trị tính được ' + fmt(r.stat, 3) }, g =>
      (r.side !== 'left' ? g.area(curve(pdf, r.crit, m, 60)) + g.mark(r.crit, fmt(r.crit, 3), 'c2') : '') +
      (r.side !== 'right' ? g.area(curve(pdf, -m, -r.crit, 60)) + g.mark(-r.crit, fmt(-r.crit, 3), 'c2') : '') +
      g.line(curve(pdf, -m, m)) + g.mark(at, statName + ' = ' + fmt(r.stat, 3), 'ink', 1));
  }

  // Các khoảng tin cậy nằm ngang. items: [{ label, lo, hi, center, cls }], ref: giá trị cần đối chiếu.
  function intervals(w, items, { ref, refLabel, xLabel, alt }) {
    const all = items.flatMap(i => [i.lo, i.hi]).concat(ref === undefined ? [] : [ref]);
    const lo = Math.min(...all), hi = Math.max(...all), pad = (hi - lo) * 0.12 || 1;
    const h = 74 + items.length * 46;
    return plot(w, { x: [lo - pad, hi + pad], y: [0, items.length], noY: true, h, top: 30, xLabel, alt }, g =>
      (ref === undefined ? '' : g.mark(ref, refLabel, 'ink')) +
      items.map((it, i) => {
        const y = items.length - i - 0.7;
        return g.seg(it.lo, y, it.hi, y, it.cls || 'c1') + g.seg(it.lo, y - 0.13, it.lo, y + 0.13, it.cls || 'c1') + g.seg(it.hi, y - 0.13, it.hi, y + 0.13, it.cls || 'c1') +
          g.dot(it.center, y, it.cls || 'c1', it.label + ': ' + fmt(it.lo) + ' đến ' + fmt(it.hi)) +
          g.text((it.lo + it.hi) / 2, y, it.label, 'halo', 'middle', -13);
      }).join(''));
  }

  // Hình nhỏ trên trang chủ môn học.
  const homePreview = host => mount(host, w =>
    distribution(w, E.distribution('normal', { mu: 0, sigma: 1 }), { range: [-1, 1], label: 'z', alt: 'Đường cong chuẩn tắc, phần giữa −1 và 1 chiếm khoảng 68%' }));

  global.XstkCharts = { fmt, pct, esc, ticks, plot, svg, curve, legend, table, altTable, mount, distribution, tree, rejection, intervals, homePreview };
})(typeof window === 'undefined' ? globalThis : window);
