require('dotenv').config();
const cheerio = require('cheerio');
const fs = require('fs');

const run = () => {
  // Read the saved HTML
  const html = fs.readFileSync('debug-amazon.html', 'utf8');
  const $ = cheerio.load(html);

  const itemSelector = 'div[data-component-type="s-search-result"]';
  const items = $(itemSelector);

  console.log(`📊 Found ${items.length} items\n`);

  // Analyze first 3 items
  items.slice(0, 3).each((i, el) => {
    console.log(`\n═══════════════════════════════════════`);
    console.log(`📦 ITEM ${i + 1}`);
    console.log(`═══════════════════════════════════════`);

    // Find ALL links
    const links = $(el).find('a');
    console.log(`\n🔗 Links found: ${links.length}`);
    links.slice(0, 3).each((j, link) => {
      const href = $(link).attr('href');
      const text = $(link).text().trim().substring(0, 50);
      if (href && href.includes('/dp/')) {
        console.log(`   ✅ Product Link: ${href.substring(0, 80)}...`);
      }
    });

    // Find ALL h2 elements (usually title)
    const h2s = $(el).find('h2');
    console.log(`\n📝 H2 elements: ${h2s.length}`);
    h2s.each((j, h2) => {
      const text = $(h2).text().trim().substring(0, 80);
      console.log(`   Title: "${text}..."`);
    });

    // Find ALL spans with common title classes
    const titleSpans = $(el).find('span.a-size-medium, span.a-size-base-plus, span.a-text-normal');
    console.log(`\n📝 Title spans: ${titleSpans.length}`);
    if (titleSpans.length > 0) {
      console.log(`   First: "${titleSpans.first().text().trim().substring(0, 80)}..."`);
    }

    // Find ALL images
    const images = $(el).find('img');
    console.log(`\n🖼️ Images: ${images.length}`);
    images.slice(0, 2).each((j, img) => {
      const src = $(img).attr('src');
      if (src) console.log(`   ${src.substring(0, 60)}...`);
    });

    // Find ALL price elements
    const prices = $(el).find('.a-price, span.a-price-whole, span.a-offscreen');
    console.log(`\n💰 Price elements: ${prices.length}`);
    prices.slice(0, 3).each((j, p) => {
      const text = $(p).text().trim().substring(0, 30);
      const className = $(p).attr('class');
      if (text) console.log(`   [${className}]: "${text}"`);
    });

    // Find rating
    const ratings = $(el).find('span.a-icon-alt, i.a-icon-star');
    console.log(`\n⭐ Rating elements: ${ratings.length}`);
    ratings.slice(0, 2).each((j, r) => {
      const text = $(r).text().trim();
      if (text) console.log(`   "${text}"`);
    });
  });

  console.log(`\n\n═══════════════════════════════════════`);
  console.log(`🎯 RECOMMENDED SELECTORS:`);
  console.log(`═══════════════════════════════════════`);
  
  // Try to auto-detect working selectors
  const firstItem = items.first();
  
  const titleTest = firstItem.find('h2 a span').first().text().trim();
  const linkTest = firstItem.find('h2 a').first().attr('href');
  const imageTest = firstItem.find('img.s-image').first().attr('src');
  const priceTest = firstItem.find('span.a-price-whole').first().text().trim();

  console.log(`\nTested on first item:`);
  console.log(`  Title (h2 a span): "${titleTest.substring(0, 50)}..."`);
  console.log(`  Link (h2 a): ${linkTest ? '✅ Found' : '❌ Not found'}`);
  console.log(`  Image (img.s-image): ${imageTest ? '✅ Found' : '❌ Not found'}`);
  console.log(`  Price (span.a-price-whole): "${priceTest}"`);
};

run();