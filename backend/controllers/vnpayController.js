const crypto = require('crypto');
const querystring = require('querystring');
const { sequelize } = require('../config/database');

// Cấu hình VNPay
const vnpConfig = {
  vnp_TmnCode: process.env.VNP_TMN_CODE || '',
  vnp_HashSecret: process.env.VNP_HASH_SECRET || '',
  vnp_Url: process.env.VNP_URL || 'https://sandbox.vnpayment.vn/paymentv2/vpcpay.html',
  vnp_ReturnUrl: process.env.VNP_RETURN_URL || 'http://localhost:5002/api/vnpay/return',
  vnp_IpnUrl: process.env.VNP_IPN_URL || 'http://localhost:5002/api/vnpay/ipn',
  vnp_ApiUrl: process.env.VNP_API_URL || 'https://sandbox.vnpayment.vn/merchant_webapi/api/transaction',
};

/**
 * Sắp xếp object theo key alphabetically
 */
function sortObject(obj) {
  const sorted = {};
  const keys = Object.keys(obj).sort();
  keys.forEach(key => {
    sorted[key] = obj[key];
  });
  return sorted;
}

/**
 * Tạo chữ ký HMAC-SHA512 cho VNPay
 */
function generateSignature(params, secretKey) {
  const sortedParams = sortObject(params);
  const signData = querystring.stringify(sortedParams, '&', '=', { encodeURIComponent: (str) => str });
  const hmac = crypto.createHmac('sha512', secretKey);
  const signed = hmac.update(Buffer.from(signData, 'utf-8')).digest('hex');
  return signed;
}

/**
 * Tạo URL thanh toán VNPay
 * POST /api/vnpay/create-payment
 */
