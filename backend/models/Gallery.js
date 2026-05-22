const FirestoreModel = require('../config/firestoreModel');

const schema = {
  title: { type: String },
  category: { type: String, default: 'Festivals' },
  mediaType: { type: String, default: 'image' },
  url: { type: String },
  createdAt: { type: Date, default: () => new Date() }
};

const Gallery = new FirestoreModel('gallery', schema);

module.exports = Gallery;
