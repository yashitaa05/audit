const mongoose = require('mongoose');

const crawlRunSchema = new mongoose.Schema({
  website: {
    type: mongoose.Schema.Types.ObjectId,
    required: true,
    ref: 'Website',
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    required: true,
    ref: 'User',
  },
  status: {
    type: String,
    enum: ['queued', 'crawling', 'completed', 'failed'],
    default: 'queued',
  },
  source: {
    type: String,
    enum: ['verify', 'manual', 'scheduled'],
    default: 'manual',
  },
  startedAt: {
    type: Date,
    default: null,
  },
  finishedAt: {
    type: Date,
    default: null,
  },
  error: {
    type: String,
    default: null,
  },
  progress: {
    completed: { type: Number, default: 0 },
    total: { type: Number, default: 0 },
  },
  discovery: {
    robotsAllowed: { type: Boolean, default: true },
    robotsUrl: { type: String, default: null },
    sitemapUrls: { type: [String], default: [] },
    discoveredUrls: { type: Number, default: 0 },
  },
  summary: {
    crawledPages: { type: Number, default: 0 },
    indexedPages: { type: Number, default: 0 },
    warnings: { type: Number, default: 0 },
    criticalIssues: { type: Number, default: 0 },
    passedChecks: { type: Number, default: 0 },
    averagePageHealth: { type: Number, default: 0 },
    scores: {
      seo: { type: Number, default: 0 },
      geo: { type: Number, default: 0 },
      aeo: { type: Number, default: 0 },
      llmo: { type: Number, default: 0 },
    },
    aiVisibilityScore: { type: Number, default: 0 },
  },
}, {
  timestamps: true,
});

crawlRunSchema.index({ website: 1, createdAt: -1 });

const CrawlRun = mongoose.model('CrawlRun', crawlRunSchema);

module.exports = CrawlRun;
