const { addCheck, createAuditAccumulator, finalizeAudit } = require('./scoringService');

function runSeoAudit(page) {
  const result = createAuditAccumulator();
  const titleLength = page.title.length;
  const metaLength = page.metaDescription.length;
  const missingAlt = page.images.filter((image) => !image.alt).length;

  addCheck(result, Boolean(page.title), 'Title tag exists', 15, 'Add a unique, descriptive title tag.');
  addCheck(result, !page.title || (titleLength >= 30 && titleLength <= 60), 'Title length is between 30 and 60 characters', 5, 'Keep the title between 30 and 60 characters.', true);
  addCheck(result, Boolean(page.metaDescription), 'Meta description exists', 15, 'Add a useful meta description.');
  addCheck(result, !page.metaDescription || (metaLength >= 70 && metaLength <= 160), 'Meta description length is between 70 and 160 characters', 5, 'Keep the meta description between 70 and 160 characters.', true);
  addCheck(result, page.headings.h1.length > 0, 'H1 heading exists', 10, 'Add one clear H1 heading.');
  addCheck(result, page.headings.h1.length <= 1, 'Page has no more than one H1', 5, 'Use exactly one H1 heading.', true);
  addCheck(result, page.headings.h2.length > 0, 'H2 headings exist', 5, 'Add H2 headings to structure the page.');
  addCheck(result, missingAlt === 0, 'Images include alt text', 10, 'Add alt text to meaningful images.');
  addCheck(result, Boolean(page.canonical), 'Canonical URL exists', 5, 'Add a canonical URL.');
  addCheck(result, Boolean(page.viewport), 'Viewport meta tag exists', 5, 'Add a responsive viewport meta tag.');
  addCheck(result, page.wordCount >= 300, 'Page has at least 300 visible words', 10, 'Add more useful visible content.');
  addCheck(result, page.internalLinks.length > 0, 'Internal links exist', 5, 'Add internal links to important pages.');
  addCheck(result, page.externalLinks.length > 0, 'External links exist', 5, 'Add relevant external references where useful.');
  addCheck(result, page.schemas.length > 0, 'Structured data exists', 10, 'Add relevant JSON-LD structured data.');

  return finalizeAudit(result);
}

module.exports = {
  runSeoAudit,
};
