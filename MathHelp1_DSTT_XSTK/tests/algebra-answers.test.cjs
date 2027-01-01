'use strict';
// Tính lại đáp án Đại số bằng phép khử Gauss viết riêng, không dùng mã của trang.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ctx = vm.createContext({});
ctx.window = ctx;
for (const name of ['math-render', 'data-quizzes']) vm.runInContext(fs.readFileSync(path.join(__dirname, '../js', name + '.js'), 'utf8'), ctx);
const bank = new Map(ctx.MATHHELP_QUIZZES.map(q => [q.id, q]));

const T = A => A[0].map((_, j) => A.map(row => row[j]));
const mul = (A, B) => A.map(row => T(B).map(col => row.reduce((s, x, i) => s + x * col[i], 0)));
const dot = (u, v) => u.reduce((s, x, i) => s + x * v[i], 0);
function reduce(input) {
  const A = input.map(row => row.slice()), pivots = [];
  let det = 1;
  for (let c = 0, r = 0; c < A[0].length && r < A.length; c++) {
    const p = A.slice(r).reduce((best, row, i) => Math.abs(row[c]) > Math.abs(A[best][c]) ? r + i : best, r);
    if (Math.abs(A[p][c]) < 1e-9) { det = 0; continue; }
    if (p !== r) { [A[p], A[r]] = [A[r], A[p]]; det = -det; }
    det *= A[r][c];
    A[r] = A[r].map(x => x / A[r][c]);
    A.forEach((row, i) => { if (i !== r) { const k = row[c]; A[i] = row.map((x, j) => x - k * A[r][j]); } });
    pivots.push(c); r++;
  }
  return { A, pivots, det: pivots.length < input.length ? 0 : det };
}
const rank = A => reduce(A).pivots.length;
const det = A => reduce(A).det;
const solve = (A, b) => { const r = reduce(A.map((row, i) => [...row, b[i]])); return r.A.slice(0, A[0].length).map(row => row.at(-1)); };
const norm = v => Math.sqrt(dot(v, v));

