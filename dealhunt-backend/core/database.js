const { Pool } = require('pg');
const logger = require('./logger');
const config = require('../config');

const pool = new Pool({
  connectionString: config.database.url,
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
  ssl: config.isProd ? { rejectUnauthorized: false } : false
});

pool.on('error', (err) => {
  logger.error('PostgreSQL pool error:', err.stack);
});

pool.on('connect', () => {
  logger.info('PostgreSQL connected successfully');
});

pool.on('acquire', () => {
  // logger.debug('PostgreSQL client acquired');
});

module.exports = {
  query: async (text, params) => {
    const start = Date.now();
    try {
      const res = await pool.query(text, params);
      const duration = Date.now() - start;
      logger.debug(`Query executed: ${duration}ms`);
      return res;
    } catch (err) {
      logger.error(`Query failed: ${text}`, err.stack);
      throw err;
    }
  },
  pool
};