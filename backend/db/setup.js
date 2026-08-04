const { Sequelize } = require('sequelize');
const bcrypt = require('bcryptjs');
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });

async function setup() {
  // Bước 1: Tạo database ehotel_db nếu chưa có
  const seqRoot = new Sequelize('', process.env.DB_USER || 'root', process.env.DB_PASSWORD || '167205', {
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 3306,
    dialect: 'mysql',
    logging: false,
  });

  try {
    await seqRoot.query(`CREATE DATABASE IF NOT EXISTS \`${process.env.DB_NAME || 'ehotel_db'}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`);
    console.log(`✅ Database '${process.env.DB_NAME || 'ehotel_db'}' đã sẵn sàng.`);
    await seqRoot.close();
  } catch (e) {
    console.error('❌ Lỗi tạo database:', e.message);
    process.exit(1);
  }

  // Bước 2: Kết nối vào ehotel_db và tạo bảng + seed data
  const sequelize = new Sequelize(
    process.env.DB_NAME || 'ehotel_db',
    process.env.DB_USER || 'root',
    process.env.DB_PASSWORD || '167205',
    {
      host: process.env.DB_HOST || 'localhost',
      port: process.env.DB_PORT || 3306,
      dialect: 'mysql',
      logging: false,
    }
  );

  try {
    await sequelize.authenticate();

    // Xóa bảng cũ theo thứ tự đúng (bảng có FK xóa trước)
    await sequelize.query('SET FOREIGN_KEY_CHECKS = 0;');
    await sequelize.query('DROP TABLE IF EXISTS bookings;');
    await sequelize.query('DROP TABLE IF EXISTS hotels;');
    await sequelize.query('DROP TABLE IF EXISTS promotions;');
    await sequelize.query('DROP TABLE IF EXISTS contacts;');
    await sequelize.query('DROP TABLE IF EXISTS users;');
    await sequelize.query('SET FOREIGN_KEY_CHECKS = 1;');

    // Tạo bảng users
    await sequelize.query(`
      CREATE TABLE IF NOT EXISTS users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        fullName VARCHAR(255) NOT NULL,
        email VARCHAR(255) NOT NULL UNIQUE,
        password VARCHAR(255) NOT NULL,
        phone VARCHAR(20) DEFAULT NULL,
        role ENUM('admin', 'user') DEFAULT 'user',
        createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    // Tạo bảng hotels
    await sequelize.query(`
      CREATE TABLE IF NOT EXISTS hotels (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        description TEXT,
        location VARCHAR(255) NOT NULL,
        price DECIMAL(10,2) NOT NULL DEFAULT 0,
        rating DECIMAL(3,2) DEFAULT 0,
        imageUrl VARCHAR(500) DEFAULT NULL,
        isFeatured TINYINT(1) DEFAULT 0,
        destination VARCHAR(255) DEFAULT NULL,
        createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    // Tạo bảng bookings
    await sequelize.query(`
      CREATE TABLE IF NOT EXISTS bookings (
        id INT AUTO_INCREMENT PRIMARY KEY,
        userId INT NOT NULL,
        hotelId INT NOT NULL,
        checkIn DATE NOT NULL,
        checkOut DATE NOT NULL,
        guests INT DEFAULT 1,
        totalPrice DECIMAL(10,2) NOT NULL,
        status ENUM('pending','confirmed','cancelled') DEFAULT 'pending',
        createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (userId) REFERENCES users(id),
        FOREIGN KEY (hotelId) REFERENCES hotels(id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    // Tạo bảng promotions
    await sequelize.query(`
      CREATE TABLE IF NOT EXISTS promotions (
        id INT AUTO_INCREMENT PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        description TEXT,
        discount INT DEFAULT 0,
        imageUrl VARCHAR(500) DEFAULT NULL,
        validUntil DATE DEFAULT NULL,
        createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    // Tạo bảng contacts
    await sequelize.query(`
      CREATE TABLE IF NOT EXISTS contacts (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) NOT NULL,
        subject VARCHAR(255) DEFAULT NULL,
        message TEXT NOT NULL,
        createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    console.log('✅ Tất cả bảng đã được tạo.');

    // Xóa user cũ và tạo mới
    await sequelize.query('DELETE FROM users');
    const adminHash = await bcrypt.hash('admin123', 10);
    const userHash  = await bcrypt.hash('user123', 10);

    await sequelize.query(
      'INSERT INTO users (fullName, email, password, role) VALUES (?, ?, ?, ?)',
      { replacements: ['Admin eHotel', 'admin@gmail.com', adminHash, 'admin'] }
    );
    await sequelize.query(
      'INSERT INTO users (fullName, email, password, role) VALUES (?, ?, ?, ?)',
      { replacements: ['Người dùng Demo', 'user@gmail.com', userHash, 'user'] }
    );

    // Seed một vài khách sạn mẫu
    await sequelize.query('DELETE FROM hotels');
    const hotels = [
      ['Grand Palace Hotel', 'Khách sạn 5 sao sang trọng tại trung tâm thành phố.', 'Hà Nội', 2500000, 4.9, 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800', 1, 'Hà Nội'],
      ['Sapa Mountain Resort', 'Resort nghỉ dưỡng giữa núi rừng Sapa thơ mộng.', 'Sapa, Lào Cai', 1800000, 4.7, 'https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?w=800', 1, 'Sapa'],
      ['Da Nang Beach Hotel', 'Khách sạn ven biển Mỹ Khê tuyệt đẹp.', 'Đà Nẵng', 1200000, 4.8, 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800', 1, 'Đà Nẵng'],
      ['Hoi An Ancient House', 'Nhà cổ được cải tạo thành boutique hotel.', 'Hội An, Quảng Nam', 900000, 4.6, 'https://images.unsplash.com/photo-1540541338537-1220059c9f97?w=800', 0, 'Hội An'],
      ['Phu Quoc Paradise', 'Resort đảo Phú Quốc với bể bơi vô cực.', 'Phú Quốc, Kiên Giang', 3200000, 5.0, 'https://images.unsplash.com/photo-1571003123894-1f0594d2b5d9?w=800', 1, 'Phú Quốc'],
    ];
    for (const h of hotels) {
      await sequelize.query(
        'INSERT INTO hotels (name, description, location, price, rating, imageUrl, isFeatured, destination) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        { replacements: h }
      );
    }

    // Seed khuyến mãi mẫu
    await sequelize.query('DELETE FROM promotions');
    await sequelize.query(
      'INSERT INTO promotions (title, description, discount, imageUrl, validUntil) VALUES (?, ?, ?, ?, ?)',
      { replacements: ['Ưu đãi hè 2026', 'Giảm giá 30% cho tất cả đặt phòng trong tháng 7-8', 30, 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=800', '2026-08-31'] }
    );

    console.log('✅ Đã seed dữ liệu mẫu thành công!');
    console.log('   👤 Admin:  admin@gmail.com / admin123');
    console.log('   👤 User:   user@gmail.com  / user123');
    console.log('   🏨 Hotels: 5 khách sạn mẫu');
    console.log('   🎁 Promos: 1 khuyến mãi mẫu');

    await sequelize.close();
  } catch (err) {
    console.error('❌ Lỗi setup:', err.message);
    process.exit(1);
  }
}

setup();
