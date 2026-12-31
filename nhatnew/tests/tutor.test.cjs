'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createServer } = require('../server.cjs');

const payload = {
  question: 'Gợi ý bước tiếp theo.',
  context: 'Bài 3 · Vi phân, Đạo hàm theo hướng & Gradient',
  history: ['Sinh viên: Tính đạo hàm theo hướng thế nào?', 'Gia sư: Hãy chuẩn hóa véc tơ chỉ phương u trước.']
};

async function setup(t, key, upstream) {
  const server = createServer(() => ({ key, model:'fixture' }), upstream);
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => server.close());
  const origin = 'http://127.0.0.1:' + server.address().port;
  const endpoint = origin + '/api/tutor';
  const post = (body, from = origin) => fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type':'application/json', Origin:from },
    body: JSON.stringify(body)
  });
  return { origin, endpoint, post };
}

test('Không cấu hình khóa vẫn mở được Cài đặt và học liệu', async t => {
  const { origin, endpoint, post } = await setup(t, '');
  assert.deepEqual(await (await fetch(endpoint)).json(), { configured:false });
  assert.equal((await post(payload)).status, 503);
  for (const file of ['settings.html','js/tutor.js','js/data-lessons.js']) {
    assert.equal((await fetch(origin + '/' + file)).status, 200);
  }
  for (const file of ['.env.local','server.cjs','qa/serve.cjs','README.md']) {
    assert.equal((await fetch(origin + '/' + file)).status, 404);
  }
});

test('Chỉ gửi câu hỏi và ngữ cảnh hợp lệ, chỉ trả văn bản của mô hình', async t => {
  const requests = [];
  const { endpoint, post } = await setup(t, 'test-only', async (url, options) => {
    requests.push({ url, options });
    return Response.json({ status: 'completed', steps: [
      { type:'user_input', content:[{ type:'text', text:'input' }] },
      { type:'model_output', content:[{ type:'text', text:'Tính D_u f = ∇f · u.' }] }
    ] });
  });
  assert.deepEqual(await (await fetch(endpoint)).json(), { configured:true });
  assert.equal((await post(payload, 'http://example.invalid')).status, 403);
  assert.equal((await post({ ...payload, question:' ' })).status, 400);
  assert.equal((await post({ ...payload, history:Array(5).fill('x') })).status, 400);
  assert.equal((await post({ ...payload, context:'x'.repeat(33000) })).status, 400);
  assert.equal(requests.length, 0);
  const response = await post({ ...payload, profile:'private', notes:'secret' });
  assert.deepEqual(await response.json(), { answer:'Tính D_u f = ∇f · u.' });
  assert.equal(requests.length, 1);
  const { options, url } = requests[0];
  assert.equal(url, 'https://generativelanguage.googleapis.com/v1beta/interactions');
  assert.equal(options.headers['x-goog-api-key'], 'test-only');
  const sent = JSON.parse(options.body);
  assert.equal(sent.store, false);
  assert.equal(sent.model, 'fixture');
  assert.ok(sent.input.includes(payload.history[0]));
  assert.doesNotMatch(sent.input, /test-only|private|secret/);
});

test('Giới hạn tần suất và không chuyển lỗi nội bộ về trình duyệt', async t => {
  let count = 0;
  const { post } = await setup(t, 'test-only', async () => {
    if (++count === 1) return new Response('', { status:429 });
    if (count === 2) return Response.json({ status:'failed', steps:[] });
    throw Error('internal details');
  });
  assert.equal((await post(payload)).status, 429);
  for (let i=0; i<11; i++) {
    const res = await post(payload);
    assert.equal(res.status, 502);
    assert.deepEqual(await res.json(), {});
  }
  assert.equal((await post(payload)).status, 429);
  assert.equal(count, 12);
});
