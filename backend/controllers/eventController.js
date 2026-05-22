const Event = require('../models/Event');

// @desc    Get all events
// @route   GET /api/events
// @access  Public
exports.getEvents = async (req, res) => {
  try {
    const today = new Date();
    // Retrieve all events, keeping past events listed but ordering them chronologically
    const events = await Event.find().sort({ date: 1 });
    res.status(200).json({
      success: true,
      count: events.length,
      data: events,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Create new event
// @route   POST /api/events
// @access  Private (Admin Only)
exports.createEvent = async (req, res) => {
  try {
    const { title, description, date, time, location, imageUrl } = req.body;

    if (!title || !description || !date || !time) {
      return res.status(400).json({ success: false, message: 'Please provide title, description, date, and time' });
    }

    const event = await Event.create({
      title,
      description,
      date,
      time,
      location: location || 'Main Temple Complex',
      imageUrl: imageUrl || '/assets/images/default-event.jpg',
    });

    res.status(201).json({
      success: true,
      data: event,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Update an event
// @route   PUT /api/events/:id
// @access  Private (Admin Only)
exports.updateEvent = async (req, res) => {
  try {
    const { id } = req.params;
    let event = await Event.findById(id);

    if (!event) {
      return res.status(404).json({ success: false, message: 'Event not found' });
    }

    event = await Event.findByIdAndUpdate(id, req.body, {
      new: true,
      runValidators: true,
    });

    res.status(200).json({
      success: true,
      data: event,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Delete an event
// @route   DELETE /api/events/:id
// @access  Private (Admin Only)
exports.deleteEvent = async (req, res) => {
  try {
    const { id } = req.params;
    const event = await Event.findById(id);

    if (!event) {
      return res.status(404).json({ success: false, message: 'Event not found' });
    }

    await event.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Event successfully removed from database',
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
