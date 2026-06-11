const mongoose = require('mongoose');

const websiteSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    required: true,
    ref: 'User',
  },
  domain: {
    type: String,
    required: true,
  },
  verificationToken: {
    type: String,
    required: true,
  },
  isVerified: {
    type: Boolean,
    default: false,
  },
  lastCrawledAt: {
    type: Date,
    default: null,
  }
}, {
  timestamps: true,
});

const Website = mongoose.model('Website', websiteSchema);

module.exports = Website;
