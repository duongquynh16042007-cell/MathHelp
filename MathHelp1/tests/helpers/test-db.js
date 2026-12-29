'use strict';
const { loadEnv, readConfig } = require('../../server/config');
const { createPool } = require('../../server/db');
const { createApp } = require('../../server/app');
const { migrate, seed } = require('../../scripts/lib-db');

/** Test xóa sạch DB, nên phải chắc chắn đây không phải DB thật. */
function assertSafeTestUrl(testUrl, realUrl) {
  if (!testUrl) throw new Error('Thiếu biến môi trường cho DB test. Xem .env.example.');
  const nameOf = (url) => new URL(url).pathname.slice(1);
  if (!nameOf(testUrl).endsWith('_test')) {
    throw new Error(`Từ chối chạy test: tên DB "${nameOf(testUrl)}" phải kết thúc bằng _test.`);
  }
  if (realUrl && nameOf(realUrl) === nameOf(testUrl)) {
    throw new Error('Từ chối chạy test: DB test trùng với DATABASE_URL.');
  }
  return testUrl;
}

async function resetDatabase(pool) {
  await pool.query('DROP SCHEMA public CASCADE; CREATE SCHEMA public;');
  const silent = () => {};
  await migrate(pool, silent);
  await seed(pool, silent);
}

const RELAXED_LIMITS = { loginPerAccount: 1000, loginPerIp: 1000, passwordPerUser: 1000, guestPerIp: 1000, registerPerIp: 1000, feedbackPerIp: 1000 };

/** variable: TEST_DATABASE_URL (API) hoặc E2E_DATABASE_URL (trình duyệt). */
async function createTestContext({ variable = 'TEST_DATABASE_URL', limits = {}, port, google = null } = {}) {
  loadEnv();
  const url = assertSafeTestUrl(process.env[variable], process.env.DATABASE_URL);
  const config = readConfig({
    ...process.env,
    DATABASE_URL: url,
    SESSION_SECRET: 'chi-dung-cho-test-chi-dung-cho-test-0123456789',
    ...(port ? { PORT: String(port) } : {})
  });
  config.google = google; // không bao giờ gọi Google thật khi chạy test
  config.limits = { ...RELAXED_LIMITS, ...limits };
  const pool = createPool(url);
  await resetDatabase(pool);
  const { app, close } = createApp({ pool, config });
  return {
    app, pool, config,
    async close() {
      close();
      await pool.end();
    }
  };
}

module.exports = { createTestContext, assertSafeTestUrl, resetDatabase };
