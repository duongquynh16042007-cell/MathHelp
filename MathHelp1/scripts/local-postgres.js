'use strict';
// Chạy PostgreSQL ngay trong thư mục dự án (.pgdata), không cần cài Docker hay PostgreSQL.
// Dùng gói npm embedded-postgres: nó chứa sẵn chương trình PostgreSQL thật cho từng hệ điều hành.
const fs = require('node:fs');
const path = require('node:path');
const { ROOT_DIR, loadEnv } = require('../server/config');

const DATABASES = ['mathhelp', 'mathhelp_test', 'mathhelp_e2e_test'];

async function startLocalPostgres() {
  let EmbeddedPostgres;
  try {
    ({ default: EmbeddedPostgres } = await import('embedded-postgres'));
  } catch {
    throw new Error('Chưa cài được gói embedded-postgres. Hãy chạy lại "npm ci", hoặc dùng Docker / PostgreSQL cài sẵn (xem README).');
  }
  const { POSTGRES_USER, POSTGRES_PASSWORD, POSTGRES_PORT } = process.env;
  if (!POSTGRES_PASSWORD) throw new Error('Thiếu POSTGRES_PASSWORD. Hãy chạy "npm run setup".');
  const databaseDir = path.join(ROOT_DIR, '.pgdata');
  const logs = [];
  const keepLog = (message) => { logs.push(String(message).trim()); };
  const pg = new EmbeddedPostgres({
    databaseDir,
    user: POSTGRES_USER || 'mathhelp',
    password: POSTGRES_PASSWORD,
    port: Number(POSTGRES_PORT || 5433),
    persistent: true, // giữ dữ liệu sau khi tắt
    initdbFlags: ['--encoding=UTF8', '--locale=C'],
    postgresFlags: ['-c', 'listen_addresses=127.0.0.1'],
    onLog: keepLog,
    onError: keepLog
  });
  try {
    if (!fs.existsSync(path.join(databaseDir, 'PG_VERSION'))) {
      console.log('Lần đầu chạy: đang tạo cơ sở dữ liệu trong .pgdata ...');
      await pg.initialise();
    }
    await pg.start();
  } catch (err) {
    throw new Error(['Không khởi động được PostgreSQL cục bộ.', err && err.message, ...logs.slice(-5)].filter(Boolean).join('\n'));
  }
  const client = pg.getPgClient();
  await client.connect();
  try {
    const { rows } = await client.query('SELECT datname FROM pg_database');
    const existing = new Set(rows.map((row) => row.datname));
    for (const name of DATABASES) {
      if (!existing.has(name)) await client.query(`CREATE DATABASE ${name}`); // tên cố định trong mã
    }
  } finally {
    await client.end();
  }
  console.log(`PostgreSQL cục bộ đang chạy ở cổng ${POSTGRES_PORT || 5433}.`);
  return pg;
}

module.exports = { startLocalPostgres };

if (require.main === module) {
  loadEnv();
  startLocalPostgres()
    .then((pg) => {
      console.log('Giữ cửa sổ này mở. Nhấn Ctrl+C để dừng.');
      const keepAlive = setInterval(() => {}, 60000);
      const stop = async () => {
        clearInterval(keepAlive);
        await pg.stop();
        process.exit(0);
      };
      process.once('SIGINT', stop);
      process.once('SIGTERM', stop);
    })
    .catch((err) => {
      console.error(err.message);
      process.exit(1);
    });
}
