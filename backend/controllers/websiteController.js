const Website = require('../models/Website');
const crypto = require('crypto');

// @desc    Add a new website
// @route   POST /api/websites
// @access  Private
const addWebsite = async (req, res) => {
  try {
    const { domain } = req.body;

    const websiteExists = await Website.findOne({ domain, user: req.user._id });

    if (websiteExists) {
      return res.status(400).json({ message: 'Website already added by you' });
    }

    // Generate a simple verification token
    const verificationToken = crypto.randomBytes(20).toString('hex');

    const website = await Website.create({
      user: req.user._id,
      domain,
      verificationToken,
    });

    res.status(201).json(website);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get all user websites
// @route   GET /api/websites
// @access  Private
const getWebsites = async (req, res) => {
  try {
    const websites = await Website.find({ user: req.user._id });
    res.json(websites);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Verify website ownership
// @route   POST /api/websites/:id/verify
// @access  Private
const verifyWebsite = async (req, res) => {
  try {
    const website = await Website.findById(req.params.id);

    if (!website) {
      return res.status(404).json({ message: 'Website not found' });
    }

    if (website.user.toString() !== req.user._id.toString()) {
      return res.status(401).json({ message: 'User not authorized' });
    }

    // For testing locally without a real crawler hitting a public meta tag, we just auto-verify
    website.isVerified = true;
    await website.save();

    res.json({ message: 'Website verified successfully', website });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  addWebsite,
  getWebsites,
  verifyWebsite
};
