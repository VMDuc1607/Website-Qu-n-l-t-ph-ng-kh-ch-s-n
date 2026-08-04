const { sequelize } = require('../config/database');

const getAll = async (req, res, next) => {
  try {
    const [testimonials] = await sequelize.query('SELECT * FROM testimonials WHERE active = true ORDER BY createdAt DESC');
    res.json({ success: true, data: testimonials });
  } catch (err) { next(err); }
};

module.exports = { getAll };