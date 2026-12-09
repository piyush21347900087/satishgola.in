const env = require('./config/env');
const { pool } = require('./config/db');
const app = require('./app');

async function start() {
  try {
    await pool.query('SELECT 1');
    console.log('MySQL connection pool verified.');
  } catch (err) {
    console.warn('Warning: MySQL connection check failed at startup:', err.message);
    console.warn('Ensure MySQL is running and run `npm run db:init` inside backend/.');
  }

  app.listen(env.port, () => {
    console.log(`Creative Editor Academy API listening on http://localhost:${env.port}`);
  });
}

start();
