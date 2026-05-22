const Volunteer = require('../models/Volunteer');

// @desc    Register a volunteer
// @route   POST /api/volunteers
// @access  Public
exports.registerVolunteer = async (req, res) => {
  try {
    const { fullName, email, phone, sevaInterest, availability } = req.body;

    if (!fullName || !email || !phone || !sevaInterest || !availability) {
      return res.status(400).json({ success: false, message: 'Please complete all required volunteer fields' });
    }

    const volunteer = await Volunteer.create({
      fullName,
      email,
      phone,
      sevaInterest,
      availability,
    });

    res.status(201).json({
      success: true,
      message: 'Registration successful! Thank you for offering your Seva contribution.',
      data: volunteer,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get all volunteers
// @route   GET /api/volunteers
// @access  Private (Admin Only)
exports.getVolunteersList = async (req, res) => {
  try {
    const volunteers = await Volunteer.find().sort({ createdAt: -1 });
    res.status(200).json({
      success: true,
      count: volunteers.length,
      data: volunteers,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Update volunteer status
// @route   PUT /api/volunteers/:id
// @access  Private (Admin Only)
exports.updateVolunteerStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!status || !['pending', 'approved', 'rejected'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid volunteer status code provided' });
    }

    let volunteer = await Volunteer.findById(id);

    if (!volunteer) {
      return res.status(404).json({ success: false, message: 'Volunteer record not found' });
    }

    volunteer.status = status;
    await volunteer.save();

    res.status(200).json({
      success: true,
      data: volunteer,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Delete volunteer registration record
// @route   DELETE /api/volunteers/:id
// @access  Private (Admin Only)
exports.deleteVolunteerRecord = async (req, res) => {
  try {
    const { id } = req.params;
    const volunteer = await Volunteer.findById(id);

    if (!volunteer) {
      return res.status(404).json({ success: false, message: 'Volunteer record not found' });
    }

    await volunteer.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Volunteer registration successfully deleted from system',
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
