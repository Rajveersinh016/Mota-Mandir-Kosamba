const FirestoreModel = require('../config/firestoreModel');

const schema = {
  text: { type: String },
  priority: { type: String, default: 'medium' },
  isActive: { type: Boolean, default: true },
  createdAt: { type: Date, default: () => new Date() }
};

const Announcement = new FirestoreModel('announcements', schema);

module.exports = Announcement;
