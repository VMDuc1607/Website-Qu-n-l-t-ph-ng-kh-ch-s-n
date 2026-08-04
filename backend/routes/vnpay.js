const express = require('express');
const router = express.Router();
const { auth } = require('../middleware/auth');
const vnpayController = require('../controllers/vnpayController');

// Tạo URL thanh toán VNPay — optional auth (khách vãng lai cũng thanh toán được)
router.post('/create-payment', vnpayController.createPayment);

// Return URL - VNPay redirect về sau khi thanh toán (không cần auth)
router.get('/return', vnpayController.vnpayReturn);

// IPN URL - VNPay gọi để xác nhận giao dịch (không cần auth)
router.get('/ipn', vnpayController.vnpayIPN);

// Tra cứu trạng thái giao dịch
router.post('/query', vnpayController.queryTransaction);

module.exports = router;