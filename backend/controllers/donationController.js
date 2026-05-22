const Donation = require('../models/Donation');

// @desc    Initiate donation / Create Razorpay Order
// @route   POST /api/donations/order
// @access  Public
exports.createDonationOrder = async (req, res) => {
  try {
    const { amount, donorName, donorEmail, donorPhone, category, message } = req.body;

    if (!amount || amount < 1) {
      return res.status(400).json({ success: false, message: 'Please specify a valid donation amount' });
    }

    // Generate a unique simulated order ID (e.g. order_9Pq... matching Razorpay patterns)
    const orderId = `order_${Math.random().toString(36).substring(2, 15).toUpperCase()}`;

    // Log the pending donation into our DB
    const donation = await Donation.create({
      donorName: donorName || 'Anonymous Donor',
      donorEmail,
      donorPhone,
      amount,
      category: category || 'General Donation',
      razorpayOrderId: orderId,
      message,
      status: 'pending',
    });

    res.status(201).json({
      success: true,
      orderId,
      amount: amount * 100, // Amount in paise for Razorpay standard configurations
      currency: 'INR',
      donationId: donation._id,
      keyId: process.env.RAZORPAY_KEY_ID || 'rzp_test_6k8J3m9pQ2n4rT',
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Verify transaction & capture status
// @route   POST /api/donations/verify
// @access  Public
exports.verifyDonationPayment = async (req, res) => {
  try {
    const { razorpayOrderId, razorpayPaymentId, status } = req.body;

    if (!razorpayOrderId) {
      return res.status(400).json({ success: false, message: 'Missing Razorpay transaction references' });
    }

    // Look up the donation logs matching the order ID
    const donation = await Donation.findOne({ razorpayOrderId });

    if (!donation) {
      return res.status(404).json({ success: false, message: 'Corresponding donation order not found' });
    }

    if (status === 'success' || status === 'completed') {
      donation.status = 'completed';
      donation.razorpayPaymentId = razorpayPaymentId || `pay_${Math.random().toString(36).substring(2, 15).toUpperCase()}`;
      await donation.save();

      return res.status(200).json({
        success: true,
        message: 'Donation successfully captured and completed!',
        receipt: {
          id: donation._id,
          donor: donation.donorName,
          amount: donation.amount,
          category: donation.category,
          date: donation.createdAt,
          paymentId: donation.razorpayPaymentId,
        },
      });
    } else {
      donation.status = 'failed';
      await donation.save();
      return res.status(400).json({ success: false, message: 'Transaction flagged as unsuccessful or failed' });
    }
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get all donations
// @route   GET /api/donations
// @access  Private (Admin Only)
exports.getDonationsList = async (req, res) => {
  try {
    const donations = await Donation.find().sort({ createdAt: -1 });
    res.status(200).json({
      success: true,
      count: donations.length,
      data: donations,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
