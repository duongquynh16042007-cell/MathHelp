// Công cụ tính toán Đại số tuyến tính, chỉ nạp khi mở trang công cụ.
(function () {
  'use strict';
  const MR = window.MathRender;
  const appContent = document.getElementById('app-content');
  const breadcrumbEl = document.getElementById('app-breadcrumb');
  let activeLesson3D = null, toolTabsHTML, ME;
  function parseNumberCell(raw) {
    const t = String(raw).trim().replace(',', '.');
    if (!t) return { ok: false, reason: 'empty' };
    const n = Number(t);
    if (!Number.isFinite(n)) return { ok: false, reason: 'nan' };
    if (Math.abs(n) > 1e6) return { ok: false, reason: 'range' };
    return { ok: true, value: n };
  }

  let activePlot = null;
  const plotResize = new ResizeObserver(() => activePlot?.());
  const lightPlot = {paper:'#fbfdff', rule:'#cbd5e1', axis:'#79889c', ink:'#0f172a', muted:'#334155', red:'#be123c', green:'#047857', blue:'#1d4ed8', cyan:'#0e7490', purple:'#6d28d9', amber:'#b45309'};
  const darkPlot = {paper:'#15171c', rule:'#535963', axis:'#949fae', ink:'#f8fafc', muted:'#d1d5df', red:'#ff879e', green:'#64dfba', blue:'#86b6ff', cyan:'#58d1eb', purple:'#bea0ff', amber:'#f9bc75'};
  function renderPlot(id, draw, ...data) {
    const canvas = document.getElementById(id);
    plotResize.disconnect();
    activePlot = () => draw(canvas, ...data);
    plotResize.observe(canvas);
    activePlot();
  }
  new MutationObserver(() => activePlot?.()).observe(document.documentElement, {attributes:true, attributeFilter:['data-theme']});

  /* =====================================================================
     VIEW 3A: TOOL 1 — PROJECTION & LEAST SQUARES (#/tools/projection)
     ===================================================================== */
  function renderProjectionTool(presetParam) {
    breadcrumbEl.innerHTML = 'MathHelp / Công cụ / <strong>Phép chiếu &amp; Bình phương tối thiểu</strong>';

    let mode = presetParam === 'ch9_parabola' ? 'poly' : 'matrix';
    let rows = 3;
    let cols = 2;
    let matA = [[1, 0], [1, 1], [1, 2]];
    let vecB = [6, 0, 0];

    let polyDegree = 2;
    let polyPoints = [
      { t: 0, y: 12 },
      { t: 1, y: 8 },
      { t: 2, y: 16 },
      { t: 3, y: 16 }
    ];

    if (presetParam === 'ch9_ex2') {
      rows = 3;
      cols = 3;
      matA = [[1, 2, 1], [0, 1, 1], [-1, 0, 1]];
      vecB = [1, 11, -3];
    }

    function clearProjection() {
      activeLesson3D?.destroy();
      activeLesson3D = null;
      activePlot = null;
      plotResize.disconnect();
    }
    function paintShell() {
      clearProjection();
      appContent.innerHTML =
        toolTabsHTML('projection') +
        '<div class="card" style="margin-bottom:1.1rem;">' +
        '<div style="display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:0.75rem;">' +
        '<div>' +
        '<h1 style="font-size:1.45rem; margin:0 0 0.25rem;">Phép chiếu và bình phương tối thiểu</h1>' +
        '<p style="margin:0; font-size:0.9rem; color:var(--text-muted);">Ma trận 2–4 hàng, 1–3 cột hoặc tập dữ liệu 3–8 điểm.</p>' +
        '</div>' +
        '<div style="display:flex; gap:0.45rem; flex-wrap:wrap;">' +
        '<button type="button" id="proj-mode-mat" class="btn btn-sm ' + (mode === 'matrix' ? 'btn-primary' : 'btn-secondary') + '">Chiếu vectơ</button>' +
        '<button type="button" id="proj-mode-poly" class="btn btn-sm ' + (mode === 'poly' ? 'btn-primary' : 'btn-secondary') + '">Khớp dữ liệu</button>' +
        '</div>' +
        '</div>' +
        '</div>' +
        '<div id="proj-workspace"></div>';

      document.getElementById('proj-mode-mat').addEventListener('click', () => {
        mode = 'matrix';
        paintShell();
      });
      document.getElementById('proj-mode-poly').addEventListener('click', () => {
        mode = 'poly';
        paintShell();
      });

      document.getElementById('proj-mode-mat').setAttribute('aria-pressed', mode === 'matrix');
      document.getElementById('proj-mode-poly').setAttribute('aria-pressed', mode === 'poly');
      if (mode === 'matrix') renderMatrixProjMode();
      else renderPolyFitMode();
    }

    function renderMatrixProjMode() {
      clearProjection();
      const ws = document.getElementById('proj-workspace');
      ws.innerHTML =
        '<div class="tool-grid">' +
        '<div class="card">' +
        '<h2 style="font-size:1.05rem; margin-bottom:0.65rem;">1. Nhập ma trận A và vector b</h2>' +
        '<div style="display:flex; flex-wrap:wrap; gap:0.6rem; margin-bottom:0.85rem; align-items:center;">' +
        '<label style="font-size:0.86rem; font-weight:700;">Hàng m: <select id="pm-rows" class="select" style="padding:0.3rem 0.5rem;">' +
        [2, 3, 4].map((v) => '<option value="' + v + '"' + (v === rows ? ' selected' : '') + '>' + v + '</option>').join('') +
        '</select></label>' +
        '<label style="font-size:0.86rem; font-weight:700;">Cột n: <select id="pm-cols" class="select" style="padding:0.3rem 0.5rem;">' +
        [1, 2, 3].map((v) => '<option value="' + v + '"' + (v === cols ? ' selected' : '') + '>' + v + '</option>').join('') +
        '</select></label>' +
        '</div>' +

        '<div style="display:flex; flex-wrap:wrap; gap:0.4rem; margin-bottom:0.9rem;">' +
        '<button type="button" class="btn btn-secondary btn-sm" data-pm-preset="ex1">VD 1 Bài 9 (3×2)</button>' +
        '<button type="button" class="btn btn-secondary btn-sm" data-pm-preset="ex2">VD 2 Bài 9 (3×3 thiếu hạng)</button>' +
        '<button type="button" class="btn btn-secondary btn-sm" data-pm-preset="line2d">Chiếu 2D (2×1)</button>' +
        '<button type="button" class="btn btn-secondary btn-sm" data-pm-preset="zero">Ma trận 0</button>' +
        '</div>' +

        '<div style="display:flex; flex-wrap:wrap; gap:1rem; align-items:flex-start; margin-bottom:0.9rem;">' +
        '<div>' +
        '<div style="font-size:0.83rem; font-weight:700; margin-bottom:0.35rem; color:var(--text-secondary);">Ma trận A (' + rows + '×' + cols + ')</div>' +
        '<div id="pm-grid-a" class="matrix-input-grid" style="grid-template-columns:repeat(' + cols + ', 68px);"></div>' +
        '</div>' +
        '<div>' +
        '<div style="font-size:0.83rem; font-weight:700; margin-bottom:0.35rem; color:var(--primary);">Vector b (' + rows + '×1)</div>' +
        '<div id="pm-grid-b" class="matrix-input-grid" style="grid-template-columns:68px;"></div>' +
        '</div>' +
        '</div>' +

        '<div id="pm-error" role="alert"></div>' +
        '<button type="button" id="btn-run-proj" class="btn btn-primary" style="width:100%;">Tính hình chiếu</button>' +
        '</div>' +

        '<div class="card">' +
        '<h2 style="font-size:1.05rem; margin-bottom:0.7rem;">2. Minh họa trực quan &amp; Các bước giải</h2>' +
        '<div id="projection-lab" hidden></div><div class="tool-canvas-box"><canvas id="proj-canvas" role="img" aria-label="Đồ thị minh họa vector b, hình chiếu p và sai số e"></canvas></div>' +
        '<div id="pm-output" aria-live="polite"></div>' +
        '</div>' +
        '</div>';

      const gridA = document.getElementById('pm-grid-a');
      const gridB = document.getElementById('pm-grid-b');
      gridA.innerHTML = '';
      for (let i = 0; i < rows; i++) {
        for (let j = 0; j < cols; j++) {
          const val = matA[i] && matA[i][j] !== undefined ? matA[i][j] : (i === j ? 1 : 0);
          gridA.innerHTML +=
            '<input class="mat-cell-input" type="text" inputmode="decimal" data-a-cell="' + i + ',' + j + '" aria-label="A hàng ' + (i + 1) + ' cột ' + (j + 1) + '" value="' + val + '">';
        }
      }
      gridB.innerHTML = '';
      for (let i = 0; i < rows; i++) {
        const val = vecB[i] !== undefined ? vecB[i] : 0;
        gridB.innerHTML +=
          '<input class="mat-cell-input" type="text" inputmode="decimal" data-b-cell="' + i + '" aria-label="b phần tử ' + (i + 1) + '" value="' + val + '">';
      }

      document.getElementById('pm-rows').addEventListener('change', (e) => {
        rows = Number(e.target.value);
        matA = Array.from({ length: rows }, (_, i) =>
          Array.from({ length: cols }, (_, j) => (matA[i] && matA[i][j] !== undefined ? matA[i][j] : i === j ? 1 : 0))
        );
        vecB = Array.from({ length: rows }, (_, i) => (vecB[i] !== undefined ? vecB[i] : 1));
        renderMatrixProjMode();
      });

      document.getElementById('pm-cols').addEventListener('change', (e) => {
        cols = Number(e.target.value);
        matA = Array.from({ length: rows }, (_, i) =>
          Array.from({ length: cols }, (_, j) => (matA[i] && matA[i][j] !== undefined ? matA[i][j] : i === j ? 1 : 0))
        );
        renderMatrixProjMode();
      });

      ws.querySelectorAll('[data-pm-preset]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const k = btn.dataset.pmPreset;
          if (k === 'ex1') {
            rows = 3; cols = 2; matA = [[1, 0], [1, 1], [1, 2]]; vecB = [6, 0, 0];
          } else if (k === 'ex2') {
            rows = 3; cols = 3; matA = [[1, 2, 1], [0, 1, 1], [-1, 0, 1]]; vecB = [1, 11, -3];
          } else if (k === 'line2d') {
            rows = 2; cols = 1; matA = [[2], [1]]; vecB = [1, 3];
          } else if (k === 'zero') {
            rows = 2; cols = 2; matA = [[0, 0], [0, 0]]; vecB = [3, 2];
          }
          renderMatrixProjMode();
        });
      });

      function computeAndDisplay() {
        clearProjection();
        const lab = document.getElementById("projection-lab");
        lab.hidden = true;
        const errBox = document.getElementById('pm-error');
        const outBox = document.getElementById('pm-output');
        errBox.innerHTML = '';
        const plot = appContent.querySelector('.tool-canvas-box');
        plot.hidden = false;

        const A = ME.zeros(rows, cols);
        const b = Array(rows).fill(0);
        let hasError = false;

        ws.querySelectorAll('[data-a-cell]').forEach((inp) => {
          inp.classList.remove('is-invalid');
          const [r, c] = inp.dataset.aCell.split(',').map(Number);
          const parsed = parseNumberCell(inp.value);
          if (!parsed.ok) {
            inp.classList.add('is-invalid');
            hasError = true;
          } else {
            A[r][c] = parsed.value;
          }
        });

        ws.querySelectorAll('[data-b-cell]').forEach((inp) => {
          inp.classList.remove('is-invalid');
          const r = Number(inp.dataset.bCell);
          const parsed = parseNumberCell(inp.value);
          if (!parsed.ok) {
            inp.classList.add('is-invalid');
            hasError = true;
          } else {
            b[r] = parsed.value;
          }
        });

        if (hasError) {
          plot.hidden = true;
          outBox.replaceChildren();
          appContent.querySelector('.mat-cell-input.is-invalid')?.focus();
          errBox.innerHTML =
            '<div class="callout callout-err" style="margin-bottom:0.75rem;">Một hoặc nhiều ô nhập trống, không phải số hoặc vượt quá phạm vi ±10⁶. Vui lòng kiểm tra các ô viền đỏ.</div>';
          return;
        }

        matA = A;
        vecB = b;
        let res;
        try {
          res = ME.analyzeProjection(A, b);
          if (![...res.p, ...res.e].every(Number.isFinite)) throw new Error();
        } catch {
          plot.hidden = true;
          outBox.replaceChildren();
          errBox.textContent = "Không tính được hình chiếu với độ chính xác hiện tại. Hãy kiểm tra độ lớn và tính độc lập của các cột.";
          return;
        }
        plot.hidden = rows < 4;
        lab.hidden = !plot.hidden;
        if (rows < 4) activeLesson3D = window.MathLab.mount(lab, 9, { A, b, res });
        else renderPlot("proj-canvas", drawProjectionCanvas, A, b, res);

        let html = '';
        if (res.caseType === 'zero') {
          html +=
            '<div class="callout callout-warn">' +
            '<div class="callout-title">Trường hợp suy biến đặc biệt: A = O (r(A) = 0)</div>' +
            'Không gian cột C(A) = {0}. Hình chiếu duy nhất là <strong>p = 0</strong> và vector sai số là <strong>e = b</strong>. Không thể áp dụng nghịch đảo (AᵀA)⁻¹.' +
            '</div>';
        } else if (res.caseType === 'full_column_rank') {
          html +=
            '<div class="callout callout-ok">' +
            '<div class="callout-title">TH1 — Đủ hạng cột: r(A) = ' + res.rank + ' = n (' + cols + ') ⇒ Tồn tại (AᵀA)⁻¹</div>' +
            'Phương trình chuẩn tắc AᵀAx̂ = Aᵀb có <strong>nghiệm bình phương tối thiểu duy nhất</strong>.' +
            '</div>' +
            '<div class="result-block"><h3>Bước 1: Lập hệ phương trình chuẩn tắc AᵀAx̂ = Aᵀb</h3>' +
            '<div class="math-scroll"><div class="math-eq">AᵀA = ' + MR.matrixHTML(res.AtA) + ' &nbsp;,&nbsp; Aᵀb = ' + MR.vecHTML(res.Atb) + '</div></div>' +
            '</div>' +
            '<div class="result-block"><h3>Bước 2: Giải tìm x̂, hình chiếu p = Ax̂ và sai số e = b − p</h3>' +
            '<div class="math-scroll"><div class="math-eq">x̂ = ' + MR.vecHTML(res.xHatUnique) + ' &nbsp;⇒&nbsp; p = ' + MR.vecHTML(res.p) + ' &nbsp;,&nbsp; e = ' + MR.vecHTML(res.e) + '</div></div>' +
            '</div>' +
            (res.P
              ? '<div class="result-block"><h3>Ma trận chiếu trực giao P = A(AᵀA)⁻¹Aᵀ</h3><div class="math-scroll"><div class="math-eq">P = ' + MR.matrixHTML(res.P) + '</div></div></div>'
              : '');
        } else {
          const pivLabels = res.pivotCols.map((c) => 'cột ' + (c + 1)).join(', ');
          html +=
            '<div class="callout callout-warn">' +
            '<div class="callout-title">TH2 — Ma trận thiếu hạng cột: r(A) = ' + res.rank + ' &lt; n = ' + cols + ' ⇒ KHÔNG tồn tại (AᵀA)⁻¹</div>' +
            'Không được áp dụng (AᵀA)⁻¹! Hệ chuẩn tắc AᵀAx = Aᵀb có <strong>vô số nghiệm bình phương tối thiểu</strong>, nhưng <strong>hình chiếu p vẫn duy nhất</strong>. Theo Bài 9, ta lọc các cột trụ (' + pivLabels + ') tạo ma trận D đủ hạng cột.' +
            '</div>' +
            '<div class="result-block"><h3>Bước 1: Ma trận cột trụ D và hệ chuẩn tắc thu gọn DᵀDx̂_D = Dᵀb</h3>' +
            '<div class="math-scroll"><div class="math-eq">D = ' + MR.matrixHTML(res.D) + ' &nbsp;,&nbsp; DᵀD = ' + MR.matrixHTML(res.DtD) + ' &nbsp;,&nbsp; Dᵀb = ' + MR.vecHTML(res.Dtb) + '</div></div>' +
            '</div>' +
            '<div class="result-block"><h3>Bước 2: Hình chiếu duy nhất p = Dx̂_D và hai nghiệm tiêu biểu trong ℝⁿ</h3>' +
            '<div class="math-scroll"><div class="math-eq">x̂<sub>D</sub> = ' + MR.vecHTML(res.xD) + ' &nbsp;⇒&nbsp; p = ' + MR.vecHTML(res.p) + ' &nbsp;,&nbsp; e = ' + MR.vecHTML(res.e) + '</div></div>' +
            '<div class="math-scroll" style="margin-top:0.5rem;"><div class="math-eq">Nghiệm riêng (biến tự do = 0): x̂<sub>0</sub> = ' + MR.vecHTML(res.xPivotParticular) + ' &nbsp;|&nbsp; Nghiệm chuẩn nhỏ nhất (Bài 13): x⁺ = A⁺b = ' + MR.vecHTML(res.xMinNorm) + '</div></div>' +
            '</div>' +
            (res.P
              ? '<div class="result-block"><h3>Ma trận chiếu trực giao P = D(DᵀD)⁻¹Dᵀ</h3><div class="math-scroll"><div class="math-eq">P = ' + MR.matrixHTML(res.P) + '</div></div></div>'
              : '');
        }

        html +=
          '<div class="kv-grid">' +
          '<div class="kv-item"><span>Độ dài sai số ||e||₂</span><strong>' + MR.fmt(res.errNorm, 4) + '</strong></div>' +
          '<div class="kv-item"><span>Tổng bình phương sai số ||e||₂²</span><strong>' + MR.fmt(res.errSq, 4) + '</strong></div>' +
          '<div class="kv-item"><span>Kiểm chứng trực giao ||Aᵀe||₂</span><strong>' + MR.fmt(res.orthResidual, 6) + ' (≈ 0)</strong></div>' +
          '<div class="kv-item"><span>Hạng r(A)</span><strong>' + res.rank + ' / ' + cols + ' cột</strong></div>' +
          '</div>';

        outBox.innerHTML = html;
      }

      // Invalidate the old figure as soon as its inputs no longer match.
      [gridA,gridB].forEach(grid => grid.addEventListener('input', () => {
        clearProjection();
        document.getElementById('projection-lab').hidden = true;
        document.getElementById('proj-canvas').parentElement.hidden = true;
        document.getElementById('pm-output').textContent = 'Chọn “Tính hình chiếu” để cập nhật kết quả.';
        document.getElementById('pm-error').replaceChildren();
      }));
      document.getElementById('btn-run-proj').addEventListener('click', computeAndDisplay);
      computeAndDisplay();
    }

    function drawProjectionCanvas(canvas, A, b, res) {
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      const palette = document.documentElement.dataset.theme === 'dark' ? darkPlot : lightPlot;
      const rect = canvas.getBoundingClientRect();
      if (rect.width < 10) return;
      const dpr = window.devicePixelRatio || 1;
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const w = rect.width;
      const h = rect.height;

      ctx.fillStyle = palette.paper;
      ctx.fillRect(0, 0, w, h);

      // Keep all four components visible for vectors in ℝ⁴.
      const m = b.length;
      const padL = 44;
      const padR = 18;
      const padT = 34;
      const padB = 34;
      const plotW = w - padL - padR;
      const plotH = h - padT - padB;
      const maxVal = Math.max(1, ...b.map(Math.abs), ...res.p.map(Math.abs), ...res.e.map(Math.abs)) * 1.15;
      const zeroY = padT + plotH / 2;

      ctx.strokeStyle = palette.axis;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(padL, zeroY);
      ctx.lineTo(w - padR, zeroY);
      ctx.stroke();

      const groupW = plotW / m;
      const barW = Math.min(24, groupW / 4.2);
      const series = [
        { arr: b, color: palette.blue, label: 'b' },
        { arr: res.p, color: palette.green, label: 'p' },
        { arr: res.e, color: palette.red, label: 'e' }
      ];

      for (let i = 0; i < m; i++) {
        const gx = padL + i * groupW + groupW / 2;
        series.forEach((s, si) => {
          const val = s.arr[i];
          const bh = (val / maxVal) * (plotH / 2 - 6);
          const bx = gx + (si - 1.5) * (barW + 3);
          ctx.fillStyle = s.color;
          if (bh >= 0) ctx.fillRect(bx, zeroY - bh, barW, bh);
          else ctx.fillRect(bx, zeroY, barW, -bh);
        });
        ctx.fillStyle = palette.muted;
        ctx.font = '700 12px "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText((groupW < 86 ? 'i = ' : 'Thành phần ') + (i + 1), gx, h - 12);
      }

      // Legend
      ctx.textAlign = 'left';
      ctx.font = '700 11px "Segoe UI", sans-serif';
      let lx = padL;
      series.forEach((s) => {
        ctx.fillStyle = s.color;
        ctx.fillRect(lx, 10, 10, 10);
        ctx.fillStyle = palette.muted;
        ctx.fillText(s.label, lx + 14, 19);
        lx += 48;
      });
    }

    function renderPolyFitMode() {
      const ws = document.getElementById('proj-workspace');
      ws.innerHTML =
        '<div class="tool-grid">' +
        '<div class="card">' +
        '<h2 style="font-size:1.05rem; margin-bottom:0.65rem;">1. Nhập điểm dữ liệu (tᵢ, yᵢ) &amp; Bậc đa thức</h2>' +
        '<div style="display:flex; flex-wrap:wrap; gap:0.55rem; margin-bottom:0.85rem; align-items:center;">' +
        '<label style="font-size:0.86rem; font-weight:700;">Bậc đa thức: <select id="poly-deg" class="select" style="padding:0.32rem 0.55rem;">' +
        '<option value="1"' + (polyDegree === 1 ? ' selected' : '') + '>Bậc 1 · Đường thẳng</option>' +
        '<option value="2"' + (polyDegree === 2 ? ' selected' : '') + '>Bậc 2 · Parabol</option>' +
        '</select></label>' +
        '</div>' +

        '<div style="display:flex; flex-wrap:wrap; gap:0.4rem; margin-bottom:0.85rem;">' +
        '<button type="button" class="btn btn-secondary btn-sm" id="btn-poly-ex">Ví dụ Parabol Bài 9 (4 điểm)</button>' +
        '<button type="button" class="btn btn-secondary btn-sm" id="btn-poly-line">Ví dụ Đường thẳng mẫu</button>' +
        '<button type="button" class="btn btn-secondary btn-sm" id="btn-poly-add">+ Thêm điểm</button>' +
        '</div>' +

        '<table class="points-table">' +
        '<thead><tr><th>Điểm</th><th>tᵢ</th><th>yᵢ</th><th></th></tr></thead>' +
        '<tbody id="poly-rows"></tbody>' +
        '</table>' +

        '<div id="poly-error" role="alert"></div>' +
        '<button type="button" id="btn-run-poly" class="btn btn-primary" style="width:100%; margin-top:0.5rem;">Tìm đường khớp gần nhất</button>' +
        '</div>' +

        '<div class="card">' +
        '<h2 style="font-size:1.05rem; margin-bottom:0.7rem;">2. Đồ thị khớp dữ liệu &amp; Hệ chuẩn tắc</h2>' +
        '<div class="tool-canvas-box"><canvas id="poly-canvas" role="img" aria-label="Đồ thị các điểm dữ liệu và đường cong bình phương tối thiểu"></canvas></div>' +
        '<div id="poly-output" aria-live="polite"></div>' +
        '</div>' +
        '</div>';

      const tbody = document.getElementById('poly-rows');
      tbody.innerHTML = polyPoints
        .map(
          (pt, idx) =>
            '<tr>' +
            '<td>P' + (idx + 1) + '</td>' +
            '<td><input class="mat-cell-input" style="width:76px;" type="text" inputmode="decimal" data-pt-t="' + idx + '" aria-label="t' + (idx + 1) + '" value="' + pt.t + '"></td>' +
            '<td><input class="mat-cell-input" style="width:76px;" type="text" inputmode="decimal" data-pt-y="' + idx + '" aria-label="y' + (idx + 1) + '" value="' + pt.y + '"></td>' +
            '<td>' +
            (polyPoints.length > 3
              ? '<button type="button" class="btn btn-danger-outline btn-sm" data-pt-del="' + idx + '" aria-label="Xóa điểm ' + (idx + 1) + '">×</button>'
              : '') +
            '</td>' +
            '</tr>'
        )
        .join('');

      document.getElementById('poly-deg').addEventListener('change', (e) => {
        polyDegree = Number(e.target.value);
        computePoly();
      });

      document.getElementById('btn-poly-ex').addEventListener('click', () => {
        polyDegree = 2;
        polyPoints = [
          { t: 0, y: 12 },
          { t: 1, y: 8 },
          { t: 2, y: 16 },
          { t: 3, y: 16 }
        ];
        renderPolyFitMode();
      });

      document.getElementById('btn-poly-line').addEventListener('click', () => {
        polyDegree = 1;
        polyPoints = [
          { t: 0, y: 1 },
          { t: 1, y: 3 },
          { t: 2, y: 4 },
          { t: 3, y: 7 }
        ];
        renderPolyFitMode();
      });

      document.getElementById('btn-poly-add').addEventListener('click', () => {
        if (polyPoints.length >= 8) return;
        const lastT = polyPoints.length ? polyPoints[polyPoints.length - 1].t : 0;
        polyPoints.push({ t: lastT + 1, y: 10 });
        renderPolyFitMode();
      });

      tbody.querySelectorAll('[data-pt-del]').forEach((btn) => {
        btn.addEventListener('click', () => {
          polyPoints.splice(Number(btn.dataset.ptDel), 1);
          renderPolyFitMode();
        });
      });

      function computePoly() {
        const errBox = document.getElementById('poly-error');
        const outBox = document.getElementById('poly-output');
        errBox.innerHTML = '';
        const plot = appContent.querySelector('.tool-canvas-box');
        plot.hidden = false;

        const pts = [];
        let bad = false;
        for (let i = 0; i < polyPoints.length; i++) {
          const inpT = tbody.querySelector('[data-pt-t="' + i + '"]');
          const inpY = tbody.querySelector('[data-pt-y="' + i + '"]');
          inpT.classList.remove('is-invalid');
          inpY.classList.remove('is-invalid');
          const pt = parseNumberCell(inpT.value);
          const py = parseNumberCell(inpY.value);
          if (!pt.ok) { inpT.classList.add('is-invalid'); bad = true; }
          if (!py.ok) { inpY.classList.add('is-invalid'); bad = true; }
          if (pt.ok && py.ok) pts.push({ t: pt.value, y: py.value });
        }

        if (bad) {
          plot.hidden = true;
          outBox.replaceChildren();
          appContent.querySelector('.mat-cell-input.is-invalid')?.focus();
          errBox.innerHTML = '<div class="callout callout-err">Có ô tọa độ trống hoặc không phải là số hợp lệ.</div>';
          return;
        }

        polyPoints = pts;
        const res = ME.fitPolynomial(pts, polyDegree);
        if (!res.ok) {
          plot.hidden = true;
          errBox.innerHTML = '<div class="callout callout-warn">' + MR.escapeHTML(res.error) + '</div>';
          outBox.innerHTML = '';
          return;
        }

        renderPlot('poly-canvas', drawPolyCanvas, pts, res);

        const c = res.coeffs;
        const eqStr =
          polyDegree === 1
            ? 'y = ' + MR.fmt(c[0], 3) + (c[1] >= 0 ? ' + ' : ' − ') + MR.fmt(Math.abs(c[1]), 3) + 't'
            : 'y = ' +
              MR.fmt(c[0], 3) +
              (c[1] >= 0 ? ' + ' : ' − ') + MR.fmt(Math.abs(c[1]), 3) + 't' +
              (c[2] >= 0 ? ' + ' : ' − ') + MR.fmt(Math.abs(c[2]), 3) + 't²';

        outBox.innerHTML =
          '<div class="callout callout-ok">' +
          '<div class="callout-title">Đường gần nhất theo bình phương tối thiểu</div>' +
          '<div class="math-eq" style="font-size:1.12rem; font-weight:700;">' + eqStr + '</div>' +
          '</div>' +
          '<div class="result-block"><h3>Ma trận thiết kế A &amp; Hệ chuẩn tắc AᵀAx = Aᵀb</h3>' +
          '<div class="math-scroll"><div class="math-eq">A = ' + MR.matrixHTML(res.A, { decimals: 2 }) + ' &nbsp;,&nbsp; AᵀA = ' + MR.matrixHTML(res.AtA, { decimals: 2 }) + ' &nbsp;,&nbsp; Aᵀb = ' + MR.vecHTML(res.Atb, { decimals: 2 }) + '</div></div>' +
          '</div>' +
          '<div class="kv-grid">' +
          '<div class="kv-item"><span>Tổng bình phương sai số ∑eᵢ²</span><strong>' + MR.fmt(res.sse, 4) + '</strong></div>' +
          '<div class="kv-item"><span>Sai số trung bình căn (RMSE)</span><strong>' + MR.fmt(res.rmse, 4) + '</strong></div>' +
          '</div>';
      }

      document.getElementById('btn-run-poly').addEventListener('click', computePoly);
      computePoly();
    }

    function drawPolyCanvas(canvas, pts, res) {
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      const palette = document.documentElement.dataset.theme === 'dark' ? darkPlot : lightPlot;
      const rect = canvas.getBoundingClientRect();
      if (rect.width < 10) return;
      const dpr = window.devicePixelRatio || 1;
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const w = rect.width;
      const h = rect.height;

      ctx.fillStyle = palette.paper;
      ctx.fillRect(0, 0, w, h);

      const pad = 38;
      const ts = pts.map((p) => p.t);
      const ys = pts.map((p) => p.y).concat(res.fittedY);
      const minT = Math.min(...ts) - 0.6;
      const maxT = Math.max(...ts) + 0.6;
      const minY = Math.min(...ys, 0) - 1.5;
      const maxY = Math.max(...ys) + 1.5;

      const toX = (t) => pad + ((t - minT) / (maxT - minT || 1)) * (w - 2 * pad);
      const toY = (y) => h - pad - ((y - minY) / (maxY - minY || 1)) * (h - 2 * pad);

      // Grid box
      ctx.strokeStyle = palette.rule;
      ctx.lineWidth = 1;
      ctx.strokeRect(pad, pad, w - 2 * pad, h - 2 * pad);

      // Fitted curve
      const evalF = (t) => res.coeffs.reduce((acc, ck, k) => acc + ck * Math.pow(t, k), 0);
      ctx.strokeStyle = palette.green;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      for (let i = 0; i <= 100; i++) {
        const t = minT + (i / 100) * (maxT - minT);
        const y = evalF(t);
        const px = toX(t);
        const py = toY(y);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      // Vertical residual segments + data points
      pts.forEach((pt, idx) => {
        const px = toX(pt.t);
        const py = toY(pt.y);
        const fy = toY(res.fittedY[idx]);

        ctx.save();
        ctx.setLineDash([4, 3]);
        ctx.strokeStyle = palette.red;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px, fy);
        ctx.stroke();
        ctx.restore();

        ctx.fillStyle = palette.blue;
        ctx.beginPath();
        ctx.arc(px, py, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = palette.ink;
        ctx.font = '600 11px "Segoe UI", sans-serif';
        ctx.fillText('(' + MR.fmt(pt.t, 1) + ',' + MR.fmt(pt.y, 1) + ')', px + 7, py - 5);
      });

      ctx.fillStyle = palette.muted;
      ctx.font = '600 11px "Segoe UI", sans-serif';
      ctx.fillText('Điểm dữ liệu, đường khớp và sai số eᵢ', 12, 20, w - 24);
    }

    paintShell();
  }

  /* =====================================================================
     VIEW 3B: TOOL 2 — SVD & MOORE-PENROSE PSEUDOINVERSE (#/tools/svd)
     ===================================================================== */
  function renderSvdTool(presetParam) {
    breadcrumbEl.innerHTML = 'MathHelp / Công cụ / <strong>SVD &amp; Giả nghịch đảo A⁺</strong>';

    let rows = 2;
    let cols = 3;
    let matA = [[14, 10, 19], [-2, 20, 8]];

    if (presetParam === 'ch11_ex2') {
      rows = 2; cols = 3; matA = [[4, 8, 8], [3, 6, 6]];
    } else if (presetParam === 'ch13_ex2') {
      rows = 2; cols = 2; matA = [[1, 2], [4, 8]];
    }

    function paint() {
      appContent.innerHTML =
        toolTabsHTML('svd') +
        '<div class="card" style="margin-bottom:1.1rem;">' +
        '<h1 style="font-size:1.45rem; margin:0 0 0.25rem;">Phân tích SVD và giả nghịch đảo A⁺</h1>' +
        '<p style="margin:0; font-size:0.9rem; color:var(--text-muted);">Ma trận thực 2×2, 2×3, 3×2 hoặc 3×3.</p>' +
        '</div>' +

        '<div class="tool-grid">' +
        '<div class="card">' +
        '<h2 style="font-size:1.05rem; margin-bottom:0.65rem;">1. Nhập ma trận A</h2>' +
        '<div style="display:flex; flex-wrap:wrap; gap:0.6rem; margin-bottom:0.85rem;">' +
        '<label style="font-size:0.86rem; font-weight:700;">Hàng m: <select id="svd-m" class="select" style="padding:0.3rem 0.5rem;">' +
        [2, 3].map((v) => '<option value="' + v + '"' + (v === rows ? ' selected' : '') + '>' + v + '</option>').join('') +
        '</select></label>' +
        '<label style="font-size:0.86rem; font-weight:700;">Cột n: <select id="svd-n" class="select" style="padding:0.3rem 0.5rem;">' +
        [2, 3].map((v) => '<option value="' + v + '"' + (v === cols ? ' selected' : '') + '>' + v + '</option>').join('') +
        '</select></label>' +
        '</div>' +

        '<div style="display:flex; flex-wrap:wrap; gap:0.4rem; margin-bottom:0.85rem;">' +
        '<button type="button" class="btn btn-secondary btn-sm" data-svdp="ex1">Bài 11/13 — VD 1/3 (2×3)</button>' +
        '<button type="button" class="btn btn-secondary btn-sm" data-svdp="ex2">Bài 11 — VD 2 (hạng 1)</button>' +
        '<button type="button" class="btn btn-secondary btn-sm" data-svdp="ch13_2">Bài 13 — VD 2 (2×2 hạng 1)</button>' +
        '<button type="button" class="btn btn-secondary btn-sm" data-svdp="ch13_1">Bài 13 — VD 1 (khả nghịch)</button>' +
        '</div>' +

        '<div style="margin-bottom:0.9rem;">' +
        '<div id="svd-grid-a" class="matrix-input-grid" style="grid-template-columns:repeat(' + cols + ', 72px);"></div>' +
        '</div>' +

        '<div id="svd-error" role="alert"></div>' +
        '<button type="button" id="btn-run-svd" class="btn btn-primary" style="width:100%;">Phân tích SVD &amp; Tính A⁺</button>' +
        '</div>' +

        '<div class="card">' +
        '<h2 style="font-size:1.05rem; margin-bottom:0.7rem;">2. Minh họa trực quan &amp; Kết quả SVD / A⁺</h2>' +
        '<div class="tool-canvas-box"><canvas id="svd-canvas" role="img" aria-label="Biểu đồ hình học hoặc phổ giá trị suy biến của ma trận A"></canvas></div>' +
        '<div id="svd-output" aria-live="polite"></div>' +
        '</div>' +
        '</div>';

      const gridA = document.getElementById('svd-grid-a');
      gridA.innerHTML = '';
      for (let i = 0; i < rows; i++) {
        for (let j = 0; j < cols; j++) {
          const val = matA[i] && matA[i][j] !== undefined ? matA[i][j] : (i === j ? 1 : 0);
          gridA.innerHTML +=
            '<input class="mat-cell-input" style="width:72px;" type="text" inputmode="decimal" data-svd-cell="' + i + ',' + j + '" aria-label="A hàng ' + (i + 1) + ' cột ' + (j + 1) + '" value="' + val + '">';
        }
      }

      document.getElementById('svd-m').addEventListener('change', (e) => {
        rows = Number(e.target.value);
        matA = Array.from({ length: rows }, (_, i) =>
          Array.from({ length: cols }, (_, j) => (matA[i] && matA[i][j] !== undefined ? matA[i][j] : i === j ? 1 : 0))
        );
        paint();
      });
      document.getElementById('svd-n').addEventListener('change', (e) => {
        cols = Number(e.target.value);
        matA = Array.from({ length: rows }, (_, i) =>
          Array.from({ length: cols }, (_, j) => (matA[i] && matA[i][j] !== undefined ? matA[i][j] : i === j ? 1 : 0))
        );
        paint();
      });

      appContent.querySelectorAll('[data-svdp]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const k = btn.dataset.svdp;
          if (k === 'ex1') { rows = 2; cols = 3; matA = [[14, 10, 19], [-2, 20, 8]]; }
          else if (k === 'ex2') { rows = 2; cols = 3; matA = [[4, 8, 8], [3, 6, 6]]; }
          else if (k === 'ch13_2') { rows = 2; cols = 2; matA = [[1, 2], [4, 8]]; }
          else if (k === 'ch13_1') { rows = 2; cols = 2; matA = [[1, 2], [3, 8]]; }
          paint();
        });
      });

      function computeSvd() {
        const errBox = document.getElementById('svd-error');
        const outBox = document.getElementById('svd-output');
        errBox.innerHTML = '';
        const plot = appContent.querySelector('.tool-canvas-box');
        plot.hidden = false;

        const A = ME.zeros(rows, cols);
        let bad = false;
        appContent.querySelectorAll('[data-svd-cell]').forEach((inp) => {
          inp.classList.remove('is-invalid');
          const [r, c] = inp.dataset.svdCell.split(',').map(Number);
          const parsed = parseNumberCell(inp.value);
          if (!parsed.ok) { inp.classList.add('is-invalid'); bad = true; }
          else A[r][c] = parsed.value;
        });

        if (bad) {
          plot.hidden = true;
          outBox.replaceChildren();
          appContent.querySelector('.mat-cell-input.is-invalid')?.focus();
          errBox.innerHTML = '<div class="callout callout-err" style="margin-bottom:0.75rem;">Có phần tử trống, không phải số hoặc vượt quá ±10⁶.</div>';
          return;
        }

        matA = A;
        const res = ME.svd(A);
        renderPlot('svd-canvas', drawSvdCanvas, A, res);

        const sigText = res.sigmas.map((s, i) => 'σ' + (i + 1) + ' = ' + MR.fmt(s, 4)).join(' , ');
        const fmtBasis = (vecs) =>
          vecs.length
            ? vecs.map((v) => '(' + v.map((x) => MR.fmt(x, 3)).join(', ') + ')ᵀ').join(' ; ')
            : '{0} (không gian tầm thường)';

        outBox.innerHTML =
          '<div class="kv-grid" style="margin-bottom:0.85rem;">' +
          '<div class="kv-item"><span>Giá trị suy biến σᵢ</span><strong>' + sigText + '</strong></div>' +
          '<div class="kv-item"><span>Hạng r(A)</span><strong>' + res.rank + '</strong></div>' +
          '<div class="kv-item"><span>Sai số tái tạo ||A − UΣVᵀ||_F</span><strong>' + res.reconErr.toExponential(2) + '</strong></div>' +
          '<div class="kv-item"><span>Sai số trực giao U, V</span><strong>' + Math.max(res.uOrthErr, res.vOrthErr).toExponential(2) + '</strong></div>' +
          '</div>' +

          '<div class="result-block"><h3>Phân tích A = U · Σ · Vᵀ (chéo hóa UᵀAV = Σ)</h3>' +
          '<div class="math-scroll"><div class="math-eq">U = ' + MR.matrixHTML(res.U) + ' &nbsp;,&nbsp; Σ = ' + MR.matrixHTML(res.Sigma) + ' &nbsp;,&nbsp; V = ' + MR.matrixHTML(res.V) + '</div></div>' +
          '</div>' +

          '<div class="result-block"><h3>Ma trận giả nghịch đảo Moore–Penrose A⁺ = VΣ⁺Uᵀ (cỡ ' + cols + '×' + rows + ')</h3>' +
          '<p style="font-size:0.86rem; color:var(--text-muted); margin:0 0 0.5rem;">' + MR.escapeHTML(res.specialCase) + '</p>' +
          '<div class="math-scroll"><div class="math-eq">Σ⁺ = ' + MR.matrixHTML(res.SigmaPlus) + ' &nbsp;⇒&nbsp; A⁺ = ' + MR.matrixHTML(res.APlus, { decimals: 4 }) + '</div></div>' +
          '<p style="font-size:0.82rem; color:var(--emerald); margin:0.5rem 0 0;">Kiểm chứng 4 tiên đề Moore–Penrose: ' +
          '||AA⁺A−A||=' + res.mpChecks.cond1.toExponential(1) + ', ' +
          '||A⁺AA⁺−A⁺||=' + res.mpChecks.cond2.toExponential(1) + ', ' +
          '||(AA⁺)ᵀ−AA⁺||=' + res.mpChecks.cond3.toExponential(1) + ', ' +
          '||(A⁺A)ᵀ−A⁺A||=' + res.mpChecks.cond4.toExponential(1) + '.</p>' +
          '</div>' +

          '<div class="result-block"><h3>Cơ sở trực chuẩn 4 không gian con (Slide 30, Bài 11)</h3>' +
          '<ul class="step-list" style="font-size:0.87rem;">' +
          '<li><strong>C(A)</strong> (r = ' + res.rank + ' cột đầu U): <span class="math-mono">' + fmtBasis(res.subspaces.colSpace) + '</span></li>' +
          '<li><strong>N(Aᵀ)</strong> (m − r = ' + (rows - res.rank) + ' cột cuối U): <span class="math-mono">' + fmtBasis(res.subspaces.leftNull) + '</span></li>' +
          '<li><strong>C(Aᵀ)</strong> (r = ' + res.rank + ' cột đầu V): <span class="math-mono">' + fmtBasis(res.subspaces.rowSpace) + '</span></li>' +
          '<li><strong>N(A)</strong> (n − r = ' + (cols - res.rank) + ' cột cuối V): <span class="math-mono">' + fmtBasis(res.subspaces.nullSpace) + '</span></li>' +
          '</ul>' +
          '</div>';
      }

      document.getElementById('btn-run-svd').addEventListener('click', computeSvd);
      computeSvd();
    }

    function drawSvdCanvas(canvas, A, res) {
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      const palette = document.documentElement.dataset.theme === 'dark' ? darkPlot : lightPlot;
      const rect = canvas.getBoundingClientRect();
      if (rect.width < 10) return;
      const dpr = window.devicePixelRatio || 1;
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const w = rect.width;
      const h = rect.height;

      ctx.fillStyle = palette.paper;
      ctx.fillRect(0, 0, w, h);

      if (res.m === 2 && res.n === 2) {
        // 2D Ellipse visualization
        const maxR = Math.max(1.8, res.sigmas[0] || 1) * 1.28;
        const cx = w / 2;
        const cy = h / 2;
        const scale = Math.min(w, h) / (2 * maxR);
        const toX = (x) => cx + x * scale;
        const toY = (y) => cy - y * scale;

        ctx.strokeStyle = palette.rule;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(0, cy); ctx.lineTo(w, cy);
        ctx.moveTo(cx, 0); ctx.lineTo(cx, h);
        ctx.stroke();

        // Unit circle
        ctx.save();
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = palette.axis;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(cx, cy, scale, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        // Transformed ellipse
        ctx.fillStyle = 'rgba(29, 78, 216, 0.1)';
        ctx.strokeStyle = palette.blue;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        for (let i = 0; i <= 96; i++) {
          const t = (i / 96) * Math.PI * 2;
          const x = A[0][0] * Math.cos(t) + A[0][1] * Math.sin(t);
          const y = A[1][0] * Math.cos(t) + A[1][1] * Math.sin(t);
          if (i === 0) ctx.moveTo(toX(x), toY(y));
          else ctx.lineTo(toX(x), toY(y));
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        const s1 = res.sigmas[0] || 0;
        const s2 = res.sigmas[1] || 0;
        if (s1 > 1e-5) drawVec2D(ctx, cx, cy, toX(res.U[0][0] * s1), toY(res.U[1][0] * s1), palette.green, 'σ₁u₁');
        if (s2 > 1e-5) drawVec2D(ctx, cx, cy, toX(res.U[0][1] * s2), toY(res.U[1][1] * s2), palette.red, 'σ₂u₂');

        ctx.fillStyle = palette.muted;
        ctx.font = '600 11px "Segoe UI", sans-serif';
        ctx.fillText('Ảnh đường tròn đơn vị qua ma trận A', 12, 18, w - 24);
      } else {
        // Singular value spectrum & energy bar chart
        const padL = 48;
        const padR = 24;
        const padT = 36;
        const padB = 36;
        const plotW = w - padL - padR;
        const plotH = h - padT - padB;
        const sigs = res.sigmas;
        const maxS = Math.max(1, ...sigs) * 1.18;
        const totalEnergy = sigs.reduce((acc, s) => acc + s * s, 0) || 1;

        ctx.strokeStyle = palette.axis;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(padL, padT);
        ctx.lineTo(padL, h - padB);
        ctx.lineTo(w - padR, h - padB);
        ctx.stroke();

        const colors = [palette.blue, palette.cyan, palette.purple];
        const slot = plotW / sigs.length;
        const bw = Math.min(64, slot * 0.45);
        sigs.forEach((s, i) => {
          const bh = (s / maxS) * plotH;
          const x = padL + i * slot + (slot - bw) / 2;
          const y = h - padB - bh;
          ctx.fillStyle = colors[i % colors.length];
          ctx.fillRect(x, y, bw, bh);

          const pct = Math.round(((s * s) / totalEnergy) * 100);
          ctx.fillStyle = palette.ink;
          ctx.font = '700 12px "Segoe UI", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(slot < 135 ? pct + '%' : 'σ' + (i + 1) + ' = ' + MR.fmt(s, 2) + ' (' + pct + '%)', x + bw / 2, Math.max(padT + 10, y - 8), slot - 4);
          ctx.fillStyle = palette.muted;
          ctx.fillText((slot < 135 ? 'σ' : 'Trục suy biến ') + (i + 1), x + bw / 2, h - 14);
        });

        ctx.textAlign = 'left';
        ctx.fillStyle = palette.muted;
        ctx.font = '600 11px "Segoe UI", sans-serif';
        ctx.fillText('Giá trị suy biến và tỷ lệ năng lượng', 12, 20, w - 24);
      }
    }

    paint();
  }

  /* =====================================================================
     VIEW 3C: TOOL 3 — SYMMETRIC, PD, CHOLESKY & NORMS (#/tools/symmetric)
     ===================================================================== */
  function renderSymmetricTool(presetParam) {
    breadcrumbEl.innerHTML = 'MathHelp / Công cụ / <strong>Đối xứng, Cholesky &amp; Chuẩn</strong>';

    let n = 2;
    let matA = [[1, 2], [2, 6]];

    if (presetParam === 'ch10_ex1') {
      n = 2; matA = [[1, 2], [4, 10]];
    } else if (presetParam === 'ch10_spd') {
      n = 2; matA = [[1, 2], [2, 6]];
    }

    function paint() {
      appContent.innerHTML =
        toolTabsHTML('symmetric') +
        '<div class="card" style="margin-bottom:1.1rem;">' +
        '<h1 style="font-size:1.45rem; margin:0 0 0.25rem;">Ma trận đối xứng và Cholesky</h1>' +
        '<p style="margin:0; font-size:0.9rem; color:var(--text-muted);">Ma trận vuông 2×2 hoặc 3×3.</p>' +
        '</div>' +

        '<div class="tool-grid">' +
        '<div class="card">' +
        '<h2 style="font-size:1.05rem; margin-bottom:0.65rem;">1. Nhập ma trận vuông A</h2>' +
        '<div style="display:flex; flex-wrap:wrap; gap:0.6rem; margin-bottom:0.85rem; align-items:center;">' +
        '<label style="font-size:0.86rem; font-weight:700;">Cấp n: <select id="sym-n" class="select" style="padding:0.3rem 0.5rem;">' +
        [2, 3].map((v) => '<option value="' + v + '"' + (v === n ? ' selected' : '') + '>' + v + ' × ' + v + '</option>').join('') +
        '</select></label>' +
        '<button type="button" id="btn-symmetrize" class="btn btn-secondary btn-sm">Đối xứng hóa (A+Aᵀ)/2</button>' +
        '</div>' +

        '<div style="display:flex; flex-wrap:wrap; gap:0.4rem; margin-bottom:0.85rem;">' +
        '<button type="button" class="btn btn-secondary btn-sm" data-symp="spd2">Bài 10: [[1,2],[2,6]]</button>' +
        '<button type="button" class="btn btn-secondary btn-sm" data-symp="ex1">VD 1: [[1,2],[4,10]]</button>' +
        '<button type="button" class="btn btn-secondary btn-sm" data-symp="ex2">VD 2: [[1,2],[4,9]] (Bán XĐD)</button>' +
        '<button type="button" class="btn btn-secondary btn-sm" data-symp="indef">Không XĐ dấu [[2,3],[3,1]]</button>' +
        '<button type="button" class="btn btn-secondary btn-sm" data-symp="spd3">3×3 XĐD (Cholesky)</button>' +
        '</div>' +

        '<div style="margin-bottom:0.9rem;">' +
        '<div id="sym-grid-a" class="matrix-input-grid" style="grid-template-columns:repeat(' + n + ', 72px);"></div>' +
        '</div>' +

        '<div id="sym-error" role="alert"></div>' +
        '<button type="button" id="btn-run-sym" class="btn btn-primary" style="width:100%;">Phân tích ma trận</button>' +
        '</div>' +

        '<div class="card">' +
        '<h2 style="font-size:1.05rem; margin-bottom:0.7rem;">2. Kết quả phân tích</h2>' +
        '<div class="tool-canvas-box"><canvas id="sym-canvas" role="img" aria-label="Đồ thị đường đồng mức dạng toàn phương hoặc biểu đồ chuẩn ma trận"></canvas></div>' +
        '<div id="sym-output" aria-live="polite"></div>' +
        '</div>' +
        '</div>';

      const gridA = document.getElementById('sym-grid-a');
      gridA.innerHTML = '';
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) {
          const val = matA[i] && matA[i][j] !== undefined ? matA[i][j] : (i === j ? 2 : 0);
          gridA.innerHTML +=
            '<input class="mat-cell-input" style="width:72px;" type="text" inputmode="decimal" data-sym-cell="' + i + ',' + j + '" aria-label="A hàng ' + (i + 1) + ' cột ' + (j + 1) + '" value="' + val + '">';
        }
      }

      document.getElementById('sym-n').addEventListener('change', (e) => {
        n = Number(e.target.value);
        matA = Array.from({ length: n }, (_, i) =>
          Array.from({ length: n }, (_, j) => (matA[i] && matA[i][j] !== undefined ? matA[i][j] : i === j ? 3 : i + j === 1 ? 1 : 0))
        );
        paint();
      });

      appContent.querySelectorAll('[data-symp]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const k = btn.dataset.symp;
          if (k === 'spd2') { n = 2; matA = [[1, 2], [2, 6]]; }
          else if (k === 'ex1') { n = 2; matA = [[1, 2], [4, 10]]; }
          else if (k === 'ex2') { n = 2; matA = [[1, 2], [4, 9]]; }
          else if (k === 'indef') { n = 2; matA = [[2, 3], [3, 1]]; }
          else if (k === 'spd3') { n = 3; matA = [[4, 2, 2], [2, 5, 3], [2, 3, 6]]; }
          paint();
        });
      });

      document.getElementById('btn-symmetrize').addEventListener('click', () => {
        const A = ME.zeros(n, n);
        let ok = true;
        appContent.querySelectorAll('[data-sym-cell]').forEach((inp) => {
          const [r, c] = inp.dataset.symCell.split(',').map(Number);
          const p = parseNumberCell(inp.value);
          if (!p.ok) ok = false;
          else A[r][c] = p.value;
        });
        if (!ok) return;
        matA = Array.from({ length: n }, (_, i) =>
          Array.from({ length: n }, (_, j) => Number((0.5 * (A[i][j] + A[j][i])).toFixed(4)))
        );
        paint();
      });

      function computeSym() {
        const errBox = document.getElementById('sym-error');
        const outBox = document.getElementById('sym-output');
        errBox.innerHTML = '';
        const plot = appContent.querySelector('.tool-canvas-box');
        plot.hidden = false;

        const A = ME.zeros(n, n);
        let bad = false;
        appContent.querySelectorAll('[data-sym-cell]').forEach((inp) => {
          inp.classList.remove('is-invalid');
          const [r, c] = inp.dataset.symCell.split(',').map(Number);
          const p = parseNumberCell(inp.value);
          if (!p.ok) { inp.classList.add('is-invalid'); bad = true; }
          else A[r][c] = p.value;
        });

        if (bad) {
          plot.hidden = true;
          outBox.replaceChildren();
          appContent.querySelector('.mat-cell-input.is-invalid')?.focus();
          errBox.innerHTML = '<div class="callout callout-err" style="margin-bottom:0.75rem;">Có phần tử trống, không phải số hoặc vượt quá ±10⁶.</div>';
          return;
        }

        matA = A;
        const res = ME.analyzeSymmetricAndDefinite(A);
        renderPlot('sym-canvas', drawSymCanvas, res);

        const qfTerms = [];
        for (let i = 0; i < n; i++) {
          const c = res.As[i][i];
          if (Math.abs(c) > 1e-9) qfTerms.push((c >= 0 && qfTerms.length ? '+ ' : c < 0 ? '− ' : '') + MR.fmt(Math.abs(c), 3) + 'x' + (i + 1) + '²');
        }
        for (let i = 0; i < n; i++) {
          for (let j = i + 1; j < n; j++) {
            const c = 2 * res.As[i][j];
            if (Math.abs(c) > 1e-9) qfTerms.push((c >= 0 && qfTerms.length ? '+ ' : c < 0 ? '− ' : '') + MR.fmt(Math.abs(c), 3) + 'x' + (i + 1) + 'x' + (j + 1));
          }
        }
        const qfStr = qfTerms.length ? qfTerms.join(' ') : '0';

        const calloutCls =
          res.classCode === 'PD' ? 'callout-ok' : res.classCode === 'PSD' ? 'callout-info' : 'callout-warn';

        const symWarning = !res.isSymmetric
          ? '<div class="callout callout-warn">' +
            '<div class="callout-title">Ma trận A KHÔNG đối xứng (max|aᵢⱼ − aⱼᵢ| = ' + MR.fmt(res.maxAsym, 3) + ')</div>' +
            'Dạng toàn phương xᵀAx = xᵀA_sx dùng phần đối xứng A_s = (A + Aᵀ)/2. Các tiêu chuẩn GTR/định thức con chính bên dưới được đánh giá trên A_s; Cholesky A = LLᵀ chỉ áp dụng khi A đối xứng.' +
            '</div>'
          : '';

        const cholHTML = res.cholesky
          ? '<div class="result-block"><h3>Phân tích Cholesky A = LLᵀ &amp; A = L₁DL₁ᵀ (Slide 36, Bài 10)</h3>' +
            '<div class="math-scroll"><div class="math-eq">L = ' + MR.matrixHTML(res.cholesky.L) + ' &nbsp;,&nbsp; L₁ = ' + MR.matrixHTML(res.cholesky.L1) + ' &nbsp;,&nbsp; D = ' + MR.matrixHTML(res.cholesky.D) + '</div></div>' +
            '<p style="font-size:0.82rem; color:var(--emerald); margin:0.45rem 0 0;">Sai số kiểm chứng ||A − LLᵀ||_F = ' + res.cholesky.checkErr.toExponential(2) + '.</p>' +
            '</div>'
          : '<div class="result-block"><h3>Phân tích Cholesky A = LLᵀ</h3><p style="margin:0; font-size:0.88rem; color:var(--text-muted);">Không áp dụng Cholesky vì ma trận hiện tại ' +
            (!res.isSymmetric ? 'chưa đối xứng (hãy thử bấm nút “Đối xứng hóa”).' : 'không xác định dương.') +
            '</p></div>';

        outBox.innerHTML =
          '<div class="callout ' + calloutCls + '">' +
          '<div class="callout-title">Kết luận: ' + MR.escapeHTML(res.classification) + '</div>' +
          '<div>Dạng toàn phương: <span class="math-mono">xᵀAx = ' + qfStr + '</span></div>' +
          '</div>' +
          symWarning +
          '<div class="result-block"><h3>Ba tiêu chuẩn tương đương trên ma trận đối xứng ' + (res.isSymmetric ? 'A' : 'A_s') + '</h3>' +
          '<ul class="step-list" style="font-size:0.88rem;">' +
          '<li><strong>Giá trị riêng thực:</strong> <span class="math-mono">' + res.eigenvalues.map((v, i) => 'λ' + (i + 1) + ' = ' + MR.fmt(v, 4)).join(', ') + '</span></li>' +
          '<li><strong>Định thức con chính:</strong> <span class="math-mono">' + res.minors.map((v, i) => 'Δ' + (i + 1) + ' = ' + MR.fmt(v, 4)).join(', ') + '</span></li>' +
          '<li><strong>Trụ khử Gauss (không hoán vị):</strong> <span class="math-mono">' +
          res.gaussPivots.map((v) => MR.fmt(v, 4)).join(', ') +
          (res.noSwapFailed ? ' (dừng do gặp trụ 0)' : '') +
          '</span></li>' +
          '</ul>' +
          '</div>' +
          cholHTML +
          '<div class="result-block"><h3>5 Chuẩn ma trận của A (Slide 61–66, Bài 10)</h3>' +
          '<div class="kv-grid">' +
          '<div class="kv-item"><span>Chuẩn cột ||A||₁</span><strong>' + MR.fmt(res.norms.norm1, 4) + '</strong></div>' +
          '<div class="kv-item"><span>Chuẩn hàng ||A||∞</span><strong>' + MR.fmt(res.norms.normInf, 4) + '</strong></div>' +
          '<div class="kv-item"><span>Chuẩn phổ ||A||₂ = σ_max</span><strong>' + MR.fmt(res.norms.norm2, 4) + '</strong></div>' +
          '<div class="kv-item"><span>Chuẩn Frobenius ||A||_F</span><strong>' + MR.fmt(res.norms.normF, 4) + '</strong></div>' +
          '<div class="kv-item" style="grid-column:1/-1;"><span>Chuẩn (2,1) ||A||₂,₁ = ∑||cⱼ||₂</span><strong>' + MR.fmt(res.norms.norm21, 4) + ' · Kiểm chứng ||A||₂ ≤ ||A||_F: ' + (res.norms.norm2 <= res.norms.normF + 1e-8 ? 'Đúng ✓' : '—') + '</strong></div>' +
          '</div>' +
          '</div>';
      }

      document.getElementById('btn-run-sym').addEventListener('click', computeSym);
      computeSym();
    }

    function drawSymCanvas(canvas, res) {
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      const palette = document.documentElement.dataset.theme === 'dark' ? darkPlot : lightPlot;
      const rect = canvas.getBoundingClientRect();
      if (rect.width < 10) return;
      const dpr = window.devicePixelRatio || 1;
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const w = rect.width;
      const h = rect.height;

      ctx.fillStyle = palette.paper;
      ctx.fillRect(0, 0, w, h);

      if (res.n === 2 && res.classCode === 'PD') {
        // Draw exact ellipse x^T A_s x = 1 via spectral decomposition Q Lambda Q^T
        const l1 = res.eigenvalues[0];
        const l2 = res.eigenvalues[1];
        const r1 = 1 / Math.sqrt(l1);
        const r2 = 1 / Math.sqrt(l2);
        const maxR = Math.max(r1, r2, 1) * 1.4;
        const cx = w / 2;
        const cy = h / 2;
        const scale = Math.min(w, h) / (2 * maxR);
        const toX = (x) => cx + x * scale;
        const toY = (y) => cy - y * scale;

        ctx.strokeStyle = palette.rule;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(0, cy); ctx.lineTo(w, cy);
        ctx.moveTo(cx, 0); ctx.lineTo(cx, h);
        ctx.stroke();

        const q1 = res.eigenvectors[0];
        const q2 = res.eigenvectors[1];

        ctx.fillStyle = 'rgba(4, 120, 87, 0.1)';
        ctx.strokeStyle = palette.green;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        for (let i = 0; i <= 120; i++) {
          const t = (i / 120) * Math.PI * 2;
          const vx = r1 * Math.cos(t) * q1[0] + r2 * Math.sin(t) * q2[0];
          const vy = r1 * Math.cos(t) * q1[1] + r2 * Math.sin(t) * q2[1];
          if (i === 0) ctx.moveTo(toX(vx), toY(vy));
          else ctx.lineTo(toX(vx), toY(vy));
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        drawVec2D(ctx, cx, cy, toX(q1[0] * r1), toY(q1[1] * r1), palette.blue, 'q₁');
        drawVec2D(ctx, cx, cy, toX(q2[0] * r2), toY(q2[1] * r2), palette.red, 'q₂');

        ctx.fillStyle = palette.muted;
        ctx.font = '600 11px "Segoe UI", sans-serif';
        ctx.fillText('Elip xᵀAx = 1 và các vectơ riêng q₁, q₂', 12, 18, w - 24);
      } else {
        // Bar chart comparing the 5 matrix norms
        const items = [
          { label: '||A||₁', val: res.norms.norm1, color: palette.blue },
          { label: '||A||∞', val: res.norms.normInf, color: palette.cyan },
          { label: '||A||₂', val: res.norms.norm2, color: palette.green },
          { label: '||A||_F', val: res.norms.normF, color: palette.purple },
          { label: '||A||₂,₁', val: res.norms.norm21, color: palette.amber }
        ];
        const padL = 34;
        const padR = 20;
        const padT = 36;
        const padB = 34;
        const plotW = w - padL - padR;
        const plotH = h - padT - padB;
        const maxV = Math.max(1, ...items.map((x) => x.val)) * 1.18;
        const slot = plotW / items.length;
        const bw = Math.min(48, slot * 0.55);

        ctx.strokeStyle = palette.axis;
        ctx.beginPath();
        ctx.moveTo(padL, h - padB);
        ctx.lineTo(w - padR, h - padB);
        ctx.stroke();

        items.forEach((it, idx) => {
          const bh = (it.val / maxV) * plotH;
          const x = padL + idx * slot + (slot - bw) / 2;
          const y = h - padB - bh;
          ctx.fillStyle = it.color;
          ctx.fillRect(x, y, bw, bh);
          ctx.fillStyle = palette.ink;
          ctx.font = '700 11px "Segoe UI", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(MR.fmt(it.val, 2), x + bw / 2, Math.max(padT + 8, y - 6), slot - 3);
          ctx.fillStyle = palette.muted;
          ctx.fillText(it.label, x + bw / 2, h - 12);
        });

        ctx.textAlign = 'left';
        ctx.fillStyle = palette.muted;
        ctx.font = '600 11px "Segoe UI", sans-serif';
        ctx.fillText('So sánh 5 chuẩn của ma trận A', 12, 20, w - 24);
      }
    }

    paint();
  }

  function drawVec2D(ctx, x0, y0, x1, y1, color, label) {
    const dx = x1 - x0;
    const dy = y1 - y0;
    const len = Math.hypot(dx, dy);
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 2.6;
    if (len < 3) {
      ctx.beginPath();
      ctx.arc(x0, y0, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }
    const ang = Math.atan2(dy, dx);
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1 - Math.cos(ang) * 7, y1 - Math.sin(ang) * 7);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x1 - 9 * Math.cos(ang - Math.PI / 6), y1 - 9 * Math.sin(ang - Math.PI / 6));
    ctx.lineTo(x1 - 9 * Math.cos(ang + Math.PI / 6), y1 - 9 * Math.sin(ang + Math.PI / 6));
    ctx.closePath();
    ctx.fill();

    if (label) {
      ctx.font = '700 12px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, x1 + Math.cos(ang) * 14, y1 + Math.sin(ang) * 14);
    }
    ctx.restore();
  }


  function destroy() {
    activePlot = null;
    plotResize.disconnect();
    activeLesson3D?.destroy();
    activeLesson3D = null;
  }
  function mount(tool,preset,tabs) {
    ME=window.MathEngine;
    toolTabsHTML=tabs;
    const draw={projection:renderProjectionTool,svd:renderSvdTool,symmetric:renderSymmetricTool};
    draw[tool](preset);
    return {destroy};
  }
  window.MathAlgebraTools={mount};
})();
