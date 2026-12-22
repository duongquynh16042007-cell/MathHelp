// npm run migrate: sao lưu, kiểm tra bản sao rồi mới nâng cấp cơ sở dữ liệu.
import { existsSync } from 'node:fs';
import path from 'node:path';
import { applyMigrations, backupDatabase, openDatabase, pendingMigrations, runningPid, schemaVersion, stamp } from '../server/db.mjs';
import { cli } from './_cli.mjs';

cli((config) => {
  if (runningPid(config.dbPath)) throw new Error('Máy chủ đang chạy. Hãy dừng máy chủ trước khi nâng cấp.');
  const existed = existsSync(config.dbPath);
  const db = openDatabase(config.dbPath);
  try {
    const pending = pendingMigrations(db);
    if (!pending.length) {
      applyMigrations(db);
      console.log(`Cơ sở dữ liệu đã ở phiên bản mới nhất (${schemaVersion(db)}).`);
      return;
    }
    if (existed) {
      const b = backupDatabase(config.dbPath, path.join(config.backupDir, `truoc-nang-cap-${stamp()}.sqlite`));
      console.log(`Đã sao lưu và kiểm tra ${b.users} tài khoản: ${b.target}`);
    }
    applyMigrations(db).forEach((m) => console.log(`Đã chạy migration ${m.version}: ${m.name}`));
    console.log(`Hoàn tất. Phiên bản hiện tại: ${schemaVersion(db)}.`);
  } finally { db.close(); }
});
