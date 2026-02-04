const axios = require('axios');
const UserAgent = require('user-agents');
const logger = require('../../core/logger');
const https = require('https');

const fetchPage = async (url) => {
  // FORCE DESKTOP USER AGENT (High success rate)
  const userAgent = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/123.0.0.0 Safari/537.36';
  
  const headers = {
    'User-Agent': userAgent,
    'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
    'Accept-Language': 'en-US,en;q=0.9',
    'Accept-Encoding': 'gzip, deflate, br',
    'Connection': 'keep-alive',
    'Upgrade-Insecure-Requests': '1',
    'Sec-Fetch-Dest': 'document',
    'Sec-Fetch-Mode': 'navigate',
    'Sec-Fetch-Site': 'none',
    'Sec-Fetch-User': '?1',
    'Cache-Control': 'max-age=0'
  };

  try {
    const start = Date.now();
    
    const response = await axios.get(url, {
      headers,
      timeout: 15000,
      validateStatus: (status) => status === 200,
      // Ignore SSL errors (sometimes helps with scraping tools)
      httpsAgent: new https.Agent({ rejectUnauthorized: false }),
      decompress: true 
    });

    const duration = Date.now() - start;
    logger.info(`Fetched ${url} in ${duration}ms`);

    return {
      html: response.data,
      status: response.status,
      url: response.config.url 
    };

  } catch (error) {
    logger.error(`Fetch failed for ${url}: ${error.message}`);
    throw error;
  }
};

module.exports = { fetchPage };