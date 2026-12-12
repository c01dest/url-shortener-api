const express = require('express');
const path = require('path');
const LRUCache = require('./utils/lruCache');
const createAuthRouter = require('./routes/authRoutes');
const { createLinkApiRouter, createRedirectHandler } = require('./routes/linkRoutes');

function createApp({ repository, cacheCapacity = 100 } = {}) {
  const app = express();
  const cache = new LRUCache(cacheCapacity);

  app.set('trust proxy', true);
  app.use(express.json());
  app.use(express.static(path.join(__dirname, '../public')));

  // Проверка состояния сервиса
  app.get('/health', (req, res) => {
    res.status(200).json({
      status: 'ok',
      cacheSize: cache.size,
      timestamp: new Date().toISOString()
    });
  });

  // API маршруты
  app.use('/api', createAuthRouter(repository));
  app.use('/api', createLinkApiRouter(repository, cache));

  // Публичный редирект по короткому коду
  app.get('/:code', createRedirectHandler(repository, cache));

  // Централизованный обработчик ошибок
  app.use((err, req, res, next) => {
    console.error('[Server Error]:', err);
    res.status(500).json({ error: 'Внутренняя ошибка сервера' });
  });

  app.locals.cache = cache;
  return app;
}

module.exports = createApp;
