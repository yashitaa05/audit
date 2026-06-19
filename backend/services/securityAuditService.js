const { addCheck, createAuditAccumulator, finalizeSecurityAudit } = require('./scoringService');

function headerValue(headers, name) {
  return headers[String(name).toLowerCase()];
}

async function runSecurityAudit(page) {
  const result = createAuditAccumulator();
  const finalUrl = page.finalUrl || '';
  const headers = page.headers || {};
  const usesHttps = finalUrl.startsWith('https://');
  const hsts = headerValue(headers, 'strict-transport-security');
  const csp = headerValue(headers, 'content-security-policy');
  const xFrame = headerValue(headers, 'x-frame-options');
  const xContent = headerValue(headers, 'x-content-type-options');
  const referrer = headerValue(headers, 'referrer-policy');
  const permissions = headerValue(headers, 'permissions-policy');
  const server = headerValue(headers, 'server');
  const mixedContent = usesHttps && /<(script|img|iframe|link|source)[^>]+(?:src|href)=["']http:\/\//i.test(page.html || '');

  addCheck(result, usesHttps, 'HTTPS is used', 20, 'Serve the website over HTTPS.');
  addCheck(result, Boolean(hsts), 'Strict-Transport-Security header exists', 15, 'Add Strict-Transport-Security.');
  addCheck(result, Boolean(csp), 'Content-Security-Policy header exists', 15, 'Add Content-Security-Policy.');
  addCheck(result, Boolean(xFrame), 'X-Frame-Options header exists', 10, 'Add X-Frame-Options.');
  addCheck(result, Boolean(xContent), 'X-Content-Type-Options header exists', 10, 'Add X-Content-Type-Options: nosniff.');
  addCheck(result, Boolean(referrer), 'Referrer-Policy header exists', 10, 'Add Referrer-Policy.');
  addCheck(result, Boolean(permissions), 'Permissions-Policy header exists', 10, 'Add Permissions-Policy.');
  addCheck(result, !server, 'Server header is not exposed', 5, 'Remove or reduce the Server response header.', true);
  addCheck(result, !mixedContent, 'No obvious mixed content detected', 5, 'Use HTTPS URLs for scripts, styles, images, iframes, and sources.', true);

  return {
    ...finalizeSecurityAudit(result),
    recommendedHeaders: {
      'Strict-Transport-Security': 'max-age=31536000; includeSubDomains; preload',
      'Content-Security-Policy': "default-src 'self'; script-src 'self'; object-src 'none'; frame-ancestors 'none';",
      'X-Frame-Options': 'DENY',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
    },
  };
}

module.exports = {
  runSecurityAudit,
};
