'use strict';
// Đọc cấu hình từ biến môi trường (và tệp .env nếu có). Mọi nơi khác chỉ dùng object config này.
const fs = require('node:fs');
const path = require('node:path');

const ROOT_DIR = path.join(__dirname, '..');

function loadEnv() {
  const envFile = path.join(ROOT_DIR, '.env');
  // Biến đã có sẵn trong hệ thống được ưu tiên hơn giá trị trong .env.
  if (fs.existsSync(envFile)) process.loadEnvFile(envFile);
}

function readConfig(env = process.env) {
  const problems = [];
  if (!env.DATABASE_URL) problems.push('Thiếu DATABASE_URL.');
  if (!env.SESSION_SECRET || env.SESSION_SECRET.length < 32) {
    problems.push('SESSION_SECRET cần tối thiểu 32 ký tự ngẫu nhiên.');
  }
  const port = Number(env.PORT || 8780);
  if (!Number.isInteger(port) || port < 1 || port > 65535) problems.push('PORT không hợp lệ.');
  if (problems.length) {
    throw new Error(problems.join(' ') + ' Hãy chạy "npm run setup" để tạo tệp .env.');
  }
  return {
    isProduction: env.NODE_ENV === 'production',
    port,
    host: env.HOST || '127.0.0.1',
    databaseUrl: env.DATABASE_URL,
    databaseSsl: env.DATABASE_SSL === 'true',
    sessionSecret: env.SESSION_SECRET,
    trustProxy: Number(env.TRUST_PROXY || 0),
    limits: {
      loginPerAccount: 10,   // số lần đăng nhập SAI / 15 phút cho mỗi cặp IP + tài khoản
      loginPerIp: 100,       // số lần đăng nhập SAI / 15 phút cho mỗi IP
      registerPerIp: 30,     // số lần đăng ký / giờ cho mỗi IP
      feedbackPerIp: 10      // số góp ý / 10 phút cho mỗi IP
    }
  };
}

module.exports = { ROOT_DIR, loadEnv, readConfig };
