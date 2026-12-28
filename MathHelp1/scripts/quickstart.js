'use strict';
// Một lệnh làm hết: tạo .env, bật PostgreSQL (nếu chưa có), migrate, seed, chạy web, mở trình duyệt.
const { spawn } = require('node:child_process');
const { setupEnv } = require('./setup-env');
const { startLocalPostgres } = require('./local-postgres');
const { migrate, seed } = require('./lib-db');
const { loadEnv, readConfig } = require('../server/config');
const { createPool } = require('../server/db');
const { startServer } = require('../server/index');

function openBrowser(url) {
  if (process.env.NO_OPEN) return;
  const [command, args] = process.platform === 'win32' ? ['cmd', ['/c', 'start', '', url]]
    : process.platform === 'darwin' ? ['open', [url]] : ['xdg-open', [url]];
  spawn(command, args, { stdio: 'ignore', detached: true }).on('error', () => {}).unref();
}

async function isAlreadyRunning(url) {
  try {
    const res = await fetch(url + 'api/v1/health', { signal: AbortSignal.timeout(1500) });
    return (await res.json()).database === 'ok';
  } catch {
    return false;
  }
}

async function databaseReachable(config) {
  const pool = createPool(config.databaseUrl, { ssl: config.databaseSsl });
  try {
    await pool.query('SELECT 1');
    return true;
  } catch (err) {
    if (err.code === 'ECONNREFUSED') return false; // chưa có PostgreSQL nào ở cổng này
    throw new Error(`Có PostgreSQL ở cổng này nhưng không đăng nhập được (${err.message}). Kiểm tra DATABASE_URL trong .env.`);
  } finally {
    await pool.end();
  }
}

async function main() {
  setupEnv();
  loadEnv();
  const config = readConfig();
  const url = `http://127.0.0.1:${config.port}/`;
  if (await isAlreadyRunning(url)) {
    console.log('MathHelp đang chạy sẵn tại ' + url);
    openBrowser(url);
    return;
  }

  const postgres = await databaseReachable(config) ? null : await startLocalPostgres();
  const stopPostgres = async () => { if (postgres) await postgres.stop(); };
  try {
    const pool = createPool(config.databaseUrl, { ssl: config.databaseSsl });
    try {
      await migrate(pool);
      await seed(pool);
    } finally {
      await pool.end();
    }
    await startServer({ onStopped: stopPostgres });
  } catch (err) {
    await stopPostgres();
    throw err;
  }
  console.log('Giữ cửa sổ này mở khi dùng MathHelp. Nhấn Ctrl+C để dừng.');
  openBrowser(url);
}

main().catch((err) => {
  console.error('\nKhông khởi động được: ' + err.message);
  process.exit(1);
});
