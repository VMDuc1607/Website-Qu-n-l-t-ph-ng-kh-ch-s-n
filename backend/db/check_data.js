require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const mysql = require('mysql2/promise');

(async () => {
  try {
    const conn = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '167205',
      port: parseInt(process.env.DB_PORT) || 3306,
    });
    
    await conn.query(`USE \`${process.env.DB_NAME || 'ehotel_db'}\``);

    // Kiểm tra dữ liệu từng bảng
    const tables = [
      'users', 'hotels', 'hotel_images', 'rooms',
      'bookings', 'promotions', 'contacts', 'destinations',
      'testimonials', 'vnpay_transactions'
    ];
    
    for (const table of tables) {
      const [rows] = await conn.query(`SELECT * FROM \`${table}\``);
      console.log(`\n=== ${table} (${rows.length} rows) ===`);
      if (rows.length > 0) {
        const colNames = Object.keys(rows[0]);
        rows.forEach(row => {
          const vals = colNames.map(k => `${k}=${row[k]}`).join(' | ');
          console.log(`  ${vals}`);
        });
      }
    }
    
    await conn.end();
  } catch (e) {
    console.error('❌ Error:', e.message);
  }
})();