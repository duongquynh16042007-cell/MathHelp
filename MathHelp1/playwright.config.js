'use strict';
const { defineConfig, devices } = require('@playwright/test');

const PORT = 8791;

module.exports = defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  workers: 3,
  timeout: 30000,
  reporter: [['list']],
  use: {
    baseURL: `http://127.0.0.1:${PORT}/`,
    trace: 'retain-on-failure'
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1366, height: 850 } } },
    { name: 'mobile', use: { ...devices['Pixel 7'] }, testMatch: /pages\.spec\.js/ }
  ],
  // Tự xóa sạch E2E_DATABASE_URL rồi mở máy chủ riêng cho test.
  webServer: {
    command: 'node tests/e2e/server.js',
    env: { E2E_PORT: String(PORT) },
    url: `http://127.0.0.1:${PORT}/api/v1/health`,
    reuseExistingServer: false,
    timeout: 30000
  }
});
