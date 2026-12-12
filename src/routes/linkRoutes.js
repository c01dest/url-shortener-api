const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');
const { encodeBase62 } = require('../utils/base62');

const RESERVED_CODES = new Set(['api', 'health', 'favicon.ico']);
const ALIAS_REGEX = /^[a-zA-Z0-9_-]{3,32}$/;

function isValidHttpUrl(rawUrl) {
  if (typeof rawUrl !== 'string' || rawUrl.trim().length === 0) {
    return false;
  }
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function buildBaseUrl(req) {
  if (process.env.BASE_URL) {
    return process.env.BASE_URL.replace(/\/+$/, '');
  }
  return `${req.protocol}://${req.get('host')}`;
}

function createLinkApiRouter(repository, cache) {
  const router = express.Router();

  // Все эндпоинты управления ссылками требуют JWT-авторизации
  router.use(authMiddleware);

  // POST /api/shorten
  router.post('/shorten', async (req, res, next) => {
    try {
      const { url, alias, ttlHours } = req.body || {};

      if (!isValidHttpUrl(url)) {
        return res.status(400).json({ error: 'Некорректный URL. Допускаются только http:// и https://' });
      }

      let expiresAt = null;
      if (ttlHours !== undefined && ttlHours !== null && ttlHours !== '') {
        const hours = Number(ttlHours);
        if (!Number.isFinite(hours) || hours <= 0 || hours > 87600) {
          return res.status(400).json({ error: 'ttlHours должен быть положительным числом часов' });
        }
        expiresAt = new Date(Date.now() + hours * 3600 * 1000).toISOString();
      }

      let createdLink;
      if (alias !== undefined && alias !== null && String(alias).trim() !== '') {
        const customCode = String(alias).trim();
        if (!ALIAS_REGEX.test(customCode) || RESERVED_CODES.has(customCode.toLowerCase())) {
          return res.status(400).json({
            error: 'Кастомный алиас должен содержать 3–32 символа [a-zA-Z0-9_-] и не быть зарезервированным'
          });
        }

        const existing = await repository.findLinkByCode(customCode);
        if (existing) {
          return res.status(409).json({ error: 'Указанный короткий алиас уже занят' });
        }

        createdLink = await repository.createLink({
          userId: req.user.id,
          originalUrl: url.trim(),
          shortCode: customCode,
          isCustom: true,
          expiresAt
        });
      } else {
        // Генерация уникального Base62 кода на основе числового ID из последовательности БД
        let nextId = await repository.getNextLinkSequenceValue();
        let generatedCode = encodeBase62(nextId);

        while (RESERVED_CODES.has(generatedCode.toLowerCase()) || (await repository.findLinkByCode(generatedCode))) {
          nextId = await repository.getNextLinkSequenceValue();
          generatedCode = encodeBase62(nextId);
        }

        createdLink = await repository.createLinkWithId({
          id: nextId,
          userId: req.user.id,
          originalUrl: url.trim(),
          shortCode: generatedCode,
          isCustom: false,
          expiresAt
        });
      }

      // Прогреваем кэш созданной ссылкой
      cache.put(createdLink.short_code, {
        id: createdLink.id,
        originalUrl: createdLink.original_url,
        expiresAt: createdLink.expires_at
      });

      const baseUrl = buildBaseUrl(req);
      return res.status(201).json({
        id: createdLink.id,
        code: createdLink.short_code,
        shortUrl: `${baseUrl}/${createdLink.short_code}`,
        originalUrl: createdLink.original_url,
        isCustom: createdLink.is_custom,
        expiresAt: createdLink.expires_at,
        createdAt: createdLink.created_at
      });
    } catch (err) {
      if (err && err.code === '23505') {
        return res.status(409).json({ error: 'Указанный короткий код уже существует' });
      }
      return next(err);
    }
  });

  // GET /api/links
  router.get('/links', async (req, res, next) => {
    try {
      const links = await repository.getUserLinks(req.user.id);
      const baseUrl = buildBaseUrl(req);

      return res.status(200).json({
        links: links.map((l) => ({
          id: l.id,
          code: l.short_code,
          shortUrl: `${baseUrl}/${l.short_code}`,
          originalUrl: l.original_url,
          isCustom: l.is_custom,
          totalClicks: l.total_clicks,
          expiresAt: l.expires_at,
          createdAt: l.created_at
        }))
      });
    } catch (err) {
      return next(err);
    }
  });

  // GET /api/links/:code/stats
  router.get('/links/:code/stats', async (req, res, next) => {
    try {
      const { code } = req.params;
      const link = await repository.findLinkByCode(code);

      if (!link) {
        return res.status(404).json({ error: 'Ссылка не найдена' });
      }
      if (link.user_id !== req.user.id) {
        return res.status(403).json({ error: 'Доступ запрещен: вы не являетесь владельцем ссылки' });
      }

      const stats = await repository.getLinkStats(link.id);
      const baseUrl = buildBaseUrl(req);

      return res.status(200).json({
        code: link.short_code,
        shortUrl: `${baseUrl}/${link.short_code}`,
        originalUrl: link.original_url,
        expiresAt: link.expires_at,
        totalClicks: stats.totalClicks,
        recentClicks: stats.recentClicks
      });
    } catch (err) {
      return next(err);
    }
  });

  // DELETE /api/links/:code
  router.delete('/links/:code', async (req, res, next) => {
    try {
      const { code } = req.params;
      const link = await repository.findLinkByCode(code);

      if (!link) {
        return res.status(404).json({ error: 'Ссылка не найдена' });
      }
      if (link.user_id !== req.user.id) {
        return res.status(403).json({ error: 'Доступ запрещен: вы не являетесь владельцем ссылки' });
      }

      await repository.deleteLinkById(link.id);
      // Обязательная инвалидация LRU-кэша при удалении ссылки
      cache.delete(code);

      return res.status(200).json({ message: 'Ссылка успешно удалена', code });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}

function createRedirectHandler(repository, cache) {
  return async function redirectHandler(req, res, next) {
    try {
      const { code } = req.params;

      // 1. Поиск в LRU-кэше
      let cached = cache.get(code);
      if (!cached) {
        // 2. Cache miss -> обращение к БД
        const link = await repository.findLinkByCode(code);
        if (!link) {
          return res.status(404).json({ error: 'Короткая ссылка не найдена' });
        }
        cached = {
          id: link.id,
          originalUrl: link.original_url,
          expiresAt: link.expires_at
        };
        cache.put(code, cached);
      }

      // 3. Проверка срока жизни (TTL)
      if (cached.expiresAt && new Date(cached.expiresAt) <= new Date()) {
        cache.delete(code);
        return res.status(410).json({ error: 'Срок действия короткой ссылки истек (410 Gone)' });
      }

      // 4. Фиксация перехода (время, IP-адрес, User-Agent)
      const forwarded = req.headers['x-forwarded-for'];
      const ipAddress = forwarded
        ? String(forwarded).split(',')[0].trim()
        : req.socket?.remoteAddress || req.ip || 'unknown';
      const userAgent = req.headers['user-agent'] || 'unknown';

      await repository.recordClick({
        linkId: cached.id,
        ipAddress,
        userAgent
      });

      // 5. HTTP-редирект 302 Found
      return res.redirect(302, cached.originalUrl);
    } catch (err) {
      return next(err);
    }
  };
}

module.exports = {
  createLinkApiRouter,
  createRedirectHandler
};
