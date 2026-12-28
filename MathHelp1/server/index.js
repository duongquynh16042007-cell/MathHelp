'use strict';
const { loadEnv, readConfig } = require('./config');
const { createPool } = require('./db');
const { createApp } = require('./app');

async function assertDatabaseReady(pool) {
  let count;
  try {
    ({ rows: [{ count }] } = await pool.query('SELECT count(*)::int AS count FROM quizzes'));
  } catch (err) {
    if (err.code === '42P01') throw new Error('DB chưa có bảng. Hãy chạy: npm run db:migrate rồi npm run db:seed');
    throw new Error(`Không kết nối được PostgreSQL (${err.code || err.message}). Kiểm tra DB đã chạy và DATABASE_URL trong .env.`);
  }
  if (count === 0) throw new Error('DB chưa có dữ liệu ban đầu. Hãy chạy: npm run db:seed');
}

/** Mở máy chủ. onStopped (tùy chọn) chạy sau khi đã đóng web và pool, trước khi thoát. */
async function startServer({ onStopped = async () => {} } = {}) {
  loadEnv();
  const config = readConfig();
  const pool = createPool(config.databaseUrl, { ssl: config.databaseSsl });
  await assertDatabaseReady(pool);
  const { app, close } = createApp({ pool, config });

  const server = await new Promise((resolve, reject) => {
    const instance = app.listen(config.port, config.host, (err) => {
      if (!err) return resolve(instance);
      return reject(err.code === 'EADDRINUSE'
        ? new Error(`Cổng ${config.port} đang được dùng. Đổi PORT trong .env hoặc tắt chương trình kia.`)
        : err);
    });
  });
  console.log(`MathHelp đang chạy tại http://127.0.0.1:${config.port}/`);

  let stopping = false;
  const shutdown = () => {
    if (stopping) return;
    stopping = true;
    console.log('Đang dừng máy chủ...');
    // Chờ các yêu cầu đang xử lý xong rồi mới đóng DB.
    server.close(async () => {
      close();
      await pool.end();
      await onStopped();
      process.exit(0);
    });
    server.closeIdleConnections();
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

module.exports = { startServer };

if (require.main === module) {
  startServer().catch((err) => {
    console.error('Không khởi động được MathHelp: ' + err.message);
    process.exit(1);
  });
}
