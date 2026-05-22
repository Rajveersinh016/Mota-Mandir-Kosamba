const Visitor = require('../models/Visitor');
const Donation = require('../models/Donation');
const Volunteer = require('../models/Volunteer');
const Event = require('../models/Event');
const LiveStream = require('../models/LiveStream');

// @desc    Get dashboard analytics metrics
// @route   GET /api/stats/dashboard
// @access  Private (Admin Only)
exports.getDashboardStats = async (req, res) => {
  try {
    // 1. Core metric counts
    const totalVisitors = await Visitor.countDocuments({});
    
    // Sum of completed donations
    const donationAggregation = await Donation.aggregate([
      { $match: { status: 'completed' } },
      { $group: { _id: null, total: { $sum: '$amount' } } }
    ]);
    const totalDonations = donationAggregation[0] ? donationAggregation[0].total : 0;
    
    const totalVolunteers = await Volunteer.countDocuments({});
    
    const upcomingEvents = await Event.countDocuments({
      date: { $gte: new Date() }
    });

    const live = await LiveStream.findOne({});
    const liveStatus = live ? live.isActive : false;

    // 2. Trend: Visitor hits over past 7 days
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    
    const visitorTrendAggregation = await Visitor.aggregate([
      { $match: { createdAt: { $gte: sevenDaysAgo } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          hits: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    // Format visitor trend ensuring all past 7 days have entries
    const visitorTrend = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().slice(0, 10);
      const match = visitorTrendAggregation.find(item => item._id === dateStr);
      visitorTrend.push({
        date: dateStr,
        hits: match ? match.hits : 0
      });
    }

    // 3. Category Distribution: Donation summaries grouped by categories
    const donationCategories = await Donation.aggregate([
      { $match: { status: 'completed' } },
      { $group: { _id: '$category', total: { $sum: '$amount' } } }
    ]);

    const categoriesList = ['General Donation', 'Gau Seva', 'Festival Donation', 'Annadan'];
    const donationDistribution = categoriesList.map(cat => {
      const match = donationCategories.find(item => item._id === cat);
      return {
        category: cat,
        total: match ? match.total : 0
      };
    });

    res.status(200).json({
      success: true,
      stats: {
        totalVisitors,
        totalDonations,
        totalVolunteers,
        upcomingEvents,
        liveStatus,
      },
      charts: {
        visitorTrend,
        donationDistribution
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Register a visitor page hit
// @route   POST /api/stats/hit
// @access  Public
exports.registerVisitorHit = async (req, res) => {
  try {
    const { path } = req.body;
    
    // Skip logging admin actions and API calls for cleaner traffic datasets
    if (path && (path.startsWith('/api/') || path.startsWith('/admin'))) {
      return res.status(200).json({ success: true, message: 'Skipped hit logging' });
    }

    await Visitor.create({
      ipAddress: req.ip || req.headers['x-forwarded-for'] || 'unknown',
      userAgent: req.headers['user-agent'] || 'unknown',
      path: path || '/'
    });

    res.status(200).json({ success: true });
  } catch (error) {
    // Fail silently to prevent user experience blockages due to backend metrics logging
    console.error('Visitor metrics logging failed:', error.message);
    res.status(200).json({ success: true });
  }
};
