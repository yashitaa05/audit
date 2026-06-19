const { addCheck, createAuditAccumulator, finalizeAudit } = require('./scoringService');
const { containsAny, firstSentences } = require('./auditUtils');

const QUESTION_WORDS = ['what', 'why', 'how', 'who', 'when', 'where', 'which', 'best', 'guide', 'can', 'does', 'is'];

function wordCount(text) {
  return String(text || '').trim().split(/\s+/).filter(Boolean).length;
}

function startsWithQuestion(text) {
  const normalized = String(text || '').trim().toLowerCase();
  return QUESTION_WORDS.some((word) => normalized.startsWith(`${word} `)) || normalized.includes('?');
}

function runAeoAudit(page) {
  const result = createAuditAccumulator();
  const headings = [...page.headings.h2, ...page.headings.h3];
  const questionHeadings = headings.filter(startsWithQuestion);
  const shortAnswers = page.paragraphs.filter((paragraph) => {
    const count = wordCount(paragraph);
    return count >= 40 && count <= 80;
  });
  const faqSection = headings.some((heading) => /faqs?|frequently asked questions/i.test(heading)) || /(frequently asked questions|faq)/i.test(page.pageText);
  const faqSchema = page.schemaTypes.includes('FAQPage');
  const howToOrQaSchema = page.schemaTypes.includes('HowTo') || page.schemaTypes.includes('QAPage');
  const questionWordHits = QUESTION_WORDS.reduce((count, word) => count + (new RegExp(`\\b${word}\\b`, 'gi').test(page.pageText) ? 1 : 0), 0);
  const hasLists = page.$('ul li, ol li').length >= 3;
  const hasDefinition = /\b(is|are|means|refers to|defined as)\b/i.test(page.pageText);
  const featuredSnippetReady = questionHeadings.length > 0 && (shortAnswers.length > 0 || hasLists || hasDefinition);
  const voiceFriendly = questionHeadings.length > 0 && shortAnswers.length > 0 && page.paragraphs.some((paragraph) => {
    const sentences = paragraph.split(/[.!?]+/).map((item) => item.trim()).filter(Boolean);
    if (!sentences.length) return false;
    return sentences.reduce((sum, sentence) => sum + wordCount(sentence), 0) / sentences.length <= 22;
  });

  addCheck(result, faqSection, 'FAQ section detected', 15, 'Add a visible FAQ or Frequently Asked Questions section.');
  addCheck(result, questionHeadings.length > 0, 'Question-based H2/H3 headings detected', 10, 'Add H2/H3 headings that start with common question words or include question marks.');
  addCheck(result, shortAnswers.length > 0, 'Short direct answer paragraphs detected', 15, 'Add concise 40-80 word answer paragraphs below question headings.');
  addCheck(result, faqSchema, 'FAQPage schema detected', 15, 'Add FAQPage JSON-LD for FAQ content.');
  addCheck(result, howToOrQaSchema, 'HowTo or QAPage schema detected', 10, 'Add HowTo or QAPage schema where the page format supports it.');
  addCheck(result, questionWordHits >= 4, 'Conversational keywords appear frequently', 10, 'Use natural question words such as what, why, how, who, best, and guide.');
  addCheck(result, featuredSnippetReady, 'Featured-snippet-style content detected', 15, 'Place concise answers, lists, or definitions directly under question headings.');
  addCheck(result, voiceFriendly, 'Voice-search-friendly content detected', 10, 'Use conversational headings and short simple answer sentences.');

  const audit = finalizeAudit(result);
  const brand = page.headings.h1[0] || page.title || new URL(page.finalUrl).hostname;

  return {
    ...audit,
    suggestedFaqs: [
      `What is ${brand}?`,
      `How does ${brand} help customers?`,
      `Who is ${brand} best for?`,
      `Why choose ${brand}?`,
    ],
    featuredSnippetSuggestions: [
      firstSentences(page.metaDescription || page.pageText, 1) || 'Add a one-sentence definition near the top of the page.',
      'Add a concise numbered or bulleted list under important question headings.',
    ],
    voiceSearchSuggestions: [
      'Use full-sentence conversational questions as H2/H3 headings.',
      'Answer each question directly in the first sentence.',
      'Keep answer sentences short and easy to read aloud.',
    ],
  };
}

module.exports = {
  runAeoAudit,
};
