const { sequelize } = require('../config/database');

/**
 * Lấy danh sách phòng theo khách sạn
 * GET /api/rooms/hotel/:hotelId
 */
const getByHotel = async (req, res, next) => {
  try {
    const [rooms] = await sequelize.query('SELECT * FROM rooms WHERE hotelId = ? ORDER BY price ASC', {
      replacements: [req.params.hotelId],
    });
    res.json({ success: true, data: rooms });
  } catch (err) { next(err); }
};

/**
 * Tạo phòng mới
 * POST /api/rooms
 */
const createRoom = async (req, res, next) => {
  try {
    const { hotelId, type, price, capacity, quantity, description } = req.body;
    if (!hotelId || !type || !price) {
      return res.status(400).json({ success: false, message: 'Thiếu thông tin bắt buộc: hotelId, type, price' });
    }

    // Kiểm tra khách sạn tồn tại
    const [hotels] = await sequelize.query('SELECT id FROM hotels WHERE id = ?', { replacements: [hotelId] });
    if (hotels.length === 0) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy khách sạn' });
    }

    const [result] = await sequelize.query(
      'INSERT INTO rooms (hotelId, type, price, capacity, quantity, description) VALUES (?, ?, ?, ?, ?, ?)',
      { replacements: [hotelId, type, price, capacity || 2, quantity || 5, description || ''] }
    );
    res.status(201).json({ success: true, message: 'Thêm phòng thành công', roomId: result.insertId });
  } catch (err) { next(err); }
};

/**
 * Cập nhật phòng
 * PUT /api/rooms/:id
 */
const updateRoom = async (req, res, next) => {
  try {
    const { type, price, capacity, quantity, description } = req.body;
    const [rooms] = await sequelize.query('SELECT id FROM rooms WHERE id = ?', { replacements: [req.params.id] });
    if (rooms.length === 0) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy phòng' });
    }

    await sequelize.query(
      'UPDATE rooms SET type=?, price=?, capacity=?, quantity=?, description=? WHERE id=?',
      { replacements: [type, price, capacity || 2, quantity || 5, description || '', req.params.id] }
    );
    res.json({ success: true, message: 'Cập nhật phòng thành công' });
  } catch (err) { next(err); }
};

/**
 * Xóa phòng
 * DELETE /api/rooms/:id
 */
const deleteRoom = async (req, res, next) => {
  try {
    const [rooms] = await sequelize.query('SELECT id FROM rooms WHERE id = ?', { replacements: [req.params.id] });
    if (rooms.length === 0) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy phòng' });
    }

    await sequelize.query('DELETE FROM rooms WHERE id = ?', { replacements: [req.params.id] });
    res.json({ success: true, message: 'Đã xóa phòng' });
  } catch (err) { next(err); }
};

module.exports = { getByHotel, createRoom, updateRoom, deleteRoom };