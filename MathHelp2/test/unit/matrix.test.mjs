import assert from 'node:assert/strict';
import test from 'node:test';
import { verifyMatrixWork } from '../../src/shared/matrix.js';

const statuses = (s) => verifyMatrixWork(s).claims.map((c) => c.status);
for (const [name, text, want] of [
  ['định thức đúng', 'A = [[1,2],[3,4]], det(A) = -2', ['ok']],
  ['định thức sai', 'A = [[1,2],[3,4]], det(A) = 2', ['wrong']],
  ['nghịch đảo với ký hiệu trong bài', 'A = [[1, 3], [2, 7]] A⁻¹ = [[7, −3], [−2, 1]]', ['ok']],
  ['véc tơ cột', '[[1,2],[3,4]]·(1, 2)ᵀ = (5, 11)ᵀ', ['ok']],
  ['AB khác BA', 'A=[[1,2],[0,0]], B=[[1,0],[3,0]], AB = [[7,0],[0,0]] và BA = [[7,0],[0,0]]', ['ok', 'wrong']],
  ['tích vô hướng', '(1, 2, −1)·(2, −1, 0) = 0', ['ok']],
  ['phân số chính xác', '(1/50)[[1,3],[2,6]] = [[1/50,3/50],[1/25,3/25]]', ['ok']],
  ['làm tròn', 'inv([[3,0],[0,3]]) = [[0.33,0],[0,0.33]]', ['approx']],
  ['hạng', 'hạng([[1,2],[2,4]]) = 1', ['ok']],
  ['suy biến', 'inv([[1,2],[2,4]]) = [[1,0],[0,1]]', ['error']],
  ['sai cỡ', '[[1,2,3],[1,2,3]]*[[1,2],[3,4]] = [[1,2],[3,4]]', ['error']],
  ['số quá lớn không treo', 'A=[[9,9],[9,9]] A^10^10^10 = 1', ['error']],
  ['văn xuôi', 'Em nghĩ hai ma trận này không giao hoán được, x = 3', []]
]) test('kiểm chứng ma trận: ' + name, () => assert.deepEqual(statuses(text), want));

test('đầu vào bất thường không gây lỗi', () => {
  for (const s of ['[', '[[1,2],[3]]=1', '((((', '= = =', 'det()', '[[]]', '1/0 = 1', '[[1,2],[3,4]]^', 'constructor(1) = 1', '['.repeat(1900), null]) verifyMatrixWork(s);
});

test('số thập phân dấu phẩy, khai báo lại và lỗi giữa dòng', () => {
  const run = (text) => verifyMatrixWork(text).claims.map((c) => [c.expression, c.status]);
  assert.deepEqual(run('A=[[1,0],[0,0.5]], det(A) = 0,5'), [['det(A)', 'ok']]);
  assert.deepEqual(run('(1,2) + (3,4) = (4,6)'), [['(1, 2)+(3, 4)', 'ok']]);
  assert.deepEqual(run('A=[[1,2],[3,4]]\ndet(A)=-2\nA=[[1,0],[0,1]]\ndet(A)=1'), [['det(A)', 'ok'], ['det(A)', 'ok']]);
  assert.deepEqual(run('A=[[1,2],[2,4]]\ninv(A)=[[1,0],[0,1]], det(A)=0'), [['inv(A)', 'error'], ['det(A)', 'ok']]);
});
