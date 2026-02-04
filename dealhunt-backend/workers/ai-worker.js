const db = require('../core/database');
const classifier = require('../ai/classifier');
const logger = require('../core/logger');

const BATCH_SIZE = 5; // Small batch to respect Rate Limits
const INTERVAL_MS = 60 * 1000; // Run every 1 minute (for testing)

const runWorker = async () => {
  try {
    // 1. Find Unprocessed Products
    // We prioritize products that are in a Wishlist OR have high views
    const query = `
      SELECT id, title, fingerprint 
      FROM products 
      WHERE ai_processed = false 
      ORDER BY watch_count DESC, views_count DESC, created_at DESC
      LIMIT $1
    `;
    
    const { rows } = await db.query(query, [BATCH_SIZE]);

    if (rows.length === 0) {
      // logger.info('💤 No products to classify.'); // Comment out to reduce noise
      return;
    }

    logger.info(`🧠 AI Worker processing ${rows.length} products...`);

    // 2. Process Batch
    for (const product of rows) {
      await processProduct(product);
      // Brief pause to be nice to Groq API
      await new Promise(r => setTimeout(r, 1000));
    }

  } catch (error) {
    logger.error('AI Worker Error:', error);
  }
};

const processProduct = async (product) => {
  // Get current price for context (helper query)
  const priceRes = await db.query(
    'SELECT current_price FROM product_links WHERE product_id = $1 LIMIT 1', 
    [product.id]
  );
  const price = priceRes.rows[0]?.current_price || 0;

  // CALL THE BRAIN
  const result = await classifier.classifyProduct(product.title, price);

  if (result) {
    // Update Database
    await db.query(`
       UPDATE products 
      SET brand = $1,          -- NEW: Update Brand
          category = $2,
          subcategory = $3,
          specifications = $4,
          ai_tags = $5,
          ai_processed = true,
          last_updated = NOW()
      WHERE id = $6
    `, [
      result.brand,            // Save the brand
      result.category,
      result.subcategory,
      JSON.stringify(result.specifications),
      result.ai_tags,
      product.id
    ]);
    
    logger.info(`✅ Classified: ${product.title.substring(0, 20)}... -> ${result.subcategory}`);
  } else {
    // If failed, mark processed so we don't loop forever (or add retry logic later)
    // For now, let's leave it false to retry later, or add a 'failed_attempts' column
    logger.warn(`❌ Could not classify: ${product.id}`);
  }
};

// Start the Loop
const start = () => {
  logger.info('🚀 AI Enrichment Worker Started');
  runWorker(); // Run immediately
  setInterval(runWorker, INTERVAL_MS); // Then loop
};

if (require.main === module) {
  start();
}

module.exports = { start };