'use strict';
// Đồ thị chỉnh được trong Tiện ích: đủ bài, không vỡ ở mọi giá trị tham số, và con số hiện ra phải đúng.
const test = require('node:test');
const assert = require('node:assert/strict');
const kit = require('../../public/js/lesson-kit.js');
const lab = require('../../public/js/graph-lab.js');
const { runLessonFiles } = require('../../server/data/lessons');

const ids = Array.from(runLessonFiles().MATHHELP_LESSONS).filter((l) => l.figure).map((l) => l.id);
const facts = (id, change = {}) => Object.values(Object.fromEntries(lab.figure(id, { ...lab.defaults(id), ...change }).facts));

test('mọi bài có hình đều có đồ thị chỉnh được, ít nhất hai tham số', () => {
  assert.deepEqual(Object.keys(lab.LABS).map(Number).sort((a, b) => a - b), ids.slice().sort((a, b) => a - b));
  for (const id of ids) assert.ok(lab.LABS[id].params.length >= 2, 'bài ' + id);
});

test('ở giá trị đầu, hai đầu mút và các tổ hợp trộn: hình và kết quả không có số hỏng', () => {
  let seed = 7;
  const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (const id of ids) {
    const { params } = lab.LABS[id];
    const options = params.map((p) => (typeof p[2] === 'object' ? Object.keys(p[2]) : [p[2], p[3], p[5], ...(p[2] < 0 && p[3] > 0 ? [0] : [])]));
    const sets = [lab.defaults(id)];
    params.forEach((p, i) => options[i].forEach((v) => sets.push({ ...lab.defaults(id), [p[0]]: v })));
    for (let i = 0; i < 40; i++) sets.push(Object.fromEntries(params.map((p, k) => [p[0], options[k][Math.floor(random() * options[k].length)]])));
    for (const values of sets) {
      const fig = lab.figure(id, values);
      const text = kit.figureSVG(fig) + JSON.stringify(fig.facts) + fig.caption;
      assert.doesNotMatch(text, /NaN|undefined|Infinity|null/, `bài ${id} ${JSON.stringify(values)}`);
    }
  }
});

test('giá trị đầu khớp ví dụ trong bài học', () => {
  assert.equal(facts(28)[0], '6');
  assert.equal(facts(29)[3], 'x ≈ 0,6823');
  assert.equal(facts(30)[2], 'y = 10x − 16');
  assert.deepEqual(facts(32).slice(2), ['19 tại x = 3', '−1 tại x = 1']);
  assert.equal(facts(37)[2], '4,5');
  assert.equal(facts(38)[2], '25,133');            // 8π
  assert.equal(facts(46)[0], '25 tại (3; 4)');
  assert.equal(facts(15)[0], '0,032');
  assert.equal(facts(16)[1], '0,2593');
  assert.equal(facts(17)[1], '1,7');
  assert.equal(facts(20)[0], '68,27%');
  assert.equal(facts(24)[1], '±1,96');
  assert.deepEqual(facts(25).slice(0, 2), ['1,835', '1,645']);
  assert.equal(facts(26)[0], 'ŷ = 2,1 + 1,3x');
  assert.equal(facts(27)[0], '3,182');
  assert.equal(facts(27)[2], '(6,245; 8,355)');
});

test('kết quả đổi đúng khi chỉnh tham số', () => {
  assert.equal(facts(28, { a: 2, k: 2 })[0], '8');                          // 2ak
  assert.equal(facts(35, { p: 1 })[2], 'phân kỳ');
  assert.equal(facts(35, { p: 3 })[1], '0,5');
  assert.ok(Number(facts(34, { n: 80 })[2].replace(',', '.')) < Number(facts(34, { n: 4 })[2].replace(',', '.')));
  assert.equal(facts(39, { a: 1, q: 1 })[1], 'không có');
  assert.equal(facts(40, { n: 15, x1: 1 })[2], '0');
  assert.equal(facts(45, { a: 1, b: 1 })[4], 'cực tiểu');
  assert.equal(facts(45, { a: -1, b: -1 })[4], 'cực đại');
  assert.equal(facts(47)[3], '0,0417');                                     // 1/24
  assert.equal(facts(49, { a: 2, b: 2, c: 1.5 })[2], '1');
  assert.equal(facts(50, { t: 90 })[3], '50%');
  assert.equal(facts(54, { h: -1 })[1], facts(54)[1]);                      // Stokes: không phụ thuộc độ phồng
  assert.equal(facts(23)[3], '1068');
  assert.equal(facts(14, { a: 0.5, b: 0.4, c: 0.2 })[4], 'độc lập');
  assert.equal(facts(14, { a: 0.9, b: 0.9, c: 0 })[0], '1');                // phần giao tự nâng lên 0,8
});
