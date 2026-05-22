const Darshan = require('../models/Darshan');

// Get today's local date in YYYY-MM-DD format
const getTodayDateString = () => {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

// @desc    Get today's daily darshan
// @route   GET /api/darshan/today
// @access  Public
exports.getTodayDarshan = async (req, res) => {
  try {
    const todayStr = getTodayDateString();
    
    // Look up today's record
    let darshan = await Darshan.findOne({ date: todayStr });

    // Fallback: If no record is present for today, retrieve the latest available record
    if (!darshan) {
      darshan = await Darshan.findOne().sort({ createdAt: -1 });
    }

    if (!darshan) {
      // Return a beautiful fallback default if database is empty
      return res.status(200).json({
        success: true,
        data: {
          date: todayStr,
          imageUrl: '/assets/images/default-darshan.jpg',
          quote: 'May the divine presence of Lord Krishna fill your life with eternal joy, supreme peace, and endless love.',
          prasadDescription: 'Panchamrit & Kheer Offering',
          likes: 108,
          isPlaceholder: true
        }
      });
    }

    res.status(200).json({
      success: true,
      data: darshan,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Create or update daily darshan
// @route   POST /api/darshan
// @access  Private (Admin Only)
exports.upsertDarshan = async (req, res) => {
  try {
    const { date, imageUrl, quote, prasadDescription } = req.body;
    
    if (!imageUrl || !quote) {
      return res.status(400).json({ success: false, message: 'Please provide both image URL and spiritual quote' });
    }

    const targetDate = date || getTodayDateString();

    // Check if darshan for this date already exists
    let darshan = await Darshan.findOne({ date: targetDate });

    if (darshan) {
      // Update existing
      darshan.imageUrl = imageUrl;
      darshan.quote = quote;
      if (prasadDescription) darshan.prasadDescription = prasadDescription;
      await darshan.save();
    } else {
      // Create new
      darshan = await Darshan.create({
        date: targetDate,
        imageUrl,
        quote,
        prasadDescription: prasadDescription || 'Makhana Panchamrit & Dry Fruits',
      });
    }

    res.status(200).json({
      success: true,
      data: darshan,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Like today's daily darshan
// @route   POST /api/darshan/like/:id
// @access  Public
exports.likeDarshan = async (req, res) => {
  try {
    const { id } = req.params;

    // Check if it's a simulated placeholder
    if (id === 'placeholder' || !id || id.length < 12) {
      return res.status(200).json({
        success: true,
        likes: 109
      });
    }

    const darshan = await Darshan.findById(id);

    if (!darshan) {
      return res.status(404).json({ success: false, message: 'Daily Darshan record not found' });
    }

    darshan.likes += 1;
    await darshan.save();

    res.status(200).json({
      success: true,
      likes: darshan.likes,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
