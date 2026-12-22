'use strict';
const { loadEnv, readConfig } = require('../server/config');
const { createPool } = require('../server/db');
const { seed } = require('./lib-db');

async function main() {
  loadEnv();
  const config = readConfig();
  const pool = createPool(config.databaseUrl, { ssl: config.databaseSsl });
  try {
    await seed(pool);
  } finally {
    await pool.end();
  }
}

main().catch((err) => {
  console.error('Thất bại: ' + (err.message || err.code));
  process.exitCode = 1;
});
