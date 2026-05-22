const firebase = require('firebase/compat/app');
require('firebase/compat/firestore');
const admin = require('firebase-admin');
const dotenv = require('dotenv');
dotenv.config();

let db = null;
let isFirebaseReal = false;

// Extract environment variables or use the user's active Web Firebase credentials as direct defaults
const firebaseConfig = {
  apiKey: process.env.FIREBASE_API_KEY || "AIzaSyB8Fp5WqI8yJpH_QC5B9KEMs5QRiqqyfiA",
  authDomain: process.env.FIREBASE_AUTH_DOMAIN || "mota-mandir-kosamba.firebaseapp.com",
  projectId: process.env.FIREBASE_PROJECT_ID || "mota-mandir-kosamba",
  storageBucket: process.env.FIREBASE_STORAGE_BUCKET || "mota-mandir-kosamba.firebasestorage.app",
  messagingSenderId: process.env.FIREBASE_MESSAGING_SENDER_ID || "229010200600",
  appId: process.env.FIREBASE_APP_ID || "1:229010200600:web:e5fcae3fb7d1e7b0aa4b6d",
  measurementId: process.env.FIREBASE_MEASUREMENT_ID || "G-V9ZXJG5CTP"
};

// Step 1: Check if Web Firebase credentials are provided and initialize Web SDK (prioritized for user)
if (process.env.FIREBASE_MOCK !== 'true' && firebaseConfig.apiKey && firebaseConfig.projectId) {
  try {
    if (!firebase.apps.length) {
      firebase.initializeApp(firebaseConfig);
    }
    db = firebase.firestore();
    isFirebaseReal = true;
    console.log(`Connected to Firebase Firestore via Web JS SDK (Project: ${firebaseConfig.projectId})`);
  } catch (webError) {
    console.error('Firebase Web SDK Initialization Failed:', webError.message);
  }
}

// Step 2: Fallback to Firebase Admin SDK if Web SDK was not initialized and service credentials exist
if (process.env.FIREBASE_MOCK !== 'true' && !isFirebaseReal) {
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
      console.log('Connected to Firebase Firestore via Admin SDK.');
    }
  } catch (adminError) {
    console.error('Firebase Admin SDK Initialization Failed:', adminError.message);
  }
}

// Step 3: Global In-memory Database Fallback (if all cloud integrations are unreachable)
if (!isFirebaseReal) {
  console.warn('WARNING: Could not connect to any live cloud Firestore instance.');
  console.warn('Falling back to built-in in-memory Firestore database simulator.');
}

const mockDb = {
  collections: {}
};

module.exports = {
  db,
  isFirebaseReal,
  mockDb
};
