'use strict';
const { Pool } = require('pg');

function createPool(databaseUrl, { ssl = false } = {}) {
  const pool = new Pool({
    connectionString: databaseUrl,
    ssl: ssl ? { rejectUnauthorized: true } : undefined,
    max: 10,
    connectionTimeoutMillis: 5000
  });
  // Kết nối đang rảnh có thể bị ngắt khi PostgreSQL khởi động lại; không để làm sập ứng dụng.
  pool.on('error', (err) => console.error('[db] Mất kết nối rảnh:', err.message));
  return pool;
}

/**
 * Chạy nhiều câu lệnh như một khối: hoặc thành công tất cả, hoặc không ghi gì.
 * finally bảo đảm kết nối luôn được trả về pool, kể cả khi có lỗi.
 */
async function withTransaction(pool, work) {
  const client = await pool.connect();
  let broken;
  try {
    await client.query('BEGIN');
    const result = await work(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    try {
      await client.query('ROLLBACK');
    } catch (rollbackErr) {
      broken = rollbackErr; // kết nối hỏng: báo pool hủy thay vì dùng lại
    }
    throw err;
  } finally {
    client.release(broken);
  }
}

module.exports = { createPool, withTransaction };
