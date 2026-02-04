const db = require('../core/database');
const logger = require('../core/logger');
const redis = require('../core/redis');

const runDaily = async () => {
  logger.info('🌞 Daily Cron Started');

  try {
    // 1. Reset Daily Quotas
    await db.query('UPDATE users SET daily_search_count = 0');
    logger.info('✅ User quotas reset');

    // 2. Identify Trending Products (Top viewed yesterday)
    const trendingRes = await db.query(`
      SELECT p.id, p.title, p.image_url, pl.current_price 
      FROM products p
      JOIN product_links pl ON p.id = pl.product_id
      ORDER BY p.views_count DESC
      LIMIT 10
    `);
    
    // Cache trending in Redis
    if (trendingRes.rows.length > 0) {
      await redis.setJson('trending:home', trendingRes.rows, 86400); // 24h
      logger.info('✅ Trending cache updated');
    }

    // 3. Clean Old Logs (Keep only 7 days)
    await db.query("DELETE FROM access_logs WHERE created_at < NOW() - INTERVAL '7 days'");
    logger.info('✅ Old logs cleaned');

  } catch (error) {
    logger.error('Daily Cron Failed:', error);
  }
  
  process.exit(0);
};

runDaily();