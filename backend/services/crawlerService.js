const axios = require('axios');
const cheerio = require('cheerio');
const Website = require('../models/Website');
const Page = require('../models/Page');
const CrawlRun = require('../models/CrawlRun');
const PageSnapshot = require('../models/PageSnapshot');
const { publish } = require('./eventBus');

const MAX_PAGES_PER_CRAWL = Number(process.env.MAX_PAGES_PER_CRAWL || 30);
const USER_AGENT = 'AuditfyBot/1.0 (+http://localhost)';

function normalizeDomain(domain) {
  return domain.replace(/^https?:\/\//i, '').replace(/\/+$/, '');
}

function clamp(value) {
  return Math.max(0, Math.min(100, Math.round(value)));
}

function average(values) {
  const usable = values.filter((value) => Number.isFinite(value));
  if (!usable.length) return 0;
  return Math.round(usable.reduce((sum, value) => sum + value, 0) / usable.length);
}

function addCheck(checks, key, label, category, passed, evidence, weight = 8, warning = false) {
  checks.push({
    key,
    label,
    category,
    status: passed ? 'pass' : warning ? 'warning' : 'fail',
    impact: passed ? 'Signal present' : 'Needs attention',
    evidence,
    weight,
  });
}

function scoreFromChecks(checks, categories) {
  const scoped = checks.filter((check) => categories.includes(check.category));
  const total = scoped.reduce((sum, check) => sum + check.weight, 0);
  if (!total) return 0;

  const earned = scoped.reduce((sum, check) => {
    if (check.status === 'pass') return sum + check.weight;
    if (check.status === 'warning') return sum + (check.weight * 0.45);
    return sum;
  }, 0);

  return clamp((earned / total) * 100);
}

function scorePage(pageData) {
  const checks = pageData.checks;
  const seo = scoreFromChecks(checks, ['technical', 'metadata', 'content', 'schema']);
  const geo = scoreFromChecks(checks, ['content', 'schema', 'ai']);
  const aeo = scoreFromChecks(checks, ['metadata', 'content', 'schema', 'ai']);
  const llmo = scoreFromChecks(checks, ['content', 'schema', 'ai']);
  const health = clamp((seo + geo + aeo + llmo) / 4 - (pageData.statusCode >= 400 ? 20 : 0));

  return { seo, geo, aeo, llmo, health };
}

function buildChecks({ statusCode, title, metaDescription, headings, wordCount, schemaTypes, robotsBlocked = false }) {
  const checks = [];

  addCheck(checks, 'robots-allowed', 'URL allowed by robots.txt', 'technical', !robotsBlocked, robotsBlocked ? 'Blocked by robots.txt' : 'Allowed', 14);
  addCheck(checks, 'http-ok', 'HTTP status is crawlable', 'technical', statusCode >= 200 && statusCode < 400, `Status ${statusCode || 'not fetched'}`, 14);
  addCheck(checks, 'title-present', 'Title tag exists', 'metadata', Boolean(title), title || 'No title tag found', 10);
  addCheck(checks, 'meta-description', 'Meta description exists', 'metadata', Boolean(metaDescription), metaDescription || 'No description found', 9);
  addCheck(checks, 'single-h1', 'Exactly one H1', 'content', headings.h1.length === 1, `${headings.h1.length} H1 headings`, 10, headings.h1.length > 1);
  addCheck(checks, 'supporting-headings', 'Supporting H2 structure', 'content', headings.h2.length >= 2, `${headings.h2.length} H2 headings`, 7, headings.h2.length === 1);
  addCheck(checks, 'copy-depth', 'Substantial body copy', 'content', wordCount >= 500, `${wordCount} words`, 10, wordCount >= 250);
  addCheck(checks, 'structured-data', 'Structured data detected', 'schema', schemaTypes.length > 0, schemaTypes.length ? schemaTypes.join(', ') : 'No JSON-LD schema found', 10);
  addCheck(checks, 'answer-ready', 'Answer extraction readiness', 'ai', headings.h2.length >= 2 && wordCount >= 500, `${headings.h2.length} sections, ${wordCount} words`, 8, wordCount >= 250);
  addCheck(checks, 'entity-context', 'Entity context for AI systems', 'ai', Boolean(metaDescription) && schemaTypes.length > 0, schemaTypes.length ? 'Metadata and schema present' : 'Missing metadata or schema', 8, Boolean(metaDescription));

  return checks;
}

function issuesFromChecks(checks, statusCode) {
  const issues = checks.filter((check) => check.status === 'fail').map((check) => check.label);
  if (statusCode >= 400) issues.push(`HTTP ${statusCode}`);
  return [...new Set(issues)];
}

function extractSchemaTypes($) {
  return $('script[type="application/ld+json"]').map((_, el) => {
    try {
      const parsed = JSON.parse($(el).contents().text());
      const values = Array.isArray(parsed) ? parsed : [parsed];
      return values.map((item) => item['@type']).flat().filter(Boolean);
    } catch {
      return [];
    }
  }).get();
}

function extractPage(url, response) {
  const html = response.data || '';
  const $ = cheerio.load(html);
  const text = $('body').text().replace(/\s+/g, ' ').trim();
  const title = ($('title').first().text() || '').trim();
  const metaDescription = ($('meta[name="description"]').attr('content') || '').trim();
  const headings = {
    h1: $('h1').map((_, el) => $(el).text().trim()).get().filter(Boolean),
    h2: $('h2').map((_, el) => $(el).text().trim()).get().filter(Boolean),
  };
  const schemaTypes = [...new Set(extractSchemaTypes($))];
  const wordCount = text ? text.split(/\s+/).length : 0;
  const statusCode = response.status;
  const checks = buildChecks({ statusCode, title, metaDescription, headings, wordCount, schemaTypes });
  const issues = issuesFromChecks(checks, statusCode);
  const pageData = {
    url,
    title,
    statusCode,
    metaDescription,
    headings,
    isIndexed: statusCode >= 200 && statusCode < 300,
    wordCount,
    schemaTypes,
    checks,
    issues,
    lastCrawledAt: new Date(),
  };

  pageData.scores = scorePage(pageData);
  return pageData;
}

function buildBlockedPage(url, reason) {
  const checks = buildChecks({
    statusCode: 0,
    title: '',
    metaDescription: '',
    headings: { h1: [], h2: [] },
    wordCount: 0,
    schemaTypes: [],
    robotsBlocked: true,
  });
  const pageData = {
    url,
    title: 'URL not crawlable',
    statusCode: 0,
    metaDescription: reason,
    headings: { h1: [], h2: [] },
    isIndexed: false,
    wordCount: 0,
    schemaTypes: [],
    checks,
    issues: [...issuesFromChecks(checks, 0), reason],
    lastCrawledAt: new Date(),
  };

  pageData.scores = scorePage(pageData);
  return pageData;
}

async function persistPage({ website, crawlRun, pageData }) {
  await Page.findOneAndUpdate(
    { website: website._id, url: pageData.url },
    { $set: { website: website._id, lastCrawlRun: crawlRun._id, ...pageData } },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  await PageSnapshot.findOneAndUpdate(
    { crawlRun: crawlRun._id, url: pageData.url },
    { $set: { crawlRun: crawlRun._id, website: website._id, ...pageData } },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
}

function extractLinks(baseUrl, response) {
  const $ = cheerio.load(response.data || '');
  const origin = new URL(baseUrl).origin;
  const links = new Set([baseUrl]);

  $('a[href]').each((_, el) => {
    try {
      const nextUrl = new URL($(el).attr('href'), baseUrl);
      nextUrl.hash = '';
      if (nextUrl.origin === origin) {
        links.add(nextUrl.toString().replace(/\/$/, ''));
      }
    } catch {
      // Ignore malformed links found on crawled pages.
    }
  });

  return [...links];
}

async function fetchUrl(url, responseType = 'text') {
  return axios.get(url, {
    headers: { 'User-Agent': USER_AGENT },
    maxRedirects: 5,
    responseType,
    timeout: 12000,
    validateStatus: () => true,
  });
}

async function fetchRoot(domain) {
  const normalized = normalizeDomain(domain);

  try {
    const response = await fetchUrl(`https://${normalized}`);
    return { url: `https://${normalized}`, response };
  } catch {
    const response = await fetchUrl(`http://${normalized}`);
    return { url: `http://${normalized}`, response };
  }
}

async function fetchStart(website) {
  if (website.startUrl) {
    try {
      const response = await fetchUrl(website.startUrl);
      return { url: website.startUrl, response };
    } catch {
      // Fall through to domain root fallback.
    }
  }

  return fetchRoot(website.domain);
}

function parseRobots(baseUrl, body) {
  const origin = new URL(baseUrl).origin;
  const lines = String(body || '').split(/\r?\n/);
  const sitemapUrls = [];
  const disallowRules = [];
  let applies = false;

  for (const rawLine of lines) {
    const line = rawLine.split('#')[0].trim();
    if (!line) continue;
    const [rawKey, ...rest] = line.split(':');
    const key = rawKey.trim().toLowerCase();
    const value = rest.join(':').trim();

    if (key === 'sitemap' && value) {
      sitemapUrls.push(value);
    }

    if (key === 'user-agent') {
      const agent = value.toLowerCase();
      applies = agent === '*' || agent.includes('auditfybot');
      continue;
    }

    if (applies && key === 'disallow' && value) {
      disallowRules.push(value);
    }
  }

  return {
    robotsUrl: `${origin}/robots.txt`,
    sitemapUrls,
    isAllowed(url) {
      const pathname = new URL(url).pathname;
      return !disallowRules.some((rule) => rule !== '/' && pathname.startsWith(rule));
    },
    blocksRoot: disallowRules.includes('/'),
  };
}

async function discoverRobots(baseUrl) {
  const robotsUrl = `${new URL(baseUrl).origin}/robots.txt`;

  try {
    const response = await fetchUrl(robotsUrl);
    if (response.status >= 200 && response.status < 400) {
      return parseRobots(baseUrl, response.data);
    }
  } catch {
    // Missing robots.txt should not block a crawl.
  }

  return {
    robotsUrl,
    sitemapUrls: [`${new URL(baseUrl).origin}/sitemap.xml`],
    isAllowed: () => true,
    blocksRoot: false,
  };
}

function extractUrlsFromSitemap(xml, origin) {
  const $ = cheerio.load(xml, { xmlMode: true });
  const urls = [];
  $('url > loc').each((_, el) => urls.push($(el).text().trim()));
  $('sitemap > loc').each((_, el) => urls.push($(el).text().trim()));

  return urls.filter((url) => {
    try {
      return new URL(url).origin === origin;
    } catch {
      return false;
    }
  });
}

async function discoverSitemapUrls(baseUrl, sitemapUrls) {
  const origin = new URL(baseUrl).origin;
  const discovered = new Set();
  const queue = [...new Set(sitemapUrls)].slice(0, 6);

  while (queue.length && discovered.size < MAX_PAGES_PER_CRAWL) {
    const sitemapUrl = queue.shift();

    try {
      const response = await fetchUrl(sitemapUrl);
      if (response.status >= 400) continue;

      for (const url of extractUrlsFromSitemap(response.data, origin)) {
        if (url.endsWith('.xml') && queue.length < 12) {
          queue.push(url);
        } else {
          discovered.add(url.replace(/\/$/, ''));
        }
      }
    } catch {
      // Continue with HTML discovery if sitemap fetching fails.
    }
  }

  return [...discovered];
}

function summarizePages(pages) {
  const rows = pages || [];
  const indexedPages = rows.filter((page) => page.isIndexed).length;
  const warnings = rows.reduce((count, page) => count + (page.issues?.length || 0), 0);
  const criticalIssues = rows.filter((page) => page.statusCode >= 400 || (page.scores?.health || 0) < 50).length;
  const scores = {
    seo: average(rows.map((page) => page.scores?.seo || 0)),
    geo: average(rows.map((page) => page.scores?.geo || 0)),
    aeo: average(rows.map((page) => page.scores?.aeo || 0)),
    llmo: average(rows.map((page) => page.scores?.llmo || 0)),
  };
  const aiVisibilityScore = Math.round((scores.seo * 0.4) + (scores.geo * 0.2) + (scores.aeo * 0.2) + (scores.llmo * 0.2));

  return {
    crawledPages: rows.length,
    indexedPages,
    warnings,
    criticalIssues,
    passedChecks: rows.reduce((count, page) => count + (page.checks || []).filter((check) => check.status === 'pass').length, 0),
    averagePageHealth: average(rows.map((page) => page.scores?.health || 0)),
    scores,
    aiVisibilityScore,
  };
}

async function crawlWebsite({ crawlRunId, websiteId, userId }) {
  const website = await Website.findById(websiteId);
  const crawlRun = await CrawlRun.findById(crawlRunId);
  if (!website || !crawlRun) return;

  crawlRun.status = 'crawling';
  crawlRun.startedAt = new Date();
  await crawlRun.save();

  website.crawlStatus = 'crawling';
  website.lastCrawlError = null;
  await website.save();
  publish(userId, 'crawl:update', { websiteId, crawlRunId, status: 'crawling' });

  try {
    const { url: startUrl, response: firstResponse } = await fetchStart(website);
    const robots = await discoverRobots(startUrl);

    const startUrlBlocked = robots.blocksRoot || !robots.isAllowed(startUrl);
    const sitemapUrls = startUrlBlocked ? [] : await discoverSitemapUrls(startUrl, robots.sitemapUrls);
    const htmlUrls = startUrlBlocked ? [] : extractLinks(startUrl, firstResponse);
    const urls = startUrlBlocked
      ? [startUrl]
      : [...new Set([startUrl, ...sitemapUrls, ...htmlUrls])]
        .filter((url) => robots.isAllowed(url))
        .slice(0, MAX_PAGES_PER_CRAWL);
    const crawledPages = [];

    crawlRun.discovery = {
      robotsAllowed: true,
      robotsUrl: robots.robotsUrl,
      sitemapUrls: robots.sitemapUrls,
      discoveredUrls: urls.length,
    };
    crawlRun.progress = { completed: 0, total: urls.length };
    await crawlRun.save();

    for (const [index, url] of urls.entries()) {
      const response = url === startUrl ? firstResponse : await fetchUrl(url);
      const pageData = startUrlBlocked && url === startUrl
        ? buildBlockedPage(url, 'robots.txt blocks crawling this URL')
        : extractPage(url, response);
      crawledPages.push(pageData);

      await persistPage({ website, crawlRun, pageData });

      crawlRun.progress = { completed: index + 1, total: urls.length };
      await crawlRun.save();

      publish(userId, 'crawl:page', {
        websiteId,
        crawlRunId,
        url,
        completed: index + 1,
        total: urls.length,
      });
    }

    const summary = summarizePages(crawledPages);
    crawlRun.status = 'completed';
    crawlRun.finishedAt = new Date();
    crawlRun.summary = summary;
    await crawlRun.save();

    website.crawlStatus = 'completed';
    website.lastCrawledAt = crawlRun.finishedAt;
    await website.save();

    publish(userId, 'crawl:complete', {
      websiteId,
      crawlRunId,
      status: 'completed',
      total: urls.length,
      summary,
    });
  } catch (error) {
    crawlRun.status = 'failed';
    crawlRun.finishedAt = new Date();
    crawlRun.error = error.message;
    await crawlRun.save();

    website.crawlStatus = 'failed';
    website.lastCrawlError = error.message;
    await website.save();

    publish(userId, 'crawl:error', {
      websiteId,
      crawlRunId,
      status: 'failed',
      message: error.message,
    });
  }
}

module.exports = {
  crawlWebsite,
};
