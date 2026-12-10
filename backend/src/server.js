const env = require('./config/env');
const { pool } = require('./config/db');
const { initDatabase } = require('./database/init');
const app = require('./app');

async function start() {
  try {
    await pool.query('SELECT 1');
    console.log('MySQL connection pool verified.');

    const [tables] = await pool.query("SHOW TABLES LIKE 'users'");
    if (tables.length === 0) {
      console.log('Database tables missing — running automatic schema & seed initialization...');
      await initDatabase();
    }
  } catch (err) {
    if (err.code === 'ER_BAD_DB_ERROR') {
      try {
        console.log('Database missing — creating schema & seeding automatically...');
        await initDatabase();
      } catch (initErr) {
        console.warn('Auto DB initialization failed:', initErr.message);
      }
    } else {
      console.warn('Warning: MySQL connection check failed at startup:', err.message);
      console.warn('Configure DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME in Environment Variables.');
    }
  }

  app.listen(env.port, () => {
    console.log(`Creative Editor Academy API listening on http://localhost:${env.port}`);
  });
}

start();
