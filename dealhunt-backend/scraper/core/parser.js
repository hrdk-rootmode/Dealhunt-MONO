const cheerio = require('cheerio');
const logger = require('../../core/logger');

// Helper to clean price
const cleanPrice = (text) => {
  if (!text) return null;
  const clean = text.replace(/[₹,]/g, '').trim();
  const match = clean.match(/(\d+)(\.\d+)?/);
  return match ? parseFloat(match[0]) : null;
};

// Parse SINGLE product page
const parseHtml = (html, platformConfig) => {
  const $ = cheerio.load(html);
  const data = {};
  const { selectors } = platformConfig;

  const extract = (key) => {
    const selectorList = Array.isArray(selectors[key]) ? selectors[key] : [selectors[key]];
    for (const selector of selectorList) {
      if (!selector) continue;
      const element = $(selector);
      if (element.length > 0) {
        if (key === 'image') {
          const dynamicImg = element.attr('data-a-dynamic-image');
          if (dynamicImg) {
            try { return Object.keys(JSON.parse(dynamicImg))[0]; } catch (e) { }
          }
          return element.attr('src') || element.attr('data-src');
        }
        return element.first().text().trim();
      }
    }
    return null;
  };

  try {
    data.title = extract('title');
    data.image = extract('image');
    data.price = cleanPrice(extract('price'));
    data.originalPrice = cleanPrice(extract('originalPrice'));
    if (!data.originalPrice || data.originalPrice < data.price) {
      data.originalPrice = data.price;
    }

    const ratingRaw = extract('rating');
    data.rating = ratingRaw ? parseFloat(ratingRaw.split(' ')[0]) : 0;
    data.inStock = extract('inStock') ? true : false;

    if (data.price && data.originalPrice && data.originalPrice > data.price) {
      data.discount = Math.round(((data.originalPrice - data.price) / data.originalPrice) * 100);
    } else {
      data.discount = 0;
    }
    return data;
  } catch (error) {
    logger.error(`Parser failed for ${platformConfig.name}:`, error);
    return null;
  }
};

// Parse SEARCH RESULTS page
const parseSearch = (html, platformConfig) => {
  const $ = cheerio.load(html);
  const results = [];
  const { list } = platformConfig;

  if (!list) {
    console.log('⚠️ No list selectors defined');
    return [];
  }

  let itemSelector = list.item;
  if (Array.isArray(itemSelector)) {
    itemSelector = itemSelector.join(', ');
  }

  console.log(`🔍 Looking for items with: ${itemSelector}`);

  // Flipkart Special: Use data-id if available
  const items = $(itemSelector).filter((i, el) => {
    // Ensure it's not a hidden container
    return $(el).css('display') !== 'none';
  });

  console.log(`📊 Found ${items.length} potential items`);

  items.each((i, el) => {
    if (results.length >= 10) return;

    try {
      const find = (key) => {
        const sel = list[key];
        if (!sel) return $();
        const selectors = Array.isArray(sel) ? sel : [sel];

        // Try finding inside
        for (const selector of selectors) {
          // Special case: 'self' means use the element itself
          if (selector === 'self') {
            if ($(el).is('a')) return $(el);
            continue;
          }

          const found = $(el).find(selector).first();
          if (found.length > 0) return found;
        }

        // Special Case: Sometimes the element ITSELF matches (e.g. link on container)
        for (const selector of selectors) {
          if (selector !== 'self' && $(el).is(selector)) return $(el);
        }

        return $();
      };

      // TITLE
      let title = find('title').text().trim();

      // LINK
      let link = find('link').attr('href');

      // Flipkart Fix: If link is on the container or parent
      if (!link) {
        // Check if the element itself is an <a> tag
        if ($(el).is('a')) {
          link = $(el).attr('href');
        } else {
          link = $(el).closest('a').attr('href') || $(el).find('a').first().attr('href');
        }
      }

      // Skip if missing core data
      if (!title || !link) return;

      if (link.startsWith('/')) {
        link = platformConfig.baseUrl + link;
      }

      // Clean URL parameters
      try {
        const urlObj = new URL(link);
        link = `${urlObj.origin}${urlObj.pathname}`;
      } catch (e) { }


      // IMAGE
      const imgEl = find('image');
      const img = imgEl.attr('src');

      // PRICE
      const priceText = find('price').text();
      const price = cleanPrice(priceText);

      // ORIGINAL PRICE
      const origPriceText = find('originalPrice').text();
      const originalPrice = cleanPrice(origPriceText) || price;

      // RATING
      const ratingText = find('rating').text();
      const rating = parseFloat(ratingText) || 0;

      if (!price) return;

      results.push({
        title,
        price,
        originalPrice,
        rating,
        image: img,
        url: link,
        platform: platformConfig.name
      });

    } catch (e) {
      // ignore
    }
  });

  console.log(`✅ Successfully parsed ${results.length} items`);
  return results;
};

module.exports = { parseHtml, parseSearch };