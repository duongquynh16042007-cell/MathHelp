'use strict';
const express = require('express');
const { codeVersion } = require('../version');

// Đặt trước middleware phiên: phải trả lời được ngay cả khi DB đang hỏng.
module.exports = function healthRoutes({ pool }) {
  const router = express.Router();
  const version = codeVersion(); // tính một lần lúc bật: là bản mã đang chạy, không phải bản trên đĩa
  router.get('/health', async (req, res) => {
    try {
      await pool.query('SELECT 1');
      res.json({ status: 'ok', database: 'ok', version });
    } catch {
      res.status(503).json({ status: 'error', database: 'unreachable' });
    }
  });
  return router;
};
