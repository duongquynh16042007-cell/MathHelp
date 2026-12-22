// Bộ kiểm chứng phép toán ma trận xác định, dùng chung cho máy chủ và trình duyệt.
// Tính bằng phân số chính xác (BigInt), không dùng mô hình AI.

const MAX_TEXT = 2000;
const MAX_SIZE = 6;
const MAX_CLAIMS = 10;
const LIMIT = 10n ** 200n;

class CalcError extends Error {}
class ParseStop extends Error {}

const absBig = (x) => (x < 0n ? -x : x);
function gcd(a, b) {
  a = absBig(a); b = absBig(b);
  while (b) { const t = a % b; a = b; b = t; }
  return a;
}
function frac(n, d = 1n) {
  if (d === 0n) throw new CalcError('Không chia được cho 0.');
  if (d < 0n) { n = -n; d = -d; }
  const g = gcd(n, d) || 1n;
  n /= g; d /= g;
  if (absBig(n) > LIMIT || d > LIMIT) throw new CalcError('Số quá lớn để kiểm chứng.');
  return { n, d };
}
const ZERO = frac(0n);
const ONE = frac(1n);
const add = (a, b) => frac(a.n * b.d + b.n * a.d, a.d * b.d);
const neg = (a) => ({ n: -a.n, d: a.d });
const mul = (a, b) => frac(a.n * b.n, a.d * b.d);
const div = (a, b) => frac(a.n * b.d, a.d * b.n);
const eq = (a, b) => a.n === b.n && a.d === b.d;
const toNum = (a) => Number(a.n) / Number(a.d);

const scalar = (f) => ({ scalar: true, rows: [[f]] });
const matrix = (rows) => ({ scalar: false, rows });
const nRows = (m) => m.rows.length;
const nCols = (m) => m.rows[0].length;
const size = (m) => nRows(m) + '×' + nCols(m);

function needMatrix(m, what) {
  if (m.scalar) throw new CalcError(what + ' cần một ma trận.');
}
function needSquare(m, what) {
  needMatrix(m, what);
  if (nRows(m) !== nCols(m)) throw new CalcError(what + ' cần ma trận vuông, ma trận này cỡ ' + size(m) + '.');
}
function map(m, fn) { return { scalar: m.scalar, rows: m.rows.map((r) => r.map(fn)) }; }

function plus(a, b) {
  if (a.scalar !== b.scalar || nRows(a) !== nRows(b) || nCols(a) !== nCols(b)) {
    throw new CalcError('Không cộng/trừ được hai đại lượng khác cỡ (' + size(a) + ' và ' + size(b) + ').');
  }
  return { scalar: a.scalar, rows: a.rows.map((r, i) => r.map((x, j) => add(x, b.rows[i][j]))) };
}
function times(a, b) {
  if (a.scalar) return map(b, (x) => mul(a.rows[0][0], x));
  if (b.scalar) return map(a, (x) => mul(b.rows[0][0], x));
  if (nCols(a) === 1 && nCols(b) === 1 && nRows(a) === nRows(b) && nRows(a) > 1) {
    return scalar(a.rows.reduce((s, r, i) => add(s, mul(r[0], b.rows[i][0])), ZERO)); // tích vô hướng u·v
  }
  if (nCols(a) !== nRows(b)) {
    throw new CalcError('Không nhân được cỡ ' + size(a) + ' với cỡ ' + size(b) + ': số cột bên trái phải bằng số hàng bên phải.');
  }
  return matrix(a.rows.map((r) => b.rows[0].map((_, j) => r.reduce((s, x, k) => add(s, mul(x, b.rows[k][j])), ZERO))));
}
function transpose(m) {
  needMatrix(m, 'Chuyển vị');
  return matrix(m.rows[0].map((_, j) => m.rows.map((r) => r[j])));
}
function eliminate(rows, cols) {
  const A = rows.map((r) => r.slice());
  let rank = 0;
  let det = ONE;
  for (let c = 0; c < cols && rank < A.length; c++) {
    const p = A.findIndex((r, i) => i >= rank && r[c].n !== 0n);
    if (p < 0) { det = ZERO; continue; }
    if (p !== rank) { [A[p], A[rank]] = [A[rank], A[p]]; det = neg(det); }
    const pv = A[rank][c];
    det = mul(det, pv);
    A[rank] = A[rank].map((x) => div(x, pv));
    for (let i = 0; i < A.length; i++) {
      if (i === rank || A[i][c].n === 0n) continue;
      const f = A[i][c];
      A[i] = A[i].map((x, j) => add(x, neg(mul(f, A[rank][j]))));
    }
    rank++;
  }
  return { A, rank, det: rank < A.length ? ZERO : det };
}
function determinant(m) { needSquare(m, 'Định thức'); return scalar(eliminate(m.rows, nCols(m)).det); }
function rankOf(m) { needMatrix(m, 'Hạng'); return scalar(frac(BigInt(eliminate(m.rows, nCols(m)).rank))); }
function trace(m) { needSquare(m, 'Vết'); return scalar(m.rows.reduce((s, r, i) => add(s, r[i]), ZERO)); }
function inverse(m) {
  if (m.scalar) return scalar(div(ONE, m.rows[0][0]));
  needSquare(m, 'Nghịch đảo');
  const n = nRows(m);
  const { A, rank } = eliminate(m.rows.map((r, i) => r.concat(r.map((_, j) => (i === j ? ONE : ZERO)))), n);
  if (rank < n) throw new CalcError('Ma trận suy biến (det = 0) nên không có nghịch đảo.');
  return matrix(A.map((r) => r.slice(n)));
}
function power(m, k) {
  if (!m.scalar) needSquare(m, 'Lũy thừa');
  let out = m;
  for (let i = 1; i < k; i++) out = times(out, m);
  return out;
}

