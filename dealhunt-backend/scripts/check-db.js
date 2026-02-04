const db = require('../core/database');

const check = async () => {
  console.log('📊 CHECKING DATABASE HEALTH...\n');

  // 1. Count Total Products
  const count = await db.query('SELECT count(*) FROM products');
  console.log(`📦 Total Products: ${count.rows[0].count}`);

  // 2. Check AI Processing
  const aiCount = await db.query('SELECT count(*) FROM products WHERE ai_processed = true');
  console.log(`🧠 AI Processed:   ${aiCount.rows[0].count}`);

  // 3. Check Brands (The fix we just made)
  const brandCount = await db.query('SELECT count(*) FROM products WHERE brand IS NOT NULL');
  console.log(`🏷️  Brands Fixed:   ${brandCount.rows[0].count}`);

  // 4. Show sample data
  console.log('\n👀 LATEST 5 PRODUCTS:');
  const samples = await db.query('SELECT title, brand, category, current_price FROM products p JOIN product_links pl ON p.id = pl.product_id ORDER BY p.created_at DESC LIMIT 5');
  
  samples.rows.forEach(r => {
    console.log(`   - [${r.brand || 'NULL'}] ${r.title.substring(0, 40)}... (₹${r.current_price})`);
  });

  process.exit(0);
};

check();