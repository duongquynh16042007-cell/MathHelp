'use strict';

// Giá trị kỳ vọng ở đây lấy từ đề bài, tính tay hoặc SciPy, không lấy từ hàm đang kiểm thử.
const test = require('node:test');
const assert = require('node:assert/strict');
const E = require('../js/xstk-engine.js');
require('../js/course-registry.js');
const { parseNumber } = globalThis.MathHelpCourses;

const near = (actual, expected, eps = 1e-9) =>
  assert.ok(Math.abs(actual - expected) <= eps, `${actual} khác ${expected} quá ${eps}`);
const rejects = (fn, field) => assert.throws(fn, error => error.field === field && error.message.length > 5);

test('Bayes: lô sản phẩm lỗi, tỷ lệ nền cao và mẫu số bằng 0', () => {
  const r = E.bayes(0.01, 0.99, 0.05);
  near(r.pAB, 1 / 6);
  near(r.joint.AB * 10000, 99);
  near(r.joint.nAB * 10000, 495);
  near(E.bayes(0.1, 0.99, 0.05).pAB, 0.6875);
  assert.equal(E.bayes(0.01, 0, 0).pAB, null);
  rejects(() => E.bayes(1.2, 0.5, 0.5), 'pA');
  rejects(() => E.bayes(0.2, NaN, 0.5), 'pBA');
  rejects(() => E.bayes(0.2, 0.5, -0.1), 'pBnA');
});

test('Nhị thức, kể cả p = 0 và p = 1', () => {
  const d = E.distribution('binomial', { n: 10, p: 0.5 });
  assert.equal(d.pmf(5), 0.24609375);
  near(d.sf(0), 0.9990234375, 1e-15);
  near(d.between(1, Infinity), 0.9990234375, 1e-15);
  near(d.sf(1), 1 - 11 / 1024, 1e-15);
  assert.equal(d.pmf(2.5), 0);
  const zero = E.distribution('binomial', { n: 10, p: 0 }), one = E.distribution('binomial', { n: 10, p: 1 });
  assert.deepEqual([zero.pmf(0), zero.cdf(0), zero.sf(0), one.pmf(10), one.cdf(9), one.sf(9)], [1, 1, 0, 1, 0, 1]);
  const ill = E.distribution('binomial', { n: 15, p: 0.4 });
  near(ill.sf(9), 0.033833302884352046, 1e-12);
  near(ill.between(2, 8), 0.899780557012992, 1e-12);
  const big = E.distribution('binomial', { n: 1000, p: 0.3 });
  near(big.cdf(1000), 1);
  assert.ok(big.sf(400) > 0 && big.sf(400) < 1e-10);
  rejects(() => E.distribution('binomial', { n: 2.5, p: 0.5 }), 'n');
  rejects(() => E.distribution('binomial', { n: 5, p: 1.5 }), 'p');
});

test('Poisson và siêu bội', () => {
  const d = E.distribution('poisson', { lambda: 2 });
  near(d.pmf(0), 0.1353352832366127, 1e-13);
  near(d.cdf(3), 0.857123460498547, 1e-12);
  near(d.sf(3), 1 - 0.857123460498547, 1e-12);
  near(d.between(1, 3), 0.7217881772619343, 1e-12);
  near(E.distribution('poisson', { lambda: 500 }).cdf(500), 0.5118912, 1e-6);
  rejects(() => E.distribution('poisson', { lambda: 0 }), 'lambda');
  near(E.hypergeomPmf(3, 20, 5, 10), 0.34829721362229105, 1e-12);
});

test('Chuẩn và Student', () => {
  assert.equal(E.normalCdf(0), 0.5);
  const z = E.distribution('normal', { mu: 0, sigma: 1 });
  near(z.between(-1.96, 1.96), 0.950004209703559, 1e-12);
  near(E.normalCdf(-6) / 9.865876450376946e-10, 1, 1e-9);
  near(E.normalInv(0.975), 1.959963984540054, 1e-11);
  near(E.normalInv(0.0001), -3.719016485455709, 1e-10);
  near(E.tInv(0.975, 15), 2.131449545559776, 1e-10);
  near(E.tInv(0.995, 1), 63.65674116287158, 1e-7);
  assert.equal(E.tCdf(0, 9), 0.5);
  const bulbs = E.distribution('normal', { mu: 800, sigma: 40 });
  near(bulbs.between(778, 834), 0.5111777700889613, 1e-11);
  rejects(() => E.distribution('normal', { mu: 0, sigma: 0 }), 'sigma');
});

