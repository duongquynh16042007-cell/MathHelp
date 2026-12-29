'use strict';
const toFeedback = (row) => ({
  id: row.id, name: row.name, topic: row.topic, message: row.message, createdAt: row.created_at.toISOString()
});

async function createFeedback(db, userId, { name, topic, message }) {
  // Tài khoản khách dùng chung: lưu như người chưa đăng nhập để các khách không đọc được góp ý của nhau.
  const { rows } = await db.query(
    `INSERT INTO feedback (user_id, name, topic, message)
     VALUES ((SELECT id FROM users WHERE id = $1 AND NOT is_guest), $2, $3, $4) RETURNING *`,
    [userId, name, topic, message]);
  return toFeedback(rows[0]);
}

async function listOwnFeedback(db, userId) {
  const { rows } = await db.query(
    'SELECT * FROM feedback WHERE user_id = $1 ORDER BY created_at DESC, id DESC LIMIT 15', [userId]);
  return rows.map(toFeedback);
}

module.exports = { createFeedback, listOwnFeedback };
