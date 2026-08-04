-- ============================================
-- eHotel.vn - Complete Database
-- Schema + Seed Data + VNPay Integration
-- Tất cả INSERT đều có id cố định để tránh lỗi khóa ngoại
-- ============================================

CREATE DATABASE IF NOT EXISTS ehotel_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE ehotel_db;

-- ==================== SCHEMA ====================

-- Users table
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  fullName VARCHAR(100) NOT NULL,
  email VARCHAR(100) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  phone VARCHAR(20),
  role ENUM('user', 'admin') DEFAULT 'user',
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Hotels table
CREATE TABLE IF NOT EXISTS hotels (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  location VARCHAR(255) NOT NULL,
  city VARCHAR(100) NOT NULL,
  stars INT DEFAULT 3,
  rating DECIMAL(3,1) DEFAULT 0,
  price DECIMAL(15,0) DEFAULT 0,
  image VARCHAR(500),
  amenities JSON,
  featured BOOLEAN DEFAULT FALSE,
  status ENUM('active', 'inactive') DEFAULT 'active',
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Hotel images table
CREATE TABLE IF NOT EXISTS hotel_images (
  id INT AUTO_INCREMENT PRIMARY KEY,
  hotelId INT NOT NULL,
  imageUrl VARCHAR(500) NOT NULL,
  FOREIGN KEY (hotelId) REFERENCES hotels(id) ON DELETE CASCADE
);

-- Rooms table
CREATE TABLE IF NOT EXISTS rooms (
  id INT AUTO_INCREMENT PRIMARY KEY,
  hotelId INT NOT NULL,
  type VARCHAR(100) NOT NULL,
  price DECIMAL(15,0) NOT NULL,
  capacity INT DEFAULT 2,
  quantity INT DEFAULT 5,
  description TEXT,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (hotelId) REFERENCES hotels(id) ON DELETE CASCADE
);

-- Bookings table (with VNPay payment_status column)
CREATE TABLE IF NOT EXISTS bookings (
  id INT AUTO_INCREMENT PRIMARY KEY,
  userId INT,
  roomId INT NOT NULL,
  checkIn DATE NOT NULL,
  checkOut DATE NOT NULL,
  guestName VARCHAR(100) NOT NULL,
  guestEmail VARCHAR(100) NOT NULL,
  guestPhone VARCHAR(20),
  totalPrice DECIMAL(15,0) NOT NULL,
  status ENUM('pending', 'confirmed', 'cancelled', 'completed') DEFAULT 'pending',
  paymentMethod VARCHAR(50),
  payment_status ENUM('pending', 'paid', 'failed', 'refunded') DEFAULT 'pending',
  note TEXT,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (userId) REFERENCES users(id) ON DELETE SET NULL,
  FOREIGN KEY (roomId) REFERENCES rooms(id) ON DELETE CASCADE
);

-- Promotions table
CREATE TABLE IF NOT EXISTS promotions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  description TEXT,
  tag VARCHAR(100),
  oldPrice DECIMAL(15,0),
  newPrice DECIMAL(15,0),
  image VARCHAR(500),
  active BOOLEAN DEFAULT TRUE,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Contacts table
CREATE TABLE IF NOT EXISTS contacts (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(100) NOT NULL,
  phone VARCHAR(20),
  message TEXT NOT NULL,
  status ENUM('unread', 'read', 'replied') DEFAULT 'unread',
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Destinations table
CREATE TABLE IF NOT EXISTS destinations (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  image VARCHAR(500),
  hotelCount INT DEFAULT 0
);

-- Testimonials table
CREATE TABLE IF NOT EXISTS testimonials (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  info VARCHAR(200),
  avatar VARCHAR(500),
  text TEXT NOT NULL,
  rating INT DEFAULT 5,
  active BOOLEAN DEFAULT TRUE,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- VNPay Transactions table
CREATE TABLE IF NOT EXISTS vnpay_transactions (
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
);

-- MoMo Transactions table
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
);

-- ==================== SEED DATA ====================
-- Tất cả INSERT đều dùng IGNORE và chỉ định id cố định
-- để tránh lỗi foreign key constraint khi chạy lại

-- Destinations
INSERT IGNORE INTO destinations (id, name, image, hotelCount) VALUES
(1, 'Đà Nẵng', 'https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?w=600', 1250),
(2, 'Hà Nội', 'https://images.unsplash.com/photo-1567157577867-05ccb1388e66?w=600', 980),
(3, 'TP. Hồ Chí Minh', 'https://images.unsplash.com/photo-1583417319070-4a69db38a482?w=600', 1500),
(4, 'Phú Quốc', 'https://images.unsplash.com/photo-1573843981267-be1999ff37cd?w=600', 620),
(5, 'Đà Lạt', 'https://images.unsplash.com/photo-1534274988757-a28bf1a57c17?w=600', 540),
(6, 'Nha Trang', 'https://images.unsplash.com/photo-1528181304800-259b08848526?w=600', 780);

-- Hotels (với id cố định để hotel_images và rooms có thể reference)
INSERT IGNORE INTO hotels (id, name, description, location, city, stars, rating, price, image, amenities, featured) VALUES
(1, 'InterContinental Đà Nẵng Sun Peninsula Resort', 'Tọa lạc tại bán đảo Sơn Trà huyền thoại, InterContinental Đà Nẵng là khu nghỉ dưỡng 5 sao đẳng cấp thế giới. Với kiến trúc độc đáo và tầm nhìn toàn cảnh biển Đông, resort mang đến trải nghiệm nghỉ dưỡng tuyệt vời.', 'Bán đảo Sơn Trà', 'Đà Nẵng', 5, 9.4, 3500000, 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=600', '["Hồ bơi", "Spa", "Nhà hàng", "Bar", "Phòng Gym", "WiFi miễn phí"]', TRUE),
(2, 'JW Marriott Phu Quoc Emerald Bay Resort', 'Khu nghỉ dưỡng đẳng cấp thế giới tại Bãi Khem, Phú Quốc với thiết kế mang phong cách Pháp Đông Dương.', 'Bãi Khem', 'Phú Quốc', 5, 9.6, 4200000, 'https://images.unsplash.com/photo-1571896349842-33c89424de2d?w=600', '["Hồ bơi", "Spa", "Bãi biển riêng", "Nhà hàng", "Bar"]', TRUE),
(3, 'Capella Hanoi Hotel', 'Khách sạn 5 sao tại trung tâm Hà Nội, mang phong cách nghệ thuật với các tiện nghi cao cấp.', 'Hoàn Kiếm', 'Hà Nội', 5, 9.3, 5200000, 'https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?w=600', '["Nhà hàng", "Spa", "Gym", "Bar", "WiFi"]', TRUE),
(4, 'Hotel des Arts Saigon - MGallery', 'Khách sạn nghệ thuật đương đại tại trung tâm Quận 1, TP.HCM với rooftop bar nổi tiếng.', 'Quận 1', 'TP. Hồ Chí Minh', 5, 9.1, 2800000, 'https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?w=600', '["Hồ bơi", "Spa", "Nhà hàng", "Rooftop Bar", "Gym"]', TRUE),
(5, 'Mia Resort Nha Trang', 'Resort ven biển với kiến trúc nhiệt đới, hồ bơi vô cực và các hoạt động thể thao dưới nước.', 'Bãi Dài', 'Nha Trang', 4, 8.9, 1800000, 'https://images.unsplash.com/photo-1528181304800-259b08848526?w=600', '["Hồ bơi", "Bãi biển", "Yoga", "Nhà hàng", "Spa"]', TRUE),
(6, 'Dalat Palace Heritage Hotel', 'Khách sạn cổ điển mang đậm phong cách Pháp tại trung tâm Đà Lạt, với view hồ Xuân Hương.', 'Trung tâm', 'Đà Lạt', 4, 8.8, 1500000, 'https://images.unsplash.com/photo-1534274988757-a28bf1a57c17?w=600', '["Sân vườn", "Nhà hàng", "Lịch sử", "WiFi", "Spa"]', TRUE),
(7, 'Fusion Resort Cam Ranh', 'Khu nghỉ dưỡng wellness với dịch vụ spa miễn phí hàng ngày, nằm trên bãi biển Cam Ranh.', 'Cam Ranh', 'Khánh Hòa', 5, 9.2, 3800000, 'https://images.unsplash.com/photo-1571003123894-1f0594d2b5d9?w=600', '["Hồ bơi", "Spa miễn phí", "Yoga", "Beach", "Nhà hàng"]', FALSE),
(8, 'Pullman Vung Tau Resort', 'Resort cao cấp tại Bãi Sau Vũng Tàu với hồ bơi lớn nhất miền Nam.', 'Bãi Sau', 'Vũng Tàu', 4, 8.7, 1600000, 'https://images.unsplash.com/photo-1596394516093-501ba68a0ba6?w=600', '["Hồ bơi", "Nhà hàng", "Gym", "Bar", "Kids Club"]', FALSE),
(9, 'Mövenpick Resort Hoi An', 'Resort ven sông với không gian yên bình tại Hội An, gần phố cổ và biển Cửa Đại.', 'Cửa Đại', 'Hội An', 4, 8.9, 2200000, 'https://images.unsplash.com/photo-1580587771525-78b9dba3b914?w=600', '["Hồ bơi", "Bãi biển", "Kids Club", "Nhà hàng", "Spa"]', FALSE);

-- Hotel Images (với id cố định, reference hotelId 1-3)
INSERT IGNORE INTO hotel_images (id, hotelId, imageUrl) VALUES
(1, 1, 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800'),
(2, 1, 'https://images.unsplash.com/photo-1571896349842-33c89424de2d?w=800'),
(3, 1, 'https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?w=800'),
(4, 2, 'https://images.unsplash.com/photo-1571896349842-33c89424de2d?w=800'),
(5, 2, 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800'),
(6, 3, 'https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?w=800');

-- Rooms (với id cố định, reference hotelId 1-6)
INSERT IGNORE INTO rooms (id, hotelId, type, price, capacity, quantity) VALUES
(1, 1, 'Deluxe King', 3500000, 2, 10),
(2, 1, 'Suite Ocean View', 5200000, 3, 5),
(3, 1, 'Presidential Suite', 12000000, 4, 2),
(4, 2, 'Deluxe Garden View', 4200000, 2, 8),
(5, 2, 'Suite Emerald Bay', 6800000, 3, 4),
(6, 3, 'Art Suite', 5200000, 2, 6),
(7, 4, 'Deluxe City View', 2800000, 2, 15),
(8, 4, 'Suite Saigon', 4500000, 3, 5),
(9, 5, 'Superior Garden', 1800000, 2, 12),
(10, 5, 'Beachfront Villa', 3200000, 4, 3),
(11, 6, 'Colonial Room', 1500000, 2, 10),
(12, 6, 'Heritage Suite', 2500000, 3, 4);

-- Promotions (với id cố định)
INSERT IGNORE INTO promotions (id, title, description, tag, oldPrice, newPrice, image) VALUES
(1, 'Giảm 50% cho kỳ nghỉ tại Đà Nẵng', 'Ưu đãi đặc biệt cho các khách sạn ven biển Đà Nẵng. Đặt ngay để nhận ưu đãi!', 'GIẢM 50%', 5000000, 2500000, 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=600'),
(2, 'Combo 3 ngày 2 đêm tại Phú Quốc', 'Trọn gói vé máy bay + khách sạn 5 sao + ăn sáng. Giá tốt nhất thị trường!', 'COMBO TIẾT KIỆM', 8000000, 4990000, 'https://images.unsplash.com/photo-1573843981267-be1999ff37cd?w=600'),
(3, 'Nghỉ dưỡng tại Đà Lạt giữa lòng thành phố', 'Khách sạn trung tâm Đà Lạt, view đẹp, gần hồ Xuân Hương. Giá chỉ từ 499k/đêm', 'GIÁ SỐC', 1200000, 499000, 'https://images.unsplash.com/photo-1534274988757-a28bf1a57c17?w=600');

-- Testimonials (với id cố định)
INSERT IGNORE INTO testimonials (id, name, info, avatar, text, rating) VALUES
(1, 'Nguyễn Văn A', 'Du lịch gia đình', 'https://i.pravatar.cc/150?img=1', 'Tôi rất hài lòng với dịch vụ đặt phòng của eHotel.vn. Giá tốt hơn nhiều so với đặt trực tiếp tại khách sạn. Nhân viên hỗ trợ nhiệt tình.', 5),
(2, 'Trần Thị B', 'Du lịch cặp đôi', 'https://i.pravatar.cc/150?img=5', 'Trải nghiệm đặt phòng rất mượt mà. Tôi đã đặt được phòng resort 5 sao với giá cực kỳ ưu đãi. Chắc chắn sẽ tiếp tục sử dụng.', 5),
(3, 'Lê Văn C', 'Du lịch công tác', 'https://i.pravatar.cc/150?img=3', 'Ứng dụng rất dễ sử dụng, tôi có thể đặt phòng nhanh chóng cho các chuyến công tác. Thanh toán an toàn và tiện lợi.', 4);

-- Note: Create admin user via API after starting backend:
-- POST http://localhost:5001/api/auth/register
-- Body: {"fullName":"Admin","email":"admin@gmail.com","password":"admin123","phone":"0901234567"}
-- Then update role: UPDATE users SET role='admin' WHERE email='admin@gmail.com';