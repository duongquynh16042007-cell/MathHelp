'use strict';
// Luyện tập cần đăng nhập; góp ý nằm ở trang chính nên khách cũng gửi được.
const express = require('express');
const v = require('../validation');
const { requireUser, requireMember } = require('../middleware/require-user');
const quizzes = require('../services/quizzes');
const feedback = require('../services/feedback');

module.exports = function publicRoutes({ pool, limiters }) {
  const router = express.Router();

  router.use('/quizzes', requireUser(pool), requireMember);
  router.get('/quizzes', (req, res) => res.json({ quizzes: quizzes.publicQuizzes }));
  router.get('/quizzes/:id/hint', (req, res) => res.json({ hint: quizzes.getQuiz(req.params.id).hint }));
  router.post('/quizzes/:id/attempts', async (req, res) => {
    const input = v.parse(v.attempt, req.body);
    res.json(await quizzes.submitAttempt(pool, req.user.id, req.params.id, input));
  });

  router.post('/feedback', limiters.feedback, async (req, res) => {
    const input = v.parse(v.feedback, req.body);
    res.status(201).json({ item: await feedback.createFeedback(pool, req.session.userId ?? null, input) });
  });

  return router;
};
