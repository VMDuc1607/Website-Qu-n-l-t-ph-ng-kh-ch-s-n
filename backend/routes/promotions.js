const express = require('express');
const router = express.Router();
const { getAll } = require('../controllers/promoController');

router.get('/', getAll);

module.exports = router;