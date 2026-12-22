import { createHash, randomBytes } from 'node:crypto';
import { transaction } from './db.mjs';
import { ApiError, badRequest } from './errors.mjs';
import { usernameKey } from './migrations.mjs';
import { hashPassword, verifyPassword } from './passwords.mjs';
import * as v from './validate.mjs';

const tokenHash = (token) => createHash('sha256').update(token).digest('hex');

export function createAuth(db, { now, sessionDays, progress }) {
  const ttl = sessionDays * 86400_000;
  const byKey = db.prepare('SELECT * FROM users WHERE username_key = ?');
  const publicUser = (u) => ({ id: u.id, username: u.username, role: u.role });

  function openSession(userId) {
    const token = randomBytes(32).toString('base64url');
    db.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(now());
    db.prepare('INSERT INTO sessions (token_hash, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)').run(tokenHash(token), userId, now(), now() + ttl);
    return token;
  }
  function newPassword(value, username, name = 'Mật khẩu') {
    const pw = v.string(value, name, { min: 8, max: 128 });
    if (usernameKey(pw) === usernameKey(username)) throw badRequest(`${name} không được trùng tên đăng nhập.`);
    if (/^(.)\1*$/u.test(pw)) throw badRequest(`${name} không được chỉ gồm một ký tự lặp lại.`);
    return pw;
  }
  const wrongLogin = () => new ApiError(401, 'BAD_CREDENTIALS', 'Tên đăng nhập hoặc mật khẩu không đúng.');

  return {
    publicUser,
    session(token) {
      if (!token) return null;
      const row = db.prepare(`SELECT u.*, s.token_hash FROM sessions s JOIN users u ON u.id = s.user_id
        WHERE s.token_hash = ? AND s.expires_at > ?`).get(tokenHash(token), now());
      return row || null;
    },
    async register(body) {
      v.object(body);
      const username = v.string(body.username, 'Tên đăng nhập', { min: 3, max: 32 }).normalize('NFC');
      if (!/^[\p{L}\p{N}][\p{L}\p{M}\p{N}._-]*$/u.test(username)) {
        throw badRequest('Tên đăng nhập chỉ gồm chữ, số, dấu chấm, gạch ngang, gạch dưới và bắt đầu bằng chữ hoặc số.');
      }
      const password = newPassword(body.password, username);
      const taken = () => new ApiError(409, 'USERNAME_TAKEN', 'Tên đăng nhập này đã có người dùng.');
      if (byKey.get(usernameKey(username))) throw taken();
      const hash = await hashPassword(password);
      return transaction(db, () => {
        if (byKey.get(usernameKey(username))) throw taken();
        const id = Number(db.prepare('INSERT INTO users (username, username_key, password_hash, created_at) VALUES (?, ?, ?, ?)')
          .run(username, usernameKey(username), hash, now()).lastInsertRowid);
        progress.init(id);
        return { user: { id, username, role: 'student' }, token: openSession(id) };
      });
    },
    async login(body, oldToken) {
      v.object(body);
      const username = v.string(body.username, 'Tên đăng nhập', { min: 1, max: 200 });
      const password = v.string(body.password, 'Mật khẩu', { min: 1, max: 1024 });
      const user = byKey.get(usernameKey(username));
      const { ok, needsRehash } = await verifyPassword(password, user ? user.password_hash : null);
      if (!ok) throw wrongLogin();
      const upgraded = needsRehash ? await hashPassword(password) : null;
      return transaction(db, () => {
        // Mật khẩu có thể vừa bị đổi trong lúc đang băm.
        const fresh = db.prepare('SELECT * FROM users WHERE id = ?').get(user.id);
        if (!fresh || fresh.password_hash !== user.password_hash) throw wrongLogin();
        if (upgraded) db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(upgraded, user.id);
        if (oldToken) db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash(oldToken));
        return { user: publicUser(user), token: openSession(user.id) };
      });
    },
    logout(token) { if (token) db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash(token)); },
    logoutAll(userId) { db.prepare('DELETE FROM sessions WHERE user_id = ?').run(userId); },
    /** Đổi mật khẩu thu hồi mọi phiên và cấp phiên mới cho thiết bị hiện tại. */
    async changePassword(user, body) {
      v.object(body);
      const current = v.string(body.currentPassword, 'Mật khẩu hiện tại', { min: 1, max: 1024 });
      const next = newPassword(body.newPassword, user.username, 'Mật khẩu mới');
      const { ok } = await verifyPassword(current, user.password_hash);
      if (!ok) throw new ApiError(403, 'WRONG_PASSWORD', 'Mật khẩu hiện tại không đúng.');
      if (current === next) throw badRequest('Mật khẩu mới phải khác mật khẩu hiện tại.');
      const hash = await hashPassword(next);
      return transaction(db, () => {
        const done = db.prepare('UPDATE users SET password_hash = ?, password_changed_at = ? WHERE id = ? AND password_hash = ?')
          .run(hash, now(), user.id, user.password_hash);
        if (!done.changes) throw new ApiError(409, 'PASSWORD_CHANGED', 'Mật khẩu vừa được đổi ở nơi khác. Hãy đăng nhập lại.');
        db.prepare('DELETE FROM sessions WHERE user_id = ?').run(user.id);
        return openSession(user.id);
      });
    }
  };
}
