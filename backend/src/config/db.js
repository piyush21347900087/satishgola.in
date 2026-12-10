const mysql = require('mysql2/promise');
const { Pool, types } = require('pg');
const env = require('./env');
const { translateMySqlToPg } = require('../utils/sqlCompat');

const isPostgres = Boolean(env.databaseUrl);

if (isPostgres) {
  // Parse BIGINT (20) and NUMERIC (1700) as JS numbers for parity with mysql2
  types.setTypeParser(20, (val) => (val === null ? null : Number(val)));
  types.setTypeParser(1700, (val) => (val === null ? null : Number(val)));
}

const pgPool = isPostgres
  ? new Pool({
      connectionString: env.databaseUrl,
      ssl: env.databaseUrl.includes('localhost') || env.databaseUrl.includes('127.0.0.1')
        ? false
        : { rejectUnauthorized: false },
      max: 15,
    })
  : null;

const mysqlPool = !isPostgres
  ? mysql.createPool({
      host: env.db.host,
      port: env.db.port,
      user: env.db.user,
      password: env.db.password,
      database: env.db.database,
      ssl: env.db.ssl ? { rejectUnauthorized: false } : undefined,
      waitForConnections: true,
      connectionLimit: 15,
      queueLimit: 0,
      timezone: '+00:00',
      decimalNumbers: true,
    })
  : null;

function formatPgResult(pgRes, originalSql) {
  const isSelectOrShow = /^\s*(SELECT|SHOW|WITH)\b/i.test(originalSql);
  if (isSelectOrShow) {
    return pgRes.rows;
  }
  return {
    insertId: pgRes.rows?.[0]?.id ?? null,
    affectedRows: pgRes.rowCount ?? 0,
    rows: pgRes.rows,
  };
}

function wrapPgClient(client) {
  return {
    async query(sql, params = []) {
      const pgSql = translateMySqlToPg(sql);
      const res = await client.query(pgSql, params);
      return [formatPgResult(res, sql)];
    },
    async execute(sql, params = []) {
      return this.query(sql, params);
    },
  };
}

const pool = isPostgres
  ? {
      isPostgres: true,
      async query(sql, params = []) {
        const pgSql = translateMySqlToPg(sql);
        const res = await pgPool.query(pgSql, params);
        return [formatPgResult(res, sql)];
      },
      async execute(sql, params = []) {
        return this.query(sql, params);
      },
      async rawPgQuery(sql) {
        return pgPool.query(sql);
      },
      async getConnection() {
        const client = await pgPool.connect();
        const wrapped = wrapPgClient(client);
        return {
          ...wrapped,
          beginTransaction: () => client.query('BEGIN'),
          commit: () => client.query('COMMIT'),
          rollback: () => client.query('ROLLBACK'),
          release: () => client.release(),
        };
      },
    }
  : mysqlPool;

async function query(sql, params = []) {
  const [rows] = await pool.execute(sql, params);
  return rows;
}

async function withTransaction(fn) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const result = await fn(conn);
    await conn.commit();
    return result;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

module.exports = { pool, query, withTransaction, isPostgres };
