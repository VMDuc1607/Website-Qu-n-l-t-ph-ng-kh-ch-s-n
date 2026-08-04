const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { sequelize } = require('../config/database');
require('dotenv').config();

// Lưu reset tokens trong bộ nhớ (trong production nên dùng Redis/DB)
const resetTokens = new Map();

const register = async (req, res, next) => {
  try {
    const { fullName, email, password, phone } = req.body;
    const [existing] = await sequelize.query('SELECT id FROM users WHERE email = ?', { replacements: [email] });
    if (existing.length > 0) {
      return res.status(400).json({ success: false, message: 'Email đã được đăng ký' });
    }
    const hashedPassword = await bcrypt.hash(password, 10);
    await sequelize.query(
      'INSERT INTO users (fullName, email, password, phone) VALUES (?, ?, ?, ?)',
      { replacements: [fullName, email, hashedPassword, phone || null] }
    );
    res.status(201).json({ success: true, message: 'Đăng ký thành công' });
  } catch (err) {
    next(err);
  }
};

const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const [users] = await sequelize.query('SELECT * FROM users WHERE email = ?', { replacements: [email] });
    if (users.length === 0) {
      return res.status(400).json({ success: false, message: 'Email hoặc mật khẩu không đúng' });
    }
    const user = users[0];
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ success: false, message: 'Email hoặc mật khẩu không đúng' });
    }
    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );
    res.json({
      success: true,
      token,
      user: { id: user.id, fullName: user.fullName, email: user.email, role: user.role, phone: user.phone },
    });
  } catch (err) {
    next(err);
  }
};

const getProfile = async (req, res, next) => {
  try {
    const [users] = await sequelize.query(
      'SELECT id, fullName, email, phone, role, createdAt FROM users WHERE id = ?',
      { replacements: [req.user.id] }
    );
    if (users.length === 0) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    res.json({ success: true, user: users[0] });
  } catch (err) {
    next(err);
  }
};

/**
 * Gửi yêu cầu quên mật khẩu
 * POST /api/auth/forgot-password
 */
const forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ success: false, message: 'Vui lòng nhập email' });
    }

    const [users] = await sequelize.query('SELECT id, fullName FROM users WHERE email = ?', { replacements: [email] });
    if (users.length === 0) {
      // Không tiết lộ email không tồn tại (chống dò email)
      return res.json({ success: true, message: 'Nếu email tồn tại, chúng tôi sẽ gửi hướng dẫn đặt lại mật khẩu.' });
    }

    const user = users[0];
    // Tạo token reset password (6 chữ số)
    const resetCode = crypto.randomInt(100000, 999999).toString();
    const expiresAt = Date.now() + 15 * 60 * 1000; // 15 phút

    // Lưu token (trong production nên lưu vào DB với hash)
    resetTokens.set(email, { resetCode, expiresAt, userId: user.id });

    // TODO: Trong production, gửi email thật qua nodemailer/sendgrid
    // Vì demo không có email service, trả về mã reset trong response
    console.log(`🔑 Reset code cho ${email}: ${resetCode}`);

    res.json({
      success: true,
      message: 'Mã đặt lại mật khẩu đã được gửi. Kiểm tra email của bạn.',
      // Trong môi trường demo, trả về resetCode để hiển thị
      demoResetCode: resetCode,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Xác nhận mã và đặt lại mật khẩu
 * POST /api/auth/reset-password
 */
const resetPassword = async (req, res, next) => {
  try {
    const { email, resetCode, newPassword } = req.body;
    if (!email || !resetCode || !newPassword) {
      return res.status(400).json({ success: false, message: 'Thiếu thông tin bắt buộc' });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ success: false, message: 'Mật khẩu phải có ít nhất 6 ký tự' });
    }

    const record = resetTokens.get(email);
    if (!record) {
      return res.status(400).json({ success: false, message: 'Không tìm thấy yêu cầu đặt lại mật khẩu' });
    }

    if (Date.now() > record.expiresAt) {
      resetTokens.delete(email);
      return res.status(400).json({ success: false, message: 'Mã xác nhận đã hết hạn. Vui lòng thử lại.' });
    }

    if (record.resetCode !== resetCode) {
      return res.status(400).json({ success: false, message: 'Mã xác nhận không đúng' });
    }

    // Cập nhật mật khẩu mới
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await sequelize.query('UPDATE users SET password = ? WHERE id = ?', {
      replacements: [hashedPassword, record.userId],
    });

    // Xóa token đã dùng
    resetTokens.delete(email);

    res.json({ success: true, message: 'Mật khẩu đã được đặt lại thành công. Vui lòng đăng nhập.' });
  } catch (err) {
    next(err);
  }
};

module.exports = { register, login, getProfile, forgotPassword, resetPassword };
