const db = require('../core/database');
const { fetchPage } = require('../scraper/core/fetcher');
const { parseHtml } = require('../scraper/core/parser');
const config = require('../config');
const logger = require('../core/logger');
const admin = require('../core/firebase');

const checkAlerts = async () => {
  logger.info('🔔 Starting Price Alert Check...');

  try {
    // 1. Get all products in wishlists that haven't been checked in 6 hours
    // (We join with product_links to get the URL)
    const query = `
      SELECT w.id as wishlist_id, w.target_price, w.user_id, w.notify_on_any_drop,
             pl.product_url, pl.current_price, pl.platform_id, pl.external_id,
             p.title, p.image_url, pf.name as platform_name
      FROM watchlists w
      JOIN product_links pl ON w.product_id = pl.product_id
      JOIN products p ON w.product_id = p.id
      JOIN platforms pf ON pl.platform_id = pf.id
      WHERE pl.last_scraped < NOW() - INTERVAL '6 hours'
      ORDER BY pl.last_scraped ASC
      LIMIT 20
    `;
    
    // Process in batches of 20 to avoid rate limits
    const { rows } = await db.query(query);
    
    if (rows.length === 0) {
      logger.info('💤 No stale items to check.');
      return;
    }

    logger.info(`🕵️ Checking ${rows.length} items for price drops...`);

    for (const item of rows) {
      await checkItem(item);
      // Wait 2 seconds between checks to be polite
      await new Promise(r => setTimeout(r, 2000));
    }

  } catch (error) {
    logger.error('Alert Worker Failed:', error);
  }
};

const checkItem = async (item) => {
  const platformConfig = config.platforms[item.platform_name];
  if (!platformConfig) return;

  try {
    const { html } = await fetchPage(item.product_url);
    const data = parseHtml(html, platformConfig);

    if (!data || !data.price) {
      logger.warn(`Failed to parse price for ${item.title}`);
      return;
    }

    const newPrice = data.price;
    const oldPrice = parseFloat(item.current_price);

    logger.info(`📉 Checking: ${item.title.substring(0, 20)}... | Old: ₹${oldPrice} -> New: ₹${newPrice}`);

    // Update DB
    await db.query(
      `UPDATE product_links SET current_price = $1, last_scraped = NOW() WHERE external_id = $2 AND platform_id = $3`,
      [newPrice, item.external_id, item.platform_id]
    );

    // Record History if changed
    if (newPrice !== oldPrice) {
      await db.query(
        `INSERT INTO price_history (link_id, price) 
         SELECT id, $1 FROM product_links WHERE external_id = $2 AND platform_id = $3`,
        [newPrice, item.external_id, item.platform_id]
      );
    }

    // CHECK IF ALERT NEEDED
    let shouldNotify = false;
    if (item.notify_on_any_drop && newPrice < oldPrice) shouldNotify = true;
    if (item.target_price && newPrice <= parseFloat(item.target_price)) shouldNotify = true;

    if (shouldNotify) {
      await sendNotification(item, newPrice, oldPrice);
    }

  } catch (error) {
    logger.error(`Error checking item ${item.product_url}:`, error.message);
  }
};

const sendNotification = async (item, newPrice, oldPrice) => {
  try {
    // Get user FCM token
    const userRes = await db.query('SELECT fcm_token FROM users WHERE id = $1', [item.user_id]);
    const fcmToken = userRes.rows[0]?.fcm_token;

    if (!fcmToken) return;

    const message = {
      notification: {
        title: '🔥 Price Drop Alert!',
        body: `${item.title.substring(0, 30)}... is now ₹${newPrice} (was ₹${oldPrice})`
      },
      data: {
        type: 'price_drop',
        productId: item.external_id,
        url: item.product_url
      },
      token: fcmToken
    };

    await admin.messaging().send(message);
    logger.info(`📲 Notification sent to user ${item.user_id}`);

    // Log alert
    await db.query(
      `INSERT INTO alert_history (user_id, product_id, old_price, new_price, platform, notification_sent)
       VALUES ($1, (SELECT id FROM products WHERE title = $2 LIMIT 1), $3, $4, $5, true)`,
      [item.user_id, item.title, oldPrice, newPrice, item.platform_name]
    );

  } catch (error) {
    logger.error('Failed to send notification:', error.message);
  }
};

// Run continuously if started directly
if (require.main === module) {
  // Run every 10 minutes
  checkAlerts();
  setInterval(checkAlerts, 10 * 60 * 1000);
}

module.exports = { checkAlerts };