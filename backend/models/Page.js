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
  statusCode: {
    type: Number,
    default: null,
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
  wordCount: {
    type: Number,
    default: 0,
  },
  schemaTypes: {
    type: [String],
    default: [],
  },
  issues: {
    type: [String],
    default: [],
  },
  checks: {
    type: [{
      key: String,
      label: String,
      category: String,
      status: {
        type: String,
        enum: ['pass', 'warning', 'fail'],
      },
      impact: String,
      evidence: String,
      weight: Number,
    }],
    default: [],
  },
  lastCrawlRun: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'CrawlRun',
    default: null,
  },
  scores: {
    seo: { type: Number, default: 0 },
    geo: { type: Number, default: 0 },
    aeo: { type: Number, default: 0 },
    llmo: { type: Number, default: 0 },
    health: { type: Number, default: 0 },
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
