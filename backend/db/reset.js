require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');

(async () => {
  try {
    const conn = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '167205',
      port: parseInt(process.env.DB_PORT) || 3306,
      multipleStatements: true,
    });

    console.log('🗑️ Dropping database ehotel_db...');
    await conn.query('DROP DATABASE IF EXISTS ehotel_db');
    console.log('✅ Dropped!');

    const sqlPath = path.join(__dirname, '..', '..', 'database', 'ehotel.sql');
    const sql = fs.readFileSync(sqlPath, 'utf8');
    
    console.log('📥 Importing ehotel.sql...');
    await conn.query(sql);
    console.log('✅ Imported successfully!');
    
    await conn.end();
    console.log('🎉 Database reset complete!');
  } catch (e) {
    console.error('❌ Error:', e.message);
  }
})();