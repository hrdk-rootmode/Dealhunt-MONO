const groq = require('./groq');
const logger = require('../core/logger');

class ProductClassifier {
  
  async classifyProduct(title, price) {
    const prompt = `
      Analyze this product.
      PRODUCT: "${title}"
      PRICE: ₹${price}

      TASK:
      1. Extract BRAND Name (e.g. Apple, Samsung, Nike).
      2. Categorize it (Main Category & Subcategory).
      3. Extract Key Specs.
      4. Generate Tags.
      
      RETURN JSON ONLY:
      {
        "brand": "String",
        "category": "String",
        "subcategory": "String",
        "specifications": { "key": "value" },
        "ai_tags": ["tag1", "tag2"]
      }
    `;

    try {
      const { content, tokensUsed } = await groq.chat([
        { role: 'system', content: 'You are an E-commerce Data Specialist. Respond in pure JSON.' },
        { role: 'user', content: prompt }
      ]);

      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (!jsonMatch) throw new Error('No JSON found');
      
      const data = JSON.parse(jsonMatch[0]);
      
      if (!data.category || !data.brand) throw new Error('Incomplete data');

      return { ...data, tokensUsed };

    } catch (error) {
      logger.error(`AI Classification failed:`, error.message);
      return null;
    }
  }
}

module.exports = new ProductClassifier();