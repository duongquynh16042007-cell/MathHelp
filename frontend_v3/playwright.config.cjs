const { defineConfig } = require('@playwright/test');
module.exports = defineConfig({
  testDir:'tests',testMatch:'**/*.spec.cjs',fullyParallel:false,
  timeout:180000,expect:{timeout:14000},workers:2,retries:0,
  reporter:'list',
  use:{baseURL:'http://127.0.0.1:8814',channel:process.env.MH_BROWSER || 'chrome',
    headless:true,actionTimeout:20000,locale:'vi-VN',viewport:{width:1440,height:900}},
  webServer:{command:'node server.cjs 8814',url:'http://127.0.0.1:8814/',reuseExistingServer:false,timeout:20000}
});
