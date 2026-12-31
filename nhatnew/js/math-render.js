/* ==========================================================================
   MathHelp — Mathematical HTML/CSS Renderer (Zero raw LaTeX exposed)
   ========================================================================== */
(function (global) {
  'use strict';

  function escapeHTML(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function fmt(val, maxDecimals) {
    if (typeof val === 'string') return val;
    if (!Number.isFinite(val)) return '—';
    const d = maxDecimals === undefined ? 3 : maxDecimals;
    const cleaned = Math.abs(val) < 1e-9 ? 0 : val;
    const rounded = Number(cleaned.toFixed(d));
    const finalVal = Object.is(rounded, -0) ? 0 : rounded;
    return finalVal < 0 ? '−' + String(Math.abs(finalVal)) : String(finalVal);
  }

  function fracHTML(num, den) {
    return (
      '<span class="math-frac">' +
      '<span class="num">' + num + '</span>' +
      '<span class="den">' + den + '</span>' +
      '</span>'
    );
  }

  /**
   * Render a 2D array as a crisp bracketed matrix or determinant.
   * @param {Array<Array<number|string>>} rows
   * @param {Object} [opts] { isDet, augAfterCol, pivotCells, decimals, scalarPrefix }
   */
  function matrixHTML(rows, opts) {
    const o = opts || {};
    const dec = o.decimals === undefined ? 3 : o.decimals;
    const pivots = o.pivotCells ? new Set(o.pivotCells) : null;
    const wrapClass = 'math-matrix-wrap' + (o.isDet ? ' is-det' : '');

    let body = '';
    for (let r = 0; r < rows.length; r++) {
      body += '<tr>';
      for (let c = 0; c < rows[r].length; c++) {
        const classes = [];
        if (o.augAfterCol !== undefined && c === o.augAfterCol) {
          classes.push('aug-sep');
        }
        if (pivots && pivots.has(r + ',' + c)) {
          classes.push('pivot-cell');
        }
        const clsAttr = classes.length ? ' class="' + classes.join(' ') + '"' : '';
        const cell = rows[r][c];
        const txt = typeof cell === 'number' ? fmt(cell, dec) : String(cell);
        body += '<td' + clsAttr + '>' + txt + '</td>';
      }
      body += '</tr>';
    }

    const prefix = o.scalarPrefix ? '<span class="math-op">' + o.scalarPrefix + '</span>' : '';
    return (
      prefix +
      '<span class="' + wrapClass + '">' +
      '<table class="math-matrix" aria-label="Ma trận">' +
      body +
      '</table>' +
      '</span>'
    );
  }

  function vecHTML(arr, opts) {
    const rows = arr.map((v) => [v]);
    return matrixHTML(rows, opts);
  }

  function eqBlockHTML(innerHTML) {
    return '<div class="math-block"><div class="math-eq">' + innerHTML + '</div></div>';
  }

  function systemHTML(lines) {
    return (
      '<div class="math-sys">' +
      lines.map((l) => '<div>' + l + '</div>').join('') +
      '</div>'
    );
  }

  function partialHTML(top, bottom) {
    return fracHTML('∂' + (top || ''), '∂' + bottom);
  }

  function mixedPartialHTML(fn, x, y) {
    return fracHTML('∂²' + fn, '∂' + x + '∂' + y);
  }

  function gradHTML(fn) {
    return '<span class="math-op">∇' + (fn || '<i>f</i>') + '</span>';
  }

  function limHTML(sub) {
    return '<span class="math-lim"><span>lim</span><span class="sub">' + sub + '</span></span>';
  }

  function integralBlock(sym, low, high) {
    const hasLow = low !== undefined && low !== null && low !== '';
    const hasHigh = high !== undefined && high !== null && high !== '';
    return (
      '<span class="math-int">' +
      '<span class="math-int-sym">' + sym + '</span>' +
      (hasLow || hasHigh
        ? '<span class="math-int-lims"><span>' + (hasHigh ? high : '&nbsp;') + '</span><span>' + (hasLow ? low : '&nbsp;') + '</span></span>'
        : '') +
      '</span>'
    );
  }

  function intHTML(low, high) {
    return integralBlock('∫', low, high);
  }

  function doubleIntHTML(domain) {
    return integralBlock('∬', domain || '<i>D</i>', '');
  }

  function tripleIntHTML(domain) {
    return integralBlock('∭', domain || '<i>R</i>', '');
  }

  function lineIntHTML(curve, closed) {
    return integralBlock(closed ? '∮' : '∫', curve || '<i>C</i>', '');
  }

  function surfIntHTML(surface, closed) {
    return integralBlock(closed ? '∯' : '∬', surface || '<i>S</i>', '');
  }

  function normHTML(inner) {
    return '<span class="math-norm">' + inner + '</span>';
  }

  global.MathRender = {
    escapeHTML,
    fmt,
    fracHTML,
    matrixHTML,
    vecHTML,
    eqBlockHTML,
    systemHTML,
    partialHTML,
    mixedPartialHTML,
    gradHTML,
    limHTML,
    intHTML,
    doubleIntHTML,
    tripleIntHTML,
    lineIntHTML,
    surfIntHTML,
    normHTML
  };
})(window);
