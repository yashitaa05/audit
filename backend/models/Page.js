const mongoose = require('mongoose');

const pageSchema = new mongoose.Schema({
  website: {
    type: mongoose.Schema.Types.ObjectId,
    required: true,
    ref: 'Website',
  },
  url: {
    type: String,
    required: true,
  },
  title: {
    type: String,
  },
  metaDescription: {
    type: String,
  },
  headings: {
    h1: [String],
    h2: [String],
  },
  isIndexed: {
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

const Page = mongoose.model('Page', pageSchema);

module.exports = Page;
