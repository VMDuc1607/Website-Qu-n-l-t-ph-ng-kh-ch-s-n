const express = require('express');
const router = express.Router();
const momoController = require('../controllers/momoController');

// Tạo URL thanh toán MoMo
router.post('/create-payment', momoController.createPayment);

// Return URL - MoMo redirect về sau khi thanh toán
router.get('/return', momoController.momoReturn);

// IPN URL - MoMo gọi để xác nhận giao dịch
router.get('/ipn', momoController.momoIPN);

// Tra cứu trạng thái giao dịch
router.post('/query', momoController.queryTransaction);

module.exports = router;