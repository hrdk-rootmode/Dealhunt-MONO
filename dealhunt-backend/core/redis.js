const Redis = require('ioredis');
const logger = require('./logger');
const config = require('../config');

const redis = new Redis(config.redis.url, {
  retryStrategy: times => Math.min(times * 500, 2000),
  maxRetriesPerRequest: 3
});

redis.on('connect', () => logger.info('Redis connected'));
redis.on('error', (err) => logger.error('Redis error:', err));
redis.on('reconnecting', () => logger.warn('Redis reconnecting...'));

// JSON helpers
redis.getJson = async (key) => {
  const data = await redis.get(key);
  return data ? JSON.parse(data) : null;
};

redis.setJson = async (key, value, ttl = null) => {
  const data = JSON.stringify(value);
  return ttl ? redis.set(key, data, 'EX', ttl) : redis.set(key, data);
};

module.exports = redis;