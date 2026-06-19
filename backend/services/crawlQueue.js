const CrawlRun = require('../models/CrawlRun');
const Website = require('../models/Website');
const { crawlWebsite } = require('./crawlerService');
const { publish } = require('./eventBus');

const pending = [];
let active = false;

async function enqueueCrawl({ website, userId, source = 'manual' }) {
  const crawlRun = await CrawlRun.create({
    website: website._id,
    user: userId,
    source,
    status: 'queued',
  });

  website.crawlStatus = 'queued';
  website.lastCrawlError = null;
  await website.save();

  pending.push({ crawlRunId: crawlRun._id, websiteId: website._id, userId });
  publish(userId, 'crawl:queued', {
    websiteId: website._id,
    crawlRunId: crawlRun._id,
    status: 'queued',
  });

  processQueue();
  return crawlRun;
}

async function resumeQueuedCrawls() {
  const staleRuns = await CrawlRun.find({ status: { $in: ['queued', 'crawling'] } }).sort({ createdAt: 1 });

  for (const run of staleRuns) {
    const website = await Website.findById(run.website);
    if (!website) continue;

    run.status = 'queued';
    run.error = null;
    await run.save();

    website.crawlStatus = 'queued';
    website.lastCrawlError = null;
    await website.save();

    pending.push({ crawlRunId: run._id, websiteId: website._id, userId: run.user });
  }

  processQueue();
}

async function processQueue() {
  if (active) return;
  active = true;

  while (pending.length) {
    const job = pending.shift();

    try {
      await crawlWebsite(job);
    } catch (error) {
      await CrawlRun.findByIdAndUpdate(job.crawlRunId, {
        status: 'failed',
        finishedAt: new Date(),
        error: error.message,
      });
      await Website.findByIdAndUpdate(job.websiteId, {
        crawlStatus: 'failed',
        lastCrawlError: error.message,
      });
      publish(job.userId, 'crawl:error', {
        websiteId: job.websiteId,
        crawlRunId: job.crawlRunId,
        status: 'failed',
        message: error.message,
      });
    }
  }

  active = false;
}

module.exports = {
  enqueueCrawl,
  resumeQueuedCrawls,
};
