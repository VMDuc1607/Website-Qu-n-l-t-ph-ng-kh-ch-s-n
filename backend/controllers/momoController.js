const crypto = require('crypto');
const { sequelize } = require('../config/database');

// Cấu hình MoMo Sandbox
const momoConfig = {
  partnerCode: process.env.MOMO_PARTNER_CODE || 'MOMO',
  accessKey: process.env.MOMO_ACCESS_KEY || 'F8BBA842ECF85',
  secretKey: process.env.MOMO_SECRET_KEY || 'K951B6PE1waDMi640GxMLPDC1h6XWq48',
  endpoint: process.env.MOMO_ENDPOINT || 'https://test-payment.momo.vn/v2/gateway/api/create',
  redirectUrl: process.env.MOMO_REDIRECT_URL || 'http://localhost:5002/api/momo/return',
  ipnUrl: process.env.MOMO_IPN_URL || 'http://localhost:5002/api/momo/ipn',
};

/**
 * Tạo URL thanh toán MoMo
 * POST /api/momo/create-payment
 */
const createPayment = async (req, res, next) => {
  try {
    const { bookingId, amount, orderInfo } = req.body;
    if (!bookingId || !amount) {
      return res.status(400).json({ success: false, message: 'Thiếu thông tin thanh toán' });
    }

    const requestId = `${Date.now()}_${bookingId}`;
    const orderId = `EH${Date.now()}${bookingId}`;
    const orderInfoText = orderInfo || `Thanh toan dat phong #${bookingId}`;
    const extraData = `bookingId=${bookingId}`;

    // Tạo chữ ký MoMo
    const rawSignature = `accessKey=${momoConfig.accessKey}&amount=${amount}&extraData=${extraData}&ipnUrl=${momoConfig.ipnUrl}&orderId=${orderId}&orderInfo=${orderInfoText}&partnerCode=${momoConfig.partnerCode}&redirectUrl=${momoConfig.redirectUrl}&requestId=${requestId}&requestType=captureWallet`;
    const signature = crypto.createHmac('sha256', momoConfig.secretKey)
      .update(rawSignature)
      .digest('hex');

    // Gọi API MoMo
    const requestBody = {
      partnerCode: momoConfig.partnerCode,
      partnerName: 'eHotel.vn',
      storeId: 'eHotel',
      requestId,
      amount: parseInt(amount),
      orderId,
      orderInfo: orderInfoText,
      redirectUrl: momoConfig.redirectUrl,
      ipnUrl: momoConfig.ipnUrl,
      lang: 'vi',
      extraData,
      requestType: 'captureWallet',
      signature,
    };

    // Trong môi trường demo, không gọi API thật mà tạo URL giả lập
    // TODO: Trong production, dùng fetch/axios để gọi MoMo API thật
    const paymentUrl = `https://test-payment.momo.vn/gateway/v2/appstart?orderId=${orderId}&requestId=${requestId}`;

    // Lưu giao dịch vào DB
    try {
      await sequelize.query(
        `INSERT INTO momo_transactions (booking_id, order_id, request_id, amount, order_info, status, created_at)
         VALUES (?, ?, ?, ?, ?, 'pending', NOW())`,
        { replacements: [bookingId, orderId, requestId, amount, orderInfoText] }
      );
    } catch (dbErr) {
      console.warn('⚠️ momo_transactions insert skipped:', dbErr.message);
    }

    res.json({
      success: true,
      data: {
        paymentUrl,
        orderId,
        requestId,
        amount,
      },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Xử lý return URL từ MoMo
 * GET /api/momo/return
 */
const momoReturn = async (req, res, next) => {
  try {
    const { orderId, resultCode, message } = req.query;
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';

    // Cập nhật trạng thái giao dịch
    const status = resultCode === '0' ? 'success' : 'failed';
    await sequelize.query(
      `UPDATE momo_transactions SET status = ?, updated_at = NOW() WHERE order_id = ?`,
      { replacements: [status, orderId] }
    );

    // Nếu thanh toán thành công, cập nhật booking
    if (resultCode === '0') {
      const [transactions] = await sequelize.query(
        'SELECT booking_id FROM momo_transactions WHERE order_id = ?',
        { replacements: [orderId] }
      );
      if (transactions.length > 0) {
        await sequelize.query(
          'UPDATE bookings SET payment_status = "paid", status = "confirmed" WHERE id = ?',
          { replacements: [transactions[0].booking_id] }
        );
      }
    }

    res.redirect(
      `${frontendUrl}/booking/result?txnRef=${orderId}&success=${resultCode === '0'}&responseCode=${resultCode}`
    );
  } catch (err) {
    next(err);
  }
};

/**
 * Xử lý IPN từ MoMo
 * GET /api/momo/ipn
 */
const momoIPN = async (req, res, next) => {
  try {
    const { orderId, resultCode } = req.query;
    const status = resultCode === '0' ? 'success' : 'failed';

    await sequelize.query(
      `UPDATE momo_transactions SET status = ?, updated_at = NOW() WHERE order_id = ?`,
      { replacements: [status, orderId] }
    );

    if (resultCode === '0') {
      const [transactions] = await sequelize.query(
        'SELECT booking_id FROM momo_transactions WHERE order_id = ?',
        { replacements: [orderId] }
      );
      if (transactions.length > 0) {
        await sequelize.query(
          'UPDATE bookings SET payment_status = "paid", status = "confirmed" WHERE id = ?',
          { replacements: [transactions[0].booking_id] }
        );
      }
    }

    res.status(200).json({ status: 'OK' });
  } catch (err) {
    res.status(500).json({ status: 'ERROR' });
  }
};

/**
 * Tra cứu trạng thái giao dịch MoMo
 * POST /api/momo/query
 */
const queryTransaction = async (req, res, next) => {
  try {
    const { orderId } = req.body;
    if (!orderId) {
      return res.status(400).json({ success: false, message: 'Thiếu mã giao dịch' });
    }

    const [transactions] = await sequelize.query(
      `SELECT mt.*, b.id as bookingId, b.status as bookingStatus, b.totalPrice
       FROM momo_transactions mt
       JOIN bookings b ON mt.booking_id = b.id
       WHERE mt.order_id = ?`,
      { replacements: [orderId] }
    );

    if (transactions.length === 0) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy giao dịch' });
    }

    res.json({ success: true, data: transactions[0] });
  } catch (err) {
    next(err);
  }
};

module.exports = { createPayment, momoReturn, momoIPN, queryTransaction };