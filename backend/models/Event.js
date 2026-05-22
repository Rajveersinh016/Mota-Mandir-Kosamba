const mongoose = require('mongoose');

const EventSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Please add an event title'],
    trim: true,
  },
  description: {
    type: String,
    required: [true, 'Please add an event description'],
  },
  date: {
    type: Date,
    required: [true, 'Please specify the event date'],
  },
  time: {
    type: String,
    required: [true, 'Please specify the event time (e.g. 18:00 or 6:00 PM)'],
  },
  location: {
    type: String,
    default: 'Main Temple Complex',
  },
  imageUrl: {
    type: String,
    default: '/assets/images/default-event.jpg',
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model('Event', EventSchema);
