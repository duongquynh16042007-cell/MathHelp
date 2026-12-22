// Phần dùng chung của các lệnh quản trị cục bộ.
import { loadEnvFile, readConfig } from '../server/config.mjs';

export async function cli(run) {
  try {
    loadEnvFile();
    await run(readConfig(), process.argv.slice(2));
  } catch (e) {
    console.error('Lỗi: ' + e.message);
    process.exitCode = 1;
  }
}
