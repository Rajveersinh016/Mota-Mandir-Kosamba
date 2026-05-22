const Announcement = require('../models/Announcement');

// @desc    Get active announcements
// @route   GET /api/announcements
// @access  Public
exports.getActiveAnnouncements = async (req, res) => {
  try {
    // Return only active ones, sorting high priority first, then date descending
    const announcements = await Announcement.find({ isActive: true })
      .sort({ priority: 1, createdAt: -1 }); // 'high' is alphabetically before 'medium' / 'low' or custom sorting if needed.
      // Wait, let's make sure priority high is served first. Since 'high', 'medium', 'low' is alphabetic:
      // 'high' starts with h, 'low' starts with l, 'medium' starts with m.
      // High, Medium, Low is alphabetical: H, L, M. This works or we can sort manually.
      // Let's sort manually or just sort by createdAt descending which is very standard.
    
    // Custom sort: high first, then medium, then low
    const priorityMap = { high: 3, medium: 2, low: 1 };
    const sortedAnnouncements = announcements.sort((a, b) => {
      return (priorityMap[b.priority] || 0) - (priorityMap[a.priority] || 0);
    });

    res.status(200).json({
      success: true,
      count: sortedAnnouncements.length,
      data: sortedAnnouncements,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get all announcements (Full list for admin panel)
// @route   GET /api/announcements/all
// @access  Private (Admin Only)
exports.getAllAnnouncements = async (req, res) => {
  try {
    const announcements = await Announcement.find().sort({ createdAt: -1 });
    res.status(200).json({
      success: true,
      count: announcements.length,
      data: announcements,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Create new announcement
// @route   POST /api/announcements
// @access  Private (Admin Only)
exports.createAnnouncement = async (req, res) => {
  try {
    const { text, priority, isActive } = req.body;

    if (!text) {
      return res.status(400).json({ success: false, message: 'Please provide announcement text content' });
    }

    const announcement = await Announcement.create({
      text,
      priority: priority || 'medium',
      isActive: isActive !== undefined ? isActive : true,
    });

    res.status(201).json({
      success: true,
      data: announcement,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Toggle announcement active state
// @route   PUT /api/announcements/toggle/:id
// @access  Private (Admin Only)
exports.toggleAnnouncement = async (req, res) => {
  try {
    const { id } = req.params;
    const announcement = await Announcement.findById(id);

    if (!announcement) {
      return res.status(404).json({ success: false, message: 'Announcement record not found' });
    }

    announcement.isActive = !announcement.isActive;
    await announcement.save();

    res.status(200).json({
      success: true,
      data: announcement,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Delete announcement
// @route   DELETE /api/announcements/:id
// @access  Private (Admin Only)
exports.deleteAnnouncement = async (req, res) => {
  try {
    const { id } = req.params;
    const announcement = await Announcement.findById(id);

    if (!announcement) {
      return res.status(404).json({ success: false, message: 'Announcement record not found' });
    }

    await announcement.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Announcement successfully removed from database',
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
