const axios = require('axios');
const config = require('../config');
const logger = require('../core/logger');

class GroqAI {
  constructor() {
    this.apiKey = config.groq.apiKey;
    this.baseUrl = 'https://api.groq.com/openai/v1/chat/completions';
    this.model = 'llama-3.1-8b-instant'; // Fast & Free
  }

  async chat(messages, options = {}) {
    if (!this.apiKey) {
      throw new Error('GROQ_API_KEY is missing in config/env');
    }

    try {
      const response = await axios.post(
        this.baseUrl,
        {
          model: options.model || this.model,
          messages,
          temperature: options.temperature || 0.1,
          max_tokens: options.maxTokens || 1000
        },
        {
          headers: {
            'Authorization': `Bearer ${this.apiKey}`,
            'Content-Type': 'application/json'
          },
          timeout: 30000
        }
      );

      const result = response.data.choices[0].message.content;
      const tokensUsed = response.data.usage?.total_tokens || 0;

      logger.info(`🤖 Groq responded (${tokensUsed} tokens)`);
      return { content: result, tokensUsed };

    } catch (error) {
      // Log detailed error from Groq
      const errMsg = error.response?.data?.error?.message || error.message;
      logger.error('Groq API Error:', errMsg);
      throw new Error(`Groq API Failed: ${errMsg}`);
    }
  }
}

module.exports = new GroqAI();