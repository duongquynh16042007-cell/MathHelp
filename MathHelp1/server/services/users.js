'use strict';
const argon2 = require('argon2');
const crypto = require('node:crypto');
const { withTransaction } = require('../db');
const { AppError } = require('../errors');
const { GUEST_LESSON_ID, DEFAULT_LAST_LESSON_ID } = require('../constants');

// Argon2id với tham số theo khuyến nghị OWASP (19 MiB, 2 vòng, 1 luồng).
const HASH_OPTIONS = { type: argon2.argon2id, memoryCost: 19456, timeCost: 2, parallelism: 1 };

/** Chỉ những trường này được phép ra khỏi server; password_hash không bao giờ có mặt. */
function toPublicUser(row) {
  return {
    id: row.id,
    fullName: row.full_name,
    email: row.email,
    username: row.username,
    role: row.role,
    isGuest: row.is_guest, // tài khoản khách dùng chung: chỉ đọc một bài
    viewMode: row.view_mode,
    avatar: row.avatar,
    // null = đang dùng avatar có sẵn. v đổi mỗi lần tải ảnh mới nên trình duyệt không hiện nhầm ảnh cũ.
    avatarUrl: row.avatar_photo_at ? 'api/v1/me/avatar?v=' + row.avatar_photo_at.getTime() : null,
    hasPassword: row.password_hash !== null, // false = tài khoản chỉ đăng nhập bằng Google
    goal: row.goal,
    focusChapters: row.focus_chapters,
    createdAt: row.created_at.toISOString()
  };
}

async function findById(db, id) {
  const { rows } = await db.query('SELECT * FROM users WHERE id = $1', [id]);
  return rows[0] ? toPublicUser(rows[0]) : null;
}

/** "Minh.Anh+k65@truong.edu.vn" -> "minh.anhk65". Luôn thỏa CHECK của cột username. */
function usernameFromEmail(email) {
  const base = email.split('@')[0].replace(/[^a-z0-9._-]/g, '').replace(/^[^a-z0-9]+/, '').slice(0, 30);
  return base.length >= 3 ? base : ('hocvien' + base);
}

async function insertUser(client, input, { passwordHash = null, googleSub = null, isGuest = false }) {
  const base = usernameFromEmail(input.email);
  for (let attempt = 0; attempt < 8; attempt++) {
    const username = attempt === 0 ? base : base + '-' + crypto.randomInt(1000, 1000000);
    // Trùng username: DO NOTHING trả 0 dòng, thử hậu tố khác. Trùng email: PostgreSQL ném lỗi 23505.
    const { rows } = await client.query(
      `INSERT INTO users (email, username, password_hash, full_name, view_mode, avatar, goal, focus_chapters, google_sub, is_guest)
       VALUES ($1, $2, $3, $4, COALESCE($5, 'student'), COALESCE($6, 'cyan-prism'),
               COALESCE($7, 'Nắm vững trọng tâm Bài 9, 10, 11, 13'),
               COALESCE($8::smallint[], '{9,10,11,13}'), $9, $10)
       ON CONFLICT (username) DO NOTHING
       RETURNING *`,
      [input.email, username, passwordHash, input.fullName, input.viewMode ?? null, input.avatar ?? null,
        input.goal || null, input.focusChapters ?? null, googleSub, isGuest]
    );
    if (rows[0]) return rows[0];
  }
  throw new Error('Không sinh được username duy nhất.');
}

/** Tạo tài khoản kèm cài đặt và trạng thái học. login = { passwordHash } hoặc { googleSub }, thêm isGuest nếu là tài khoản khách. */
async function createAccount(pool, input, login) {
  try {
    return await withTransaction(pool, async (client) => {
      const row = await insertUser(client, input, login);
      await client.query(
        `INSERT INTO user_settings (user_id, theme, accent)
         VALUES ($1, COALESCE($2, 'light'), COALESCE($3, 'coral'))`,
        [row.id, input.preferredTheme ?? null, input.preferredAccent ?? null]
      );
      await client.query('INSERT INTO learning_state (user_id, last_lesson_id) VALUES ($1, $2)',
        [row.id, login.isGuest ? GUEST_LESSON_ID : DEFAULT_LAST_LESSON_ID]);
      return toPublicUser(row);
    });
  } catch (err) {
    // Ràng buộc UNIQUE của DB quyết định, nên hai người đăng ký cùng email cùng lúc vẫn chỉ một người thành công.
    if (err.code === '23505' && err.constraint === 'users_email_key') {
      const message = 'Email này đã được đăng ký. Hãy chuyển sang trang Đăng nhập.';
      throw new AppError(409, 'EMAIL_TAKEN', message, { email: message });
    }
    throw err;
  }
}

