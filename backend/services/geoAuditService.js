const { addCheck, createAuditAccumulator, finalizeAudit } = require('./scoringService');
const { containsAny } = require('./auditUtils');

const TRUST_TERMS = ['testimonial', 'case study', 'review', 'client', 'trusted', 'certified', 'award', 'partner', 'customers'];
const CITATION_TERMS = ['source', 'reference', 'study', 'report', 'according to'];
const SERVICE_TERMS = ['services', 'solutions', 'products', 'platform', 'features', 'we help', 'our product'];

function hasInternalLink(page, terms) {
  return page.internalLinks.some((link) => containsAny(`${link.href} ${link.text}`, terms));
}

function runGeoAudit(page) {
  const result = createAuditAccumulator();
  const brandName = page.openGraph['og:site_name'] || page.headings.h1[0] || page.title || page.images.find((image) => /logo/i.test(image.alt))?.alt || '';
  const hasAbout = hasInternalLink(page, ['about', 'about us', 'about-us', 'company']);
  const hasContact = hasInternalLink(page, ['contact', 'contact us', 'contact-us', 'support']);
  const hasAuthorInfo = containsAny(page.pageText, ['author', 'founder', 'team', 'company', 'organization', 'about us']);
  const hasTrust = containsAny(page.pageText, TRUST_TERMS);
  const hasCitations = page.externalLinks.length > 2 || containsAny(page.pageText, CITATION_TERMS);
  const hasTestimonials = containsAny(page.pageText, ['testimonial', 'case study', 'review', 'client', 'customers']);
  const hasServiceExplanation = containsAny(page.pageText, SERVICE_TERMS);
  const hasSchema = page.schemas.length > 0;

  addCheck(result, Boolean(brandName), 'Clear brand name detected', 15, 'Make the brand/entity name clear in the title, H1, logo alt text, or og:site_name.');
  addCheck(result, hasAbout, 'About page link detected', 10, 'Add an internal About, About Us, or Company page link.');
  addCheck(result, hasContact, 'Contact page link detected', 10, 'Add a visible Contact, Contact Us, or Support page link.');
  addCheck(result, hasAuthorInfo, 'Author/company info detected', 10, 'Add company, founder, team, organization, or author information.');
  addCheck(result, hasTrust, 'Trust signals detected', 15, 'Add testimonials, case studies, reviews, awards, certifications, partners, or customer proof.');
  addCheck(result, hasCitations, 'Citations or references detected', 10, 'Add external citations, references, studies, reports, or source links.');
  addCheck(result, hasTestimonials, 'Testimonials/case studies/reviews detected', 10, 'Add testimonials, case studies, reviews, or named client proof.');
  addCheck(result, hasServiceExplanation, 'Clear product/service explanation detected', 10, 'Clearly describe services, solutions, products, platform, features, or how you help users.');
  addCheck(result, hasSchema, 'Structured data detected', 10, 'Add JSON-LD structured data for entity clarity.');

  const audit = finalizeAudit(result);

  return {
    ...audit,
    entityClarity: brandName ? `Detected brand/entity signal: ${brandName}` : 'No clear brand/entity name was detected in title, H1, og:site_name, or logo alt text.',
    trustSummary: hasTrust ? 'Trust-related terms or proof signals were found in the visible page text.' : 'Trust proof is weak or missing in the fetched HTML.',
    citationSuggestions: [
      'Link to authoritative external sources for factual claims.',
      'Add studies, reports, source notes, or references for statistics.',
      'Use case studies and testimonials to support credibility claims.',
    ],
  };
}

module.exports = {
  runGeoAudit,
};
