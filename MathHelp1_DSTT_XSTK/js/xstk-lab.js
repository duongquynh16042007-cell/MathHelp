/* ==========================================================================
   MathHelp — Mô hình tương tác của 14 bài Xác suất thống kê.
   Mỗi mô hình: một câu hỏi dự đoán, thanh trượt hoặc nút, biểu đồ và câu đọc kết quả.
   ========================================================================== */
(function (global) {
  'use strict';

  const E = global.XstkEngine;
  const C = global.XstkCharts;
  const { fmt, pct } = C;
  const normal = (mu, sigma) => E.distribution('normal', { mu, sigma });
  const seed = () => Math.floor(Math.random() * 2 ** 31);

  // Dữ liệu ví dụ lượng mưa của Bài 13 và 14, dùng chung với công cụ Phân tích dữ liệu.
  const RAIN = [[4.3, 126], [4.5, 121], [5.9, 116], [5.6, 118], [6.1, 114], [5.2, 118], [3.8, 132], [2.1, 141], [7.5, 108]];
  const RAIN_FIT = E.regression(RAIN.map(p => p[0]), RAIN.map(p => p[1]));
  // Bài 13 cho dịch điểm cuối để thấy một quan sát kéo cả đường thẳng.
  const rainWith = y => RAIN.map((p, i) => (i === RAIN.length - 1 ? [p[0], y] : p));
  const fitOf = points => E.regression(points.map(p => p[0]), points.map(p => p[1]));

  // Chạy một việc theo từng khung hình để trang không bị đứng. Trả về hàm dừng.
  function animate(step) {
    let id = 0;
    const tick = () => { if (step() !== false) id = requestAnimationFrame(tick); };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }

  const slider = (key, label, min, max, step, value, show = v => fmt(v, 3)) => ({ key, label, min, max, step, value, show });

  const diceHit = (state, total) => state.equal ? total === state.s : total < state.s;
  const diceEvent = state => (state.equal ? 'bằng ' : 'nhỏ hơn ') + state.s;
  const LABS = {
    1: {
      title: 'Tổng hai xúc xắc', ask: 'Tổng nào có nhiều khả năng nhất? Vì sao không phải 2 hay 12?',
      tell: 'Có 6 cách được tổng 7 nhưng chỉ một cách được tổng 2 hoặc 12. Các ô trong lưới đồng khả năng, các tổng thì không.',
      controls: [slider('s', 'Ngưỡng s', 2, 12, 1, 8)],
      draw(state, w) {
        const size = Math.min(44, Math.floor((w - 50) / 6)), left = (w - 6 * size) / 2, top = 24;
        let body = '<text class="label" x="' + w / 2 + '" y="12" text-anchor="middle">Xúc xắc thứ hai →</text>';
        for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) {
          const hit = diceHit(state, a + b), x = left + (b - 1) * size, y = top + (a - 1) * size;
          body += '<rect class="node ' + (hit ? 'hot' : 'off') + '" x="' + (x + 1) + '" y="' + (y + 1) + '" width="' + (size - 2) + '" height="' + (size - 2) + '" rx="6"/>' +
            '<text class="' + (hit ? 'strong' : '') + '" x="' + (x + size / 2) + '" y="' + (y + size / 2 + 4) + '" text-anchor="middle">' + (a + b) + '</text>';
        }
        return C.svg(w, top + 6 * size + 6, 'Lưới 36 kết quả của hai xúc xắc, các ô có tổng ' + diceEvent(state) + ' được tô', body);
      },
      fact(s) {
        let n = 0;
        for (let a=1; a<=6; a++) for (let b=1; b<=6; b++) if (diceHit(s,a+b)) n++;
        return 'Có ' + n + ' trong 36 kết quả cho tổng ' + diceEvent(s) + ' · P = ' + n + '/36 ≈ ' + fmt(n / 36); }
    },
    3: {
      title: 'Từ mật độ đến hàm phân phối', ask: 'Mốc x nào chia diện tích thành hai nửa bằng nhau? Có phải x = 1 không?',
      tell: 'F(x) = x²/4 = 0,5 khi x = √2 ≈ 1,414. Mật độ tăng dần nên phần bên phải chiếm nhiều diện tích hơn.',
      controls: [slider('x', 'Mốc x', 0, 2, 0.02, 1, v => fmt(v, 2))],
      draw: (s, w) => C.plot(w, { x: [0, 2.2], y: [0, 1.1], xLabel: 'x', yLabel: 'f(x) = x/2', alt: 'Mật độ f(x) = x/2 trên khoảng 0 đến 2, tô phần bên trái ' + fmt(s.x, 2) }, g =>
        (s.x ? g.area([[0, 0], [s.x, s.x / 2]]) : '') + g.line([[0, 0], [2, 1]]) + g.seg(2, 0, 2, 1) + g.mark(s.x, 'x = ' + fmt(s.x, 2))),
      fact: s => 'F(' + fmt(s.x, 2) + ') = P(X ≤ ' + fmt(s.x, 2) + ') = x²/4 = ' + fmt(s.x * s.x / 4) + ' · f(' + fmt(s.x, 2) + ') = ' + fmt(s.x / 2, 2) + ' là độ cao, không phải xác suất'
    },
    4: {
      title: 'Cùng kỳ vọng, khác phương sai', ask: 'Khi hai cột ngoài xa tâm hơn, kỳ vọng có đổi không?',
      tell: 'Hai cột di chuyển đối xứng nên điểm cân bằng vẫn là 5. Bình phương độ lệch tăng nên phương sai tăng.',
      controls: [slider('d', 'Khoảng cách tới tâm', 0, 4, 0.5, 2, v => fmt(v, 1))],
      draw: (s, w) => C.plot(w, { x: [0, 10], y: [0, 1.12], xLabel: 'x', yLabel: 'P(X = x)', alt: 'Ba cột tại ' + fmt(5 - s.d) + ', 5 và ' + fmt(5 + s.d) }, g =>
        (s.d ? [[5 - s.d, 0.25], [5, 0.5], [5 + s.d, 0.25]] : [[5, 1]]).map(([x, p]) => g.bar(x - 0.22, x + 0.22, p, 'c1', 'P(X = ' + fmt(x) + ') = ' + fmt(p))).join('') + g.mark(5, 'E(X) = 5')),
      fact: s => 'E(X) = 5 · D(X) = 0,5·d² = ' + fmt(0.5 * s.d ** 2) + ' · σ = ' + fmt(Math.sqrt(0.5) * s.d, 3)
    },
    5: {
      title: 'Cộng ô trong bảng đồng thời', ask: 'P(X + Y ≤ 1) gồm những ô nào?',
      tell: 'Gồm các ô (0; 0), (0; 1) và (1; 0). Mỗi biến cố của (X; Y) ứng với một nhóm ô, xác suất là tổng các ô đó.',
      controls: [slider('s', 'Mốc s', 0, 2, 1, 1)],
      f: [[3 / 28, 6 / 28, 1 / 28], [9 / 28, 6 / 28, 0], [3 / 28, 0, 0]],
      draw(state, w) {
        const cw = Math.min(92, (w - 60) / 3), ch = 48, left = (w - 3 * cw - 44) / 2 + 44;
        let body = '';
        for (let x = 0; x < 3; x++) {
          body += '<text class="strong" x="' + (left - 24) + '" y="' + (50 + x * ch) + '" text-anchor="middle">X = ' + x + '</text>' +
            '<text class="strong" x="' + (left + (x + 0.5) * cw) + '" y="14" text-anchor="middle">Y = ' + x + '</text>';
          for (let y = 0; y < 3; y++) {
            const on = x + y <= state.s, v = Math.round(this.f[x][y] * 28);
            body += '<rect class="node ' + (on ? 'hot' : 'off') + '" x="' + (left + y * cw + 2) + '" y="' + (23 + x * ch) + '" width="' + (cw - 4) + '" height="' + (ch - 4) + '" rx="7"/>' +
              '<text class="' + (on ? 'strong' : '') + '" x="' + (left + (y + 0.5) * cw) + '" y="' + (50 + x * ch) + '" text-anchor="middle">' + (v ? v + '/28' : '0') + '</text>';
          }
        }
        return C.svg(w, 28 + 3 * ch, 'Bảng xác suất đồng thời, các ô có x + y ≤ ' + state.s + ' được tô', body);
      },
      fact(s) {
        const sum = this.f.flatMap((row, x) => row.filter((_, y) => x + y <= s.s)).reduce((a, b) => a + b, 0);
        return 'P(X + Y ≤ ' + s.s + ') = ' + Math.round(sum * 28) + '/28 ≈ ' + fmt(sum) + ' · tổng cả bảng bằng 1';
      }
    },
    6: {
      title: 'Hai biến 0–1 và hệ số tương quan', ask: 'P(1; 1) phải bằng bao nhiêu để ρ = 0?',
      tell: 'P(X = 1) = P(Y = 1) = 0,5 không đổi. ρ = 0 khi P(1; 1) = 0,5·0,5 = 0,25. Với hai biến 0–1, khi đó chúng độc lập. Với biến bất kỳ thì ρ = 0 chưa đủ.',
      controls: [slider('t', 'P(X = 1, Y = 1)', 0, 0.5, 0.01, 0.4, v => fmt(v, 2))],
      draw: (s, w) => C.plot(w, { x: [-0.5, 1.5], y: [-0.5, 1.5], h: 250, noY: true, xTicks: [0, 1], xText: v => 'X = ' + v, alt: 'Bốn điểm với độ lớn theo xác suất. P(1;1) = ' + fmt(s.t, 2) }, g =>
        [[0, 0, s.t], [1, 1, s.t], [0, 1, 0.5 - s.t], [1, 0, 0.5 - s.t]].map(([x, y, p]) =>
          g.dot(x, y, x === y ? 'c2' : 'c1', '(' + x + '; ' + y + '): ' + fmt(p, 2), Math.sqrt(p) * 46 + 0.5) + g.text(x, y, 'P(' + x + '; ' + y + ') = ' + fmt(p, 2), 'strong halo', 'middle', 4)).join('')),
      fact(s) { const j = E.joint([0, 1], [0, 1], [[s.t, 0.5 - s.t], [0.5 - s.t, s.t]]); return 'Covariance = ' + fmt(j.cov, 3) + ' · ρ = ' + fmt(j.rho, 2) + ' · ' + (Math.abs(j.cov) < 1e-9 ? 'hai biến độc lập' : j.cov > 0 ? 'cùng chiều' : 'ngược chiều'); }
    },
    7: {
      title: 'Diện tích dưới đường cong chuẩn', ask: 'Tuổi thọ bóng đèn X ~ N(800; 40) như số liệu ban đầu. Khoảng bao nhiêu phần trăm nằm giữa 760 và 840 giờ?',
      tell: 'Từ μ − σ đến μ + σ có khoảng 68,27%. Mốc 778 và 834 ở Ví dụ giáo án cho 51,11%. Tỷ lệ 68,27% giữ nguyên khi đổi μ hoặc σ, miễn là hai mốc cách tâm đúng một σ.',
      controls: [slider('a', 'Mốc a (giờ)', 680, 920, 2, 778, v => fmt(v)), slider('b', 'Mốc b (giờ)', 680, 920, 2, 834, v => fmt(v)),
        slider('mu', 'Trung bình μ', 740, 860, 5, 800, v => fmt(v)), slider('sigma', 'Độ lệch chuẩn σ', 15, 80, 5, 40, v => fmt(v))],
      range: s => [Math.min(s.a, s.b), Math.max(s.a, s.b)],
      draw(s, w) { const [a, b] = this.range(s); return C.distribution(w, normal(s.mu, s.sigma), { range: [a, b], marks: [[a, fmt(a)], [b, fmt(b)]], label: 'Tuổi thọ (giờ)', alt: 'Mật độ chuẩn, tô phần từ ' + a + ' đến ' + b }); },
      fact(s) { const [a, b] = this.range(s); return 'z₁ = ' + fmt((a - s.mu) / s.sigma, 2) + ' · z₂ = ' + fmt((b - s.mu) / s.sigma, 2) + ' · P(' + a + ' < X < ' + b + ') = ' + fmt(normal(s.mu, s.sigma).between(a, b)); }
    },
    8: {
      title: 'Phân phối của trung bình mẫu', ask: 'Tổng thể lệch phải rất mạnh. Trung bình của các mẫu cỡ 30 trông ra sao?',
      tell: 'Khi n tăng, các trung bình mẫu tập trung quanh μ = 1 và gần dạng chuông với độ lệch chuẩn 1/√n. Dữ liệu gốc vẫn lệch.',
      controls: [slider('n', 'Cỡ mẫu n', 1, 60, 1, 5)],
      setup: () => ({ means: [], seed: seed() }),
      onInput(s) { s.means = []; s.run = null; },
      buttons: [['Lấy 1000 mẫu', 'sample'], ['Dừng', 'stop']],
      act(s, name, redraw) {
        if (name === 'stop') return null;
        const random = E.rng(s.seed = seed());
        s.means = [];
        return animate(() => {
          for (let i = 0; i < 25; i++) {
            let sum = 0;
            for (let k = 0; k < s.n; k++) sum -= Math.log(random());
            s.means.push(sum / s.n);
          }
          redraw();
          return s.means.length < 1000;
        });
      },
      draw(s, w) {
        const hi = Math.max(2, 1 + 4.5 / Math.sqrt(s.n)), bins = 24, step = hi / bins, count = Array(bins).fill(0);
        s.means.forEach(m => { const i = Math.floor(m / step); if (i < bins) count[i]++; });
        const bell = normal(1, 1 / Math.sqrt(s.n)), total = s.means.length || 1;
        const top = Math.max(bell.pdf(1), ...count.map(c => c / total / step)) * 1.12;
        return C.plot(w, { x: [0, hi], y: [0, top], xLabel: 'Trung bình mẫu x̄', yLabel: 'Mật độ', alt: 'Biểu đồ ' + s.means.length + ' trung bình mẫu cỡ ' + s.n + ' và đường chuẩn xấp xỉ' }, g =>
          count.map((c, i) => (c ? g.bar(i * step, (i + 1) * step, c / total / step, 'c1', fmt(i * step, 2) + ' đến ' + fmt((i + 1) * step, 2) + ': ' + c + ' mẫu') : '')).join('') +
          g.line(C.curve(bell.pdf, 0, hi), 'c2')) + C.legend([['c1', 'Trung bình mẫu đã lấy'], ['c2 rule', 'Đường chuẩn N(1; 1/√n)']]);
      },
      fact(s) {
        if (!s.means.length) return 'μ = 1, σ = 1 · lý thuyết: độ lệch chuẩn của x̄ = 1/√' + s.n + ' = ' + fmt(1 / Math.sqrt(s.n), 3) + ' · bấm “Lấy 1000 mẫu” để thử';
        const d = E.describe(s.means);
        return 'Đã lấy ' + d.n + ' mẫu · trung bình của x̄ = ' + fmt(d.mean, 3) + ' (lý thuyết 1) · độ lệch chuẩn = ' + fmt(d.sdPop, 3) + ' (lý thuyết ' + fmt(1 / Math.sqrt(s.n), 3) + ')';
      }
    },
    9: {
      title: '40 mẫu, 40 khoảng tin cậy', ask: 'Trong 40 khoảng tin cậy 95%, có luôn đúng 38 khoảng chứa μ không?',
      tell: 'Không. 95% là tỷ lệ về lâu dài của phương pháp. Mỗi lần lấy mẫu, số khoảng trượt μ có thể là 0, 2, 5…',
      controls: [slider('n', 'Cỡ mẫu n', 4, 100, 1, 25), slider('conf', 'Độ tin cậy', 80, 99, 1, 95, v => v + '%')],
      setup: () => ({ seed: seed() }),
      buttons: [['Lấy 40 mẫu mới', 'again']],
      act(s, name, redraw) { s.seed = seed(); redraw(); return null; },
      data(s) {
        const random = E.rng(s.seed), z = E.normalInv((1 + s.conf / 100) / 2), se = 10 / Math.sqrt(s.n);
        return Array.from({ length: 40 }, () => { const m = 50 + se * E.normalInv(random()); return { m, lo: m - z * se, hi: m + z * se, ok: Math.abs(m - 50) <= z * se }; });
      },
      draw(s, w) {
        const rows = this.data(s), span = 10 / Math.sqrt(s.n) * 6;
        return C.plot(w, { x: [50 - span, 50 + span], y: [0, 41], h: 330, noY: true, xLabel: 'Khoảng tin cậy cho μ', alt: rows.filter(r => r.ok).length + ' trong 40 khoảng chứa μ = 50' }, g =>
          g.mark(50, 'μ = 50', 'ink') + rows.map((r, i) => g.seg(r.lo, 40 - i, r.hi, 40 - i, r.ok ? 'c1 thin' : 'c2') + (r.ok ? '' : g.text(r.lo > 50 ? r.hi : r.lo, 40 - i, '✗', 'strong', r.lo > 50 ? 'start' : 'end', 4))).join('')) +
          C.legend([['c1 rule', 'Chứa μ'], ['c2 rule', '✗ Không chứa μ']]);
      },
      fact(s) { const ok = this.data(s).filter(r => r.ok).length; return ok + ' / 40 khoảng chứa μ · độ rộng mỗi khoảng = ' + fmt(2 * E.normalInv((1 + s.conf / 100) / 2) * 10 / Math.sqrt(s.n), 2); }
    },
    10: {
      title: 'Sai số của tỷ lệ theo cỡ mẫu', ask: 'Muốn sai số giảm một nửa, cần thêm bao nhiêu người?',
      tell: 'ε tỷ lệ với 1/√n. Giảm sai số một nửa thì cỡ mẫu phải gấp bốn lần.',
      controls: [slider('n', 'Cỡ mẫu n', 50, 2000, 10, 500), slider('p', 'Tỷ lệ mẫu p̂', 0.05, 0.95, 0.01, 0.68, v => fmt(v, 2))],
      eps: (p, n) => 1.959963985 * Math.sqrt(p * (1 - p) / n),
      draw(s, w) { return C.plot(w, { x: [0, 2050], y: [0, 0.15], xLabel: 'Cỡ mẫu n', yLabel: 'Sai số ε (95%)', alt: 'Sai số giảm chậm dần theo cỡ mẫu, tại n = ' + s.n + ' là ' + fmt(this.eps(s.p, s.n)) }, g =>
        g.line(C.curve(n => this.eps(s.p, n), 50, 2000)) + g.seg(s.n, 0, s.n, this.eps(s.p, s.n), 'c2 thin') + g.dot(s.n, this.eps(s.p, s.n), 'c2', 'n = ' + s.n + ': ε = ' + fmt(this.eps(s.p, s.n)), 6)); },
      fact(s) { const e = this.eps(s.p, s.n); return 'p̂ ± ε = ' + fmt(s.p, 2) + ' ± ' + fmt(e) + ' · khoảng (' + fmt(s.p - e) + '; ' + fmt(s.p + e) + ')'; }
    },
    11: {
      title: 'Miền bác bỏ hai phía', ask: 'H₀: μ = 8, σ = 0,5, n = 50, α = 0,01. Trung bình mẫu 7,8 có đủ để bác bỏ H₀?',
      tell: 'z = (7,8 − 8)/(0,5/√50) ≈ −2,83 vượt mốc −2,576 nên bác bỏ H₀. Trung bình 7,9 thì chưa đủ.',
      controls: [slider('m', 'Trung bình mẫu x̄ (kg)', 7.7, 8.3, 0.01, 7.8, v => fmt(v, 2)), slider('alpha', 'Mức ý nghĩa α', 0.01, 0.1, 0.01, 0.01, v => fmt(v, 2))],
      test: s => E.meanTest({ n: 50, mean: s.m, sd: 0.5, known: true, mu0: 8, alpha: s.alpha, side: 'two' }),
      draw(s, w) { return C.rejection(w, this.test(s), 'z'); },
      fact(s) { const t = this.test(s); return 'z = ' + fmt(t.stat, 3) + ' · mốc ±' + fmt(t.crit, 3) + ' · p-value = ' + fmt(t.pValue) + ' · ' + (t.reject ? 'bác bỏ H₀' : 'chưa đủ bằng chứng bác bỏ H₀'); }
    },
    12: {
      title: 'Bao nhiêu người khỏi bệnh là đủ?', ask: 'Thuốc cũ hiệu quả 60%. Thử thuốc mới trên 100 người, cần ít nhất bao nhiêu người khỏi để kết luận tốt hơn với α = 0,05?',
      tell: 'Cần z ≥ 1,645, tức x ≥ 68,06, nên ít nhất 69 người. Với 65 người khỏi, chênh lệch vẫn có thể do ngẫu nhiên.',
      controls: [slider('x', 'Số người khỏi trong 100', 45, 80, 1, 65)],
      test: s => E.proportionTest({ n: 100, x: s.x, p0: 0.6, alpha: 0.05, side: 'right' }),
      draw(s, w) { return C.rejection(w, this.test(s), 'z'); },
      fact(s) { const t = this.test(s); return 'p̂ = ' + fmt(s.x / 100, 2) + ' · z = ' + fmt(t.stat, 3) + ' · p-value = ' + fmt(t.pValue) + ' · ' + (t.reject ? 'bác bỏ H₀' : 'chưa đủ bằng chứng bác bỏ H₀'); }
    },
    13: {
      title: 'Tự khớp một đường thẳng', ask: 'Chỉnh hệ số góc b để tổng bình phương phần dư SSE nhỏ nhất. Đường luôn đi qua (x̄; ȳ).',
      tell: s => 'SSE nhỏ nhất tại b = Sxy/Sxx ≈ ' + fmt(fitOf(rainWith(s.y)).slope, 3) + ', khi đó SSE ≈ ' + fmt(fitOf(rainWith(s.y)).sse, 2) + '. Đây là bình phương tối thiểu mà bạn gặp ở Bài 9 Đại số tuyến tính.',
      controls: [slider('b', 'Hệ số góc b', -10, 0, 0.1, -3, v => fmt(v, 1)), slider('y', 'Bụi khi mưa 7,5 (điểm cuối)', 90, 145, 1, 108, v => fmt(v))],
      buttons: [['Đặt đường tốt nhất', 'best']],
      act(s, name, redraw) { s.b = fitOf(rainWith(s.y)).slope; redraw(); return null; },
      sse(s) { const f = fitOf(rainWith(s.y)); return rainWith(s.y).reduce((sum, [x, y]) => sum + (y - f.yBar - s.b * (x - f.xBar)) ** 2, 0); },
      draw(s, w) {
        const points = rainWith(s.y), fit = fitOf(points), line = x => fit.yBar + s.b * (x - fit.xBar);
        return C.plot(w, { x: [1.5, 8], y: [80, 160], xLabel: 'Lượng mưa x (0,01 cm)', yLabel: 'Bụi bị cuốn trôi y (µg/m³)', alt: 'Chín điểm dữ liệu, đường thẳng hệ số góc ' + fmt(s.b, 1) + ' và các phần dư' }, g =>
          g.line([[1.6, line(1.6)], [7.9, line(7.9)]]) + points.map(([x, y]) => g.seg(x, y, x, line(x), 'c2 dash')).join('') +
          points.map(([x, y]) => g.dot(x, y, 'ink', '(' + fmt(x) + '; ' + fmt(y) + '), phần dư ' + fmt(y - line(x), 2))).join('')) +
          C.legend([['c1 rule', 'Đường đang thử'], ['c2 rule', 'Phần dư']]);
      },
      fact(s) { return 'SSE = ' + fmt(this.sse(s), 2) + ' · nhỏ nhất có thể là ' + fmt(fitOf(rainWith(s.y)).sse, 2); }
    },
    14: {
      title: 'Khoảng cho trung bình và cho một giá trị', ask: 'Dải nào rộng hơn, và chúng hẹp nhất ở đâu?',
      tell: 'Dải dự đoán một giá trị luôn rộng hơn vì cộng thêm biến động của riêng quan sát đó. Cả hai hẹp nhất tại x₀ = x̄.',
      controls: [slider('x', 'Lượng mưa x₀', 2.1, 7.5, 0.1, 4.8, v => fmt(v, 1))],
      draw(s, w) {
        const xs = Array.from({ length: 41 }, (_, i) => 1.8 + i * 0.15), at = xs.map(x => E.regressionIntervals(RAIN_FIT, 0.95, x));
        const band = (key, end) => xs.map((x, i) => [x, at[i][key][end]]);
        const now = E.regressionIntervals(RAIN_FIT, 0.95, s.x);
        return C.plot(w, { x: [1.5, 8.1], y: [95, 155], xLabel: 'Lượng mưa x (0,01 cm)', yLabel: 'Bụi bị cuốn trôi y (µg/m³)', alt: 'Đường hồi quy với hai dải khoảng tin cậy và khoảng dự đoán 95%' }, g =>
          g.line(xs.map((x, i) => [x, at[i].y0]), 'ink') + ['lo', 'hi'].map(e => g.line(band('mean', e), 'c1') + g.line(band('predict', e), 'c2 dash')).join('') +
          RAIN.map(([x, y]) => g.dot(x, y, 'ink', '(' + fmt(x) + '; ' + fmt(y) + ')', 3.5)).join('') + g.seg(s.x, now.predict.lo, s.x, now.predict.hi, 'c2') + g.dot(s.x, now.y0, 'c2', 'ŷ₀ = ' + fmt(now.y0, 2), 6)) +
          C.legend([['ink rule', 'Đường hồi quy'], ['c1 rule', 'Khoảng cho trung bình'], ['c2 rule dash', 'Khoảng dự đoán']]);
      },
      fact(s) { const r = E.regressionIntervals(RAIN_FIT, 0.95, s.x); return 'ŷ₀ = ' + fmt(r.y0, 2) + ' · trung bình: (' + fmt(r.mean.lo, 2) + '; ' + fmt(r.mean.hi, 2) + ') · một giá trị: (' + fmt(r.predict.lo, 2) + '; ' + fmt(r.predict.hi, 2) + ')'; }
    }
  };

  /* -------------------- Bài 2: dự đoán rồi mở từng nhánh -------------------- */
  const ITEMS = 10000;
  const STEPS = ['Mở nhánh lỗi, bị báo', 'Mở nhánh lỗi, bị bỏ sót', 'Mở nhánh tốt, báo nhầm', 'Mở nhánh tốt, không báo'];
  LABS[2] = {
    title: 'Máy báo lỗi có đáng tin?', ask: 'Với số liệu ban đầu, vì sao P(báo lỗi | lỗi) = 99% mà P(lỗi | báo lỗi) lại nhỏ hơn nhiều khi tỷ lệ lỗi là 1%?',
    tell: 'P(báo lỗi | lỗi) chỉ xét 100 sản phẩm lỗi. P(lỗi | báo lỗi) xét mọi sản phẩm bị báo, trong đó 495 sản phẩm tốt bị báo nhầm. Tỷ lệ lỗi tăng lên 10% thì kết quả thành 68,75%.',
    controls: [slider('rate', 'Tỷ lệ sản phẩm lỗi', 1, 20, 1, 1, v => v + '%'), slider('hit', 'Phát hiện đúng hàng lỗi', 50, 100, 1, 99, v => v + '%'),
      slider('wrong', 'Báo nhầm hàng tốt', 0, 30, 1, 5, v => v + '%')],
    result: s => E.bayes(s.rate / 100, s.hit / 100, s.wrong / 100),
    setup: () => ({ guess: null, open: 0 }),
    intro: s => (s.guess !== null ? '' :
      '<p class="lab-ask"><strong>Máy vừa báo lỗi. Khả năng sản phẩm thật sự lỗi là bao nhiêu?</strong> Chọn dự đoán để mở mô hình.</p><div class="lab-actions" role="group" aria-label="Dự đoán của bạn">' +
      [99, 95, 50, 17].map(v => '<button type="button" data-act="guess-' + v + '">Khoảng ' + v + '%</button>').join('') + '</div>'),
    locked: s => s.guess === null,
    buttons: s => (s.open < 4 ? [[STEPS[s.open] + ' (' + (s.open + 1) + '/4)', 'next']] : [['Dự đoán lại', 'again']]),
    act(s, name, redraw) {
      if (name.startsWith('guess-')) s.guess = Number(name.slice(6));
      if (name === 'next') s.open++;
      if (name === 'again') { s.guess = null; s.open = 0; }
      redraw(true);
      return null;
    },
    draw(s, w) {
      const p = s.rate / 100, n = v => fmt(Math.round(v * ITEMS)), r = this.result(s).joint, hit = s.hit / 100, wrong = s.wrong / 100;
      return C.tree(w, { open: s.open, alt: 'Cây xác suất của 10 000 sản phẩm, đã mở ' + s.open + ' trong bốn nhánh',
        root: { name: w < 430 ? 'Lô' : 'Cả lô', value: n(1) },
        mids: [{ name: 'Lỗi', edge: pct(p), value: n(p) }, { name: 'Tốt', edge: pct(1 - p), value: n(1 - p) }],
        leaves: [['Báo lỗi', hit, r.AB], ['Bỏ sót', 1 - hit, r.AnB], ['Báo nhầm', wrong, r.nAB], ['Không báo', 1 - wrong, r.nAnB]].map(([name, edge, v]) => ({ name, edge: pct(edge), value: n(v) })) });
    },
    fact(s) {
      if (s.guess === null) return 'Lô 10 000 sản phẩm · ' + s.rate + '% lỗi · phát hiện ' + s.hit + '% sản phẩm lỗi · báo nhầm ' + s.wrong + '% sản phẩm tốt';
      const r = this.result(s), hit = Math.round(r.joint.AB * ITEMS), wrong = Math.round(r.joint.nAB * ITEMS);
      if (s.open < 4) return 'Bạn đoán khoảng ' + s.guess + '%. ' + (s.open >= 3 ? 'Bị báo lỗi: ' + hit + ' + ' + wrong + ' sản phẩm. ' : '') + 'Mở lần lượt bốn nhánh để kiểm tra.';
      return 'P(lỗi | báo lỗi) = ' + hit + '/(' + hit + ' + ' + wrong + ') = ' + hit + '/' + (hit + wrong) + ' ≈ ' + pct(r.pAB) + ' · bạn đoán khoảng ' + s.guess + '%';
    }
  };

  /* -------------------- Khung chung -------------------- */
  // Giữ thông số khi vẽ lại cùng một bài, ví dụ lúc đổi chế độ đọc. Tải lại trang thì về mặc định.
  const kept = new Map();

  const coin = {
    title:'Tần suất mặt ngửa', ask:'Vì sao đường tần suất không tiến đều về p?',
    tell:'Mỗi lần tung là ngẫu nhiên. Với nhiều phép thử độc lập, tần suất có xu hướng gần xác suất p, nhưng vẫn có thể lệch ra xa trong một đoạn.',
    controls:[slider('p','Xác suất ngửa',0,1,0.05,0.5,pctValue=>pct(pctValue)),slider('n','Số lần tung',10,1000,10,100)],
    setup:()=>({seed:seed()}), buttons:[['Tung lại','again']],
    act(s,action,refresh) { s.seed=seed(); refresh(); },
    series(s) {
      const rng=E.rng(s.seed);
      let heads=0;
      return Array.from({length:s.n},(_,i)=>[i+1,(heads+=Number(rng()<s.p))/(i+1)]);
    },
    draw(s,w) {
      return C.plot(w,{x:[1,s.n],y:[0,1],xLabel:'Số lần tung',yLabel:'Tần suất',alt:'Tần suất mặt ngửa và đường ngang xác suất p'},g=>
        g.line([[1,s.p],[s.n,s.p]],'c2 dash') + g.line(this.series(s)));
    },
    fact(s) {
      const f=this.series(s).at(-1)[1];
      return 'Ngửa '+Math.round(f*s.n)+'/'+s.n+' lần · Tần suất '+pct(f)+' · Đường đứt p = '+pct(s.p);
    }
  };
  function mount(host, lessonId) {
    const lab = lessonId === 0 ? coin : LABS[lessonId];
    if (!kept.has(lessonId)) kept.set(lessonId, { ...Object.fromEntries(lab.controls.map(c => [c.key, c.value])), ...lab.setup?.() });
    const state = kept.get(lessonId);
    host.innerHTML = '<section class="math-lab xs-lab" aria-label="Mô hình tương tác">' +
      '<header><strong>' + lab.title + '</strong><span>Mô hình</span></header>' +
      '<p class="lab-fact" role="status" aria-live="polite"></p><div class="lab-intro"></div><div class="lab-stage"></div>' +
      '<div class="lab-controls">' + (lessonId === 1 ?
        '<label class="lab-slider">Tổng hai mặt<select class="form-control" data-key="equal"><option value="0">Nhỏ hơn s</option><option value="1"' + (state.equal ? ' selected' : '') + '>Bằng s</option></select></label>' : '') + lab.controls.map(c =>
        '<label class="lab-slider"><span>' + c.label + ' <output></output></span><input type="range" aria-label="' + c.label.replace(/<[^>]+>/g, '') + '" data-key="' + c.key + '" min="' + c.min + '" max="' + c.max + '" step="' + c.step + '"></label>').join('') +
      '<div class="lab-actions" data-buttons></div>' +
      '<details class="lab-ask"><summary>' + lab.ask + '</summary><p data-tell></p></details></div></section>';
    const get = selector => host.querySelector(selector);
    let stop = null;
    const halt = () => { stop?.(); stop = null; };
    const chart = C.mount(get('.lab-stage'), w => lab.draw(state, w));

    function controls() {
      const intro = lab.intro?.(state) || '';
      get('.lab-intro').innerHTML = intro;
      get('.lab-stage').hidden = get('.lab-controls').hidden = Boolean(lab.locked?.(state));
      const buttons = typeof lab.buttons === 'function' ? lab.buttons(state) : lab.buttons || [];
      get('[data-buttons]').innerHTML = buttons.map(([label, name], i) => '<button type="button" data-act="' + name + '"' + (i ? '' : ' class="is-main"') + '>' + label + '</button>').join('');
    }
    function refresh(rebuild) {
      if (rebuild) controls();
      lab.controls.forEach(c => {
        const input = get('[data-key="' + c.key + '"]');
        input.value = state[c.key];
        input.setAttribute('aria-valuetext', c.show(state[c.key]));
        input.parentElement.querySelector('output').textContent = c.show(state[c.key]);
      });
      get('.lab-fact').textContent = lab.fact(state);
      get('[data-tell]').textContent = typeof lab.tell === 'function' ? lab.tell(state) : lab.tell;
      chart.redraw();
    }
    host.oninput = e => {
      const key = e.target.dataset.key;
      if (!key) return;
      halt();
      state[key] = Number(e.target.value);
      lab.onInput?.(state);
      refresh();
    };
    host.onclick = e => {
      const button = e.target.closest('[data-act]');
      if (!button) return;
      halt();
      stop = lab.act(state, button.dataset.act, refresh);
      // Nút vừa bấm có thể đã được thay, nên đưa tiêu điểm sang nút kế tiếp.
      if (!button.isConnected) get('[data-act]')?.focus({ preventScroll: true });
    };
    controls();
    refresh();
    return { destroy() { halt(); chart.destroy(); host.oninput = host.onclick = null; } };
  }

  global.XstkLab = { mount, RAIN, animate, ids: Object.keys(LABS).map(Number) };
})(window);
