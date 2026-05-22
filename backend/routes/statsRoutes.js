const express = require('express');
const router = express.Router();
const { getDashboardStats, registerVisitorHit } = require('../controllers/statsController');
const { protect } = require('../middleware/authMiddleware');

router.get('/dashboard', protect, getDashboardStats);
router.post('/hit', registerVisitorHit);

module.exports = router;
