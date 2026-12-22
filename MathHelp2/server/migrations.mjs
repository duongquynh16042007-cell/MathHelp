// Mỗi migration chạy đúng một lần, trong giao dịch; phiên bản lưu ở PRAGMA user_version.
import { emptyState } from './progress.mjs';

export class MigrationError extends Error {}

const SCHEMA_1 = `
CREATE TABLE users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT NOT NULL,
  username_key TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'admin')),
  created_at INTEGER NOT NULL,
  password_changed_at INTEGER
);
CREATE TABLE sessions (
  token_hash TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);
CREATE INDEX sessions_user ON sessions(user_id);
CREATE TABLE progress (
  user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  state TEXT NOT NULL,
  version INTEGER NOT NULL DEFAULT 1,
  epoch INTEGER NOT NULL DEFAULT 1,
  updated_at INTEGER NOT NULL
);
CREATE TABLE guest_imports (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  fingerprint TEXT NOT NULL,
  decision TEXT NOT NULL CHECK (decision IN ('imported', 'declined')),
  at INTEGER NOT NULL,
  PRIMARY KEY (user_id, fingerprint)
);`;

const SCHEMA_2 = `
CREATE TABLE question_versions (
  question_id TEXT NOT NULL,
  version INTEGER NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('chapter', 'exam')),
  chapter INTEGER NOT NULL,
  position INTEGER NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('draft', 'review', 'approved', 'published', 'archived')),
  was_published INTEGER NOT NULL DEFAULT 0,
  body TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  published_at INTEGER,
  PRIMARY KEY (question_id, version)
);
CREATE UNIQUE INDEX one_published ON question_versions(question_id) WHERE status = 'published';
CREATE TRIGGER published_body_is_immutable BEFORE UPDATE OF body ON question_versions
WHEN OLD.was_published = 1 AND NEW.body <> OLD.body
BEGIN SELECT RAISE(ABORT, 'published version is immutable'); END;
CREATE TRIGGER published_version_is_kept BEFORE DELETE ON question_versions
WHEN OLD.was_published = 1
BEGIN SELECT RAISE(ABORT, 'published version is kept'); END;
CREATE TABLE exams (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  request_id TEXT NOT NULL,
  payload TEXT NOT NULL,
  correct INTEGER NOT NULL,
  blank INTEGER NOT NULL,
  total INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  UNIQUE (user_id, request_id)
);
CREATE TABLE attempts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  exam_id INTEGER REFERENCES exams(id) ON DELETE CASCADE,
  request_id TEXT NOT NULL,
  question_id TEXT NOT NULL,
  question_version INTEGER NOT NULL,
  option_id TEXT,
  correct INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  UNIQUE (user_id, request_id, question_id),
  FOREIGN KEY (question_id, question_version) REFERENCES question_versions(question_id, version)
);
CREATE INDEX attempts_user ON attempts(user_id, id);`;

const SCHEMA_3 = `
CREATE TABLE content_audit (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  actor_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  question_id TEXT NOT NULL,
  version INTEGER NOT NULL,
  at INTEGER NOT NULL
);
CREATE TABLE tutor_usage (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  day TEXT NOT NULL,
  count INTEGER NOT NULL,
  PRIMARY KEY (user_id, day)
);`;

const columnsOf = (db, table) => db.prepare(`SELECT name FROM pragma_table_info(?)`).all(table).map((c) => c.name);
const pick = (cols, names) => names.find((n) => cols.includes(n));

/** Bản cũ chưa đánh số phiên bản: có bảng users nhưng user_version = 0. */
export function isLegacy(db) {
  return db.prepare('PRAGMA user_version').get().user_version === 0 && columnsOf(db, 'users').length > 0;
}

function readLegacyUsers(db) {
  const cols = columnsOf(db, 'users');
  const c = {
    id: pick(cols, ['id', 'user_id']),
    username: pick(cols, ['username', 'user_name', 'name', 'login']),
    hash: pick(cols, ['password_hash', 'passwordHash', 'pass_hash', 'hash', 'password']),
    salt: pick(cols, ['salt', 'password_salt', 'passwordSalt', 'pass_salt']),
    state: pick(cols, ['state', 'state_json', 'progress']),
    version: pick(cols, ['version', 'state_version']),
    created: pick(cols, ['created_at', 'createdAt', 'created'])
  };
  if (!c.id || !c.username || !c.hash) {
    throw new MigrationError('Không nhận ra cấu trúc bảng users của bản cũ (các cột: ' + cols.join(', ') + '). Dữ liệu chưa bị thay đổi.');
  }
  const q = (n) => '"' + n + '"';
  const sel = Object.entries(c).filter(([, v]) => v).map(([k, v]) => `${q(v)} AS ${q(k)}`).join(', ');
  const users = db.prepare(`SELECT ${sel} FROM users ORDER BY ${q(c.id)}`).all();

  // Trạng thái có thể nằm ở bảng riêng.
  if (!c.state) {
    for (const table of ['progress', 'states', 'user_state']) {
      const tc = columnsOf(db, table);
      const uid = pick(tc, ['user_id', 'userId', 'id']);
      const st = pick(tc, ['state', 'state_json', 'data']);
      if (!uid || !st) continue;
      const ver = pick(tc, ['version']);
      const rows = db.prepare(`SELECT ${q(uid)} AS uid, ${q(st)} AS state${ver ? ', ' + q(ver) + ' AS version' : ''} FROM ${q(table)}`).all();
      const byUser = new Map(rows.map((r) => [String(r.uid), r]));
      for (const u of users) Object.assign(u, { state: byUser.get(String(u.id))?.state, version: byUser.get(String(u.id))?.version });
      return users;
    }
    throw new MigrationError('Không tìm thấy cột hoặc bảng chứa trạng thái học tập của bản cũ. Dữ liệu chưa bị thay đổi.');
  }
  return users;
}

