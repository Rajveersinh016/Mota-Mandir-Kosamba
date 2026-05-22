const express = require('express');
const router = express.Router();
const { getTodayDarshan, upsertDarshan, likeDarshan } = require('../controllers/darshanController');
const { protect } = require('../middleware/authMiddleware');

router.get('/today', getTodayDarshan);
router.post('/', protect, upsertDarshan);
router.post('/like/:id', likeDarshan);

module.exports = router;
