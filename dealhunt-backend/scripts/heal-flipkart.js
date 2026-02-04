require('dotenv').config();
const fs = require('fs');
const healer = require('../ai/healer');

const run = async () => {
  console.log('🏥 HEALING FLIPKART...\n');

  // Read the HTML we just downloaded
  const html = fs.readFileSync('debug-flipkart.html', 'utf8');
  
  // Current (broken) selectors
  const brokenSelectors = {
    item: 'div[data-id]',
    title: ['div.KzDlHZ'],
    link: ['a.CGtC98'],
    image: ['img.DByuf4'],
    price: ['div.Nx9bqj'],
    originalPrice: ['div.yRaY8j'],
    rating: ['div.XQDdHH']
  };

  console.log('📤 Sending HTML to Groq AI (this takes 5-10s)...');
  
  // Call the healer
  const result = await healer.attemptHeal('flipkart', html, brokenSelectors);

  console.log('\n═══════════════════════════════════════');
  console.log('🏥 HEALING RESULT:');
  console.log('═══════════════════════════════════════');
  console.log(JSON.stringify(result, null, 2));

  if (result.success) {
    console.log('\n✅ Flipkart.js has been AUTO-UPDATED!');
    console.log('🚀 Try running debug-flipkart.js again.');
  } else {
    console.log('\n❌ AI Failed to find selectors.');
  }

  process.exit(0);
};

run().catch(err => {
  console.error('❌ Error:', err);
  process.exit(1);
});