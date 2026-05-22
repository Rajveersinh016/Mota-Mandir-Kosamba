const FirestoreModel = require('../config/firestoreModel');

const schema = {
  date: { type: String },
  imageUrl: { type: String },
  quote: { type: String },
  prasadDescription: { type: String, default: 'Makhana & Dry Fruits Panchamrit' },
  likes: { type: Number, default: 0 },
  createdAt: { type: Date, default: () => new Date() }
};

const Darshan = new FirestoreModel('darshans', schema);

module.exports = Darshan;
