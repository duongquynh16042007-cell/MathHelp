'use strict';
const argon2 = require('argon2');
const crypto = require('node:crypto');
const { withTransaction } = require('../db');
const { AppError } = require('../errors');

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
    viewMode: row.view_mode,
    avatar: row.avatar,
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

async function insertUser(client, input, passwordHash) {
  const base = usernameFromEmail(input.email);
  for (let attempt = 0; attempt < 8; attempt++) {
    const username = attempt === 0 ? base : base + '-' + crypto.randomInt(1000, 1000000);
    // Trùng username: DO NOTHING trả 0 dòng, thử hậu tố khác. Trùng email: PostgreSQL ném lỗi 23505.
    const { rows } = await client.query(
      `INSERT INTO users (email, username, password_hash, full_name, view_mode, avatar, goal, focus_chapters)
       VALUES ($1, $2, $3, $4, COALESCE($5, 'student'), COALESCE($6, 'cyan-prism'),
               COALESCE($7, 'Nắm vững trọng tâm Bài 9, 10, 11, 13'),
               COALESCE($8::smallint[], '{9,10,11,13}'))
       ON CONFLICT (username) DO NOTHING
       RETURNING *`,
      [input.email, username, passwordHash, input.fullName, input.viewMode ?? null, input.avatar ?? null,
        input.goal || null, input.focusChapters ?? null]
    );
    if (rows[0]) return rows[0];
  }
  throw new Error('Không sinh được username duy nhất.');
}

/** Dùng chung cho cả form đăng ký nhanh và trình tạo tài khoản 3 bước. */
async function registerUser(pool, input) {
  const passwordHash = await argon2.hash(input.password, HASH_OPTIONS);
  try {
    return await withTransaction(pool, async (client) => {
      const row = await insertUser(client, input, passwordHash);
      await client.query(
        `INSERT INTO user_settings (user_id, theme, accent)
         VALUES ($1, COALESCE($2, 'light'), COALESCE($3, 'coral'))`,
        [row.id, input.preferredTheme ?? null, input.preferredAccent ?? null]
      );
      await client.query('INSERT INTO learning_state (user_id) VALUES ($1)', [row.id]);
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

async function updateProfile(db, userId, patch) {
  const keys = Object.keys(patch);
  // Tên cột lấy từ bảng ánh xạ cố định, giá trị đi qua tham số $n: không có chỗ cho SQL injection.
  const assignments = keys.map((key, i) => `${PROFILE_COLUMNS[key]} = $${i + 2}`).join(', ');
  const { rows } = await db.query(
    `UPDATE users SET ${assignments}, updated_at = now() WHERE id = $1 RETURNING *`,
    [userId, ...keys.map((key) => patch[key])]
  );
  return toPublicUser(rows[0]);
}

module.exports = { findById, registerUser, authenticate, updateProfile, usernameFromEmail };
