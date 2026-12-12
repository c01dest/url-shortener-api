const jwt = require('jsonwebtoken');

function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Требуется авторизация (Bearer token)' });
  }

  const token = authHeader.slice(7);
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET || 'dev_secret_key');
    req.user = { id: payload.userId, login: payload.login };
    return next();
  } catch (err) {
    return res.status(401).json({ error: 'Недействительный или истекший токен' });
  }
}

module.exports = authMiddleware;
