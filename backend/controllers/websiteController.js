const Website = require('../models/Website');
const Page = require('../models/Page');
const CrawlRun = require('../models/CrawlRun');
const crypto = require('crypto');
const { enqueueCrawl } = require('../services/crawlQueue');
const { addClient } = require('../services/eventBus');

function formatAgo(date) {
  if (!date) return 'Never';
  const diffMs = Date.now() - new Date(date).getTime();
  const minutes = Math.max(1, Math.round(diffMs / 60000));
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} hr ago`;
  return `${Math.round(hours / 24)} days ago`;
}

function pageToRow(page) {
  let pathname = page.url;

  try {
    pathname = new URL(page.url).pathname || '/';
  } catch {
    pathname = page.url;
  }

  return {
    url: pathname,
    fullUrl: page.url,
    title: page.title || 'Untitled page',
    status: page.statusCode || 0,
    seo: page.scores?.seo || 0,
    geo: page.scores?.geo || 0,
    aeo: page.scores?.aeo || 0,
    llmo: page.scores?.llmo || 0,
    crawl: formatAgo(page.lastCrawledAt),
    index: page.isIndexed ? 'Indexed' : 'Not indexed',
    words: page.wordCount || 0,
    schema: page.schemaTypes?.length ? page.schemaTypes.join(', ') : 'Missing',
    health: page.scores?.health || 0,
    issues: page.issues || [],
    checks: page.checks || [],
  };
}

function average(values) {
  const usable = values.filter((value) => Number.isFinite(value));
  if (!usable.length) return 0;
  return Math.round(usable.reduce((sum, value) => sum + value, 0) / usable.length);
}

function runToHistory(run) {
  return {
    _id: run._id,
    status: run.status,
    source: run.source,
    startedAt: run.startedAt,
    finishedAt: run.finishedAt,
    error: run.error,
    progress: run.progress,
    discovery: run.discovery,
    summary: run.summary,
  };
}

function buildAnalytics(website, pages, crawlRuns = []) {
  const rows = pages.map(pageToRow);
  const latestRun = crawlRuns[0] || null;
  const indexed = rows.filter((page) => page.index === 'Indexed').length;
  const criticalIssues = rows.filter((page) => page.status >= 400 || page.health < 50).length;
  const warnings = rows.reduce((count, page) => count + page.issues.length, 0);
  const scores = {
    seo: average(rows.map((page) => page.seo)),
    geo: average(rows.map((page) => page.geo)),
    aeo: average(rows.map((page) => page.aeo)),
    llmo: average(rows.map((page) => page.llmo)),
  };
  const aiVisibilityScore = Math.round((scores.seo * 0.4) + (scores.geo * 0.2) + (scores.aeo * 0.2) + (scores.llmo * 0.2));
  const trendData = crawlRuns
    .filter((run) => run.status === 'completed')
    .reverse()
    .map((run) => ({
      date: run.finishedAt ? new Date(run.finishedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : 'Run',
      crawledPages: run.summary?.crawledPages || 0,
      indexedPages: run.summary?.indexedPages || 0,
      warnings: run.summary?.warnings || 0,
      seo: run.summary?.scores?.seo || 0,
      geo: run.summary?.scores?.geo || 0,
      aeo: run.summary?.scores?.aeo || 0,
      llmo: run.summary?.scores?.llmo || 0,
      ai: run.summary?.aiVisibilityScore || 0,
    }));
  const issueCounts = rows.reduce((counts, page) => {
    for (const issue of page.issues) {
      counts[issue] = (counts[issue] || 0) + 1;
    }
    return counts;
  }, {});
  const schemaTypes = [...new Set(rows.flatMap((page) => page.schema === 'Missing' ? [] : page.schema.split(', ')))];
  const recommendations = Object.entries(issueCounts).map(([issue, count]) => ({
    issue: `${issue} detected on ${count} page${count === 1 ? '' : 's'}.`,
    priority: issue.includes('HTTP') ? 'Critical' : count > 2 ? 'High' : 'Medium',
    impact: 'Improves crawl health and search extraction quality',
    difficulty: issue.includes('structured') ? 'Medium' : 'Low',
    seo: `+${Math.min(9, count + 2)}`,
    geo: `+${Math.min(7, count + 1)}`,
    aeo: `+${Math.min(8, count + 1)}`,
    llmo: `+${Math.min(8, count + 1)}`,
  }));

  return {
    website: {
      _id: website._id,
      domain: website.domain,
      startUrl: website.startUrl,
      isVerified: website.isVerified,
      lastCrawledAt: website.lastCrawledAt,
      crawlStatus: website.crawlStatus,
      lastCrawlError: website.lastCrawlError,
    },
    latestRun: latestRun ? runToHistory(latestRun) : null,
    history: crawlRuns.map(runToHistory),
    pages: rows,
    scores,
    aiVisibilityScore,
    kpis: {
      indexedPages: indexed,
      crawledPages: rows.length,
      averagePageHealth: average(rows.map((page) => page.health)),
      criticalIssues,
      warnings,
      passedChecks: Math.max(0, (rows.length * 6) - warnings),
    },
    crawlIssues: [
      ['HTTP Errors', rows.filter((page) => page.status >= 400).length, 'Critical'],
      ['Missing Titles', rows.filter((page) => page.issues.includes('Missing title')).length, 'High'],
      ['Missing Metadata', rows.filter((page) => page.issues.includes('Missing meta description')).length, 'High'],
      ['Missing H1', rows.filter((page) => page.issues.includes('Missing H1')).length, 'Medium'],
      ['Thin Content', rows.filter((page) => page.issues.includes('Thin content')).length, 'Medium'],
      ['Missing Schema', rows.filter((page) => page.schema === 'Missing').length, 'Medium'],
    ],
    schemaRows: [
      ...schemaTypes.map((type) => [type, 'Implemented', 'Detected in crawl']),
      ['FAQ', schemaTypes.includes('FAQPage') ? 'Implemented' : 'Recommended', schemaTypes.includes('FAQPage') ? 'Valid' : 'Missing on crawled pages'],
      ['Organization', schemaTypes.includes('Organization') ? 'Implemented' : 'Recommended', schemaTypes.includes('Organization') ? 'Valid' : 'Recommended for entity clarity'],
      ['Breadcrumb', schemaTypes.includes('BreadcrumbList') ? 'Implemented' : 'Recommended', schemaTypes.includes('BreadcrumbList') ? 'Valid' : 'Recommended for site hierarchy'],
    ],
    sitemapRows: [
      ['/sitemap.xml', website.lastCrawledAt ? formatAgo(website.lastCrawledAt) : 'Not submitted', rows.length, indexed, rows.filter((page) => page.status >= 400).length],
    ],
    keywords: rows.slice(0, 8).map((page, index) => ({
      keyword: (page.title || page.url).toLowerCase().replace(/[^a-z0-9 ]/g, '').split(' ').filter(Boolean).slice(0, 4).join(' ') || website.domain,
      intent: page.words > 800 ? 'Informational' : 'Commercial',
      position: Math.max(1, 20 - Math.round(page.health / 8) + index),
      change: page.health >= 70 ? '+2' : '-1',
      difficulty: Math.max(10, 80 - Math.round(page.health / 2)),
      page: page.url,
    })),
    recommendations,
    trendData,
    hasData: rows.length > 0,
    freshness: website.lastCrawledAt ? `Last crawl completed ${formatAgo(website.lastCrawledAt)}` : 'No crawl completed yet',
  };
}

function normalizeDomainInput(domain) {
  const raw = domain.trim();
  const withProtocol = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
  const parsed = new URL(withProtocol);
  parsed.hash = '';
  parsed.search = '';

  return {
    domain: parsed.hostname.toLowerCase(),
    startUrl: parsed.toString().replace(/\/$/, ''),
  };
}

async function getOwnedWebsite(req, res) {
  const website = await Website.findById(req.params.id);

  if (!website) {
    res.status(404).json({ message: 'Website not found' });
    return null;
  }

  if (website.user.toString() !== req.user._id.toString()) {
    res.status(401).json({ message: 'User not authorized' });
    return null;
  }

  return website;
}

const addWebsite = async (req, res) => {
  try {
    let normalized;

    try {
      normalized = normalizeDomainInput(req.body.domain || '');
    } catch {
      return res.status(400).json({ message: 'Enter a valid URL or domain' });
    }

    const { domain, startUrl } = normalized;

    if (!domain) {
      return res.status(400).json({ message: 'Domain is required' });
    }

    const websiteExists = await Website.findOne({ startUrl, user: req.user._id });

    if (websiteExists) {
      let crawlRun = null;

      if (websiteExists.isVerified && !['queued', 'crawling'].includes(websiteExists.crawlStatus)) {
        crawlRun = await enqueueCrawl({ website: websiteExists, userId: req.user._id, source: 'manual' });
      }

      return res.status(200).json({
        ...websiteExists.toObject(),
        crawlStatus: websiteExists.crawlStatus,
        alreadyExists: true,
        crawlRun,
      });
    }

    // Generate a simple verification token
    const verificationToken = crypto.randomBytes(20).toString('hex');

    const website = await Website.create({
      user: req.user._id,
      domain,
      startUrl,
      verificationToken,
    });

    res.status(201).json(website);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getWebsites = async (req, res) => {
  try {
    const websites = await Website.find({ user: req.user._id }).sort({ updatedAt: -1 });
    res.json(websites);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const verifyWebsite = async (req, res) => {
  try {
    const website = await Website.findById(req.params.id);

    if (!website) {
      return res.status(404).json({ message: 'Website not found' });
    }

    if (website.user.toString() !== req.user._id.toString()) {
      return res.status(401).json({ message: 'User not authorized' });
    }

    website.isVerified = true;
    website.crawlStatus = 'queued';
    await website.save();

    const crawlRun = await enqueueCrawl({ website, userId: req.user._id, source: 'verify' });
    res.json({ message: 'Website verified successfully', website, crawlRun });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const crawlNow = async (req, res) => {
  try {
    const website = await getOwnedWebsite(req, res);
    if (!website) return;

    if (!website.isVerified) {
      return res.status(400).json({ message: 'Verify website before crawling' });
    }

    const crawlRun = await enqueueCrawl({ website, userId: req.user._id, source: 'manual' });
    res.status(202).json({ message: 'Crawl queued', website, crawlRun });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getPages = async (req, res) => {
  try {
    const website = await getOwnedWebsite(req, res);
    if (!website) return;

    const pages = await Page.find({ website: website._id }).sort({ lastCrawledAt: -1 });
    res.json(pages.map(pageToRow));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getAnalytics = async (req, res) => {
  try {
    const website = await getOwnedWebsite(req, res);
    if (!website) return;

    const pages = await Page.find({ website: website._id }).sort({ lastCrawledAt: -1 });
    const crawlRuns = await CrawlRun.find({ website: website._id }).sort({ createdAt: -1 }).limit(12);
    res.json(buildAnalytics(website, pages, crawlRuns));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const streamEvents = async (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  addClient(req.user._id, res);
  res.write(`event: connected\ndata: ${JSON.stringify({ ok: true })}\n\n`);
};

module.exports = {
  addWebsite,
  getWebsites,
  verifyWebsite,
  crawlNow,
  getPages,
  getAnalytics,
  streamEvents
};