const FUNCS = {
  det: determinant, rank: rankOf, 'hạng': rankOf, hang: rankOf,
  tr: trace, trace, 'vết': trace, inv: inverse
};

function tokenize(text) {
  const src = text.normalize('NFC')
    .replace(/[−–—]/g, '-').replace(/[×·⋅∗]/g, '*')
    .replace(/⁻¹/g, '^-1').replace(/ᵀ/g, '^T').replace(/²/g, '^2').replace(/³/g, '^3');
  const out = [];
  let depth = 0;
  const re = /\s+|(\d+(?:\.\d+)?)|(\p{L}+)|([[\](),=+*/^-])|([\s\S])/gu;
  let m;
  while ((m = re.exec(src))) {
    if (m[1]) {
      // Ngoài ngoặc, "0,5" viết liền là số thập phân kiểu Việt Nam; trong ngoặc dấu phẩy ngăn các phần tử.
      const rest = depth === 0 && !m[1].includes('.') && /^,(\d+)(?![\d,.]*\d)/.exec(src.slice(re.lastIndex));
      if (rest) re.lastIndex += rest[0].length;
      out.push({ k: 'num', v: rest ? m[1] + '.' + rest[1] : m[1] });
    }
    else if (m[2]) out.push({ k: 'id', v: m[2] });
    else if (m[3]) {
      if (/[[(]/.test(m[3])) depth++; else if (/[\])]/.test(m[3])) depth = Math.max(0, depth - 1);
      out.push({ k: m[3], v: m[3] });
    }
    else if (m[4]) out.push({ k: 'junk', v: m[4] });
    else if (/\n/.test(m[0])) out.push({ k: 'junk', v: ' ' });
  }
  return out;
}

