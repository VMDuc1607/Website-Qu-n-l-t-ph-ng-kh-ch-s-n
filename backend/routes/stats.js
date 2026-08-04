const express = require('express');
const router = express.Router();
const { getOverview, getRevenue } = require('../controllers/statsController');
const { adminAuth } = require('../middleware/auth');

// Admin-only routes
router.get('/overview', adminAuth, getOverview);
router.get('/revenue', adminAuth, getRevenue);

module.exports = router;