const mongoose = require('mongoose');

const LiveStreamSchema = new mongoose.Schema({
  youtubeUrl: {
    type: String,
    required: [true, 'Please add a YouTube Live URL'],
    trim: true,
  },
  title: {
    type: String,
    default: 'Live Daily Aarti & Satsang',
    trim: true,
  },
  description: {
    type: String,
    trim: true,
  },
  isActive: {
    type: Boolean,
    default: false,
  },
  thumbnail: {
    type: String,
    default: '',
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
});

// Update the updatedAt field on save
LiveStreamSchema.pre('save', function (next) {
  this.updatedAt = Date.now();
  next();
});

module.exports = mongoose.model('LiveStream', LiveStreamSchema);