/** Từ form đăng ký; avatar, mục tiêu, bài ưu tiên là tùy chọn. */
async function registerUser(pool, input) {
  return createAccount(pool, input, { passwordHash: await argon2.hash(input.password, HASH_OPTIONS) });
}

// Mật khẩu này được công khai trong README: ai cũng dùng được, và máy chủ không cho khách ghi gì.
const GUEST = { email: 'khach@mathhelp.local', fullName: 'Khách tham quan', password: 'khach123' };

async function guestRow(db) {
  return (await db.query('SELECT * FROM users WHERE is_guest')).rows[0];
}

/** Tạo tài khoản khách nếu chưa có. Email đã thuộc về một tài khoản thường thì giữ nguyên tài khoản đó. */
async function ensureGuest(pool, log) {
  if (await guestRow(pool)) return;
  try {
    await createAccount(pool, GUEST, { passwordHash: await argon2.hash(GUEST.password, HASH_OPTIONS), isGuest: true });
    log('Đã tạo tài khoản khách ' + GUEST.email + '.');
  } catch (err) {
    if (err.code !== 'EMAIL_TAKEN' && err.code !== '23505') throw err;
    if (await guestRow(pool)) return; // tiến trình khác vừa tạo xong
    log('CẢNH BÁO: chưa tạo được tài khoản khách vì ' + GUEST.email + ' đã là tài khoản thường.');
  }
}

async function findGuest(pool) {
  const row = await guestRow(pool);
  if (!row) throw new AppError(503, 'GUEST_OFF', 'Máy chủ này chưa có tài khoản khách. Hãy đăng ký miễn phí để vào học.');
  return toPublicUser(row);
}

/** Tên Google có thể trống hoặc quá dài so với quy định 2–80 ký tự của ta. */
function displayName(name, email) {
  const clean = [...String(name ?? '').replaceAll('\u0000', '').normalize('NFC').trim()].slice(0, 80).join('').trim();
  return [...clean].length >= 2 ? clean : usernameFromEmail(email);
}

/**
 * Người đã từng vào bằng Google thì trả tài khoản cũ, chưa có thì tạo mới.
 * Email đã đăng ký bằng mật khẩu thì KHÔNG tự gộp: ta chưa xác minh email lúc đăng ký,
 * nên người lạ có thể đã đăng ký trước bằng email của nạn nhân để chờ dùng chung tài khoản.
 */
async function signInWithGoogle(pool, { sub, email, name }) {
  const find = async () => (await pool.query('SELECT * FROM users WHERE google_sub = $1', [sub])).rows[0];
  const existing = await find();
  if (existing) return toPublicUser(existing);
  const key = email.trim().toLowerCase();
  try {
    return await createAccount(pool, { email: key, fullName: displayName(name, key) }, { googleSub: sub });
  } catch (err) {
    // Bấm hai lần cùng lúc: lần kia vừa tạo xong thì dùng luôn tài khoản đó.
    const created = err.code === 'EMAIL_TAKEN' || err.code === '23505' ? await find() : null;
    if (created) return toPublicUser(created);
    throw err;
  }
}