function makeParser(tokens, vars) {
  let i = 0;
  let ops = 0;
  let decimal = false;
  let depth = 0;
  const peek = () => (tokens[i] ? tokens[i].k : 'end');
  const take = (k) => {
    if (peek() !== k) throw new ParseStop();
    return tokens[i++];
  };
  function number(tok) {
    const [a, b = ''] = tok.v.split('.');
    if (a.length + b.length > 12) throw new ParseStop();
    if (b) decimal = true;
    return frac(BigInt(a + b), 10n ** BigInt(b.length));
  }
  function list(close) {
    const items = [expr()];
    while (peek() === ',') { i++; items.push(expr()); }
    take(close);
    return items;
  }
  function bracket() {
    const items = list(']');
    if (items.length > MAX_SIZE) throw new ParseStop();
    if (items.every((x) => x.scalar)) return { ...matrix(items.map((x) => [x.rows[0][0]])), row: true };
    if (items.some((x) => !x.row) || items.some((x) => nRows(x) !== nRows(items[0]))) throw new ParseStop();
    return matrix(items.map((x) => x.rows.map((r) => r[0])));
  }
  // Quy ước của học liệu: (1, 2) và (1, 2)ᵀ đều là véc tơ cột.
  function skipColumnMark() {
    if (peek() === '^' && tokens[i + 1] && tokens[i + 1].k === 'id' && tokens[i + 1].v.toUpperCase() === 'T') i += 2;
  }
  function primary() {
    const t = tokens[i];
    if (!t) throw new ParseStop();
    if (t.k === 'num') { i++; return scalar(number(t)); }
    if (t.k === '[') {
      i++;
      const b = bracket();
      if (b.row) skipColumnMark();
      return b;
    }
    if (t.k === '(') {
      i++;
      const items = list(')');
      if (items.length === 1) return items[0];
      if (items.length > MAX_SIZE || !items.every((x) => x.scalar)) throw new ParseStop();
      skipColumnMark();
      return matrix(items.map((x) => [x.rows[0][0]]));
    }
    if (t.k === 'id') {
      const fn = FUNCS[t.v.toLowerCase()];
      if (fn && Object.hasOwn(FUNCS, t.v.toLowerCase())) { i++; ops++; return fn(postfix(primary())); }
      if (vars.has(t.v)) { i++; ops++; return vars.get(t.v); }
      const letters = [...t.v];
      if (letters.length > 1 && letters.length <= 4 && letters.every((c) => vars.has(c))) {
        i++; ops++;
        return letters.map((c) => vars.get(c)).reduce(times);
      }
    }
    throw new ParseStop();
  }
  function postfix(v) {
    while (peek() === '^') {
      const save = i;
      i++;
      const wrapped = peek() === '(';
      if (wrapped) i++;
      const minus = peek() === '-';
      if (minus) i++;
      const t = tokens[i];
      if (t && t.k === 'id' && t.v.toUpperCase() === 'T' && !minus) { i++; v = transpose(v); }
      else if (t && t.k === 'num' && /^\d{1,2}$/.test(t.v) && Number(t.v) >= 1 && Number(t.v) <= 10) {
        i++;
        v = power(minus ? inverse(v) : v, Number(t.v));
      } else { i = save; throw new ParseStop(); }
      if (wrapped) take(')');
      ops++;
    }
    return v;
  }
  function factor() {
    if (++depth > 60) throw new ParseStop(); // chặn ngoặc lồng quá sâu
    try {
      if (peek() === '-') { i++; return map(factor(), neg); }
      return postfix(primary());
    } finally { depth--; }
  }
  function term() {
    let v = factor();
    for (;;) {
      const k = peek();
      if (k === '*') { i++; ops++; v = times(v, factor()); }
      else if (k === '/') {
        i++;
        const r = factor();
        if (!r.scalar) throw new ParseStop();
        if (!v.scalar) ops++;
        v = times(v, scalar(div(ONE, r.rows[0][0])));
      } else if (k === '[' || k === '(' || (k === 'id' && isOperand(tokens[i].v))) { ops++; v = times(v, factor()); }
      else return v;
    }
  }
  function isOperand(name) {
    return Object.hasOwn(FUNCS, name.toLowerCase()) || vars.has(name) ||
      (name.length > 1 && name.length <= 4 && [...name].every((c) => vars.has(c)));
  }
  function expr() {
    let v = term();
    while (peek() === '+' || peek() === '-') {
      const minus = tokens[i++].k === '-';
      ops++;
      const r = term();
      v = plus(v, minus ? map(r, neg) : r);
    }
    return v;
  }
  return {
    get pos() { return i; },
    set pos(p) { i = p; },
    peek,
    side() {
      const from = i; ops = 0; decimal = false;
      const value = expr();
      return { value, ops, decimal, text: show(tokens.slice(from, i)) };
    }
  };
}

