const express = require('express');
const router = express.Router();
const { getActiveAnnouncements, getAllAnnouncements, createAnnouncement, toggleAnnouncement, deleteAnnouncement } = require('../controllers/announcementController');
const { protect } = require('../middleware/authMiddleware');

router.get('/', getActiveAnnouncements);
router.get('/all', protect, getAllAnnouncements);
router.post('/', protect, createAnnouncement);
router.put('/toggle/:id', protect, toggleAnnouncement);
router.delete('/:id', protect, deleteAnnouncement);

module.exports = router;
