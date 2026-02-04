require('dotenv').config();
const { fetchPage } = require('../scraper/core/fetcher');
const { parseSearch } = require('../scraper/core/parser');
const config = require('../config');
const fs = require('fs');

const run = async () => {
  const query = process.argv[2] || 'iphone';
  const platform = config.platforms.flipkart;
  const searchUrl = platform.searchUrl.replace('{query}', encodeURIComponent(query));

  console.log(`🔍 Hunting Flipkart for: "${query}"...`);
  console.log(`🌐 URL: ${searchUrl}`);

  try {
    const { html } = await fetchPage(searchUrl);
    fs.writeFileSync('debug-flipkart.html', html);
    console.log(`📄 Saved HTML (${html.length} bytes)`);

    console.log('🧠 Parsing...');
    const results = parseSearch(html, platform);
    
    console.log(`✅ Found ${results.length} items`);
    if (results.length > 0) {
      results.slice(0, 3).forEach((item, i) => {
        console.log(`\n${i+1}. ${item.title}`);
        console.log(`   ₹${item.price} (Orig: ₹${item.originalPrice})`);
        console.log(`   ${item.url}`);
      });
    } else {
      console.log('❌ No results. Check debug-flipkart.html');
    }

  } catch (err) {
    console.error('❌ Failed:', err.message);
  }
};

run();