// npm run backup [-- <tệp đích>]: sao lưu được cả khi máy chủ đang chạy.
import path from 'node:path';
import { backupDatabase, stamp } from '../server/db.mjs';
import { cli } from './_cli.mjs';

cli((config, [target]) => {
  const b = backupDatabase(config.dbPath, target ? path.resolve(target) : path.join(config.backupDir, `mathhelp-${stamp()}.sqlite`));
  console.log(`Đã sao lưu ${b.users} tài khoản (phiên bản ${b.version}): ${b.target}`);
});
