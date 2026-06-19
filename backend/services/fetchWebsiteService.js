const axios = require('axios');
const { assertPublicUrl, normalizeUrl } = require('../utils/normalizeUrl');

const USER_AGENT = 'AuditfyBot/1.0 (+http://localhost)';
const MAX_REDIRECTS = 5;

async function fetchOnce(url) {
  return axios.get(url, {
    headers: {
      'User-Agent': USER_AGENT,
      Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
    },
    maxRedirects: 0,
    timeout: 10000,
    responseType: 'text',
    validateStatus: () => true,
  });
}

async function fetchWebsite(inputUrl) {
  let currentUrl = await assertPublicUrl(normalizeUrl(inputUrl));
  let response;

  for (let redirectCount = 0; redirectCount <= MAX_REDIRECTS; redirectCount += 1) {
    try {
      response = await fetchOnce(currentUrl);
    } catch (error) {
      if (error.code === 'ECONNABORTED') {
        throw new Error('Website request timed out');
      }
      throw new Error('Website is not reachable');
    }

    if (![301, 302, 303, 307, 308].includes(response.status)) break;

    const location = response.headers.location;
    if (!location) break;
    currentUrl = await assertPublicUrl(new URL(location, currentUrl).toString());
  }

  if ([301, 302, 303, 307, 308].includes(response.status)) {
    throw new Error('Too many redirects');
  }

  if ([401, 403].includes(response.status)) {
    throw new Error(`Website blocked the audit request with HTTP ${response.status}`);
  }

  const contentType = response.headers['content-type'] || '';
  if (contentType && !/text\/html|application\/xhtml\+xml/i.test(contentType)) {
    throw new Error(`URL returned non-HTML content: ${contentType}`);
  }

  const html = typeof response.data === 'string' ? response.data : '';
  if (!html.trim()) {
    throw new Error('Fetched page returned empty HTML');
  }

  return {
    inputUrl: normalizeUrl(inputUrl),
    finalUrl: currentUrl,
    statusCode: response.status,
    headers: response.headers || {},
    html,
    contentType,
  };
}

module.exports = {
  fetchWebsite,
};
