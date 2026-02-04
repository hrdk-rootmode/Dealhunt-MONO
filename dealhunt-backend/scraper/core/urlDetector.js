const { URL } = require('url');
const config = require('../../config');
const logger = require('../../core/logger');

const detectPlatform = (inputUrl) => {
  try {
    // FIX: Add safety check
    if (!inputUrl || typeof inputUrl !== 'string') {
      return { platform: null, error: 'Invalid URL' };
    }

    let urlStr = inputUrl.trim();
    if (!urlStr.startsWith('http')) {
      urlStr = `https://${urlStr}`;
    }
    
    // Safety check for malformed URLs
    let urlObj;
    try {
      urlObj = new URL(urlStr);
    } catch (e) {
      return { platform: null, error: 'Malformed URL' };
    }

    const hostname = urlObj.hostname.replace('www.', '');
    
    const platforms = Object.values(config.platforms);
    
    for (const platform of platforms) {
      if (!platform.enabled) continue;
      
      const isMain = hostname.includes(platform.baseUrl.replace('https://www.', ''));
      const isShort = platform.shortDomain && hostname.includes(platform.shortDomain);

      if (isMain || isShort) {
        let productId = null;

        if (platform.urls && platform.urls.product) {
          // Handle array of regexes
          const regexes = Array.isArray(platform.urls.product) ? platform.urls.product : [platform.urls.product];
          
          for (const regex of regexes) {
             // Handle [Regex, StringPattern] format or just Regex
             const pattern = Array.isArray(regex) ? regex[0] : regex;
             if (pattern instanceof RegExp) {
                const match = urlStr.match(pattern);
                if (match && (match[1] || match[2])) {
                    // Usually ID is in 2nd group for amazon, 1st for flipkart
                    productId = match[2] || match[1]; 
                    if (productId) break;
                }
             }
          }
        }

        return { 
          platform: platform.name, 
          url: urlStr, 
          productId: productId,
          isShort 
        };
      }
    }

    return { platform: null, url: urlStr };

  } catch (error) {
    // logger.error(`URL Detection failed: ${inputUrl}`, error); // Reduce noise
    return { platform: null, error: error.message };
  }
};

module.exports = { detectPlatform };