test('Thống kê mô tả', () => {
  const d = E.describe([2, 4, 4, 4, 5, 5, 7, 9]);
  assert.equal(d.mean, 5);
  assert.equal(d.median, 4.5);
  assert.equal(d.varPop, 4);
  near(d.varSample, 32 / 7, 1e-14);
  assert.deepEqual([d.q1, d.q3, d.modes], [4, 5.5, [4]]);
  const single = E.describe([3]);
  assert.deepEqual([single.mean, single.median, single.varPop, single.varSample], [3, 3, 0, null]);
  assert.equal(E.describe([0.1, 0.1, 0.1]).varSample, 0);
  rejects(() => E.describe([]), 'data');
  rejects(() => E.describe([1, Infinity]), 'data');
  const eggs = E.describe(E.expandFrequencies([[150, 4], [160, 16], [165, 25], [170, 30], [180, 15], [185, 10]]));
  near(eggs.mean, 169.35, 1e-10);
  near(eggs.sdSample, 8.722865574934872, 1e-10);
  rejects(() => E.expandFrequencies([[1, 1.5]]), 'data');
  rejects(() => E.expandFrequencies([[1, 0]]), 'data');
});

test('Đọc dữ liệu dán vào', () => {
  assert.deepEqual(E.parseData('1,5\n2.5\n\n1/4', 1, parseNumber), [[1.5], [2.5], [0.25]]);
  assert.deepEqual(E.parseData('1,5\t2\r\n3;4,5', 2, parseNumber), [[1.5, 2], [3, 4.5]]);
  for (const [text, columns] of [['', 1], ['1\n2\t3', 1], ['1\t2\n3', 2], ['1\nabc', 1], ['1/0', 1], ['Infinity', 1]]) {
    rejects(() => E.parseData(text, columns, parseNumber), 'data');
  }
});

test('Hồi quy và khoảng tin cậy cho hệ số', () => {
  const line = E.regression([1, 2, 3], [3, 5, 7]);
  assert.deepEqual([line.intercept, line.slope, line.r, line.r2, line.sse], [1, 2, 1, 1, 0]);
  const rain = E.regression([4.3, 4.5, 5.9, 5.6, 6.1, 5.2, 3.8, 2.1, 7.5], [126, 121, 116, 118, 114, 118, 132, 141, 108]);
  near(rain.intercept, 153.17549325025962, 1e-9);
  near(rain.slope, -6.323987538940812, 1e-10);
  near(rain.r, -0.9786583642937208, 1e-10);
  const ci = E.regressionIntervals(rain, 0.98, 4.8);
  near(ci.beta.lo, -7.82863495780196, 1e-8);
  near(ci.alpha.hi, 161.0141142403969, 1e-8);
  near(ci.mean.lo, 120.59876777259156, 1e-8);
  near(ci.predict.hi, 129.7873743101201, 1e-8);
  assert.equal(E.regression([1, 1], [2, 3]).slope, null);
  assert.deepEqual([E.regression([1, 2], [4, 4]).slope, E.regression([1, 2], [4, 4]).r], [0, null]);
  rejects(() => E.regression([1, 2, 3], [1, 2]), 'data');
  rejects(() => E.regressionIntervals(E.regression([1, 2], [1, 2]), 0.95, 1), 'data');
});

