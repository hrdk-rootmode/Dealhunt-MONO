const groq = require('./groq');
const fs = require('fs');
const path = require('path');
const logger = require('../core/logger');
const db = require('../core/database');

class SelectorHealer {

  async healSelectors(platformName, htmlSample, failedSelectors) {
    logger.info(`🏥 AI Healer activated for ${platformName}`);

    // 1. SMART CLEANING
    let cleanHtml = htmlSample
      .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "")
      .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, "")
      .replace(/<svg\b[^>]*>[\s\S]*?<\/svg>/gi, "") // Remove SVGs too
      .replace(/<!--[\s\S]*?-->/g, "")
      .replace(/\s+/g, " ");

    // 2. CONTEXT EXTRACTION (Centered on Price or Product Links)
    let priceIndex = cleanHtml.indexOf('₹');
    if (priceIndex === -1) priceIndex = cleanHtml.indexOf('$'); // Fallback for dollar

    let contextHtml = "";

    if (priceIndex > -1) {
      // Take more context (modern sites have deep nested structures)
      const start = Math.max(0, priceIndex - 4000);
      const end = Math.min(cleanHtml.length, priceIndex + 4000);
      contextHtml = cleanHtml.substring(start, end);
    } else {
      // Fallback: Search for product links
      const productLinkIndex = cleanHtml.indexOf('href="/p/');
      if (productLinkIndex > -1) {
        const start = Math.max(0, productLinkIndex - 3000);
        const end = Math.min(cleanHtml.length, productLinkIndex + 3000);
        contextHtml = cleanHtml.substring(start, end);
      } else {
        const bodyIndex = cleanHtml.indexOf('<body');
        contextHtml = cleanHtml.substring(bodyIndex, bodyIndex + 8000);
      }
    }

    const prompt = `You are an expert web scraper analyzing ${platformName}.

IMPORTANT CONTEXT:
- This is a product listing page  
- Products are repeated in a list/grid format
- Each product has: title, price, image, link
- Modern sites use short cryptic CSS classes (e.g., "a.k7wcnx", "div.RG5Slk")

HTML SNIPPET (centered on a product):
${contextHtml}

YOUR TASK:
1. Find the REPEATING CONTAINER that wraps each product (could be <div>, <a>, <article>, etc.)
2. Within that container, find selectors for: title, price, originalPrice, image, link, rating
3. Look for actual class names in the HTML - don't guess!
4. Provide MULTIPLE selector options (fallbacks) as arrays

CRITICAL RULES:
- If the container ITSELF is an <a> tag, use "self" for the link selector
- Provide 2-3 fallback selectors per field (as array)
- Return ONLY valid JSON, no explanation

RETURN THIS EXACT JSON FORMAT:
{
  "item": ["primary-container", "backup-container"],
  "title": ["title-selector-1", "title-selector-2"],
  "link": ["self", "a.product-link"],
  "image": ["img.primary", "img"],
  "price": ["div.current-price", "span.price"],
  "originalPrice": ["div.original-price", "span.was-price"],
  "rating": ["div.rating", "span.stars"]
}`;

    try {
      const { content, tokensUsed } = await groq.chat([
        { role: 'system', content: 'You are a CSS selector expert. Respond only with valid JSON.' },
        { role: 'user', content: prompt }
      ]);

      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (!jsonMatch) throw new Error('No JSON found in AI response');

      const newSelectors = JSON.parse(jsonMatch[0]);

      // Validation: Ensure we found something valid
      if (!newSelectors.price || newSelectors.price.length === 0) {
        throw new Error('AI failed to find price selector');
      }

      logger.info(`✅ AI suggested new selectors:`, newSelectors);

      this.logHealing(platformName, failedSelectors, newSelectors, true, tokensUsed).catch(() => { });
      return newSelectors;

    } catch (error) {
      logger.error('AI Healer failed:', error.message);
      return null;
    }
  }

  async updatePlatformFile(platformName, newListSelectors) {
    const filePath = path.join(__dirname, `../scraper/platforms/${platformName}.js`);
    try {
      let content = fs.readFileSync(filePath, 'utf8');
      const listRegex = /list:\s*\{[\s\S]*?\n\s*\},/m;
      const newListStr = `list: ${JSON.stringify(newListSelectors, null, 4).replace(/"/g, "'")},`;

      if (listRegex.test(content)) {
        content = content.replace(listRegex, newListStr);
        fs.writeFileSync(filePath, content);
        logger.info(`✅ Updated ${platformName}.js`);
        return true;
      }
      return false;
    } catch (error) {
      return false;
    }
  }

  async updateDatabaseSelectors(platformName, newSelectors) {
    try {
      await db.query(
        `UPDATE platforms SET selectors = $1, last_healed = NOW() WHERE name = $2`,
        [JSON.stringify(newSelectors), platformName]
      );
    } catch (e) { }
  }

  async logHealing(platform, oldSelector, newSelector, success, tokensUsed) {
    try {
      await db.query(
        `INSERT INTO ai_healing_log (platform, old_selector, new_selector, success, groq_tokens_used)
         VALUES ($1, $2, $3, $4, $5)`,
        [platform, JSON.stringify(oldSelector), JSON.stringify(newSelector), success, tokensUsed]
      );
    } catch (e) { }
  }

  async attemptHeal(platformName, html, currentSelectors) {
    const newSelectors = await this.healSelectors(platformName, html, currentSelectors);

    if (!newSelectors) {
      return { success: false, message: 'AI could not suggest selectors' };
    }

    const fileUpdated = await this.updatePlatformFile(platformName, newSelectors);
    await this.updateDatabaseSelectors(platformName, newSelectors);

    return { success: true, message: 'Selectors healed!', newSelectors, fileUpdated };
  }
}

module.exports = new SelectorHealer();