'use strict';
const express = require('express');

// Đặt trước middleware phiên: phải trả lời được ngay cả khi DB đang hỏng.
module.exports = function healthRoutes({ pool }) {
  const router = express.Router();
  router.get('/health', async (req, res) => {
    try {
      await pool.query('SELECT 1');
      res.json({ status: 'ok', database: 'ok' });
    } catch {
      res.status(503).json({ status: 'error', database: 'unreachable' });
    }
  });
  return router;
};
