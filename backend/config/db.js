const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/mota-mandir';
    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 5000,
    });
    console.log(`MongoDB Connected: ${conn.connection.host}`);
    return conn;
  } catch (error) {
    console.error(`MongoDB Connection Error: ${error.message}`);
    // If in development mode, we can log and continue or exit,
    // but in serverless we shouldn't kill the process immediately to let other requests execute.
    if (process.env.NODE_ENV === 'development') {
      console.warn('Continuing execution without active MongoDB connection (check if MongoDB is running locally).');
    }
  }
};

module.exports = connectDB;
