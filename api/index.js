const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const dotenv = require('dotenv');
const path = require('path');
const connectDB = require('../backend/config/db');

// Load environment variables
dotenv.config();

// Initialize express app
const app = express();

// Security Middlewares
app.use(helmet({
  contentSecurityPolicy: false, // Turn off CSP temporarily for easy iframe YouTube embedding & external images
}));
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Express Rate Limiter
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 200, // Limit each IP to 200 requests per windowMs
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many requests from this IP, please try again after 15 minutes' }
});
app.use('/api/', apiLimiter);

// Database Connection
const mongoose = require('mongoose');
let isSeeded = false;
app.use(async (req, res, next) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      await connectDB();
    }
    
    if (mongoose.connection.readyState === 1 && !isSeeded) {
      // Dynamic Database Seeding: Create default admin if no administrators exist
      const Admin = require('../backend/models/Admin');
      const adminExists = await Admin.findOne({});
      if (!adminExists) {
        await Admin.create({
          name: 'Temple Administrator',
          email: 'admin@motamandir.org',
          password: 'MandirAdmin2026!', // Preset password (hashed pre-save automatically)
          role: 'admin',
        });
        console.log('Seeded default administrator credentials: admin@motamandir.org / MandirAdmin2026!');
      }

      // Seed a default live stream record if none exists
      const LiveStream = require('../backend/models/LiveStream');
      const liveExists = await LiveStream.findOne({});
      if (!liveExists) {
        await LiveStream.create({
          youtubeUrl: 'https://www.youtube.com/watch?v=0h9VlyY-U8Y',
          title: 'Live Daily Aarti & Bhakti Satsang',
          description: 'Tune in online to the daily spiritual morning prayers and evening aarti services live from the temple complex.',
          isActive: false,
          thumbnail: '/public/assets/images/default-live.jpg',
        });
        console.log('Seeded initial LiveStream stream profile.');
      }
      isSeeded = true;
    }
  } catch (err) {
    console.error('Failed to initialize database connection/seeding:', err.message);
  }
  next();
});

// Define Backend API Routing Maps
app.use('/api/auth', require('../backend/routes/authRoutes'));
app.use('/api/darshan', require('../backend/routes/darshanRoutes'));
app.use('/api/donations', require('../backend/routes/donationRoutes'));
app.use('/api/events', require('../backend/routes/eventRoutes'));
app.use('/api/gallery', require('../backend/routes/galleryRoutes'));
app.use('/api/live', require('../backend/routes/liveRoutes'));
app.use('/api/announcements', require('../backend/routes/announcementRoutes'));
app.use('/api/volunteers', require('../backend/routes/volunteerRoutes'));
app.use('/api/stats', require('../backend/routes/statsRoutes'));

// Serve Static Frontend Assets (Fallback for Local Node Environments)
app.use(express.static(path.join(__dirname, '../public')));

// Root fallthrough handler (SPA or serverless fallback support)
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api/')) {
    return res.status(404).json({ success: false, message: 'API route not found' });
  }
  res.sendFile(path.join(__dirname, '../public/index.html'));
});

// Centralized Error Handling Interceptor
app.use((err, req, res, next) => {
  console.error('Express central error logger:', err.stack);
  res.status(500).json({
    success: false,
    message: err.message || 'A critical server-side exception occurred.',
  });
});

module.exports = app;