function show(tokens) {
  return tokens.map((t) => t.v).join('')
    .replace(/,/g, ', ').replace(/\*/g, '·').replace(/\^-1/g, '⁻¹').replace(/\^T/gi, 'ᵀ').replace(/-/g, '−');
}
function showFrac(f) {
  const s = f.d === 1n ? String(f.n) : f.n + '/' + f.d;
  return s.replace('-', '−');
}
function formatValue(v) {
  if (v.scalar || (nRows(v) === 1 && nCols(v) === 1)) return showFrac(v.rows[0][0]);
  if (nCols(v) === 1) return '(' + v.rows.map((r) => showFrac(r[0])).join(', ') + ')ᵀ';
  return '[' + v.rows.map((r) => '[' + r.map(showFrac).join(', ') + ']').join(', ') + ']';
}
// Một dãy số [a, b] vừa có thể là véc tơ cột vừa có thể là hàng nên chấp nhận cả hai hướng.
function sameValue(a, b, test) {
  const cmp = (x, y) => nRows(x) === nRows(y) && nCols(x) === nCols(y) &&
    x.rows.every((r, i) => r.every((e, j) => test(e, y.rows[i][j])));
  return cmp(a, b) || (b.row === true && cmp(a, transpose(b))) || (a.row === true && cmp(transpose(a), b));
}

/**
 * Tìm và kiểm tra các đẳng thức ma trận trong đoạn văn.
 * Trả về { claims: [{ expression, claimed, computed, status, message }] },
 * status là 'ok' | 'approx' | 'wrong' | 'error'. Mảng rỗng nghĩa là chưa kiểm chứng được gì.
 */
export function verifyMatrixWork(text) {
  const tokens = tokenize(String(text || '').slice(0, MAX_TEXT));
  const vars = new Map();
  const claims = [];
  const p = makeParser(tokens, vars);
  let at = 0;
  while (at < tokens.length && claims.length < MAX_CLAIMS) {
    p.pos = at;
    const t = tokens[at];
    // Khai báo: A = [[...]]
    if (t.k === 'id' && [...t.v].length === 1 && tokens[at + 1] && tokens[at + 1].k === '=' && (!vars.has(t.v) || tokens[at + 2]?.k === '[')) {
      p.pos = at + 2;
      try {
        const s = p.side();
        if (!s.value.scalar && s.ops === 0) { vars.set(t.v, s.value); at = p.pos; continue; }
      } catch (e) { /* không phải khai báo */ }
      at++;
      continue;
    }
    try {
      let left = p.side();
      let next = p.pos;
      while (p.peek() === '=') {
        p.pos = p.pos + 1;
        const right = p.side();
        next = p.pos;
        if (left.ops || right.ops) {
          const computed = left.ops ? left.value : right.value;
          const ok = sameValue(left.value, right.value, eq);
          const near = !ok && (left.decimal || right.decimal) &&
            sameValue(left.value, right.value, (a, b) => Math.abs(toNum(a) - toNum(b)) <= 0.005);
          claims.push({
            expression: left.text, claimed: right.text, computed: formatValue(computed),
            status: ok ? 'ok' : near ? 'approx' : 'wrong', message: ''
          });
        }
        left = right;
      }
      at = Math.max(next, at + 1);
    } catch (e) {
      if (e instanceof CalcError) {
        let to = at, open = 0;
        for (; to < tokens.length; to++) {
          const k = tokens[to].k;
          if (k === '=' || k === 'junk' || (k === ',' && open === 0)) break;
          if (k === '[' || k === '(') open++; else if (k === ']' || k === ')') open--;
        }
        claims.push({ expression: show(tokens.slice(at, to)), claimed: '', computed: '', status: 'error', message: e.message });
        at = Math.max(to + 1, at + 1);
        while (at < tokens.length && tokens[to]?.k === '=' && !/^(junk|,)$/.test(tokens[at - 1].k)) at++;
      } else if (e instanceof ParseStop) at++;
      else throw e;
    }
  }
  return { claims };
}
