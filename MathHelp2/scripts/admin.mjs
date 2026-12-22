// npm run admin -- grant|revoke <tên đăng nhập>  |  npm run admin -- list
import { openDatabase, needsManualMigration } from '../server/db.mjs';
import { usernameKey } from '../server/migrations.mjs';
import { cli } from './_cli.mjs';

cli((config, [action, username]) => {
  const db = openDatabase(config.dbPath);
  try {
    if (needsManualMigration(db)) throw new Error('Hãy chạy "npm run migrate" trước.');
    if (action === 'list') {
      const rows = db.prepare(`SELECT username FROM users WHERE role = 'admin' ORDER BY username`).all();
      console.log(rows.length ? 'Quản trị viên: ' + rows.map((r) => r.username).join(', ') : 'Chưa có quản trị viên nào.');
      return;
    }
    if (!['grant', 'revoke'].includes(action) || !username) throw new Error('Cách dùng: npm run admin -- grant|revoke <tên đăng nhập>, hoặc npm run admin -- list');
    const done = db.prepare('UPDATE users SET role = ? WHERE username_key = ?').run(action === 'grant' ? 'admin' : 'student', usernameKey(username));
    if (!done.changes) throw new Error(`Không có tài khoản "${username}". Hãy đăng ký tài khoản trên trang web trước.`);
    console.log(action === 'grant' ? `Đã cấp quyền quản trị học liệu cho ${username}.` : `Đã thu hồi quyền quản trị của ${username}.`);
  } finally { db.close(); }
});
