import { scryptSync } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import os from 'node:os';
import path from 'node:path';
import { createApp } from '../server/app.mjs';
import { readConfig } from '../server/config.mjs';
import { applyMigrations, openDatabase } from '../server/db.mjs';

export function tempDir(t) {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'mathhelp-test-'));
  t.after(() => rmSync(dir, { recursive: true, force: true, maxRetries: 5 }));
  return dir;
}

/** Máy chủ thử nghiệm với cơ sở dữ liệu tạm. clock.offset cho phép tua thời gian. */
export async function startServer(t, { dbPath, provider = null, env = {}, limits = {}, port = 0 } = {}) {
  const file = dbPath || path.join(tempDir(t), 'test.sqlite');
  const db = openDatabase(file);
  applyMigrations(db);
  const clock = { offset: 0 };
  const config = readConfig(env);
  config.limits = { ...config.limits, registerPerIp: { max: 1000, windowMs: 1000 }, loginPerIp: { max: 1000, windowMs: 1000 }, ...limits };
  const server = createApp({ db, config, provider, now: () => Date.now() + clock.offset });
  await new Promise((r) => server.listen(port, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}`;
  let open = true;
  const stop = async () => {
    if (!open) return;
    open = false;
    server.closeAllConnections();
    await new Promise((r) => server.close(r));
    db.close();
  };
  t.after(stop);
  return { base, db, file, clock, config, stop, port: server.address().port };
}

/** Trình khách API giữ cookie riêng, tương đương một thiết bị. */
export function client(base) {
  let cookie = '';
  const call = async (method, url, body, headers = {}) => {
    const res = await fetch(base + url, {
      method,
      headers: { origin: base, ...(cookie ? { cookie } : {}), ...(body !== undefined ? { 'content-type': 'application/json' } : {}), ...headers },
      body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body)
    });
    const set = res.headers.get('set-cookie');
    if (set) cookie = set.split(';')[0];
    const text = await res.text();
    return { status: res.status, headers: res.headers, data: text && /json/.test(res.headers.get('content-type')) ? JSON.parse(text) : text };
  };
  return {
    get: (u, h) => call('GET', u, undefined, h),
    post: (u, b = {}, h) => call('POST', u, b, h),
    put: (u, b, h) => call('PUT', u, b, h),
    del: (u, b, h) => call('DELETE', u, b, h),
    get cookie() { return cookie; },
    set cookie(c) { cookie = c; }
  };
}

let seq = 0;
export const rid = () => 'test-request-id-' + String(++seq).padStart(8, '0');
export const PASSWORD = 'mat-khau-thu-nghiem';

/** Tạo cơ sở dữ liệu theo cấu trúc bản cũ được mô tả trong yêu cầu (users, sessions, state JSON, version). */
export function legacyDatabase(file, users) {
  const db = new DatabaseSync(file);
  db.exec(`CREATE TABLE users (id INTEGER PRIMARY KEY AUTOINCREMENT, username TEXT UNIQUE NOT NULL, password_hash TEXT NOT NULL,
      salt TEXT NOT NULL, state TEXT NOT NULL DEFAULT '{}', version INTEGER NOT NULL DEFAULT 0, created_at TEXT DEFAULT CURRENT_TIMESTAMP);
    CREATE TABLE sessions (token TEXT PRIMARY KEY, user_id INTEGER NOT NULL, expires_at INTEGER NOT NULL);`);
  for (const u of users) {
    const salt = Buffer.from(u.username.padEnd(16, 'x')).toString('hex');
    const hash = scryptSync(u.password, salt, 64).toString('hex');
    const id = db.prepare('INSERT INTO users (username, password_hash, salt, state, version) VALUES (?, ?, ?, ?, ?)').run(u.username, hash, salt, JSON.stringify(u.state), u.version).lastInsertRowid;
    db.prepare('INSERT INTO sessions VALUES (?, ?, ?)').run('token-' + u.username, id, 9e12);
  }
  db.close();
}
