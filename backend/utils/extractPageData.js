const cheerio = require('cheerio');

function extractSchemaTypes(item) {
  if (!item || typeof item !== 'object') return [];

  const directTypes = Array.isArray(item['@type']) ? item['@type'] : [item['@type']].filter(Boolean);
  const graphTypes = Array.isArray(item['@graph']) ? item['@graph'].flatMap(extractSchemaTypes) : [];
  const nestedTypes = Object.values(item)
    .filter((value) => value && typeof value === 'object' && !Array.isArray(value))
    .flatMap(extractSchemaTypes);

  return [...directTypes, ...graphTypes, ...nestedTypes];
}

function extractMeta($, selectorPrefix) {
  const values = {};
  $(`meta[${selectorPrefix}]`).each((_, el) => {
    const key = ($(el).attr(selectorPrefix) || '').toLowerCase();
    const content = ($(el).attr('content') || '').trim();
    if (key && content) values[key] = content;
  });
  return values;
}

function extractPageData(fetchResult) {
  const { finalUrl, html, headers, statusCode, contentType, inputUrl } = fetchResult;
  const $ = cheerio.load(html);
  const origin = new URL(finalUrl).origin;
  const metaByName = extractMeta($, 'name');
  const metaByProperty = extractMeta($, 'property');
  const headings = {
    h1: $('h1').map((_, el) => $(el).text().replace(/\s+/g, ' ').trim()).get().filter(Boolean),
    h2: $('h2').map((_, el) => $(el).text().replace(/\s+/g, ' ').trim()).get().filter(Boolean),
    h3: $('h3').map((_, el) => $(el).text().replace(/\s+/g, ' ').trim()).get().filter(Boolean),
  };
  const paragraphs = $('p').map((_, el) => $(el).text().replace(/\s+/g, ' ').trim()).get().filter(Boolean);
  const links = $('a[href]').map((_, el) => {
    try {
      const href = new URL($(el).attr('href'), finalUrl);
      href.hash = '';
      return {
        href: href.toString(),
        text: $(el).text().replace(/\s+/g, ' ').trim(),
        internal: href.origin === origin,
      };
    } catch {
      return null;
    }
  }).get().filter(Boolean);
  const images = $('img').map((_, el) => ({
    src: $(el).attr('src') || '',
    alt: ($(el).attr('alt') || '').trim(),
  })).get();
  const schemas = [];

  $('script[type="application/ld+json"]').each((_, el) => {
    try {
      const parsed = JSON.parse($(el).contents().text());
      schemas.push(...(Array.isArray(parsed) ? parsed : [parsed]));
    } catch {
      schemas.push({ invalid: true });
    }
  });

  const pageText = $('body').text().replace(/\s+/g, ' ').trim();
  const schemaTypes = [...new Set(schemas.flatMap(extractSchemaTypes).filter(Boolean))];

  return {
    $,
    inputUrl,
    finalUrl,
    origin,
    statusCode,
    headers,
    html,
    contentType,
    title: ($('title').first().text() || '').trim(),
    metaDescription: metaByName.description || '',
    canonical: $('link[rel="canonical"]').attr('href') || '',
    headings,
    allHeadings: [...headings.h1, ...headings.h2, ...headings.h3],
    paragraphs,
    pageText,
    wordCount: pageText ? pageText.split(/\s+/).length : 0,
    links,
    internalLinks: links.filter((link) => link.internal),
    externalLinks: links.filter((link) => !link.internal),
    images,
    schemas,
    schemaTypes,
    openGraph: Object.fromEntries(Object.entries(metaByProperty).filter(([key]) => key.startsWith('og:'))),
    twitter: Object.fromEntries(Object.entries(metaByName).filter(([key]) => key.startsWith('twitter:'))),
    robotsMeta: metaByName.robots || '',
    viewport: metaByName.viewport || '',
    lang: $('html').attr('lang') || '',
    extractedAt: new Date().toISOString(),
  };
}

module.exports = {
  extractPageData,
  extractSchemaTypes,
};
