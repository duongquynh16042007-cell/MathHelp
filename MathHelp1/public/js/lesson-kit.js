/* ==========================================================================
   MathHelp — Bộ soạn bài học
   1) html(): đổi văn bản viết gọn thành HTML (đoạn, danh sách, công thức, bảng).
   2) define(): đổi khung bài viết gọn thành đúng cấu trúc bài học của trang.
   3) figureSVG(): vẽ hình minh họa (đồ thị, trường véc tơ, mặt cong) bằng SVG.
   Tệp này cũng được máy chủ chạy để lấy danh mục, nên không dùng document ở mức ngoài cùng.

   Cú pháp viết gọn:
     #{a}{b} phân số     x^2  x^{n+1} mũ      x_1  x_{i} chỉ số    √{...} căn
     ∫_{a}^{b} cận       **đậm**              @m{a,b;c,d} ma trận  @d{a,b;c,d} định thức
   Đầu dòng: "= " khung công thức, "- " gạch đầu dòng, "1. " các bước,
             "! " lưu ý, "> " mẹo nhớ, "| a | b" hàng của bảng (hàng đầu là tiêu đề).
   ========================================================================== */
(function (global) {
  'use strict';

  const MR = global.MathRender;
  const BIG_OPERATORS = '∫∬∭∮∑∏';

  /* -------------------- 1. Văn bản viết gọn → HTML -------------------- */
  function inline(source) {
    const s = String(source);
    let i = 0;

    /** Đọc nhóm {...} (cho phép lồng nhau) hoặc đúng một ký tự. */
    function group() {
      if (s[i] !== '{') return s[i++] || '';
      let depth = 0;
      const start = i + 1;
      for (; i < s.length; i++) {
        if (s[i] === '{') depth++;
        else if (s[i] === '}' && --depth === 0) return s.slice(start, i++);
      }
      throw new Error('Thiếu dấu } trong: ' + s);
    }

    let out = '';
    let bold = false;
    while (i < s.length) {
      const ch = s[i];
      const pair = s.slice(i, i + 2);
      if (pair === '**') {
        out += bold ? '</strong>' : '<strong>';
        bold = !bold;
        i += 2;
      } else if (pair === '#{') {
        i += 1;
        const num = group();
        out += MR.fracHTML(inline(num), inline(group()));
      } else if (pair === '√{') {
        i += 1;
        out += '√<span class="math-sqrt">' + inline(group()) + '</span>';
      } else if (/^@[md]\{/.test(s.slice(i, i + 3))) {
        i += 2;
        const rows = group().split(';').map((row) => row.split(',').map((cell) => inline(cell.trim())));
        out += MR.matrixHTML(rows, { isDet: pair === '@d' });
      } else if (BIG_OPERATORS.includes(ch) && (s[i + 1] === '_' || s[i + 1] === '^')) {
        i += 1;
        const limits = { _: '', '^': '' };
        while (s[i] === '_' || s[i] === '^') {
          const kind = s[i++];
          limits[kind] = inline(group());
        }
        out += '<span class="math-bigop">' + ch + '</span><span class="math-lims"><span>' + limits['^'] + '</span><span>' + limits._ + '</span></span>';
      } else if (ch === '^' || ch === '_') {
        i += 1;
        const tag = ch === '^' ? 'sup' : 'sub';
        out += '<' + tag + '>' + inline(group()) + '</' + tag + '>';
      } else {
        out += MR.escapeHTML(ch);
        i += 1;
      }
    }
    if (bold) throw new Error('Thiếu ** đóng trong: ' + s);
    return out;
  }

  const BLOCKS = [
    { kind: 'eq', test: /^= / },
    { kind: 'ul', test: /^- / },
    { kind: 'ol', test: /^\d+\. / },
    { kind: 'warn', test: /^! / },
    { kind: 'tip', test: /^> / },
    { kind: 'table', test: /^\| / }
  ];

  function tableHTML(lines) {
    const rows = lines.map((line) => (' ' + line + ' ').split(/\s\|(?=\s)/).map((cell) => inline(cell.trim())));
    const row = (cells, tag) => '<tr>' + cells.map((c) => '<' + tag + '>' + c + '</' + tag + '>').join('') + '</tr>';
    return '<div class="math-scroll"><table class="lesson-table"><thead>' + row(rows[0], 'th') + '</thead><tbody>' +
      rows.slice(1).map((r) => row(r, 'td')).join('') + '</tbody></table></div>';
  }

  function html(source) {
    const groups = [];
    String(source).split('\n').map((line) => line.trim()).filter(Boolean).forEach((line) => {
      const block = BLOCKS.find((b) => b.test.test(line)) || { kind: 'p', test: /^/ };
      const text = line.replace(block.test, '');
      const last = groups[groups.length - 1];
      if (last && last.kind === block.kind && ['ul', 'ol', 'table'].includes(block.kind)) last.lines.push(text);
      else groups.push({ kind: block.kind, lines: [text] });
    });
    return groups.map(({ kind, lines }) => {
      if (kind === 'table') return tableHTML(lines);
      const items = lines.map(inline);
      if (kind === 'eq') return MR.eqBlockHTML('<span>' + items[0] + '</span>');
      if (kind === 'ul' || kind === 'ol') {
        return '<' + kind + '>' + items.map((x) => '<li>' + x + '</li>').join('') + '</' + kind + '>';
      }
      if (kind === 'warn') return '<div class="callout callout-warn"><strong>Lưu ý:</strong> ' + items[0] + '</div>';
      if (kind === 'tip') return '<div class="callout callout-info"><strong>Mẹo nhớ:</strong> ' + items[0] + '</div>';
      return '<p>' + items[0] + '</p>';
    }).join('');
  }

  /* -------------------- 2. Khung bài viết gọn → bài học -------------------- */
  const OPTION_IDS = ['a', 'b', 'c', 'd'];

  /** Phương án đầu tiên luôn là đáp án đúng khi soạn; xoay vòng theo số bài để vị trí đúng không cố định. */
  function rotateOptions(texts, shift) {
    const n = texts.length;
    return texts.map((_, i) => {
      const from = (i + n - (shift % n)) % n;
      return { id: OPTION_IDS[i], text: texts[from], correct: from === 0 };
    });
  }

  /**
   * @param {{firstId:number, prefix:string, group:string, source:(n:number)=>string}} subject
   * @param {Array<Object>} drafts Mỗi bài: title, short, summary, keywords, goals, plain, formulas,
   *   sections [[tên mục, nội dung]], examples [[tên, đề bài, [bước]]], mistakes, check [câu hỏi, [phương án], gợi ý, giải thích], figure
   */
  function define(subject, drafts) {
    const lessons = drafts.map((d, index) => {
      const n = index + 1;
      const id = subject.firstId + index;
      const [question, options, hint, explanation] = d.check;
      return {
        id,
        code: subject.prefix + ' Bài ' + n,
        title: d.title,
        shortTitle: d.short,
        isCore: false,
        group: subject.group,
        sourceNote: subject.source(n),
        summary: d.summary,
        keywords: d.keywords,
        objectives: d.goals,
        plainHTML: html(d.plain),
        formulas: d.formulas,
        sections: d.sections.map(([title, body], i) => ({ id: 'l' + id + '-s' + (i + 1), title, html: html(body) })),
        examples: d.examples.map(([title, statement, steps]) => ({
          title, statementHTML: inline(statement), stepsHTML: steps.map(inline)
        })),
        mistakes: d.mistakes,
        quickCheck: { questionHTML: inline(question), options: rotateOptions(options, id), hint, explanation },
        relatedTools: [],
        figure: d.figure
      };
    });
    global.MATHHELP_LESSONS = (global.MATHHELP_LESSONS || []).concat(lessons);
  }

  /* -------------------- 3. Hình minh họa SVG -------------------- */
  const W = 640;
  const H = 365;
  const BOX = { left: 34, right: 606, top: 52, bottom: 312 };
  const px = (v) => v.toFixed(1);
  const pathOf = (points) => {
    let d = '';
    let pen = false;
    points.forEach((p) => {
      if (!p || !Number.isFinite(p[0]) || !Number.isFinite(p[1])) { pen = false; return; }
      d += (pen ? 'L' : 'M') + px(p[0]) + ' ' + px(p[1]);
      pen = true;
    });
    return d;
  };
  const label = (x, y, text, cls) =>
    '<text x="' + px(x) + '" y="' + px(y) + '" class="fig-text ' + (cls || '') + '">' + MR.escapeHTML(text) + '</text>';
  const line = (a, b, cls) =>
    '<path class="fig-line ' + (cls || '') + '" d="' + pathOf([a, b]) + '"/>';

  function arrow(a, b, cls) {
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const len = Math.hypot(dx, dy);
    if (len < 1) return '';
    const size = Math.min(9, len * 0.45);
    const ux = dx / len;
    const uy = dy / len;
    const wing = (s) => [b[0] - ux * size + s * uy * size * 0.45, b[1] - uy * size - s * ux * size * 0.45];
    return line(a, b, cls) + '<path class="fig-line ' + (cls || '') + '" d="' + pathOf([wing(1), b, wing(-1)]) + '"/>';
  }

  const sample = (from, to, n, fn) => Array.from({ length: n + 1 }, (_, i) => fn(from + ((to - from) * i) / n));

  function plotSVG(o) {
    const [x0, x1] = o.x;
    const [y0, y1] = o.y;
    let sx = (BOX.right - BOX.left) / (x1 - x0);
    let sy = (BOX.bottom - BOX.top) / (y1 - y0);
    if (o.equal) sx = sy = Math.min(sx, sy);
    const cx = (BOX.left + BOX.right) / 2;
    const cy = (BOX.top + BOX.bottom) / 2;
    const P = (x, y) => [cx + (x - (x0 + x1) / 2) * sx, cy - (y - (y0 + y1) / 2) * sy];
    const clip = (p) => (p[1] < BOX.top - 40 || p[1] > BOX.bottom + 40 ? null : p);
    let out = '';

    (o.areas || []).forEach((a) => {
      const top = sample(a.from, a.to, 80, (x) => P(x, a.f(x)));
      const bottom = sample(a.to, a.from, 80, (x) => P(x, a.g ? a.g(x) : 0));
      out += '<path class="fig-area ' + (a.c || 'a') + '" d="' + pathOf(top.concat(bottom)) + 'Z"/>';
    });
    (o.fills || []).forEach((a) => {
      out += '<path class="fig-area ' + (a.c || 'a') + '" d="' + pathOf(sample(a.from, a.to, 90, (t) => P(...a.p(t)))) + 'Z"/>';
    });
    (o.bars || []).forEach(([x, h, c, w]) => {
      const a = P(x - (w || 0.4), h);
      const b = P(x + (w || 0.4), 0);
      out += '<rect class="fig-bar ' + (c || 'a') + '" x="' + px(a[0]) + '" y="' + px(a[1]) + '" width="' + px(b[0] - a[0]) + '" height="' + px(b[1] - a[1]) + '"/>';
    });
    if (o.axes !== false) {
      const ax = Math.min(Math.max(0, x0), x1);
      const ay = Math.min(Math.max(0, y0), y1);
      out += arrow(P(x0, ay), P(x1, ay), 'axis') + arrow(P(ax, y0), P(ax, y1), 'axis');
      out += label(P(x1, ay)[0] - 6, P(x1, ay)[1] + 17, o.xName || 'x', 'muted') + label(P(ax, y1)[0] + 9, P(ax, y1)[1] + 8, o.yName || 'y', 'muted');
    }
    if (o.field) {
      const n = o.fieldN || 9;
      for (let i = 0; i <= n; i++) {
        for (let j = 0; j <= n; j++) {
          const x = x0 + ((x1 - x0) * i) / n;
          const y = y0 + ((y1 - y0) * j) / n;
          const [u, v] = o.field(x, y);
          const len = Math.hypot(u, v);
          if (!len) continue;
          const k = 20 / Math.max(len * sx, 20) * (o.fieldScale || 1);
          const a = P(x, y);
          out += arrow(a, [a[0] + u * k * sx, a[1] - v * k * sy], 'b thin');
        }
      }
    }
    (o.curves || []).forEach((c) => {
      const pts = sample(c.from === undefined ? x0 : c.from, c.to === undefined ? x1 : c.to, 260, (x) => clip(P(x, c.f(x))));
      out += '<path class="fig-line ' + (c.c || 'a') + (c.dash ? ' dash' : '') + '" d="' + pathOf(pts) + '"/>';
    });
    (o.params || []).forEach((c) => {
      out += '<path class="fig-line ' + (c.c || 'a') + (c.dash ? ' dash' : '') + '" d="' + pathOf(sample(c.from, c.to, 240, (t) => P(...c.p(t)))) + '"/>';
    });
    (o.segs || []).forEach(([a, b, c, dash]) => { out += line(P(...a), P(...b), (c || 'ink') + (dash ? ' dash' : '')); });
    (o.arrows || []).forEach(([a, b, c]) => { out += arrow(P(...a), P(...b), c || 'c'); });
    (o.points || []).forEach(([x, y, text, open]) => {
      const p = P(x, y);
      out += '<circle class="fig-dot' + (open ? ' open' : '') + '" cx="' + px(p[0]) + '" cy="' + px(p[1]) + '" r="4.5"/>';
      if (text) out += label(p[0] + 9, p[1] - 9, text);
    });
    (o.texts || []).forEach(([x, y, text, cls]) => { const p = P(x, y); out += label(p[0], p[1], text, cls); });
    return out;
  }

  function surfaceSVG(o, yaw) {
    const n = o.n || 20;
    const shape = o.par || ((x, y) => [x, y, o.f(x, y)]);
    const [u0, u1] = o.x;
    const [v0, v1] = o.y;
    const grid = sample(u0, u1, n, (u) => sample(v0, v1, n, (v) => shape(u, v)));
    const extra = (o.lines || []).map((l) => sample(l.from, l.to, 120, l.p));
    const all = grid.flat().concat(extra.flat(), (o.points || []).map((p) => p.slice(0, 3)));
    const range = [0, 1, 2].map((k) => {
      const vs = all.map((p) => p[k]);
      return [Math.min(...vs), Math.max(...vs)];
    });
    const mid = range.map(([a, b]) => (a + b) / 2);
    const spanXY = Math.max(range[0][1] - range[0][0], range[1][1] - range[1][0]) || 1;
    const spanZ = range[2][1] - range[2][0] || 1;
    const zScale = o.equal ? 1 : (0.75 * spanXY) / spanZ;
    const scale = (o.zoom || 1) * 205 / spanXY;
    const cos = Math.cos(yaw);
    const sin = Math.sin(yaw);
    const T = ([x, y, z]) => {
      const X = x - mid[0];
      const Y = y - mid[1];
      const Z = (z - mid[2]) * zScale;
      const right = X * cos - Y * sin;
      const back = X * sin + Y * cos;
      return [W / 2 + right * scale, 184 - (Z * 0.86 + back * 0.46) * scale, back];
    };
    const cells = [];
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        const corners = [grid[i][j], grid[i + 1][j], grid[i + 1][j + 1], grid[i][j + 1]];
        const q = corners.map(T);
        cells.push({ q, depth: (q[0][2] + q[2][2]) / 2, t: ((corners[0][2] + corners[2][2]) / 2 - range[2][0]) / spanZ });
      }
    }
    cells.sort((a, b) => b.depth - a.depth);
    let out = cells.map((c) =>
      '<path class="fig-cell" style="fill-opacity:' + (0.14 + 0.62 * c.t).toFixed(2) + '" d="' + pathOf(c.q) + 'Z"/>').join('');
    (o.lines || []).forEach((l, k) => { out += '<path class="fig-line bold ' + (l.c || 'b') + '" d="' + pathOf(extra[k].map(T)) + '"/>'; });
    (o.arrows || []).forEach(([a, b, c, text]) => {
      const tip = T(b);
      out += arrow(T(a), tip, 'bold ' + (c || 'c')) + (text ? label(tip[0] + 7, tip[1] - 5, text) : '');
    });
    (o.points || []).forEach(([x, y, z, text]) => {
      const p = T([x, y, z]);
      out += '<circle class="fig-dot" cx="' + px(p[0]) + '" cy="' + px(p[1]) + '" r="4.5"/>' + (text ? label(p[0] + 9, p[1] - 9, text) : '');
    });
    return out;
  }

  function figureSVG(figure, yaw) {
    const body = figure.surface ? surfaceSVG(figure.surface, yaw === undefined ? 0.6 : yaw) : plotSVG(figure.plot);
    return '<svg class="lesson-figure" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + MR.escapeHTML(figure.caption) + '">' + body + '</svg>';
  }

  /** Đặt hình vào phần tử host. Mặt cong thì kéo ngang để xoay. */
  function mountFigure(host, figure) {
    let yaw = 0.6;
    const draw = () => { host.innerHTML = figureSVG(figure, yaw); };
    draw();
    if (!figure.surface) return;
    let lastX = null;
    host.style.cursor = 'grab';
    host.style.touchAction = 'pan-y';
    host.addEventListener('pointerdown', (e) => { lastX = e.clientX; host.setPointerCapture(e.pointerId); });
    host.addEventListener('pointermove', (e) => {
      if (lastX === null) return;
      yaw += (e.clientX - lastX) * 0.01;
      lastX = e.clientX;
      draw();
    });
    const stop = () => { lastX = null; };
    host.addEventListener('pointerup', stop);
    host.addEventListener('pointercancel', stop);
  }

  global.MathHelpLessonKit = { inline, html, define, rotateOptions, figureSVG, mountFigure };
  if (typeof module !== 'undefined' && module.exports) module.exports = global.MathHelpLessonKit;
})(typeof window !== 'undefined' ? window : { MathRender: require('./math-render.js') });