const numeric = {
  'q1-2': () => dot([2, -1, 3], [1, 4, 2]),
  'q1-3': () => 4 * dot([2, 3], [5, 8]),
  'q2-2': () => solve([[1, 1], [2, -1]], [5, 4])[0],
  'q2-3': () => solve([[2, 1], [1, 2]], [7, 5])[1],
  'q3-2': () => det([[3, 2], [-1, 4]]),
  'q3-3': () => Math.abs(det([[1, 4], [3, 2]])),
  'q4-2': () => { const x = -2 * 3; assert.ok(mul([[1, 2], [2, 4]], [[x], [3]]).every(r => r[0] === 0)); return x; },
  'q4-3': () => { const A = Array.from({ length: 6 }, (_, i) => [1, i, i * i, 1 + i]); assert.equal(rank(A), 3); return T(A)[0].length - rank(T(A)); },
  'q5-2': () => 7 - rank(Array.from({ length: 4 }, (_, i) => Array.from({ length: 7 }, (_, j) => (j + 1) ** i))),
  'q5-3': () => { const t = 15; assert.equal(rank([[1, 2, 5], [3, 6, t]]), 1); assert.equal(rank([[1, 2, 5], [3, 6, t + 1]]), 2); return t; },
  'q6-2': () => rank([0, 1, 2, 3, 4, 5].map(x => [1, x, x ** 2, x ** 3])),
  'q6-3': () => solve([[1, 1], [1, -1]], [7, 1])[1],
  'q7-2': () => { const A = [[2, 7, 1], [0, -3, 4], [0, 0, 5]]; [2, -3, 5].forEach(k => assert.ok(Math.abs(det(A.map((r, i) => r.map((x, j) => x - (i === j) * k)))) < 1e-9)); return 2 - 3 + 5; },
  'q7-3': () => { const A = [[2, 0], [1, -1]]; let v = [[3], [1]]; assert.deepEqual(mul(A, v), [[6], [2]]); for (let i = 0; i < 4; i++) v = mul(A, v); return v[0][0]; },
  'q8-2': () => 3 / norm([3, 4]),
  'q8-3': () => { const u = [1, 1], v = [3, 1], k = dot(u, v) / dot(u, u), w = v.map((x, i) => x - k * u[i]); assert.equal(dot(w, u), 0); return w[1]; },
  'q12-2': () => mul([[1, 2], [3, 4]], [[2], [-1]])[0][0],
  'q12-3': () => solve([[1, 1], [1, -1]], mul([[1, 1], [0, 1]], [[4], [2]]).flat())[0],
  'q9-2': () => { const A = [[1, 0], [1, 1], [1, 2]], b = [6, 0, 0], x = solve(mul(T(A), A), mul(T(A), b.map(y => [y])).flat()), e = b.map((y, i) => y - dot(A[i], x)); return dot(e, e); },
  'q10-2': () => det([[2, 1], [1, 3]]),
  'q10-3': () => 7 + norm([3, -4, 0]) + 4,
  'q10-4': () => Math.max(...[[1, -2], [3, 4]].map(r => r.reduce((s, x) => s + Math.abs(x), 0))),
  'q11-2': () => { const N = [[0, 1, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]; return 4 - rank(N); },
  'q11-3': () => Math.sqrt(900) + Math.sqrt(225),
  'q13-3': () => { const A = [[1, 2], [4, 8]], k = A.flat().reduce((s, x) => s + x * x, 0), P = T(A).map(r => r.map(x => x / k)); mul(mul(A, P), A).flat().forEach((x, i) => assert.ok(Math.abs(x - A.flat()[i]) < 1e-9)); return k; }
};

test('Mọi câu nhập số Đại số khớp với phép tính độc lập', () => {
  const ids = [...bank.values()].filter(q => q.type === 'numeric' && !q.supplemental).map(q => q.id).sort();
  assert.deepEqual(Object.keys(numeric).sort(), ids);
  for (const id of ids) assert.ok(Math.abs(numeric[id]() - bank.get(id).answer) < 1e-9, id + ' = ' + numeric[id]());
});

const samples = [[[2, 1], [1, 2]], [[1, 2], [2, 4]], [[0, 1], [3, 0]], [[1, 5], [0, 2]], [[0, 0], [1, 1]], [[1, -1], [4, 3]]];
const always = check => samples.every(check);
const sets = [[[1, 0], [0, 1]], [[1, 0], [0, 1], [1, 1]], [[1, 2]], [[1, 2], [2, 4]]];
const linear = f => [[[1, 2], [3, -4]], [[-1, 0], [2, 5]]].every(([u, v]) =>
  f(u[0] + v[0], u[1] + v[1]) === f(...u) + f(...v) && f(-3 * u[0], -3 * u[1]) === -3 * f(...u));
const eigen = { A: [[2, 1], [1, 2]], v: [[1], [1]], k: 3 };
const Av = mul(eigen.A, eigen.v).flat();
// Mỗi phương án được đổi thành một mệnh đề kiểm tra được bằng số, theo đúng thứ tự trong ngân hàng câu hỏi.
const claims = {
  'q1-1': (() => { const P = mul([[1, 2, 3], [4, 5, 6]], [[1, 0, 1, 2], [0, 1, 1, 0], [2, 1, 0, 1]]), size = P.length + ' × ' + P[0].length; return [size === '2 × 4', size === '3 × 3', size === '4 × 2', false]; })(),
  'q2-1': [A => rank(A) === 2, A => A[0][1] === A[1][0], A => A.some(r => r.every(x => !x)), A => A.flat().every(Boolean)].map(f => always(A => f(A) === (Math.abs(det(A)) > 1e-9))),
  'q3-1': [-1, 1, 2, 0].map(k => always(A => Math.abs(det([A[1], A[0]]) - k * det(A)) < 1e-9)),
  'q4-1': [3, 5, 8, 15].map(n => T([[1, 2, 3, 4, 5], [0, 1, 0, 1, 0], [2, 2, 2, 2, 2]])[0].length === n),
  'q5-1': [A => reduce(A).pivots.length, A => A[0][0] + A[1][1], A => A.length, A => A[0].length - reduce(A).pivots.length].map(f => always(A => f(A) === rank(T(A)))),
  'q6-1': [s => rank(s) === s.length && rank(s) === 2, s => rank(s) === 2, s => rank(s) === s.length, s => s.every(v => v.some(Boolean))].map(f => sets.every(s => f(s) === (s.length === 2 && Math.abs(det(s)) > 1e-9))),
  'q7-1': [Av.every((x, i) => x === eigen.k * eigen.v[i][0]), false, Av.every((x, i) => x === eigen.v[i][0]), mul(T(eigen.A), eigen.v).flat().every(x => x === 0)],
  'q8-1': [(u, v) => dot(u, v) === 0, (u, v) => dot(u, v) === 1, (u, v) => String(u) === String(v), (u, v) => norm(u) === norm(v)].map(f =>
    [[[1, 0], [0, 2]], [[1, 1], [1, 1]], [[1, 2], [2, -1]], [[1, 0], [1, 3]]].every(([u, v]) => f(u, v) === (Math.abs(norm(u) ** 2 + norm(v) ** 2 - norm(u.map((x, i) => x + v[i])) ** 2) < 1e-9))),
  'q12-1': [(x, y) => 2 * x - y, (x, y) => x * y, x => x + 1, x => Math.abs(x)].map(linear)
};
test('Câu khái niệm của bài 1–8 và 12 có đúng một phương án đúng khi thử bằng số', () => {
  for (const [id, values] of Object.entries(claims)) {
    const q = bank.get(id);
    assert.equal(q.level, 'Nhận biết', id);
    assert.deepEqual(values, Array.from(q.options, o => o.correct), id);
    assert.equal(values.filter(Boolean).length, 1, id);
  }
});
