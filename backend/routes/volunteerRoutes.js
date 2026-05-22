const express = require('express');
const router = express.Router();
const { registerVolunteer, getVolunteersList, updateVolunteerStatus, deleteVolunteerRecord } = require('../controllers/volunteerController');
const { protect } = require('../middleware/authMiddleware');

router.post('/', registerVolunteer);
router.get('/', protect, getVolunteersList);
router.put('/:id', protect, updateVolunteerStatus);
router.delete('/:id', protect, deleteVolunteerRecord);

module.exports = router;
