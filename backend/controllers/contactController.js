const { sequelize } = require('../config/database');

const submit = async (req, res, next) => {
  try {
    const { name, email, phone, message } = req.body;
    await sequelize.query(
      'INSERT INTO contacts (name, email, phone, message) VALUES (?, ?, ?, ?)',
      { replacements: [name, email, phone || null, message] }
    );
    res.status(201).json({ success: true, message: 'Cảm ơn bạn đã liên hệ! Chúng tôi sẽ phản hồi sớm.' });
  } catch (err) { next(err); }
};

module.exports = { submit };