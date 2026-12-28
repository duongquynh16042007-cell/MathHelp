'use strict';
const express = require('express');
const v = require('../validation');
const { requireUser } = require('../middleware/require-user');
const users = require('../services/users');
const settings = require('../services/settings');
const progress = require('../services/progress');
const feedback = require('../services/feedback');
const backup = require('../services/backup');
const { AppError } = require('../errors');

module.exports = function meRoutes({ pool }) {
  const router = express.Router();
  router.use(requireUser(pool)); // mọi đường dẫn /me đều cần đăng nhập

  router.get('/', (req, res) => res.json({ user: req.user }));
  router.patch('/', async (req, res) => {
    const patch = v.parse(v.profilePatch, req.body);
    res.json({ user: await users.updateProfile(pool, req.user.id, patch) });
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
