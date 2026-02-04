const cheerio = require('cheerio');
const fs = require('fs');

const html = fs.readFileSync('debug-flipkart.html', 'utf8');
const $ = cheerio.load(html);

console.log('🔍 Analyzing Flipkart HTML Structure...\n');

// 1. Find elements that look like products (contain price ₹)
console.log('💰 Searching for elements with "₹"...');
const priceElements = $('*:contains("₹")').filter((i, el) => {
  return $(el).children().length === 0 && $(el).text().trim().length < 20;
});

priceElements.slice(0, 3).each((i, el) => {
  console.log(`\nPrice Element ${i+1}:`);
  console.log(`  Text: "${$(el).text().trim()}"`);
  console.log(`  Class: "${$(el).attr('class')}"`);
  console.log(`  Parent Class: "${$(el).parent().attr('class')}"`);
  
  // Go up to find the product container
  let container = $(el).closest('div[data-id]'); // Flipkart uses data-id for products
  if (container.length > 0) {
    console.log(`  ✅ Found Container with data-id: "${container.attr('data-id')}"`);
    console.log(`  Container Class: "${container.attr('class')}"`);
    
    // Find Title inside this container
    const title = container.find('div[class*="rR"], a[class*="title"], div[class*="title"]').first();
    console.log(`  Potential Title: "${title.text().trim()}" (Class: ${title.attr('class')})`);
  } else {
    console.log('  ❌ Could not find data-id container');
  }
});