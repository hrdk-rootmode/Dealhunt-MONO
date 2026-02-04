const express = require('express');
const router = express.Router();
const db = require('../../core/database');
const redis = require('../../core/redis');
const { fetchPage } = require('../../scraper/core/fetcher');
const { parseSearch } = require('../../scraper/core/parser');
const config = require('../../config');
const logger = require('../../core/logger');
const inventory = require('../../core/inventory');
const { detectPlatform } = require('../../scraper/core/urlDetector');

router.get('/', async (req, res) => {
  const query = req.query.q;
  if (!query) return res.status(400).json({ error: 'Query required' });

  try {
    logger.info(`🔍 Search: "${query}"`);

    // 1. CHECK REDIS
    const cacheKey = `search:${query.toLowerCase().trim()}`;
    const cached = await redis.getJson(cacheKey);
    if (cached) {
      logger.info('⚡ Redis Hit');
      return res.json({ source: 'cache', results: cached });
    }

    // 2. CHECK DB (Warm Cache) - Optional: Skipping for now to focus on scraping
    // (You can uncomment the DB check from Day 5 here if you want)

    // 3. LIVE SCRAPE (PARALLEL)
    logger.info('🕷️  Triggering Multi-Platform Scraper...');
    
    // Identify enabled platforms
    const activePlatforms = Object.values(config.platforms).filter(p => p.enabled);
    
    // Create a promise for each platform
    const scrapePromises = activePlatforms.map(async (platform) => {
      if (!platform.searchUrl) return [];
      
      try {
        const searchLink = platform.searchUrl.replace('{query}', encodeURIComponent(query));
        const { html } = await fetchPage(searchLink);
        const items = parseSearch(html, platform);
        return items;
      } catch (err) {
        logger.error(`Failed to scrape ${platform.name}: ${err.message}`);
        return []; // Return empty array on failure (don't break the whole search)
      }
    });

    // Wait for all to finish (or fail)
    const resultsArrays = await Promise.all(scrapePromises);
    
    // Flatten arrays: [[Amz1, Amz2], [Flip1, Flip2]] -> [Amz1, Amz2, Flip1, Flip2]
    let allResults = resultsArrays.flat();

    // 4. SORT BY RELEVANCE (Simple Logic)
    // Put items with ratings higher up, push items without price to bottom
    allResults.sort((a, b) => {
        // Sort by View Count (mock logic for now) or Relevance
        // For now, let's just interleave them or keep platform order
        return 0; 
    });

    logger.info(`✅ Found total ${allResults.length} results`);

    // 5. CACHE & RESPOND
    if (allResults.length > 0) {
      await redis.setJson(cacheKey, allResults, 300); // 5 min cache
      
      // Fire & Forget: Save to DB
      saveResultsToDB(allResults);
    }

    res.json({ source: 'live', results: allResults });

  } catch (error) {
    logger.error('Search API Failed', error);
    res.status(500).json({ error: 'Search failed' });
  }
});

// Helper to save in background
async function saveResultsToDB(results) {
  for (const item of results) {
    try {
      const { platform: pName, url: itemUrl } = item;
      const { productId: extId } = detectPlatform(itemUrl);
      if (extId) {
        await inventory.saveProduct(
          { ...item, inStock: true, discount: 0 }, 
          pName, 
          itemUrl, 
          extId
        );
      }
    } catch (e) {
      // Ignore save errors
    }
  }
}

module.exports = router;