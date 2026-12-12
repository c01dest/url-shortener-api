require('dotenv').config();
const createApp = require('./app');
const { runMigrations } = require('./config/db');
const PostgresRepository = require('./repositories/postgresRepository');

const PORT = Number(process.env.PORT) || 3000;
const CACHE_CAPACITY = Number(process.env.CACHE_CAPACITY) || 100;

async function start() {
  try {
    await runMigrations();
    const repository = new PostgresRepository();
    const app = createApp({ repository, cacheCapacity: CACHE_CAPACITY });

    app.listen(PORT, () => {
      console.log(`URL Shortener service listening on port ${PORT}`);
    });
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
}

start();
