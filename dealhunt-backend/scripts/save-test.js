// Run: node scripts/save-test.js "URL"
const { detectPlatform } = require('../scraper/core/urlDetector');
const { fetchPage } = require('../scraper/core/fetcher');
const { parseHtml } = require('../scraper/core/parser');
const inventory = require('../core/inventory');
const config = require('../config');
const logger = require('../core/logger');

const run = async () => {
  const url = process.argv[2];
  if (!url) return console.log('❌ Provide URL');

  console.log('🔍 Processing...');
  
  // 1. Detect
  const { platform, url: cleanUrl, productId: externalId } = detectPlatform(url);
  
  if (!platform) return console.log('❌ Unknown Platform');
  if (!externalId) return console.log('❌ Could not extract ID from URL');

  console.log(`✅ Platform: ${platform} | ID: ${externalId}`);

  // 2. Fetch
  try {
    const { html } = await fetchPage(cleanUrl);
    console.log('✅ Fetched HTML');

    // 3. Parse
    const data = parseHtml(html, config.platforms[platform]);
    console.log(`✅ Parsed: ₹${data.price}`);

    // 4. SAVE TO DB
    console.log('💾 Saving to Vault...');
    const result = await inventory.saveProduct(data, platform, cleanUrl, externalId);
    
    console.log('\n🎉 SUCCESS! DATA LOCKED IN VAULT.');
    console.log('-----------------------------------');
    console.log(`Product UUID: ${result.productId}`);
    console.log(`Fingerprint : ${result.fingerprint}`);
    console.log('-----------------------------------');
    
    // Force exit (db pool keeps process alive)
    process.exit(0);

  } catch (err) {
    console.error('❌ Failed:', err);
    process.exit(1);
  }
};

run();