function legacyPassword(user) {
  const raw = Buffer.isBuffer(user.hash) || user.hash instanceof Uint8Array ? Buffer.from(user.hash).toString('hex') : String(user.hash);
  let salt = user.salt instanceof Uint8Array ? Buffer.from(user.salt).toString('hex') : user.salt;
  if (salt) return 'legacy$' + JSON.stringify({ salt: String(salt), hash: raw });
  const parts = raw.split(/[:$.]/).filter(Boolean);
  if (parts.length < 2) throw new MigrationError(`Không nhận ra định dạng mật khẩu đã băm của tài khoản số ${user.id}. Dữ liệu chưa bị thay đổi.`);
  const hash = parts.pop();
  salt = parts.pop();
  const nums = parts.filter((x) => /^\d+$/.test(x)).map(Number);
  const params = nums.length === 3 ? { n: nums[0], r: nums[1], p: nums[2] } : {};
  return 'legacy$' + JSON.stringify({ salt, hash, ...params });
}

const idSet = (value, valid) => {
  const ids = Array.isArray(value) ? value : value && typeof value === 'object' ? Object.keys(value).filter((k) => value[k]) : [];
  return Object.fromEntries(ids.map(String).filter(valid).map((id) => [id, true]));
};
export function legacyState(json, userId) {
  let old = {};
  if (json) {
    try { old = JSON.parse(json) || {}; } catch {
      throw new MigrationError(`Trạng thái học tập của tài khoản số ${userId} không phải JSON hợp lệ. Dữ liệu chưa bị thay đổi.`);
    }
  }
  const state = emptyState();
  const ch = Number(old.currentChapter);
  if (Number.isInteger(ch) && ch >= 1 && ch <= 13) { state.currentChapter = ch; state.started = ch > 1; }
  const step = Number(old.currentStep);
  if (Number.isInteger(step) && step >= 0 && step <= 5) { state.currentStep = step; state.started ||= step > 0; }
  state.theme = old.theme === 'dark' ? 'dark' : 'light';
  state.reduceMotion = Boolean(old.reduceMotion);
  state.completed = idSet(old.completed, (id) => /^\d+$/.test(id) && +id >= 1 && +id <= 13);
  state.legacySolved = idSet(old.quizCorrect, (id) => /^(c\d{1,2}q\d|ex\d{1,2})$/.test(id));
  return state;
}
function toMillis(v, fallback) {
  if (typeof v === 'number') return v < 1e11 ? Math.round(v * 1000) : Math.round(v);
  const t = Date.parse(v);
  return Number.isFinite(t) ? t : fallback;
}

export const usernameKey = (name) => name.normalize('NFKC').toLowerCase();

function migration1(db, now) {
  if (!isLegacy(db)) { db.exec(SCHEMA_1); return; }
  const users = readLegacyUsers(db);
  const passwords = users.map(legacyPassword);
  const states = users.map((u) => legacyState(u.state, u.id));
  const keys = new Set();
  for (const u of users) {
    const key = usernameKey(String(u.username));
    if (keys.has(key)) throw new MigrationError(`Tài khoản số ${u.id} trùng tên với tài khoản khác khi không phân biệt hoa thường. Dữ liệu chưa bị thay đổi.`);
    if (!Number.isInteger(u.id)) throw new MigrationError('Mã tài khoản của bản cũ không phải số nguyên nên chưa nâng cấp được. Dữ liệu chưa bị thay đổi.');
    keys.add(key);
  }
  // Phiên cũ không được chuyển sang: người dùng đăng nhập lại một lần sau nâng cấp.
  for (const t of ['sessions', 'progress', 'states', 'user_state', 'users']) db.exec(`DROP TABLE IF EXISTS "${t}"`);
  db.exec(SCHEMA_1);
  const addUser = db.prepare('INSERT INTO users (id, username, username_key, password_hash, created_at) VALUES (?, ?, ?, ?, ?)');
  const addState = db.prepare('INSERT INTO progress (user_id, state, version, epoch, updated_at) VALUES (?, ?, ?, 1, ?)');
  users.forEach((u, i) => {
    addUser.run(u.id, String(u.username), usernameKey(String(u.username)), passwords[i], toMillis(u.created, now));
    addState.run(u.id, JSON.stringify(states[i]), Math.max(1, Number(u.version) || 1), now);
  });
}

export const MIGRATIONS = [
  { version: 1, name: 'Tài khoản, phiên, tiến độ (gồm chuyển dữ liệu bản cũ)', up: migration1 },
  { version: 2, name: 'Phiên bản câu hỏi, lượt làm bài, đề tổng hợp', up: (db) => db.exec(SCHEMA_2) },
  { version: 3, name: 'Nhật ký học liệu và hạn mức gia sư', up: (db) => db.exec(SCHEMA_3) }
];
export const LATEST = MIGRATIONS.at(-1).version;
