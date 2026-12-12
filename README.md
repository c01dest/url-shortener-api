# Backend-сервис сокращения ссылок (Node.js + Express + PostgreSQL)

Проект выполнен в рамках учебной практики по ПМ.01 «Проектирование и разработка информационных систем».

## Стек технологий
- **Runtime & Framework:** Node.js 20, Express.js
- **База данных:** PostgreSQL 16 (`pg`)
- **Аутентификация:** JWT (`jsonwebtoken`) + хэширование паролей (`bcryptjs`)
- **Алгоритмы и структуры данных:** собственная реализация Base62-кодирования и In-memory LRU-кэша (двусвязный список + `Map`)
- **Инфраструктура:** Docker, Docker Compose, Nginx, Bash-скрипты (`backup.sh`, `healthcheck.sh`)
- **Тестирование:** Jest + Supertest

## Быстрый запуск через Docker Compose
1. (Опционально) Скопируйте шаблон переменных окружения `.env.example` в `.env` и при необходимости измените секреты (если `.env` не создавать, используются значения по умолчанию из `docker-compose.yml`):
   ```bash
   cp .env.example .env
   ```
2. Запустите все контейнеры (`db`, `backend`, `nginx`):
   ```bash
   docker compose up -d --build
   ```
3. Откройте веб-интерфейс в браузере: `http://localhost`

## Запуск тестов локально
```bash
npm install
npm test
```
