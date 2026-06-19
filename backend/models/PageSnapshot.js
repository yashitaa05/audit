const mongoose = require('mongoose');

const pageSnapshotSchema = new mongoose.Schema({
  crawlRun: {
    type: mongoose.Schema.Types.ObjectId,
    required: true,
    ref: 'CrawlRun',
  },
  website: {
    type: mongoose.Schema.Types.ObjectId,
    required: true,
    ref: 'Website',
  },
  url: {
    type: String,
    required: true,
  },
  title: String,
  statusCode: {
    type: Number,
    default: null,
  },
  metaDescription: String,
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
  },
}, {
  timestamps: true,
});

pageSnapshotSchema.index({ crawlRun: 1, url: 1 }, { unique: true });
pageSnapshotSchema.index({ website: 1, createdAt: -1 });

const PageSnapshot = mongoose.model('PageSnapshot', pageSnapshotSchema);

module.exports = PageSnapshot;
