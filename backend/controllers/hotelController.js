const { sequelize } = require('../config/database');

const getAll = async (req, res, next) => {
  try {
    const { city, minPrice, maxPrice, stars, search } = req.query;
    let sql = 'SELECT * FROM hotels WHERE status = "active"';
    const params = [];

    if (search) { sql += ' AND (name LIKE ? OR location LIKE ?)'; params.push(`%${search}%`, `%${search}%`); }
    if (city) { sql += ' AND city = ?'; params.push(city); }
    if (stars) { sql += ' AND stars = ?'; params.push(parseInt(stars)); }
    if (minPrice) { sql += ' AND price >= ?'; params.push(parseInt(minPrice)); }
    if (maxPrice) { sql += ' AND price <= ?'; params.push(parseInt(maxPrice)); }

    sql += ' ORDER BY rating DESC';
    const [hotels] = await sequelize.query(sql, { replacements: params });
    res.json({ success: true, data: hotels, count: hotels.length });
  } catch (err) { next(err); }
};

const getById = async (req, res, next) => {
  try {
    const [hotels] = await sequelize.query('SELECT * FROM hotels WHERE id = ?', { replacements: [req.params.id] });
    if (hotels.length === 0) return res.status(404).json({ success: false, message: 'Hotel not found' });
    const [rooms] = await sequelize.query('SELECT * FROM rooms WHERE hotelId = ?', { replacements: [req.params.id] });
    const [images] = await sequelize.query('SELECT * FROM hotel_images WHERE hotelId = ?', { replacements: [req.params.id] });
    res.json({ success: true, data: { ...hotels[0], rooms, images } });
  } catch (err) { next(err); }
};

const getFeatured = async (req, res, next) => {
  try {
    const [hotels] = await sequelize.query('SELECT * FROM hotels WHERE featured = true AND status = "active" ORDER BY rating DESC LIMIT 6');
    res.json({ success: true, data: hotels });
  } catch (err) { next(err); }
};

const getDestinations = async (req, res, next) => {
  try {
    const [destinations] = await sequelize.query('SELECT * FROM destinations');
    res.json({ success: true, data: destinations });
  } catch (err) { next(err); }
};

const createHotel = async (req, res, next) => {
  try {
    const { name, description, location, city, stars, price, image, featured } = req.body;
    const [result] = await sequelize.query(
      'INSERT INTO hotels (name, description, location, city, stars, price, image, featured) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      { replacements: [name, description || '', location, city, stars || 3, price || 0, image || '', featured ? 1 : 0] }
    );
    res.status(201).json({ success: true, message: 'Thêm khách sạn thành công', hotelId: result.insertId });
  } catch (err) { next(err); }
};

const updateHotel = async (req, res, next) => {
  try {
    const { name, description, location, city, stars, price, image, featured } = req.body;
    await sequelize.query(
      'UPDATE hotels SET name=?, description=?, location=?, city=?, stars=?, price=?, image=?, featured=? WHERE id=?',
      { replacements: [name, description || '', location, city, stars || 3, price || 0, image || '', featured ? 1 : 0, req.params.id] }
    );
    res.json({ success: true, message: 'Cập nhật khách sạn thành công' });
  } catch (err) { next(err); }
};

const deleteHotel = async (req, res, next) => {
  try {
    await sequelize.query('DELETE FROM hotels WHERE id = ?', { replacements: [req.params.id] });
    res.json({ success: true, message: 'Đã xóa khách sạn' });
  } catch (err) { next(err); }
};

module.exports = { getAll, getById, getFeatured, getDestinations, createHotel, updateHotel, deleteHotel };