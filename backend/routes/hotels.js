const express = require('express');
const router = express.Router();
const { getAll, getById, getFeatured, getDestinations, createHotel, updateHotel, deleteHotel } = require('../controllers/hotelController');
const { adminAuth } = require('../middleware/auth');

// Public routes
router.get('/', getAll);
router.get('/featured', getFeatured);
router.get('/destinations', getDestinations);
router.get('/:id', getById);

// Admin-only routes
router.post('/', adminAuth, createHotel);
router.put('/:id', adminAuth, updateHotel);
router.delete('/:id', adminAuth, deleteHotel);

module.exports = router;