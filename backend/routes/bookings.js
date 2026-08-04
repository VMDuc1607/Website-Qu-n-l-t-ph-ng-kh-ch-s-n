const express = require('express');
const router = express.Router();
const { create, getMyBookings, cancel, approve, reject, getAllBookings } = require('../controllers/bookingController');
const { auth, adminAuth } = require('../middleware/auth');

router.post('/', auth, create);
router.get('/my', auth, getMyBookings);
router.put('/:id/cancel', auth, cancel);
router.put('/:id/approve', auth, adminAuth, approve);
router.put('/:id/reject', auth, adminAuth, reject);
router.get('/all', auth, adminAuth, getAllBookings);

module.exports = router;
