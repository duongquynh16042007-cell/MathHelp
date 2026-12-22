// npm run health: hỏi máy chủ đang chạy có hoạt động không.
import { cli } from './_cli.mjs';

cli(async (config) => {
  const url = `http://127.0.0.1:${config.port}/api/health`;
  const res = await fetch(url, { signal: AbortSignal.timeout(5000) }).catch(() => { throw new Error(`Không kết nối được ${url}. Máy chủ đã chạy chưa?`); });
  const data = await res.json();
  if (!res.ok || data.status !== 'ok') throw new Error('Máy chủ trả về lỗi: ' + JSON.stringify(data));
  console.log(`Hoạt động tốt. Schema ${data.schema}, ${data.questions} câu hỏi đang dùng.`);
});
