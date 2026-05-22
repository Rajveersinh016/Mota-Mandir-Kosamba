const admin = require('firebase-admin');
const dotenv = require('dotenv');
dotenv.config();

let db = null;
let isFirebaseReal = false;

// Attempt to initialize Firebase Admin SDK
try {
  const privateKey = process.env.FIREBASE_PRIVATE_KEY 
    ? process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n')
    : undefined;

  if (process.env.FIREBASE_PROJECT_ID && process.env.FIREBASE_CLIENT_EMAIL && privateKey) {
    if (!admin.apps.length) {
      admin.initializeApp({
        credential: admin.credential.cert({
          projectId: process.env.FIREBASE_PROJECT_ID,
          clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
          privateKey: privateKey,
        }),
      });
    }
    db = admin.firestore();
    isFirebaseReal = true;
    console.log('Firebase Admin SDK Initialized. Connected to Firestore.');
  } else {
    console.warn('WARNING: Firebase environment variables (FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY) are not set.');
    console.warn('Falling back to built-in in-memory Firestore database simulator.');
  }
} catch (error) {
  console.error('Firebase Admin SDK Initialization Error:', error.message);
  console.warn('Falling back to built-in in-memory Firestore database simulator.');
}

// Global In-memory Database Store
const mockDb = {
  collections: {}
};

module.exports = {
  db,
  isFirebaseReal,
  mockDb
};
