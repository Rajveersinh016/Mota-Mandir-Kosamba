const Gallery = require('../models/Gallery');

// @desc    Get gallery items
// @route   GET /api/gallery
// @access  Public
exports.getGalleryItems = async (req, res) => {
  try {
    const { category } = req.query;
    let filter = {};

    if (category && category !== 'All') {
      filter.category = category;
    }

    const items = await Gallery.find(filter).sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: items.length,
      data: items,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Add media item to gallery
// @route   POST /api/gallery
// @access  Private (Admin Only)
exports.createGalleryItem = async (req, res) => {
  try {
    const { title, category, mediaType, url } = req.body;

    if (!title || !url) {
      return res.status(400).json({ success: false, message: 'Please provide item title and media file URL' });
    }

    const item = await Gallery.create({
      title,
      category: category || 'Festivals',
      mediaType: mediaType || 'image',
      url,
    });

    res.status(201).json({
      success: true,
      data: item,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Remove item from gallery
// @route   DELETE /api/gallery/:id
// @access  Private (Admin Only)
exports.deleteGalleryItem = async (req, res) => {
  try {
    const { id } = req.params;
    const item = await Gallery.findById(id);

    if (!item) {
      return res.status(404).json({ success: false, message: 'Gallery item not found' });
    }

    await item.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Gallery item successfully deleted from media record',
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
