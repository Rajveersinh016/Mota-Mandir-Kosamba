const express = require('express');
const router = express.Router();
const { getLiveStream, updateLiveStream } = require('../controllers/liveController');
const { protect } = require('../middleware/authMiddleware');

router.get('/', getLiveStream);
router.post('/', protect, updateLiveStream);

module.exports = router;
