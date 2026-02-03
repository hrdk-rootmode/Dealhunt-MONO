// core/health.js
const db = require('./database');
const redis = require('./redis');
const logger = require('./logger');
const config = require('../config');

const healthCheck = async () => {
  const status = {
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    services: {}
  };

  try {
    await db.query('SELECT 1');
    status.services.database = 'healthy';
  } catch (err) {
    status.services.database = 'error';
    status.status = 'unhealthy';
  }

  try {
    await redis.ping();
    status.services.redis = 'healthy';
  } catch (err) {
    status.services.redis = 'error';
    status.status = 'unhealthy';
  }

  status.services.platforms = Object.values(config.platforms).filter(p => p.enabled).length;

  return status;
};

module.exports = { healthCheck };