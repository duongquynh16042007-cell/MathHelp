import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { existsSync } from 'node:fs';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/** Đọc .env ở gốc dự án (nếu có). Biến đã đặt trong môi trường được ưu tiên. */
export function loadEnvFile() {
  const file = path.join(ROOT, '.env');
  if (existsSync(file)) process.loadEnvFile(file);
}

function intVar(env, name, fallback, min, max) {
  const raw = env[name];
  if (raw === undefined || raw === '') return fallback;
  const n = Number(raw);
  if (!Number.isInteger(n) || n < min || n > max) {
    throw new Error(`Biến ${name} phải là số nguyên từ ${min} đến ${max}, đang là "${raw}".`);
  }
  return n;
}
const flag = (env, name) => /^(1|true|yes|on)$/i.test(env[name] || '');

function originOf(name, value) {
  let url;
  try { url = new URL(value); } catch { throw new Error(`Biến ${name} có địa chỉ không hợp lệ: "${value}".`); }
  if (!/^https?:$/.test(url.protocol) || url.pathname !== '/' || url.search || url.hash) {
    throw new Error(`Biến ${name} chỉ gồm giao thức, tên miền và cổng, ví dụ https://hoc.example.edu.vn.`);
  }
  return url.origin;
}

export function readConfig(env = process.env) {
  const host = env.HOST || '127.0.0.1';
  const port = intVar(env, 'PORT', 8790, 0, 65535);
  const publicOrigin = env.PUBLIC_ORIGIN ? originOf('PUBLIC_ORIGIN', env.PUBLIC_ORIGIN) : '';
  const extraOrigins = (env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean)
    .map((s) => originOf('ALLOWED_ORIGINS', s));
  return {
    host,
    port,
    dbPath: path.resolve(ROOT, env.DB_PATH || 'data/mathhelp.sqlite'),
    backupDir: path.resolve(ROOT, env.BACKUP_DIR || 'data/backups'),
    publicOrigin,
    extraOrigins,
    secureCookies: publicOrigin.startsWith('https://'),
    trustProxy: flag(env, 'TRUST_PROXY'),
    sessionDays: intVar(env, 'SESSION_DAYS', 14, 1, 90),
    // Giới hạn theo IP để rộng vì cả lớp thường chung một địa chỉ mạng; dò mật khẩu bị chặn ở loginPerUser.
    limits: {
      loginPerUser: { max: 10, windowMs: 15 * 60_000 },
      loginPerIp: { max: 600, windowMs: 15 * 60_000 },
      registerPerIp: { max: 200, windowMs: 60 * 60_000 },
      writePerUser: { max: 600, windowMs: 5 * 60_000 },
      writePerIp: { max: 6000, windowMs: 5 * 60_000 },
      tutorPerUser: { max: 30, windowMs: 5 * 60_000 },
      tutorPerIp: { max: 600, windowMs: 5 * 60_000 }
    },
    tutor: {
      enabled: flag(env, 'TUTOR_ENABLED'),
      apiKey: env.TUTOR_API_KEY || '',
      baseURL: env.TUTOR_BASE_URL || '',
      model: env.TUTOR_MODEL || 'claude-opus-5-6',
      timeoutMs: intVar(env, 'TUTOR_TIMEOUT_MS', 20_000, 500, 120_000),
      dailyLimit: intVar(env, 'TUTOR_DAILY_LIMIT', 20, 0, 1000)
    }
  };
}
