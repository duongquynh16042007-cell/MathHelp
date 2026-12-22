'use strict';
const { loadEnv, readConfig } = require('../server/config');
const { createPool } = require('../server/db');
const { migrate } = require('./lib-db');

async function main() {
  loadEnv();
  const config = readConfig();
  const pool = createPool(config.databaseUrl, { ssl: config.databaseSsl });
  try {
    await migrate(pool);
  } finally {
    await pool.end();
  }
}

main().catch((err) => {
  console.error('Thất bại: ' + (err.message || err.code));
  process.exitCode = 1;
});
