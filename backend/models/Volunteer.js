const mongoose = require('mongoose');

const VolunteerSchema = new mongoose.Schema({
  fullName: {
    type: String,
    required: [true, 'Please add your full name'],
    trim: true,
  },
  email: {
    type: String,
    required: [true, 'Please add your email address'],
    trim: true,
    lowercase: true,
    match: [
      /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/,
      'Please add a valid email',
    ],
  },
  phone: {
    type: String,
    required: [true, 'Please add your phone number'],
    trim: true,
  },
  sevaInterest: {
    type: String,
    required: [true, 'Please select your preferred Seva contribution'],
    trim: true,
  },
  availability: {
    type: String,
    required: [true, 'Please define your time availability'],
    trim: true,
  },
  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected'],
    default: 'pending',
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model('Volunteer', VolunteerSchema);
