const LiveStream = require('../models/LiveStream');

// Helper to extract clean YouTube video ID from complete URLs
const extractYoutubeId = (url) => {
  if (!url) return '';
  const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
  const match = url.match(regExp);
  return (match && match[2].length === 11) ? match[2] : url;
};

// @desc    Get current live stream configurations
// @route   GET /api/live
// @access  Public
exports.getLiveStream = async (req, res) => {
  try {
    let live = await LiveStream.findOne({});

    if (!live) {
      // Return structured defaults if no database entry is active
      return res.status(200).json({
        success: true,
        data: {
          youtubeUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
          youtubeId: 'dQw4w9WgXcQ',
          title: 'Daily Evening Aarti & Bhajan Satsang',
          description: 'Join the sacred congregation online for divine morning and evening prayers.',
          isActive: false,
          thumbnail: '/assets/images/default-live.jpg',
        },
      });
    }

    const liveObj = live.toObject();
    liveObj.youtubeId = extractYoutubeId(live.youtubeUrl);

    res.status(200).json({
      success: true,
      data: liveObj,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Update live stream configurations
// @route   POST /api/live
// @access  Private (Admin Only)
exports.updateLiveStream = async (req, res) => {
  try {
    const { youtubeUrl, title, description, isActive, thumbnail } = req.body;

    if (!youtubeUrl) {
      return res.status(400).json({ success: false, message: 'Please provide a valid YouTube URL' });
    }

    let live = await LiveStream.findOne({});

    if (live) {
      // Update existing record
      live.youtubeUrl = youtubeUrl;
      if (title !== undefined) live.title = title;
      if (description !== undefined) live.description = description;
      if (isActive !== undefined) live.isActive = isActive;
      if (thumbnail !== undefined) live.thumbnail = thumbnail;
      await live.save();
    } else {
      // Seed first record
      live = await LiveStream.create({
        youtubeUrl,
        title: title || 'Live Daily Aarti & Satsang',
        description: description || 'Daily live streaming sessions from the temple complex',
        isActive: isActive || false,
        thumbnail: thumbnail || '',
      });
    }

    const liveObj = live.toObject();
    liveObj.youtubeId = extractYoutubeId(live.youtubeUrl);

    res.status(200).json({
      success: true,
      data: liveObj,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
