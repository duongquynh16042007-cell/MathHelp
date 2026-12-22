import assert from 'node:assert/strict';
import http from 'node:http';
import test from 'node:test';
import { createAnthropicProvider } from '../../server/tutor.mjs';

const installed = await import('@anthropic-ai/sdk').then(() => true, () => false);

test('kết nối AI qua SDK với máy chủ giả lập (không gọi dịch vụ thật)', { skip: !installed && 'chưa cài @anthropic-ai/sdk' }, async (t) => {
  let reply = { stop_reason: 'end_turn', content: [{ type: 'thinking', thinking: '', signature: 'x' }, { type: 'text', text: 'Xin chào' }] };
  let got;
  const fake = http.createServer(async (req, res) => {
    let raw = '';
    for await (const c of req) raw += c;
    got = { url: req.url, key: req.headers.authorization || req.headers['x-api-key'], body: JSON.parse(raw) };
    res.setHeader('content-type', 'application/json');
    res.end(JSON.stringify({ id: 'msg_1', type: 'message', role: 'assistant', model: 'gia-lap', usage: { input_tokens: 1, output_tokens: 1 }, ...reply }));
  });
  await new Promise((r) => fake.listen(0, '127.0.0.1', r));
  t.after(() => { fake.closeAllConnections(); fake.close(); });
  const ask = await createAnthropicProvider({ apiKey: 'khoa-gia', baseURL: `http://127.0.0.1:${fake.address().port}`, model: 'claude-opus-5-6', timeoutMs: 3000 });
  assert.equal(await ask({ system: 'S', prompt: 'P' }), 'Xin chào');
  assert.match(got.url, /^\/v1\/messages/);
  assert.match(got.key, /khoa-gia$/);
  assert.equal(got.body.system, 'S');
  reply = { stop_reason: 'refusal', content: [] };
  await assert.rejects(ask({ system: 'S', prompt: 'P' }), /refusal/);
});
