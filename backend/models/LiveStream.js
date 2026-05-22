const FirestoreModel = require('../config/firestoreModel');

const schema = {
  youtubeUrl: { type: String },
  title: { type: String, default: 'Live Daily Aarti & Satsang' },
  description: { type: String },
  isActive: { type: Boolean, default: false },
  thumbnail: { type: String, default: '' },
  updatedAt: { type: Date, default: () => new Date() }
};

const preHooks = {
  save: [
    async function (next) {
      this.updatedAt = new Date();
      next();
    }
  ]
};

const LiveStream = new FirestoreModel('livestreams', schema, { preHooks });

module.exports = LiveStream;
