import { DatabaseSync } from 'node:sqlite';
import { copyFileSync, existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { LATEST, MIGRATIONS, MigrationError, isLegacy } from './migrations.mjs';
import { syncContent } from './content.mjs';

export function openDatabase(file) {
  if (file !== ':memory:') mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000; PRAGMA synchronous = NORMAL;');
  return db;
}

export function transaction(db, fn) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const out = fn();
    db.exec('COMMIT');
    return out;
  } catch (e) {
    db.exec('ROLLBACK');
    throw e;
  }
}

export const schemaVersion = (db) => db.prepare('PRAGMA user_version').get().user_version;
const isEmpty = (db) => db.prepare(`SELECT count(*) AS n FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'`).get().n === 0;

export function pendingMigrations(db) {
  const v = schemaVersion(db);
  if (v > LATEST) throw new MigrationError(`Cơ sở dữ liệu ở phiên bản ${v}, mới hơn mã nguồn này (${LATEST}). Hãy dùng mã nguồn mới hơn.`);
  return MIGRATIONS.filter((m) => m.version > v);
}
/** Chỉ cơ sở dữ liệu trống mới được tự tạo khi khởi động; dữ liệu có sẵn phải qua `npm run migrate` để có bản sao lưu. */
export const needsManualMigration = (db) => pendingMigrations(db).length > 0 && !isEmpty(db);

export function applyMigrations(db, now = Date.now()) {
  const pending = pendingMigrations(db);
  if (pending.length) {
    db.exec('PRAGMA foreign_keys = OFF');
    try {
      transaction(db, () => {
        for (const m of pending) {
          m.up(db, now);
          db.exec(`PRAGMA user_version = ${m.version}`);
        }
        const broken = db.prepare('PRAGMA foreign_key_check').all();
        if (broken.length) throw new MigrationError('Dữ liệu sau nâng cấp không khớp liên kết. Đã hủy nâng cấp.');
      });
    } finally {
      db.exec('PRAGMA foreign_keys = ON');
    }
  }
  syncContent(db, now);
  return pending;
}

function checkFile(file) {
  const db = new DatabaseSync(file, { readOnly: true });
  try {
    const r = db.prepare('PRAGMA integrity_check').get().integrity_check;
    if (r !== 'ok') throw new Error('Tệp cơ sở dữ liệu bị hỏng: ' + r);
    const version = schemaVersion(db);
    if (version === 0 && !isLegacy(db)) throw new Error('Tệp này không phải cơ sở dữ liệu MathHelp.');
    if (version > LATEST) throw new Error('Bản sao mới hơn mã nguồn hiện tại.');
    return { version, users: db.prepare('SELECT count(*) AS n FROM users').get().n };
  } finally { db.close(); }
}

/** Sao lưu nhất quán kể cả khi máy chủ đang chạy, rồi mở lại bản sao để kiểm tra. */
export function backupDatabase(dbPath, target) {
  if (!existsSync(dbPath)) throw new Error('Không tìm thấy cơ sở dữ liệu: ' + dbPath);
  if (existsSync(target)) throw new Error('Tệp đích đã tồn tại, không ghi đè: ' + target);
  mkdirSync(path.dirname(target), { recursive: true });
  const db = new DatabaseSync(dbPath);
  try {
    db.exec('PRAGMA busy_timeout = 5000');
    db.prepare('VACUUM INTO ?').run(target);
  } finally { db.close(); }
  return { target, ...checkFile(target) };
}

export function stamp(d = new Date()) {
  return d.toISOString().replace(/[-:]/g, '').replace('T', '-').replace(/\..*/, '') + '-' + String(d.getMilliseconds()).padStart(3, '0');
}

export function restoreDatabase(dbPath, source, backupDir) {
  if (!existsSync(source)) throw new Error('Không tìm thấy bản sao: ' + source);
  if (runningPid(dbPath)) throw new Error('Máy chủ đang chạy. Hãy dừng máy chủ (Ctrl+C) rồi phục hồi.');
  const info = checkFile(source);
  let previous = null;
  if (existsSync(dbPath)) {
    previous = path.join(backupDir, `truoc-phuc-hoi-${stamp()}.sqlite`);
    backupDatabase(dbPath, previous);
  }
  mkdirSync(path.dirname(dbPath), { recursive: true });
  const temp = dbPath + '.restoring';
  copyFileSync(source, temp);
  for (const s of ['-wal', '-shm']) rmSync(dbPath + s, { force: true });
  renameSync(temp, dbPath);
  return { ...info, previous };
}

const lockFile = (dbPath) => dbPath + '.pid';
export function runningPid(dbPath) {
  let pid;
  try { pid = Number(readFileSync(lockFile(dbPath), 'utf8')); } catch { return null; }
  if (!pid || pid === process.pid) return null;
  try { process.kill(pid, 0); return pid; } catch (e) { return e.code === 'EPERM' ? pid : null; }
}
export function holdLock(dbPath) {
  const other = runningPid(dbPath);
  if (other) throw new Error(`Một máy chủ MathHelp khác (tiến trình ${other}) đang dùng cơ sở dữ liệu này. Nếu chắc chắn không còn máy chủ nào chạy, hãy xóa tệp ${lockFile(dbPath)}.`);
  writeFileSync(lockFile(dbPath), String(process.pid));
  return () => rmSync(lockFile(dbPath), { force: true });
}
