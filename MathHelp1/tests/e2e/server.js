'use strict';
const { createTestContext } = require('../helpers/test-db');

createTestContext({ variable: 'E2E_DATABASE_URL' })
  .then(({ app }) => app.listen(Number(process.env.E2E_PORT), '127.0.0.1'))
  .catch((err) => {
    console.error(err.message);
    process.exit(1);
  });
