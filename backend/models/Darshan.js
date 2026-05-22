const mongoose = require('mongoose');

const DarshanSchema = new mongoose.Schema({
  date: {
    type: String, // Format: YYYY-MM-DD
    required: true,
    unique: true,
  },
  imageUrl: {
    type: String,
    required: [true, 'Please provide the daily darshan image URL'],
  },
  quote: {
    type: String,
    required: [true, 'Please provide a daily spiritual quote or verse'],
    trim: true,
  },
  prasadDescription: {
    type: String,
    default: 'Makhana & Dry Fruits Panchamrit',
    trim: true,
  },
  likes: {
    type: Number,
    default: 0,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model('Darshan', DarshanSchema);
