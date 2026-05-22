const express = require('express');
const router = express.Router();
const { createDonationOrder, verifyDonationPayment, getDonationsList } = require('../controllers/donationController');
const { protect } = require('../middleware/authMiddleware');

router.post('/order', createDonationOrder);
router.post('/verify', verifyDonationPayment);
router.get('/', protect, getDonationsList);

module.exports = router;
