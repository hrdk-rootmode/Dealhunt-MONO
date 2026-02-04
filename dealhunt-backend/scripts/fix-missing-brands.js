// scripts/fix-missing-brands.js
// One-time script to fix products with NULL or empty brand names
require('dotenv').config();
const { Pool } = require('pg');
const groq = require('../ai/groq');

// Simple logger
const logger = {
    info: (msg) => console.log(`]: ${msg}`),
    warn: (msg) => console.warn(`]: ⚠️  ${msg}`),
    error: (msg, err) => console.error(`]: ❌ ${msg}`, err || '')
};

// Database connection
const db = new Pool({ connectionString: process.env.DATABASE_URL });

// Simple AI classifier (inline - title only, no price needed)
const extractBrandFromTitle = async (title) => {
    const prompt = `Extract brand and category from this product title:
"${title}"

Return ONLY valid JSON in this exact format:
{
  "brand": "Brand Name",
  "subcategory": "specific category",
  "specifications": {"key": "value"},
  "ai_tags": ["tag1", "tag2"]
}

Rules:
- Extract the EXACT brand name (Apple, Samsung, OnePlus, etc.)
- Be specific with subcategory (e.g., "Smartphones", "Laptops", "Headphones")
- Important: Return the brand even if it's a generic/unknown brand
- If no clear brand, use the first word of the title`;

    try {
        const { content } = await groq.chat([
            { role: 'system', content: 'You are a product data extractor. Return ONLY valid JSON.' },
            { role: 'user', content: prompt }
        ]);

        const jsonMatch = content.match(/\{[\s\S]*\}/);
        if (!jsonMatch) return null;

        return JSON.parse(jsonMatch[0]);
    } catch (error) {
        logger.error('AI Error:', error.message);
        return null;
    }
};

const fixMissingBrands = async () => {
    logger.info('🔧 Starting Brand Backfill Process...\n');

    try {
        // 1. Find all products with NULL or empty brand
        const { rows: products } = await db.query(`
      SELECT id, title, brand
      FROM products 
      WHERE brand IS NULL OR brand = ''
      ORDER BY created_at DESC
      LIMIT 100
    `);

        logger.info(`📊 Found ${products.length} products with missing brands (showing first 100)\n`);

        if (products.length === 0) {
            logger.info('✅ All products have brand names! Nothing to fix.');
            await db.end();
            process.exit(0);
        }

        let successCount = 0;
        let failCount = 0;
        let skippedCount = 0;

        // 2. Process each product
        for (let i = 0; i < products.length; i++) {
            const product = products[i];
            const progress = `[${i + 1}/${products.length}]`;

            try {
                logger.info(`${progress} ${product.title.substring(0, 50)}...`);

                // Extract brand using AI (title only)
                const aiData = await extractBrandFromTitle(product.title);

                if (aiData && aiData.brand) {
                    // Update product with AI-extracted data
                    await db.query(`
            UPDATE products 
            SET brand = $1,
                category = COALESCE(category, 'electronics'),
                subcategory = COALESCE(subcategory, $2),
                specifications = COALESCE(specifications, $3),
                ai_tags = COALESCE(ai_tags, $4),
                ai_processed = true,
                last_updated = NOW()
            WHERE id = $5
          `, [
                        aiData.brand,
                        aiData.subcategory || 'general',
                        JSON.stringify(aiData.specifications || {}),
                        aiData.ai_tags || [],
                        product.id
                    ]);

                    logger.info(`   ✅ ${aiData.brand} | ${aiData.subcategory || 'general'}`);
                    successCount++;

                    // Rate limiting: 1.1 seconds between requests
                    if (i < products.length - 1) {
                        await new Promise(r => setTimeout(r, 1100));
                    }
                } else {
                    logger.warn(`Couldn't extract brand from: "${product.title.substring(0, 50)}..."`);
                    skippedCount++;
                }

            } catch (error) {
                logger.error(`Failed product ${product.id}:`, error.message);
                failCount++;

                // Continue even if one fails
                if (i < products.length - 1) {
                    await new Promise(r => setTimeout(r, 1100));
                }
            }
        }

        // 3. Summary
        logger.info('\n═══════════════════════════════════════');
        logger.info('🎉 BRAND BACKFILL COMPLETE!');
        logger.info('═══════════════════════════════════════');
        logger.info(`✅ Success: ${successCount} products updated`);
        logger.info(`⚠️  Skipped: ${skippedCount} products`);
        logger.info(`❌ Failed: ${failCount} products`);
        logger.info(`📊 Total: ${products.length} products processed\n`);

        // 4. Verify results
        const { rows: [stats] } = await db.query(`
      SELECT 
        COUNT(*) as total_products,
        COUNT(brand) as products_with_brand,
        COUNT(*) - COUNT(brand) as products_without_brand
      FROM products
    `);

        logger.info('📈 Database Stats:');
        logger.info(`   Total Products: ${stats.total_products}`);
        logger.info(`   With Brand: ${stats.products_with_brand}`);
        logger.info(`   Without Brand: ${stats.products_without_brand}\n`);

        if (stats.products_without_brand > 0) {
            logger.info('💡 Run this script again to process remaining products');
        }

        await db.end();
        process.exit(0);

    } catch (error) {
        logger.error('Fatal Error:', error);
        await db.end();
        process.exit(1);
    }
};

// Run the script
fixMissingBrands().catch(err => {
    console.error('Unhandled error:', err);
    process.exit(1);
});