test('Khoảng tin cậy', () => {
  const t = E.meanInterval({ n: 10, mean: 10, sd: 2, known: false, conf: 0.95 });
  assert.equal(t.df, 9);
  near(t.lo, 8.56929, 1e-5);
  near(t.hi, 11.43071, 1e-5);
  const zinc = E.meanInterval({ n: 35, mean: 2.5, sd: 0.3, known: true, conf: 0.95 });
  near(zinc.lo, 2.400611685961079, 1e-10);
  const hbo = E.proportionInterval({ n: 500, x: 340, conf: 0.95 });
  near(hbo.wald.lo, 0.639112313849203, 1e-10);
  near(hbo.wilson.lo, 0.637863, 1e-5);
  near(hbo.wilson.hi, 0.719384, 1e-5);
  const none = E.proportionInterval({ n: 20, x: 0, conf: 0.95 });
  assert.equal(none.wilson.lo, 0);
  assert.ok(none.wilson.hi > 0.1);
  rejects(() => E.meanInterval({ n: 1, mean: 1, sd: 1, known: false, conf: 0.95 }), 'n');
  rejects(() => E.meanInterval({ n: 5, mean: 1, sd: 0, known: true, conf: 0.95 }), 'sd');
  rejects(() => E.meanInterval({ n: 5, mean: 1, sd: 1, known: true, conf: 1 }), 'conf');
  rejects(() => E.proportionInterval({ n: 5, x: 6, conf: 0.95 }), 'x');
});

test('Kiểm định', () => {
  const base = { n: 10, mean: 5, sd: 1, known: false, mu0: 5, alpha: 0.05, side: 'two' };
  const zero = E.meanTest(base);
  assert.deepEqual([zero.stat, zero.df, zero.pValue, zero.reject], [0, 9, 1, false]);
  const line = E.meanTest({ n: 50, mean: 7.8, sd: 0.5, known: true, mu0: 8, alpha: 0.01, side: 'two' });
  near(line.stat, -2.8284271247461925, 1e-10);
  assert.equal(line.reject, true);
  const vacuum = E.meanTest({ n: 12, mean: 42, sd: 11.9, known: false, mu0: 46, alpha: 0.05, side: 'two' });
  near(vacuum.pValue, 0.26889282551798427, 1e-9);
  assert.equal(vacuum.reject, false);
  const drug = E.proportionTest({ n: 100, x: 70, p0: 0.6, alpha: 0.04, side: 'right' });
  near(drug.stat, 2.0412414523193148, 1e-10);
  near(drug.crit, 1.7506860712521692, 1e-10);
  assert.equal(drug.reject, true);
  const metal = E.twoMeans({ n1: 12, mean1: 84, sd1: 4, n2: 10, mean2: 81, sd2: 5, method: 'pooled', alpha: 0.05, side: 'right' });
  near(metal.stat, 1.5647441942891338, 1e-10);
  assert.deepEqual([metal.df, metal.reject], [20, false]);
  const votes = E.twoProportions({ n1: 200, x1: 120, n2: 500, x2: 240, alpha: 0.025, side: 'two' });
  near(votes.stat, 2.869720215917757, 1e-10);
  assert.equal(votes.reject, true);
  rejects(() => E.meanTest({ ...base, sd: 0 }), 'sd');
  rejects(() => E.meanTest({ ...base, alpha: 0 }), 'alpha');
  rejects(() => E.twoMeans({ n1: 12, mean1: 1, sd1: 1, n2: 40, mean2: 1, sd2: 1, method: 'large', alpha: 0.05, side: 'two' }), 'n1');
  rejects(() => E.twoProportions({ n1: 10, x1: 0, n2: 10, x2: 0, alpha: 0.05, side: 'two' }), 'x1');
});

test('Bảng xác suất đồng thời', () => {
  const j = E.joint([0, 1, 2], [0, 1, 2], [[0.1, 0.2, 0.2], [0.05, 0.1, 0.1], [0.05, 0.2, 0]]);
  near(j.exy, 0.7);
  near(j.cov, -0.125);
  near(j.rho, -0.215365246126974);
  assert.equal(j.independent, false);
});

test('Mô phỏng có seed lặp lại được', () => {
  const d = E.distribution('binomial', { n: 10, p: 0.3 });
  const draw = seed => { const r = E.rng(seed); return Array.from({ length: 50 }, () => d.sample(r)); };
  assert.deepEqual(draw(7), draw(7));
  assert.notDeepEqual(draw(7), draw(8));
  const many = E.rng(1);
  near(E.describe(Array.from({ length: 20000 }, () => d.sample(many))).mean, 3, 0.05);
});
