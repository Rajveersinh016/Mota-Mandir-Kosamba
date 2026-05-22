const FirestoreModel = require('../config/firestoreModel');

const schema = {
  fullName: { type: String },
  email: { type: String },
  phone: { type: String },
  sevaInterest: { type: String },
  availability: { type: String },
  status: { type: String, default: 'pending' },
  createdAt: { type: Date, default: () => new Date() }
};

const Volunteer = new FirestoreModel('volunteers', schema);

module.exports = Volunteer;
