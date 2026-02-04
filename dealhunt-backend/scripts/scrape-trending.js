require('dotenv').config();
const { fetchPage } = require('../scraper/core/fetcher');
const { parseSearch } = require('../scraper/core/parser');
const config = require('../config');
const inventory = require('../core/inventory');
const { detectPlatform } = require('../scraper/core/urlDetector');
const logger = require('../core/logger');
const db = require('../core/database');
const classifier = require('../ai/classifier');
const healer = require('../ai/healer');
const fs = require('fs');

const CATEGORIES_TO_SCAN = ['mobiles', 'laptops', 'audio', 'wearables'];

const runSmartTrending = async () => {
  logger.info('🌟 Starting Smart Trending Scrape with Auto-Healing...');

  // Reload config to ensure categories are fresh
  const platforms = Object.values(config.platforms).filter(p => p.enabled);

  for (const platform of platforms) {
    // Check if platform has categories config
    if (!platform.categories) {
      logger.warn(`⚠️  Skipping ${platform.name}: No categories configured`);
      continue;
    }

    logger.info(`👉 Platform: ${platform.displayName}`);

    for (const cat of CATEGORIES_TO_SCAN) {
      const url = platform.categories[cat];
      if (!url) {
        logger.warn(`   ⚠️  No URL for [${cat}]`);
        continue;
      }

      logger.info(`   📡 Scraping [${cat}]: ${url}`);

      try {
        const { html } = await fetchPage(url);
        let items = parseSearch(html, platform);

        // 🔥 AUTO-HEALING: If 0 results, try AI healing
        if (items.length === 0) {
          logger.warn(`   ⚠️  0 items found - Activating AI Healer...`);
          fs.writeFileSync(`debug-${platform.name}-${cat}.html`, html);

          const healResult = await healer.attemptHeal(platform.name, html, platform.list || {});

          if (healResult.success) {
            logger.info(`   ✅ AI healed selectors! Retrying...`);

            // Reload updated config
            delete require.cache[require.resolve('../config')];
            const newConfig = require('../config');
            const updatedPlatform = newConfig.platforms[platform.name];

            items = parseSearch(html, updatedPlatform);
            logger.info(`   🎉 Found ${items.length} items after healing!`);
          } else {
            logger.error(`   ❌ AI Healer failed for ${platform.name}`);
          }
        }

        logger.info(`      ✅ Found ${items.length} items`);

        for (const item of items) {
          const { productId } = detectPlatform(item.url);

          if (productId) {
            // 1. Save to DB
            const { productId: dbId } = await inventory.saveProduct(item, platform.name, item.url, productId);

            // 2. ALWAYS Extract Brand with AI
            logger.info(`      🧠 Analyzing: ${item.title.substring(0, 30)}...`);

            try {
              const aiData = await classifier.classifyProduct(item.title, item.price);

              if (aiData && aiData.brand) {
                await db.query(`
                  UPDATE products 
                  SET brand = $1,
                      category = COALESCE(category, 'electronics'),
                      subcategory = $2,
                      specifications = $3,
                      ai_tags = $4,
                      ai_processed = true,
                      last_updated = NOW()
                  WHERE id = $5
                `, [
                  aiData.brand,
                  aiData.subcategory || cat,
                  JSON.stringify(aiData.specifications || {}),
                  aiData.ai_tags || [],
                  dbId
                ]);
                logger.info(`      🏷️  Brand: ${aiData.brand} | SubCat: ${aiData.subcategory || cat}`);
              }
            } catch (aiErr) {
              logger.error(`      ❌ AI failed for product ${dbId}:`, aiErr.message);
            }
          }
        }

        await new Promise(r => setTimeout(r, 2000));

      } catch (err) {
        logger.error(`      ❌ Failed [${cat}]:`, err.message);
        logger.error(err.stack);
      }
    }
  }

  logger.info('🎉 Smart Trending Complete.');
  process.exit(0);
};

runSmartTrending();