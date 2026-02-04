// Run: node scripts/test-scrape.js "AMAZON_URL_HERE"
const { detectPlatform } = require('../scraper/core/urlDetector');
const { fetchPage } = require('../scraper/core/fetcher');
const { parseHtml } = require('../scraper/core/parser');
const config = require('../config');
const logger = require('../core/logger');

const testScrape = async () => {
  const url = process.argv[2]; // Get URL from command line

  if (!url) {
    console.error('❌ Please provide a URL. Usage: node scripts/test-scrape.js <URL>');
    process.exit(1);
  }

  console.log(`\n🔍 Analyzing URL: ${url}...`);

  // 1. Detect Platform
  const { platform, url: cleanUrl } = detectPlatform(url);
  
  if (!platform) {
    console.error('❌ Could not detect platform. Is it supported?');
    process.exit(1);
  }

  console.log(`✅ Detected Platform: ${platform.toUpperCase()}`);
  console.log(`📡 Fetching HTML (acting like a human)...`);

  try {
    // 2. Fetch HTML
    const { html } = await fetchPage(cleanUrl);
    console.log(`✅ HTML Downloaded (${html.length} bytes)`);

    // 3. Parse Data
    console.log(`🧠 Parsing data using ${platform} selectors...`);
    const platformConfig = config.platforms[platform];
    const data = parseHtml(html, platformConfig);

    console.log('\n🎉 SCRAPE SUCCESS! FIRST BLOOD:');
    console.log('------------------------------------------------');
    console.log(JSON.stringify(data, null, 2));
    console.log('------------------------------------------------');

  } catch (error) {
    console.error('❌ SCRAPE FAILED:', error.message);
    if (error.message === 'BLOCKED_503') {
      console.error('⚠️  Amazon blocked us. Try again in 10 seconds or use a VPN.');
    }
  }
};

testScrape();