require('dotenv').config();
const { fetchPage } = require('../scraper/core/fetcher');
const { parseSearch } = require('../scraper/core/parser');
const config = require('../config');
const fs = require('fs');

const run = async () => {
  const query = process.argv[2] || 'iphone';
  const platform = config.platforms.amazon;
  
  if (!platform) {
    console.log('❌ Amazon platform not found in config');
    process.exit(1);
  }

  const searchUrl = platform.searchUrl.replace('{query}', encodeURIComponent(query));

  console.log(`🔍 Searching for: "${query}"`);
  console.log(`🌐 URL: ${searchUrl}`);

  try {
    const { html } = await fetchPage(searchUrl);
    
    // Save HTML to file for inspection
    fs.writeFileSync('debug-amazon.html', html);
    console.log(`📄 HTML saved to debug-amazon.html (${html.length} bytes)`);

    // Try parsing
    console.log('\n🧠 Parsing results...');
    const results = parseSearch(html, platform);
    console.log(`✅ Parsed ${results.length} results`);
    
    if (results.length > 0) {
      console.log('\n📦 Results:');
      results.forEach((item, i) => {
        console.log(`\n${i + 1}. ${item.title.substring(0, 60)}...`);
        console.log(`   💰 ₹${item.price} | ⭐ ${item.rating}`);
      });
    } else {
      console.log('\n⚠️ No results parsed.');
      console.log('\n🔍 Checking HTML for clues...');
      
      if (html.includes('captcha')) {
        console.log('❌ CAPTCHA detected! Amazon is blocking us.');
      } else if (html.includes('s-search-result')) {
        console.log('✅ Product containers exist in HTML');
        console.log('❌ But selectors are not matching. Need to update selectors.');
      } else if (html.includes('a-price-whole')) {
        console.log('✅ Price elements exist in HTML');
      } else {
        console.log('❌ This might be a different page layout.');
      }
    }

    process.exit(0);
  } catch (err) {
    console.error('❌ Error:', err.message);
    process.exit(1);
  }
};

run();