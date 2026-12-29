'use strict';
const express = require('express');
const v = require('../validation');
const { requireUser, requireMember } = require('../middleware/require-user');
const users = require('../services/users');
const settings = require('../services/settings');
const progress = require('../services/progress');
const feedback = require('../services/feedback');
const backup = require('../services/backup');
const { AppError } = require('../errors');
const { MAX_AVATAR_BYTES } = require('../constants');

// Khách chỉ được ĐỌC các đường dẫn này; đường dẫn thêm sau mặc định bị chặn.
const GUEST_CAN_READ = ['/', '/settings', '/progress', '/feedback'];

module.exports = function meRoutes({ pool, limiters }) {
  const router = express.Router();
  router.use(requireUser(pool)); // mọi đường dẫn /me đều cần đăng nhập
  router.use((req, res, next) => (
    req.method === 'GET' && GUEST_CAN_READ.includes(req.path) ? next() : requireMember(req, res, next)));

  router.get('/', (req, res) => res.json({ user: req.user }));
  router.patch('/', async (req, res) => {
    const patch = v.parse(v.profilePatch, req.body);
    res.json({ user: await users.updateProfile(pool, req.user.id, patch) });
  });

  router.post('/password', limiters.password, async (req, res) => {
    await users.changePassword(pool, req.user.id, v.parse(v.passwordChange, req.body), req.sessionID);
    res.json({ ok: true });
  });

  // Ảnh chỉ chủ tài khoản xem được. Chỉ nhận JPEG: trình duyệt đã vẽ lại ảnh thành JPEG trước khi gửi.
  router.get('/avatar', async (req, res) => {
    const image = await users.getAvatarPhoto(pool, req.user.id);
    if (!image) throw new AppError(404, 'NO_AVATAR', 'Bạn chưa tải ảnh đại diện.');
    res.set('Cache-Control', 'private, no-cache').type('image/jpeg').send(image);
  });
  router.put('/avatar', express.raw({ type: 'image/jpeg', limit: MAX_AVATAR_BYTES }), async (req, res) => {
    const image = req.body;
    if (!Buffer.isBuffer(image) || image.length < 4 || image.readUIntBE(0, 3) !== 0xffd8ff) {
      throw new AppError(400, 'INVALID_IMAGE', 'Tệp gửi lên không phải ảnh JPEG.');
    }
    res.json({ user: await users.saveAvatarPhoto(pool, req.user.id, image) });
  });

  router.get('/settings', async (req, res) => res.json({ settings: await settings.getSettings(pool, req.user.id) }));
  router.patch('/settings', async (req, res) => {
    const patch = v.parse(v.settingsPatchRequest, req.body);
    res.json({ settings: await settings.updateSettings(pool, req.user.id, patch) });
  });
  router.delete('/settings', async (req, res) => {
    res.json({ settings: await settings.resetSettings(pool, req.user.id) });
  });

  router.get('/progress', async (req, res) => res.json(await progress.getProgress(pool, req.user.id)));
  router.put('/progress/lessons/:id', async (req, res) => {
    const lessonId = v.lessonId.safeParse(Number(req.params.id));
    if (!lessonId.success) throw new AppError(404, 'LESSON_NOT_FOUND', 'Không tìm thấy bài học này.');
    const input = v.parse(v.lessonAction, req.body);
    res.json(input.action === 'open'
      ? await progress.openLesson(pool, req.user.id, lessonId.data)
      : await progress.setLessonStatus(pool, req.user.id, lessonId.data, input.status));
  });
  router.delete('/progress', async (req, res) => res.json(await progress.resetProgress(pool, req.user.id)));

  router.get('/feedback', async (req, res) => {
    res.json({ items: await feedback.listOwnFeedback(pool, req.user.id) });
  });

  router.get('/export', async (req, res) => res.json(await backup.exportData(pool, req.user.id)));
  router.post('/import', async (req, res) => {
    res.json(await backup.importData(pool, req.user.id, v.parse(v.importRequest, req.body)));
  });

  return router;
};
