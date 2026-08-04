const express = require('express');
const router = express.Router();
const { chat } = require('../controllers/chatController');

// POST /api/chat — Gửi tin nhắn cho Gemini AI
router.post('/', chat);

module.exports = router;
