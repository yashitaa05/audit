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
  startUrl: {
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
  },
  crawlStatus: {
    type: String,
    enum: ['idle', 'queued', 'crawling', 'completed', 'failed'],
    default: 'idle',
  },
  lastCrawlError: {
    type: String,
    default: null,
  }
}, {
  timestamps: true,
});

websiteSchema.pre('validate', function () {
  if (!this.startUrl && this.domain) {
    this.startUrl = `https://${this.domain}`;
  }
});

const Website = mongoose.model('Website', websiteSchema);

module.exports = Website;
