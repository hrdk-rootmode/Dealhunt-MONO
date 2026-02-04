require('dotenv').config();
const Redis = require('ioredis');

const redis = new Redis(process.env.REDIS_URL);

const key = process.argv[2] || 'search:iphone';

redis.del(key).then(() => {
  console.log(`✅ Cache cleared for: ${key}`);
  process.exit(0);
}).catch(err => {
  console.error('❌ Error:', err);
  process.exit(1);
});