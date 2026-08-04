const express = require('express');
const router = express.Router();
const { getByHotel, createRoom, updateRoom, deleteRoom } = require('../controllers/roomController');
const { adminAuth } = require('../middleware/auth');

// Public - lấy phòng theo khách sạn
router.get('/hotel/:hotelId', getByHotel);

// Admin-only
router.post('/', adminAuth, createRoom);
router.put('/:id', adminAuth, updateRoom);
router.delete('/:id', adminAuth, deleteRoom);

module.exports = router;