let dummyHash;
async function authenticate(pool, identifier, password) {
  const key = identifier.trim().toLowerCase();
  const column = key.includes('@') ? 'email' : 'username'; // username không thể chứa @
  const { rows } = await pool.query(`SELECT * FROM users WHERE ${column} = $1`, [key]);
  // Không có tài khoản vẫn so với một hash giả để thời gian phản hồi không tiết lộ email nào tồn tại.
  dummyHash ??= argon2.hash(crypto.randomBytes(16).toString('hex'), HASH_OPTIONS);
  const matches = await argon2.verify(rows[0]?.password_hash ?? await dummyHash, password);
  if (!rows[0] || !matches) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Email/tên đăng nhập hoặc mật khẩu không đúng.');
  }
  return toPublicUser(rows[0]);
}

const PROFILE_COLUMNS = {
  fullName: 'full_name', viewMode: 'view_mode', avatar: 'avatar', goal: 'goal', focusChapters: 'focus_chapters'
};

/** Đổi mật khẩu rồi đăng xuất mọi thiết bị khác; phiên đang dùng (keepSessionId) được giữ. */
async function changePassword(pool, userId, { currentPassword, newPassword }, keepSessionId) {
  const { rows } = await pool.query('SELECT password_hash FROM users WHERE id = $1', [userId]);
  const oldHash = rows[0].password_hash;
  if (oldHash === null) {
    throw new AppError(409, 'NO_PASSWORD', 'Tài khoản này đăng nhập bằng Google nên không có mật khẩu để đổi.');
  }
  if (!await argon2.verify(oldHash, currentPassword)) {
    const message = 'Mật khẩu cũ không đúng.';
    throw new AppError(400, 'WRONG_PASSWORD', message, { currentPassword: message });
  }
  const newHash = await argon2.hash(newPassword, HASH_OPTIONS);
  await withTransaction(pool, async (client) => {
    // So lại hash cũ: hai yêu cầu đổi cùng lúc thì chỉ một yêu cầu thành công.
    const { rowCount } = await client.query(
      'UPDATE users SET password_hash = $2, updated_at = now() WHERE id = $1 AND password_hash = $3', [userId, newHash, oldHash]);
    if (!rowCount) throw new AppError(409, 'PASSWORD_CHANGED', 'Mật khẩu vừa được đổi ở nơi khác. Hãy thử lại.');
    await client.query("DELETE FROM sessions WHERE sess->>'userId' = $1 AND sid <> $2", [userId, keepSessionId]);
  });
}

async function saveAvatarPhoto(pool, userId, image) {
  return withTransaction(pool, async (client) => {
    await client.query(
      `INSERT INTO user_avatars (user_id, image) VALUES ($1, $2)
       ON CONFLICT (user_id) DO UPDATE SET image = EXCLUDED.image`, [userId, image]);
    const { rows } = await client.query(
      'UPDATE users SET avatar_photo_at = clock_timestamp(), updated_at = now() WHERE id = $1 RETURNING *', [userId]);
    return toPublicUser(rows[0]);
  });
}

async function getAvatarPhoto(db, userId) {
  const { rows } = await db.query('SELECT image FROM user_avatars WHERE user_id = $1', [userId]);
  return rows[0]?.image ?? null;
}

async function updateProfile(pool, userId, patch) {
  const keys = Object.keys(patch);
  // Tên cột lấy từ bảng ánh xạ cố định, giá trị đi qua tham số $n: không có chỗ cho SQL injection.
  const assignments = keys.map((key, i) => `${PROFILE_COLUMNS[key]} = $${i + 2}`).join(', ');
  return withTransaction(pool, async (client) => {
    // Chọn một avatar có sẵn nghĩa là thôi dùng ảnh đã tải lên, nên xóa luôn ảnh đó.
    if (patch.avatar) await client.query('DELETE FROM user_avatars WHERE user_id = $1', [userId]);
    const { rows } = await client.query(
      `UPDATE users SET ${assignments}${patch.avatar ? ', avatar_photo_at = NULL' : ''}, updated_at = now()
        WHERE id = $1 RETURNING *`,
      [userId, ...keys.map((key) => patch[key])]
    );
    return toPublicUser(rows[0]);
  });
}

module.exports = { findById, ensureGuest, findGuest, registerUser, signInWithGoogle, authenticate, updateProfile, changePassword,
  saveAvatarPhoto, getAvatarPhoto, usernameFromEmail };
