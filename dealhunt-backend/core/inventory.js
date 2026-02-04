const db = require('./database');
const logger = require('./logger');
const { generateFingerprint } = require('../utils/fingerprint');

class InventoryService {
  
  /**
   * Main function: Scraped Data -> Database
   */
  async saveProduct(scrapedData, platformName, url, externalId) {
    const client = await db.pool.connect();
    
    try {
      await client.query('BEGIN'); // Start Transaction

      // 1. Generate Fingerprint
      const fingerprint = generateFingerprint(scrapedData.title);

      // 2. Find or Create Parent Product
      // We try to find a product with this fingerprint
      let productResult = await client.query(
        `SELECT id FROM products WHERE fingerprint = $1 LIMIT 1`,
        [fingerprint]
      );

      let productId;

      if (productResult.rows.length > 0) {
        // Product exists
        productId = productResult.rows[0].id;
        // Optional: Update last_updated
        await client.query(`UPDATE products SET last_updated = NOW() WHERE id = $1`, [productId]);
      } else {
        // Create NEW Product
        const insertProduct = await client.query(
          `INSERT INTO products (
            fingerprint, title, image_url, category, last_updated
          ) VALUES ($1, $2, $3, $4, NOW())
          RETURNING id`,
          [fingerprint, scrapedData.title, scrapedData.image, 'uncategorized']
        );
        productId = insertProduct.rows[0].id;
        logger.info(`📦 New Product Created: ${scrapedData.title.substring(0, 30)}...`);
      }

      // 3. Find Platform ID
      const platformRes = await client.query(
        `SELECT id FROM platforms WHERE name = $1`, 
        [platformName]
      );
      const platformId = platformRes.rows[0].id;

      // 4. Upsert Product Link (The connection between Product and Amazon)
      // If link exists, update price. If not, insert.
      const linkQuery = `
        INSERT INTO product_links (
          product_id, platform_id, external_id, product_url, 
          current_price, original_price, discount_percent, 
          rating, in_stock, last_scraped
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW())
        ON CONFLICT (platform_id, external_id) 
        DO UPDATE SET 
          current_price = EXCLUDED.current_price,
          original_price = EXCLUDED.original_price,
          discount_percent = EXCLUDED.discount_percent,
          rating = EXCLUDED.rating,
          in_stock = EXCLUDED.in_stock,
          last_scraped = NOW()
        RETURNING id, current_price
      `;

      const linkValues = [
        productId,
        platformId,
        externalId,
        url,
        scrapedData.price,
        scrapedData.originalPrice,
        scrapedData.discount,
        scrapedData.rating,
        scrapedData.inStock
      ];

      const linkResult = await client.query(linkQuery, linkValues);
      const linkId = linkResult.rows[0].id;

      // 5. Add to Price History (Only if price > 0)
      if (scrapedData.price > 0) {
        await client.query(
          `INSERT INTO price_history (link_id, price, recorded_at) VALUES ($1, $2, NOW())`,
          [linkId, scrapedData.price]
        );
      }

      await client.query('COMMIT'); // Commit Transaction
      logger.info(`✅ Data Saved! Product ID: ${productId} | Link ID: ${linkId} | Price: ₹${scrapedData.price}`);
      
      return { productId, linkId, fingerprint };

    } catch (error) {
      await client.query('ROLLBACK');
      logger.error('Failed to save product:', error);
      throw error;
    } finally {
      client.release();
    }
  }
}

module.exports = new InventoryService();