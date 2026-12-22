import assert from 'node:assert/strict';
import { existsSync, readdirSync } from 'node:fs';
import { execFile } from 'node:child_process';
import { DatabaseSync } from 'node:sqlite';
import path from 'node:path';
import { promisify } from 'node:util';
import test from 'node:test';
import { applyMigrations, needsManualMigration, openDatabase, schemaVersion } from '../../server/db.mjs';
import { LATEST } from '../../server/migrations.mjs';
import { client, legacyDatabase, startServer, tempDir } from '../helpers.mjs';

const exec = promisify(execFile);
const root = path.resolve(import.meta.dirname, '../..');
const run = (dir, script, ...args) => exec(process.execPath, [path.join(root, 'scripts', script), ...args], {
  env: { ...process.env, DB_PATH: path.join(dir, 'app.sqlite'), BACKUP_DIR: path.join(dir, 'backups') }
});
const USERS = [
  { username: 'Lan', password: 'mat-khau-cua-lan', version: 7, state: { theme: 'dark', reduceMotion: true, currentChapter: 4, completed: { 1: true, 2: true, 3: false }, quizCorrect: { c1q1: true, ex3: true, 'la': true } } },
  { username: 'minh', password: 'mat-khau-cua-minh', version: 0, state: {} }
];

test('nâng cấp dữ liệu cũ, khởi động lại và phục hồi từ bản sao', async (t) => {
  const dir = tempDir(t);
  const file = path.join(dir, 'app.sqlite');
  legacyDatabase(file, USERS);

  const probe = openDatabase(file);
  assert.equal(needsManualMigration(probe), true, 'máy chủ phải từ chối tự nâng cấp dữ liệu có sẵn');
  probe.close();
  await run(dir, 'migrate.mjs');
  assert.equal(readdirSync(path.join(dir, 'backups')).length, 1);
  assert.match((await run(dir, 'migrate.mjs')).stdout, /mới nhất/);

  const check = async (srv) => {
    const lan = client(srv.base);
    const r = await lan.post('/api/login', { username: 'lan', password: USERS[0].password });
    assert.equal(r.status, 200);
    const { state, version } = r.data.progress;
    assert.deepEqual(state.completed, { 1: true, 2: true });
    assert.deepEqual(state.legacySolved, { c1q1: true, ex3: true });
    assert.equal(state.currentChapter, 4); assert.equal(state.theme, 'dark'); assert.equal(state.reduceMotion, true);
    assert.equal(version, 7);
    const res = (await lan.get('/api/results')).data;
    assert.equal(res.answers, 0, 'không tạo lịch sử giả');
    assert.equal(res.unverifiedSolved, 2);
    assert.equal(srv.db.prepare('SELECT count(*) n FROM users').get().n, 2);
    assert.equal(srv.db.prepare('SELECT count(*) n FROM question_versions').get().n, 36);
    return lan;
  };
  let srv = await startServer(t, { dbPath: file });
  await check(srv);
  assert.match(srv.db.prepare('SELECT password_hash h FROM users WHERE id = 1').get().h, /^scrypt\$/, 'băm lại sau khi đăng nhập');
  assert.equal((await client(srv.base).post('/api/login', { username: 'minh', password: 'sai' })).status, 401);
  await srv.stop();

  srv = await startServer(t, { dbPath: file });
  const lan = await check(srv);
  const backup = path.join(dir, 'ban-sao.sqlite');
  await run(dir, 'backup.mjs', backup);
  await lan.put('/api/progress', { ops: [{ type: 'complete', chapter: 9, value: true, base: 7, epoch: 1, client: 'x'.repeat(16), age: 0 }] });
  await srv.stop();

  await run(dir, 'restore.mjs', backup);
  srv = await startServer(t, { dbPath: file });
  await check(srv);
  await srv.stop();
  await assert.rejects(run(dir, 'restore.mjs', path.join(root, 'package.json')), /Lỗi/);
});

test('trạng thái ở bảng riêng và mật khẩu dạng muối:băm', (t) => {
  const file = path.join(tempDir(t), 'a.sqlite');
  const db = openDatabase(file);
  db.exec(`CREATE TABLE users (id INTEGER PRIMARY KEY, username TEXT, password_hash TEXT);
    CREATE TABLE progress (user_id INTEGER, state TEXT, version INTEGER);
    INSERT INTO users VALUES (5, 'an', 'abcd:${'ab'.repeat(64)}'); INSERT INTO progress VALUES (5, '{"completed":[1,2]}', 3);`);
  applyMigrations(db);
  assert.deepEqual(JSON.parse(db.prepare('SELECT state s FROM progress WHERE user_id = 5').get().s).completed, { 1: true, 2: true });
  db.close();
});

test('migration lỗi thì hoàn tác toàn bộ', (t) => {
  const file = path.join(tempDir(t), 'a.sqlite');
  legacyDatabase(file, USERS);
  let db = new DatabaseSync(file);
  db.exec(`UPDATE users SET state = '{hỏng' WHERE id = 2`);
  db.close();
  db = openDatabase(file);
  assert.throws(() => applyMigrations(db), /chưa bị thay đổi/);
  assert.equal(schemaVersion(db), 0);
  assert.equal(db.prepare('SELECT count(*) n FROM sessions').get().n, 2);
  db.close();
});

test('cơ sở dữ liệu trống tự tạo, chạy lại không nhân đôi', (t) => {
  const db = openDatabase(path.join(tempDir(t), 'a.sqlite'));
  assert.equal(needsManualMigration(db), false);
  applyMigrations(db); applyMigrations(db);
  assert.equal(schemaVersion(db), LATEST);
  assert.equal(db.prepare('SELECT count(*) n FROM question_versions').get().n, 36);
  db.close();
});

test('lệnh admin cấp và thu hồi quyền', async (t) => {
  const dir = tempDir(t);
  const srv = await startServer(t, { dbPath: path.join(dir, 'app.sqlite') });
  const c = client(srv.base);
  await c.post('/api/register', { username: 'giangvien', password: 'mat-khau-rat-dai' });
  await assert.rejects(run(dir, 'admin.mjs', 'grant', 'khong-co'), /Không có tài khoản/);
  await run(dir, 'admin.mjs', 'grant', 'GiangVien');
  assert.equal((await c.get('/api/admin/questions')).status, 200);
  await run(dir, 'admin.mjs', 'revoke', 'giangvien');
  assert.equal((await c.get('/api/admin/questions')).status, 403);
  assert.ok(existsSync(srv.file));
});
