const mongoose = require('mongoose');

const VisitorSchema = new mongoose.Schema({
  ipAddress: {
    type: String,
    default: 'unknown',
  },
  userAgent: {
    type: String,
    default: 'unknown',
  },
  path: {
    type: String,
    default: '/',
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model('Visitor', VisitorSchema);
