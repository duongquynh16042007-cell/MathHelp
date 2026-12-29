'use strict';
const path = require('node:path');
const express = require('express');
const helmet = require('helmet');
const { createSession } = require('./session');
const { requireCsrf } = require('./middleware/csrf');
const { createLimiters } = require('./middleware/rate-limits');
const { notFound, errorHandler } = require('./middleware/error-handler');

/** Tạo ứng dụng nhưng chưa mở cổng, nhờ vậy test có thể dùng trực tiếp. */
function createApp({ pool, config }) {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', config.trustProxy);

  app.use(helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],                    // chỉ chạy tệp .js của chính trang
        styleSrc: ["'self'", "'unsafe-inline'"],  // giao diện gốc dùng nhiều thuộc tính style="..."
        fontSrc: ["'self'"],
        imgSrc: ["'self'", 'data:', 'blob:'],
        connectSrc: ["'self'"],
        objectSrc: ["'none'"],
        frameAncestors: ["'none'"],
        upgradeInsecureRequests: null             // để http://127.0.0.1 hoạt động
      }
    }
  }));

  // 1) API. Phiên chỉ gắn vào /api nên tệp tĩnh vẫn mở được khi DB gặp sự cố.
  const { store, middleware: sessionMiddleware } = createSession({ pool, config });
  const limiters = createLimiters(config.limits);
  const api = express.Router();
  api.use((req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  });
  api.use(require('./routes/health')({ pool }));
  api.use(sessionMiddleware);
  api.use(requireCsrf);
  api.use('/me/import', express.json({ limit: '1mb' }));
  api.use(express.json({ limit: '32kb' }));
  api.use('/auth', require('./routes/auth')({ pool, limiters, config }));
  api.use('/me', require('./routes/me')({ pool, limiters }));
  api.use(require('./routes/public')({ pool, limiters }));
  api.use(notFound);
  app.use('/api/v1', api);
  app.use('/api', notFound);

  // 2) Giao diện: CHỈ thư mục public/. Mã server, đáp án, .env nằm ngoài nên không tải được.
  app.use(express.static(path.join(__dirname, '..', 'public'), { dotfiles: 'ignore' }));
  app.use((req, res) => res.status(404).type('text').send('404 - Không tìm thấy trang.'));

  app.use(errorHandler);
  return { app, close: () => store.close() };
}

module.exports = { createApp };
