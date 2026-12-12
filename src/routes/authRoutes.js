const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

function createAuthRouter(repository) {
  const router = express.Router();

  // POST /api/register
  router.post('/register', async (req, res, next) => {
    try {
      const { login, password } = req.body || {};

      if (typeof login !== 'string' || login.trim().length < 3 || login.trim().length > 64) {
        return res.status(400).json({ error: 'Логин должен содержать от 3 до 64 символов' });
      }
      if (typeof password !== 'string' || password.length < 6) {
        return res.status(400).json({ error: 'Пароль должен содержать минимум 6 символов' });
      }

      const normalizedLogin = login.trim();
      const existing = await repository.findUserByLogin(normalizedLogin);
      if (existing) {
        return res.status(409).json({ error: 'Пользователь с таким логином уже существует' });
      }

      const passwordHash = await bcrypt.hash(password, 10);
      const user = await repository.createUser(normalizedLogin, passwordHash);

      return res.status(201).json({
        message: 'Пользователь успешно зарегистрирован',
        user: {
          id: user.id,
          login: user.login,
          createdAt: user.created_at
        }
      });
    } catch (err) {
      return next(err);
    }
  });

  // POST /api/login
  router.post('/login', async (req, res, next) => {
    try {
      const { login, password } = req.body || {};
      if (!login || !password) {
        return res.status(400).json({ error: 'Необходимо указать логин и пароль' });
      }

      const user = await repository.findUserByLogin(String(login).trim());
      if (!user) {
        return res.status(401).json({ error: 'Неверный логин или пароль' });
      }

      const isValid = await bcrypt.compare(String(password), user.password_hash);
      if (!isValid) {
        return res.status(401).json({ error: 'Неверный логин или пароль' });
      }

      const token = jwt.sign(
        { userId: user.id, login: user.login },
        process.env.JWT_SECRET || 'dev_secret_key',
        { expiresIn: process.env.JWT_EXPIRES_IN || '24h' }
      );

      return res.status(200).json({
        token,
        user: {
          id: user.id,
          login: user.login
        }
      });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}

module.exports = createAuthRouter;
