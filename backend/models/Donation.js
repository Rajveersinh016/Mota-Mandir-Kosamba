const mongoose = require('mongoose');

const DonationSchema = new mongoose.Schema({
  donorName: {
    type: String,
    default: 'Anonymous Donor',
    trim: true,
  },
  donorEmail: {
    type: String,
    trim: true,
    lowercase: true,
  },
  donorPhone: {
    type: String,
    trim: true,
  },
  amount: {
    type: Number,
    required: [true, 'Please specify the donation amount'],
    min: [1, 'Amount must be at least 1'],
  },
  category: {
    type: String,
    enum: ['General Donation', 'Gau Seva', 'Festival Donation', 'Annadan'],
    default: 'General Donation',
  },
  status: {
    type: String,
    enum: ['pending', 'completed', 'failed'],
    default: 'pending',
  },
  razorpayOrderId: {
    type: String,
  },
  razorpayPaymentId: {
    type: String,
  },
  message: {
    type: String,
    maxlength: [500, 'Message cannot exceed 500 characters'],
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model('Donation', DonationSchema);
