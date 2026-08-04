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
    
    console.log('✅ Connected to MySQL');
    
    const [dbs] = await conn.query('SHOW DATABASES');
    const dbNames = dbs.map(d => Object.values(d)[0]);
    console.log('Databases:', dbNames.join(', '));

    const dbName = process.env.DB_NAME || 'ehotel_db';
    
    if (!dbNames.includes(dbName)) {
      console.log(`⚠️ Database "${dbName}" does not exist. Creating...`);
      await conn.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
      console.log(`✅ Database "${dbName}" created`);
    }
    
    await conn.query(`USE \`${dbName}\``);
    
    const [tables] = await conn.query('SHOW TABLES');
    const tableNames = tables.map(t => Object.values(t)[0]);
    console.log('Tables:', tableNames.join(', '));
    
    if (tableNames.includes('bookings')) {
      const [cols] = await conn.query('SHOW COLUMNS FROM bookings');
      const colNames = cols.map(c => c.Field);
      console.log('Bookings columns:', colNames.join(', '));
      
      if (!colNames.includes('payment_status')) {
        console.log('⚠️ Missing payment_status column. Adding...');
        await conn.query("ALTER TABLE bookings ADD COLUMN payment_status ENUM('pending', 'paid', 'failed', 'refunded') DEFAULT 'pending' AFTER paymentMethod");
        console.log('✅ Added payment_status column');
      } else {
        console.log('✅ payment_status column exists');
      }
    }
    
    if (!tableNames.includes('vnpay_transactions')) {
      console.log('⚠️ vnpay_transactions table missing. Creating...');
      await conn.query(`
        CREATE TABLE vnpay_transactions (
          id INT AUTO_INCREMENT PRIMARY KEY,
          booking_id INT NOT NULL,
          txn_ref VARCHAR(100) NOT NULL UNIQUE,
          amount DECIMAL(15,0) NOT NULL,
          order_info VARCHAR(255),
          transaction_no VARCHAR(100),
          bank_code VARCHAR(50),
          pay_date VARCHAR(30),
          response_code VARCHAR(10),
          status ENUM('pending', 'success', 'failed') DEFAULT 'pending',
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE
        )
      `);
      console.log('✅ vnpay_transactions table created');
    } else {
      console.log('✅ vnpay_transactions table exists');
    }
    
    await conn.end();
    console.log('🎉 Database check complete!');
  } catch (e) {
    console.error('❌ Error:', e.message);
  }
})();