const fs = require('fs');
const path = require('path');
const db = require('../core/database');

const init = async () => {
  try {
    const schemaPath = path.join(__dirname, '../schema.sql');
    const schemaSql = fs.readFileSync(schemaPath, 'utf8');
    
    console.log('⚡ Connecting to Database...');
    console.log('⚡ Applying Schema (Creating 35 Tables)...');
    
    // Split by semicolon to run statements individually (better for error tracking)
    // or just run the whole block if your driver supports it. 
    // pg driver supports multi-statement queries usually.
    await db.query(schemaSql);
    
    console.log('✅ DATABASE INITIALIZED SUCCESSFULLY!');
    console.log('✅ All tables, indexes, and extensions are ready.');
    process.exit(0);
  } catch (error) {
    console.error('❌ Database Init Failed:', error);
    process.exit(1);
  }
};

init();