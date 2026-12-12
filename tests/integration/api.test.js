const request = require('supertest');
const createApp = require('../../src/app');
const MemoryRepository = require('../../src/repositories/memoryRepository');

describe('URL Shortener REST API Integration Tests', () => {
  let app;
  let repository;

  beforeEach(() => {
    repository = new MemoryRepository();
    app = createApp({ repository, cacheCapacity: 10 });
  });

  test('1. Full lifecycle: register -> login -> shorten -> 302 redirect -> click stats -> delete', async () => {
    // 1. Регистрация пользователя
    const regRes = await request(app)
      .post('/api/register')
      .send({ login: 'student_korshenko', password: 'Password123' });
    expect(regRes.status).toBe(201);
    expect(regRes.body.user.login).toBe('student_korshenko');

    // 2. Вход и получение JWT-токена
    const loginRes = await request(app)
      .post('/api/login')
      .send({ login: 'student_korshenko', password: 'Password123' });
    expect(loginRes.status).toBe(200);
    const { token } = loginRes.body;
    expect(token).toBeDefined();

    // 3. Создание короткой ссылки
    const targetUrl = 'https://example.com/very/long/path?id=123';
    const shortenRes = await request(app)
      .post('/api/shorten')
      .set('Authorization', `Bearer ${token}`)
      .send({ url: targetUrl });
    expect(shortenRes.status).toBe(201);
    const { code, shortUrl } = shortenRes.body;
    expect(code).toBeTruthy();
    expect(shortUrl).toContain(`/${code}`);

    // 4. Проверка публичного редиректа (302 Found) с записью User-Agent
    const redirectRes = await request(app)
      .get(`/${code}`)
      .set('User-Agent', 'Mozilla/5.0 IntegrationTestAgent');
    expect(redirectRes.status).toBe(302);
    expect(redirectRes.headers.location).toBe(targetUrl);

    // 5. Проверка счетчика кликов и списка последних переходов
    const statsRes = await request(app)
      .get(`/api/links/${code}/stats`)
      .set('Authorization', `Bearer ${token}`);
    expect(statsRes.status).toBe(200);
    expect(statsRes.body.totalClicks).toBe(1);
    expect(statsRes.body.recentClicks).toHaveLength(1);
    expect(statsRes.body.recentClicks[0].userAgent).toBe('Mozilla/5.0 IntegrationTestAgent');

    // 6. Удаление ссылки и проверка очистки LRU-кэша (ожидается 404 при повторном переходе)
    const delRes = await request(app)
      .delete(`/api/links/${code}`)
      .set('Authorization', `Bearer ${token}`);
    expect(delRes.status).toBe(200);

    const afterDelRedirect = await request(app).get(`/${code}`);
    expect(afterDelRedirect.status).toBe(404);
  });

  test('2. Custom alias uniqueness check returns 409 Conflict', async () => {
    await request(app).post('/api/register').send({ login: 'user1', password: 'Password123' });
    const { body: { token } } = await request(app)
      .post('/api/login')
      .send({ login: 'user1', password: 'Password123' });

    const first = await request(app)
      .post('/api/shorten')
      .set('Authorization', `Bearer ${token}`)
      .send({ url: 'https://vvsu.ru', alias: 'my-site' });
    expect(first.status).toBe(201);
    expect(first.body.code).toBe('my-site');

    const duplicate = await request(app)
      .post('/api/shorten')
      .set('Authorization', `Bearer ${token}`)
      .send({ url: 'https://github.com', alias: 'my-site' });
    expect(duplicate.status).toBe(409);
  });

  test('3. Expired link (TTL) returns 410 Gone and validates input URLs', async () => {
    await request(app).post('/api/register').send({ login: 'user2', password: 'Password123' });
    const { body: { token } } = await request(app)
      .post('/api/login')
      .send({ login: 'user2', password: 'Password123' });

    // Невалидный URL -> 400
    const badUrl = await request(app)
      .post('/api/shorten')
      .set('Authorization', `Bearer ${token}`)
      .send({ url: 'not-a-valid-url' });
    expect(badUrl.status).toBe(400);

    // Создаем ссылку с уже истекшим сроком действия напрямую в репозитории
    await repository.createLink({
      userId: 1,
      originalUrl: 'https://example.com/expired',
      shortCode: 'exp01',
      isCustom: true,
      expiresAt: new Date(Date.now() - 60_000).toISOString()
    });

    const expiredRes = await request(app).get('/exp01');
    expect(expiredRes.status).toBe(410);
  });
});
