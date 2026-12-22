// Điểm vào: node server.mjs  →  http://127.0.0.1:8790
import { loadEnvFile, readConfig } from './server/config.mjs';

const [major, minor] = process.versions.node.split('.').map(Number);
if (major < 22 || (major === 22 && minor < 13)) {
  console.error(`MathHelp cần Node.js 22.13 trở lên (đang dùng ${process.version}).`);
  process.exit(1);
}

async function main() {
  loadEnvFile();
  const config = readConfig();
  const { applyMigrations, holdLock, needsManualMigration, openDatabase } = await import('./server/db.mjs');
  const { createApp } = await import('./server/app.mjs');
  const db = openDatabase(config.dbPath);
  const release = holdLock(config.dbPath);
  process.on('exit', release);
  if (needsManualMigration(db)) {
    throw new Error('Cơ sở dữ liệu thuộc phiên bản cũ. Hãy chạy "npm run migrate" (lệnh này tự sao lưu trước khi nâng cấp) rồi khởi động lại.');
  }
  applyMigrations(db);

  let provider = null;
  if (config.tutor.enabled) {
    if (!config.tutor.apiKey) console.warn('TUTOR_ENABLED đang bật nhưng thiếu TUTOR_API_KEY: chỉ dùng gợi ý có sẵn.');
    else {
      const { createAnthropicProvider } = await import('./server/tutor.mjs');
      try { provider = await createAnthropicProvider(config.tutor); } catch {
        console.warn('Chưa cài gói @anthropic-ai/sdk (chạy "npm install"): chỉ dùng gợi ý có sẵn.');
      }
    }
  }

  const server = createApp({ db, config, provider });
  server.on('error', (e) => {
    console.error(e.code === 'EADDRINUSE' ? `Cổng ${config.port} đang được dùng. Đặt PORT khác trong .env hoặc dừng chương trình kia.` : e.message);
    process.exit(1);
  });
  server.listen(config.port, config.host, () => {
    console.log(`MathHelp đang chạy tại ${config.publicOrigin || `http://${config.host}:${server.address().port}`}`);
    if (!['127.0.0.1', 'localhost', '::1'].includes(config.host) && !config.secureCookies) {
      console.warn('Cảnh báo: đang lắng nghe ngoài máy cục bộ mà chưa cấu hình HTTPS (PUBLIC_ORIGIN). Chỉ dùng trong mạng tin cậy.');
    }
  });
  const stop = () => {
    server.close(() => { db.close(); process.exit(0); });
    server.closeIdleConnections();
    setTimeout(() => process.exit(0), 3000).unref();
  };
  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);
  process.on('SIGHUP', stop); // đóng cửa sổ Terminal
}

main().catch((e) => { console.error('Không khởi động được: ' + e.message); process.exit(1); });
