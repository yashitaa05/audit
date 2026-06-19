const { fetchWebsite } = require('./fetchWebsiteService');
const { extractPageData } = require('../utils/extractPageData');
const { clampScore } = require('../utils/statusHelper');
const { normalizeUrl } = require('../utils/normalizeUrl');

function clamp(value) {
  return clampScore(value);
}

async function fetchAuditContext(inputUrl) {
  const fetched = await fetchWebsite(inputUrl);
  const pageData = extractPageData(fetched);
  pageData.bodyText = pageData.pageText;
  pageData.meta = {
    robots: pageData.robotsMeta,
    viewport: pageData.viewport,
    ...pageData.openGraph,
    ...pageData.twitter,
  };
  pageData.schema = pageData.schemas;
  return pageData;
}

function makeCheck(key, label, passed, evidence, suggestion, points = 10, unable = false) {
  return {
    key,
    label,
    status: unable ? 'unable' : passed ? 'pass' : 'fail',
    evidence,
    suggestion,
    points,
  };
}

function scoreFromChecks(checks) {
  return clamp(100 - checks.reduce((sum, check) => {
    if (check.status === 'fail') return sum + check.points;
    if (check.status === 'unable') return sum + Math.round(check.points * 0.35);
    return sum;
  }, 0));
}

function splitChecks(checks) {
  return {
    passedChecks: checks.filter((check) => check.status === 'pass'),
    warningChecks: checks.filter((check) => check.status === 'warning'),
    failedChecks: checks.filter((check) => check.status === 'fail'),
    unableToVerify: checks.filter((check) => check.status === 'unable'),
  };
}

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function containsAny(text, words) {
  const haystack = String(text || '');
  return words.some((word) => {
    const escaped = escapeRegex(word);
    const isPhrase = /\s/.test(word);
    const pattern = isPhrase ? escaped.replace(/\s+/g, '\\s+') : `\\b${escaped}\\b`;
    return new RegExp(pattern, 'i').test(haystack);
  });
}

function firstSentences(text, count = 2) {
  return String(text || '')
    .split(/(?<=[.!?])\s+/)
    .map((item) => item.trim())
    .filter(Boolean)
    .slice(0, count)
    .join(' ');
}

function extractSchemaTypes(item) {
  if (!item || typeof item !== 'object') return [];

  const directTypes = Array.isArray(item['@type']) ? item['@type'] : [item['@type']].filter(Boolean);
  const graphTypes = Array.isArray(item['@graph']) ? item['@graph'].flatMap(extractSchemaTypes) : [];
  const nestedTypes = Object.values(item)
    .filter((value) => value && typeof value === 'object' && !Array.isArray(value))
    .flatMap(extractSchemaTypes);

  return [...directTypes, ...graphTypes, ...nestedTypes];
}

module.exports = {
  clamp,
  containsAny,
  fetchAuditContext,
  firstSentences,
  makeCheck,
  normalizeUrl,
  scoreFromChecks,
  splitChecks,
};
