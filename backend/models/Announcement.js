const mongoose = require('mongoose');

const AnnouncementSchema = new mongoose.Schema({
  text: {
    type: String,
    required: [true, 'Please provide the announcement text'],
    trim: true,
  },
  priority: {
    type: String,
    enum: ['low', 'medium', 'high'],
    default: 'medium',
  },
  isActive: {
    type: Boolean,
    default: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model('Announcement', AnnouncementSchema);
