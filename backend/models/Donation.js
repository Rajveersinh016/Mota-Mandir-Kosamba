const FirestoreModel = require('../config/firestoreModel');

const schema = {
  donorName: { type: String, default: 'Anonymous Donor' },
  donorEmail: { type: String },
  donorPhone: { type: String },
  amount: { type: Number },
  category: { type: String, default: 'General Donation' },
  status: { type: String, default: 'pending' },
  razorpayOrderId: { type: String },
  razorpayPaymentId: { type: String },
  message: { type: String },
  createdAt: { type: Date, default: () => new Date() }
};

const Donation = new FirestoreModel('donations', schema);

module.exports = Donation;
