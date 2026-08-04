const { sequelize } = require('../config/database');

async function createMoMoTable() {
  try {
    await sequelize.query(`
      CREATE TABLE IF NOT EXISTS momo_transactions (
        id INT AUTO_INCREMENT PRIMARY KEY,
        booking_id INT NOT NULL,
        order_id VARCHAR(100) NOT NULL UNIQUE,
        request_id VARCHAR(100),
        amount DECIMAL(15,0) NOT NULL,
        order_info VARCHAR(255),
        status ENUM('pending', 'success', 'failed') DEFAULT 'pending',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE
      )
    `);
    console.log('✅ Bảng momo_transactions đã được tạo thành công!');
  } catch (err) {
    console.error('❌ Lỗi tạo bảng momo_transactions:', err.message);
  } finally {
    await sequelize.close();
  }
}

createMoMoTable();