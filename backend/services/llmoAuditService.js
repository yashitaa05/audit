const { addCheck, createAuditAccumulator, finalizeAudit } = require('./scoringService');
const { containsAny, firstSentences } = require('./auditUtils');

const SERVICE_TERMS = ['services', 'products', 'features', 'solutions', 'platform'];
const BUSINESS_FACT_TERMS = ['location', 'pricing', 'customers', 'industry', 'founded', 'team', 'use case', 'services', 'contact'];

function wordCount(text) {
  return String(text || '').trim().split(/\s+/).filter(Boolean).length;
}

function runLlmoAudit(page) {
  const result = createAuditAccumulator();
  const hasBrand = Boolean((page.title && page.title.length >= 3) || (page.headings.h1[0] && page.headings.h1[0].length >= 3));
  const hasGoodMeta = page.metaDescription.length >= 70;
  const goodHeadings = page.headings.h1.length === 1 && page.headings.h2.length >= 2;
  const hasServiceDescription = containsAny(page.pageText, SERVICE_TERMS);
  const hasSchema = page.schemas.length > 0;
  const readableParagraphs = page.paragraphs.filter((paragraph) => {
    const count = wordCount(paragraph);
    return count >= 40 && count <= 120;
  });
  const hasReadableBlocks = readableParagraphs.length > 0 && page.allHeadings.length > 0 && page.$('ul li, ol li').length > 0;
  const hasInternalLinks = page.internalLinks.length > 0;
  const hasBusinessFacts = containsAny(page.pageText, BUSINESS_FACT_TERMS);
  const hasAbout = page.internalLinks.some((link) => containsAny(`${link.href} ${link.text}`, ['about', 'about us', 'about-us']));

  addCheck(result, hasBrand, 'Clear brand name detected', 15, 'Use a meaningful title or H1 that names the brand/entity.');
  addCheck(result, hasGoodMeta, 'Meta description is present and descriptive', 10, 'Add a meta description with at least 70 characters.');
  addCheck(result, goodHeadings, 'Good heading structure detected', 10, 'Use exactly one H1 and at least two H2 headings.');
  addCheck(result, hasServiceDescription, 'Service/product description detected', 15, 'Clearly describe services, products, features, solutions, or platform.');
  addCheck(result, hasSchema, 'Schema markup detected', 15, 'Add JSON-LD schema markup.');
  addCheck(result, hasReadableBlocks, 'AI-readable content blocks detected', 10, 'Use 40-120 word paragraphs, headings, and bullet/list content.');
  addCheck(result, hasInternalLinks, 'Internal links detected', 10, 'Add internal links to important business pages.');
  addCheck(result, hasBusinessFacts, 'Important business facts detected', 10, 'Include location, pricing, customers, industry, founded date, team, use cases, services, or contact details.');
  addCheck(result, hasAbout, 'About page link detected', 5, 'Add an internal About page link.');

  const audit = finalizeAudit(result);

  return {
    ...audit,
    brandUnderstanding: firstSentences(page.metaDescription || page.pageText, 2) || 'Unable to summarize brand understanding from fetched HTML.',
    missingEntityDetails: audit.failed
      .filter((item) => /brand|description|business facts|about/i.test(item)),
    aiReadableBlocks: readableParagraphs.slice(0, 4),
    schemaSuggestions: [
      'Organization',
      'WebSite',
      hasServiceDescription ? 'Service' : 'Product or Service',
      'FAQPage where FAQ content exists',
    ],
  };
}

module.exports = {
  runLlmoAudit,
};
