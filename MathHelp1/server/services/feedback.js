'use strict';
const toFeedback = (row) => ({
  id: row.id, name: row.name, topic: row.topic, message: row.message, createdAt: row.created_at.toISOString()
});

async function createFeedback(db, userId, { name, topic, message }) {
  const { rows } = await db.query(
    'INSERT INTO feedback (user_id, name, topic, message) VALUES ($1, $2, $3, $4) RETURNING *',
    [userId, name, topic, message]);
  return toFeedback(rows[0]);
}

async function listOwnFeedback(db, userId) {
  const { rows } = await db.query(
    'SELECT * FROM feedback WHERE user_id = $1 ORDER BY created_at DESC, id DESC LIMIT 15', [userId]);
  return rows.map(toFeedback);
}

module.exports = { createFeedback, listOwnFeedback };
