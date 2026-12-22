'use strict';
// Ánh xạ tên trường trong JavaScript <-> tên cột trong PostgreSQL.
const COLUMNS = {
  theme: 'theme', accent: 'accent', animations: 'animations', motion3d: 'motion3d',
  tiltHover: 'tilt_hover', particles: 'particles', rotationSpeed: 'rotation_speed',
  fontScale: 'font_scale', readingWidth: 'reading_width', showSlideNotes: 'show_slide_notes'
};

function toSettings(row) {
  return Object.fromEntries(Object.entries(COLUMNS).map(([key, column]) => [key, row[column]]));
}

async function getSettings(db, userId) {
  const { rows } = await db.query('SELECT * FROM user_settings WHERE user_id = $1', [userId]);
  return toSettings(rows[0]);
}

/** Chỉ cập nhật các cột có trong patch, nên hai thiết bị đổi hai mục khác nhau không ghi đè nhau. */
async function updateSettings(db, userId, patch) {
  const keys = Object.keys(patch);
  if (!keys.length) return getSettings(db, userId);
  const assignments = keys.map((key, i) => `${COLUMNS[key]} = $${i + 2}`).join(', ');
  const { rows } = await db.query(
    `UPDATE user_settings SET ${assignments}, updated_at = now() WHERE user_id = $1 RETURNING *`,
    [userId, ...keys.map((key) => patch[key])]
  );
  return toSettings(rows[0]);
}

async function resetSettings(db, userId) {
  const assignments = Object.values(COLUMNS).map((column) => `${column} = DEFAULT`).join(', ');
  const { rows } = await db.query(
    `UPDATE user_settings SET ${assignments}, updated_at = now() WHERE user_id = $1 RETURNING *`, [userId]);
  return toSettings(rows[0]);
}

module.exports = { getSettings, updateSettings, resetSettings };
