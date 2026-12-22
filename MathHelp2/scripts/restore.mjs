// npm run restore -- <tệp bản sao>: kiểm tra bản sao, giữ lại dữ liệu hiện tại rồi mới thay thế.
import path from 'node:path';
import { restoreDatabase } from '../server/db.mjs';
import { cli } from './_cli.mjs';

cli((config, [source]) => {
  if (!source) throw new Error('Cần đường dẫn bản sao, ví dụ: npm run restore -- data/backups/mathhelp-....sqlite');
  const r = restoreDatabase(config.dbPath, path.resolve(source), config.backupDir);
  if (r.previous) console.log('Dữ liệu trước khi phục hồi được giữ tại: ' + r.previous);
  console.log(`Đã phục hồi ${r.users} tài khoản (phiên bản ${r.version}).`);
});
