const { sequelize } = require('../config/database');

const getAll = async (req, res, next) => {
  try {
    const [promotions] = await sequelize.query('SELECT * FROM promotions WHERE active = true ORDER BY createdAt DESC');
    res.json({ success: true, data: promotions });
  } catch (err) { next(err); }
};

module.exports = { getAll };