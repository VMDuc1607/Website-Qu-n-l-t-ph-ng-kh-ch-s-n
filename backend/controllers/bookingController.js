const { sequelize } = require('../config/database');
const { getIO } = require('../config/socket');

const create = async (req, res, next) => {
  try {
    const { roomId, checkIn, checkOut, guestName, guestEmail, guestPhone, totalPrice, paymentMethod, note } = req.body;
    const userId = req.user ? req.user.id : null;

    // ── Validation ──
    if (!roomId || !checkIn || !checkOut || !guestName || !guestEmail) {
      return res.status(400).json({ success: false, message: 'Thiếu thông tin bắt buộc' });
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(guestEmail)) {
      return res.status(400).json({ success: false, message: 'Email không hợp lệ' });
    }

    // Validate phone format (Việt Nam: 10-11 số, bắt đầu bằng 0)
    if (guestPhone) {
      const phoneRegex = /^(0|\+84)[3-9][0-9]{8}$/;
      if (!phoneRegex.test(guestPhone.replace(/\s/g, ''))) {
        return res.status(400).json({ success: false, message: 'Số điện thoại không hợp lệ' });
      }
    }

    // Validate dates
    const checkInDate = new Date(checkIn);
    const checkOutDate = new Date(checkOut);
    if (isNaN(checkInDate) || isNaN(checkOutDate)) {
      return res.status(400).json({ success: false, message: 'Ngày không hợp lệ' });
    }
    if (checkOutDate <= checkInDate) {
      return res.status(400).json({ success: false, message: 'Ngày trả phòng phải sau ngày nhận phòng' });
    }
    if (checkInDate < new Date(new Date().toDateString())) {
      return res.status(400).json({ success: false, message: 'Ngày nhận phòng không được trong quá khứ' });
    }

    // ── Kiểm tra phòng tồn tại ──
    const [rooms] = await sequelize.query('SELECT * FROM rooms WHERE id = ?', { replacements: [roomId] });
    if (rooms.length === 0) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy phòng' });
    }
    const room = rooms[0];

    // ── Kiểm tra phòng trống (availability) ──
    const [conflicts] = await sequelize.query(
      `SELECT COUNT(*) as count FROM bookings 
       WHERE roomId = ? 
         AND status IN ('pending', 'confirmed')
         AND checkIn < ? 
         AND checkOut > ?`,
      { replacements: [roomId, checkOut, checkIn] }
    );

    const roomQuantity = room.quantity || 5;
    const bookedCount = conflicts[0]?.count || 0;
    if (bookedCount >= roomQuantity) {
      return res.status(400).json({ 
        success: false, 
        message: `Phòng ${room.type} đã hết trong khoảng thời gian này. Vui lòng chọn phòng khác.` 
      });
    }

    // ── Xác định trạng thái ──
    let paymentStatus = 'pending';
    let bookingStatus = 'pending';
    if (paymentMethod === 'cash') {
      bookingStatus = 'confirmed';
    }

    const [result] = await sequelize.query(
      'INSERT INTO bookings (userId, roomId, checkIn, checkOut, guestName, guestEmail, guestPhone, totalPrice, status, paymentMethod, payment_status, note) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      { replacements: [userId, roomId, checkIn, checkOut, guestName, guestEmail, guestPhone, totalPrice, bookingStatus, paymentMethod, paymentStatus, note] }
    );

    const bookingId = result.insertId;

    // Lấy thông tin đơn đặt phòng vừa tạo để gửi socket
    const [newBookings] = await sequelize.query(
      `SELECT b.*, h.name as hotelName, h.location, h.image, r.type as roomType,
              u.fullName as userName, u.email as userEmail
       FROM bookings b
       JOIN rooms r ON b.roomId = r.id
       JOIN hotels h ON r.hotelId = h.id
       LEFT JOIN users u ON b.userId = u.id
       WHERE b.id = ?`,
      { replacements: [bookingId] }
    );

    // Phát sự kiện Socket.io real-time đến Admin
    try {
      const io = getIO();
      io.to('admin_room').emit('new_booking', {
        booking: newBookings[0],
        message: `Đơn đặt phòng mới từ ${guestName || 'Khách'}`,
      });
    } catch (socketErr) {
      console.log('Socket emit skipped:', socketErr.message);
    }

    res.status(201).json({ success: true, message: 'Đặt phòng thành công!', bookingId });
  } catch (err) { next(err); }
};

const getMyBookings = async (req, res, next) => {
  try {
    const [bookings] = await sequelize.query(
      `SELECT b.*, h.name as hotelName, h.location, h.image, r.type as roomType
       FROM bookings b
       JOIN rooms r ON b.roomId = r.id
       JOIN hotels h ON r.hotelId = h.id
       WHERE b.userId = ?
       ORDER BY b.createdAt DESC`,
      { replacements: [req.user.id] }
    );
    res.json({ success: true, data: bookings });
  } catch (err) { next(err); }
};

const cancel = async (req, res, next) => {
  try {
    await sequelize.query('UPDATE bookings SET status = "cancelled" WHERE id = ? AND userId = ?', {
      replacements: [req.params.id, req.user.id],
    });

    // Thông báo real-time cho Admin
    try {
      const io = getIO();
      io.to('admin_room').emit('booking_cancelled', { bookingId: parseInt(req.params.id) });
    } catch (socketErr) {}

    res.json({ success: true, message: 'Đã hủy đặt phòng' });
  } catch (err) { next(err); }
};

const approve = async (req, res, next) => {
  try {
    await sequelize.query('UPDATE bookings SET status = "confirmed" WHERE id = ?', {
      replacements: [req.params.id],
    });

    // Thông báo real-time cho user (nếu muốn mở rộng sau)
    try {
      const io = getIO();
      io.emit('booking_status_updated', {
        bookingId: parseInt(req.params.id),
        status: 'confirmed',
      });
    } catch (socketErr) {}

    res.json({ success: true, message: 'Đã xác nhận đặt phòng' });
  } catch (err) { next(err); }
};

const reject = async (req, res, next) => {
  try {
    await sequelize.query('UPDATE bookings SET status = "cancelled" WHERE id = ?', {
      replacements: [req.params.id],
    });

    try {
      const io = getIO();
      io.emit('booking_status_updated', {
        bookingId: parseInt(req.params.id),
        status: 'cancelled',
      });
    } catch (socketErr) {}

    res.json({ success: true, message: 'Đã từ chối đặt phòng' });
  } catch (err) { next(err); }
};

const getAllBookings = async (req, res, next) => {
  try {
    const [bookings] = await sequelize.query(
      `SELECT b.*, h.name as hotelName, h.location, h.image, r.type as roomType, u.fullName as userName, u.email as userEmail
       FROM bookings b
       JOIN rooms r ON b.roomId = r.id
       JOIN hotels h ON r.hotelId = h.id
       LEFT JOIN users u ON b.userId = u.id
       ORDER BY b.createdAt DESC`
    );
    res.json({ success: true, data: bookings });
  } catch (err) { next(err); }
};

module.exports = { create, getMyBookings, cancel, approve, reject, getAllBookings };
