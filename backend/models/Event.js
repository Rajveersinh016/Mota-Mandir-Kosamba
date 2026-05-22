const FirestoreModel = require('../config/firestoreModel');

const schema = {
  title: { type: String },
  description: { type: String },
  date: { type: Date },
  time: { type: String },
  location: { type: String, default: 'Main Temple Complex' },
  imageUrl: { type: String, default: '/assets/images/default-event.jpg' },
  createdAt: { type: Date, default: () => new Date() }
};

const Event = new FirestoreModel('events', schema);

module.exports = Event;