const createPayment = async (req, res, next) => {
  try {
    const { bookingId, amount, orderInfo } = req.body;

    if (!bookingId || !amount) {
      return res.status(400).json({ success: false, message: 'Thiếu thông tin thanh toán' });
    }

    const date = new Date();
    const yyyy = date.getFullYear().toString();
    const MM = ('0' + (date.getMonth() + 1)).slice(-2);
    const dd = ('0' + date.getDate()).slice(-2);
    const hh = ('0' + date.getHours()).slice(-2);
    const mm = ('0' + date.getMinutes()).slice(-2);
    const ss = ('0' + date.getSeconds()).slice(-2);

    const vnp_TxnRef = `EH${yyyy}${MM}${dd}${hh}${mm}${ss}${bookingId}`;
    const vnp_Amount = Math.round(amount * 100); // VNPay yêu cầu * 100 (đơn vị: VND)
    const vnp_Locale = 'vn';
    const vnp_BankCode = req.body.bankCode || '';
    const vnp_IpAddr = req.headers['x-forwarded-for'] || req.connection.remoteAddress || '127.0.0.1';
    const vnp_OrderType = 'other';
    const vnp_OrderInfo = orderInfo || `Thanh toan dat phong #${bookingId}`;

    // Tạo params
    const params = {
      vnp_Version: '2.1.0',
      vnp_Command: 'pay',
      vnp_TmnCode: vnpConfig.vnp_TmnCode,
      vnp_Amount: vnp_Amount,
      vnp_CurrCode: 'VND',
      vnp_TxnRef: vnp_TxnRef,
      vnp_OrderInfo: vnp_OrderInfo,
      vnp_OrderType: vnp_OrderType,
      vnp_Locale: vnp_Locale,
      vnp_ReturnUrl: vnpConfig.vnp_ReturnUrl,
      vnp_IpAddr: vnp_IpAddr,
      vnp_CreateDate: `${yyyy}${MM}${dd}${hh}${mm}${ss}`,
      vnp_ExpireDate: `${yyyy}${MM}${('0' + (parseInt(dd) + 1)).slice(-2)}${hh}${mm}${ss}`,
    };

    if (vnp_BankCode) {
      params.vnp_BankCode = vnp_BankCode;
    }

    // Tạo chữ ký
    const secureHash = generateSignature(params, vnpConfig.vnp_HashSecret);
    params.vnp_SecureHash = secureHash;

    // Tạo URL
    const paymentUrl = vnpConfig.vnp_Url + '?' + querystring.stringify(params, '&', '=', { encodeURIComponent: (str) => str });

    // Lưu thông tin giao dịch vào DB (optional — không crash nếu thất bại)
    try {
      await sequelize.query(
        `INSERT INTO vnpay_transactions (booking_id, txn_ref, amount, order_info, status, created_at)
         VALUES (?, ?, ?, ?, 'pending', NOW())`,
        { replacements: [bookingId, vnp_TxnRef, amount, vnp_OrderInfo] }
      );
    } catch (dbErr) {
      console.warn('⚠️ vnpay_transactions insert skipped:', dbErr.message);
    }

    res.json({
      success: true,
      data: {
        paymentUrl,
        txnRef: vnp_TxnRef,
        amount: amount,
      },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Xử lý return URL từ VNPay (sau khi khách thanh toán xong)
 * GET /api/vnpay/return
 */
const vnpayReturn = async (req, res, next) => {
  try {
    const vnp_Params = req.query;
    const secureHash = vnp_Params['vnp_SecureHash'];

    // Xóa chữ ký khỏi params để verify
    delete vnp_Params['vnp_SecureHash'];
    delete vnp_Params['vnp_SecureHashType'];

    // Kiểm tra chữ ký
    const signValue = generateSignature(vnp_Params, vnpConfig.vnp_HashSecret);

    if (secureHash !== signValue) {
      // Chữ ký không hợp lệ
      return res.redirect(`${process.env.FRONTEND_URL || 'http://localhost:3000'}/booking/result?success=false&message=Chữ ký không hợp lệ`);
    }

    const txnRef = vnp_Params['vnp_TxnRef'];
    const responseCode = vnp_Params['vnp_ResponseCode'];
    const transactionNo = vnp_Params['vnp_TransactionNo'];
    const amount = parseInt(vnp_Params['vnp_Amount']) / 100;
    const bankCode = vnp_Params['vnp_BankCode'];
    const payDate = vnp_Params['vnp_PayDate'];

    // Cập nhật trạng thái giao dịch
    const status = responseCode === '00' ? 'success' : 'failed';
    await sequelize.query(
      `UPDATE vnpay_transactions 
       SET status = ?, transaction_no = ?, bank_code = ?, pay_date = ?, response_code = ?, updated_at = NOW()
       WHERE txn_ref = ?`,
      { replacements: [status, transactionNo, bankCode, payDate, responseCode, txnRef] }
    );

    // Nếu thanh toán thành công, cập nhật trạng thái booking
    if (responseCode === '00') {
      const [transactions] = await sequelize.query(
        'SELECT booking_id FROM vnpay_transactions WHERE txn_ref = ?',
        { replacements: [txnRef] }
      );
      if (transactions.length > 0) {
        const bookingId = transactions[0].booking_id;
        await sequelize.query(
          'UPDATE bookings SET payment_status = "paid", status = "confirmed" WHERE id = ?',
          { replacements: [bookingId] }
        );
      }
    }

    // Redirect về frontend
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
    res.redirect(
      `${frontendUrl}/booking/result?txnRef=${txnRef}&success=${responseCode === '00'}&responseCode=${responseCode}`
    );
  } catch (err) {
    next(err);
  }
};

/**
 * Xử lý IPN từ VNPay (VNPay gọi về để xác nhận)
 * GET /api/vnpay/ipn
 */
const vnpayIPN = async (req, res, next) => {
  try {
    const vnp_Params = req.query;
    const secureHash = vnp_Params['vnp_SecureHash'];

    delete vnp_Params['vnp_SecureHash'];
    delete vnp_Params['vnp_SecureHashType'];

    // Kiểm tra chữ ký
    const signValue = generateSignature(vnp_Params, vnpConfig.vnp_HashSecret);

    if (secureHash !== signValue) {
      return res.status(200).json({ RspCode: '97', Message: 'Invalid signature' });
    }

    const txnRef = vnp_Params['vnp_TxnRef'];
    const responseCode = vnp_Params['vnp_ResponseCode'];
    const transactionNo = vnp_Params['vnp_TransactionNo'];
    const amount = parseInt(vnp_Params['vnp_Amount']) / 100;
    const bankCode = vnp_Params['vnp_BankCode'];
    const payDate = vnp_Params['vnp_PayDate'];

    // Kiểm tra giao dịch trong DB
    const [transactions] = await sequelize.query(
      'SELECT * FROM vnpay_transactions WHERE txn_ref = ?',
      { replacements: [txnRef] }
    );

    if (transactions.length === 0) {
      return res.status(200).json({ RspCode: '01', Message: 'Transaction not found' });
    }

    const transaction = transactions[0];

    // Kiểm tra số tiền
    if (parseInt(transaction.amount) !== amount) {
      return res.status(200).json({ RspCode: '04', Message: 'Invalid amount' });
    }

    // Kiểm tra trạng thái (tránh xử lý trùng)
    if (transaction.status !== 'pending') {
      return res.status(200).json({ RspCode: '02', Message: 'Transaction already processed' });
    }

    // Cập nhật trạng thái giao dịch
    const status = responseCode === '00' ? 'success' : 'failed';
    await sequelize.query(
      `UPDATE vnpay_transactions 
       SET status = ?, transaction_no = ?, bank_code = ?, pay_date = ?, response_code = ?, updated_at = NOW()
       WHERE txn_ref = ?`,
      { replacements: [status, transactionNo, bankCode, payDate, responseCode, txnRef] }
    );

    // Nếu thanh toán thành công, cập nhật booking
    if (responseCode === '00') {
      await sequelize.query(
        'UPDATE bookings SET payment_status = "paid", status = "confirmed" WHERE id = ?',
        { replacements: [transaction.booking_id] }
      );
    }

    res.status(200).json({ RspCode: '00', Message: 'Success' });
  } catch (err) {
    console.error('VNPay IPN Error:', err);
    res.status(200).json({ RspCode: '99', Message: 'Unknown error' });
  }
};

/**
 * Kiểm tra trạng thái giao dịch
 * POST /api/vnpay/query
 */
const queryTransaction = async (req, res, next) => {
  try {
    const { txnRef } = req.body;

    if (!txnRef) {
      return res.status(400).json({ success: false, message: 'Thiếu mã giao dịch' });
    }

    const [transactions] = await sequelize.query(
      `SELECT vt.*, b.id as bookingId, b.status as bookingStatus, b.totalPrice
       FROM vnpay_transactions vt
       JOIN bookings b ON vt.booking_id = b.id
       WHERE vt.txn_ref = ?`,
      { replacements: [txnRef] }
    );

    if (transactions.length === 0) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy giao dịch' });
    }

    res.json({ success: true, data: transactions[0] });
  } catch (err) {
    next(err);
  }
};

module.exports = { createPayment, vnpayReturn, vnpayIPN, queryTransaction };