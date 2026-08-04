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

    // Cập nhật role admin cho user id=2 (Admin)
    const [result] = await conn.query('UPDATE users SET role = ? WHERE id = ?', ['admin', 2]);
    console.log('✅ Updated rows:', result.affectedRows);

    // Kiểm tra lại
    const [users] = await conn.query('SELECT id, fullName, email, role FROM users');
    console.log('\n=== Users ===');
    users.forEach(u => console.log(`  id=${u.id} | ${u.fullName} | ${u.email} | role=${u.role}`));

    await conn.end();
  } catch (e) {
    console.error('❌ Error:', e.message);
  }
})();