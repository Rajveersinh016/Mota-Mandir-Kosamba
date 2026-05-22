const FirestoreModel = require('../config/firestoreModel');

const schema = {
  ipAddress: { type: String, default: 'unknown' },
  userAgent: { type: String, default: 'unknown' },
  path: { type: String, default: '/' },
  createdAt: { type: Date, default: () => new Date() }
};

const Visitor = new FirestoreModel('visitors', schema);

module.exports = Visitor;
