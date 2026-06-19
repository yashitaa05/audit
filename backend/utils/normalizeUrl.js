const dns = require('dns').promises;
const net = require('net');

function isPrivateIp(address) {
  if (!address) return true;

  if (net.isIPv4(address)) {
    const parts = address.split('.').map(Number);
    const [a, b] = parts;
    return (
      a === 10 ||
      a === 127 ||
      a === 0 ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168)
    );
  }

  if (net.isIPv6(address)) {
    const normalized = address.toLowerCase();
    return (
      normalized === '::1' ||
      normalized.startsWith('fc') ||
      normalized.startsWith('fd') ||
      normalized.startsWith('fe80:') ||
      normalized === '::' ||
      normalized.startsWith('::ffff:127.') ||
      normalized.startsWith('::ffff:10.') ||
      normalized.startsWith('::ffff:192.168.')
    );
  }

  return true;
}

function normalizeUrl(input) {
  const raw = String(input || '').trim();
  if (!raw) throw new Error('Website URL is required');

  const withProtocol = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
  const parsed = new URL(withProtocol);

  if (!['http:', 'https:'].includes(parsed.protocol)) {
    throw new Error('Only http and https URLs are allowed');
  }

  if (!parsed.hostname || parsed.username || parsed.password) {
    throw new Error('Enter a valid website URL');
  }

  parsed.hash = '';
  return parsed.toString();
}

async function assertPublicUrl(url) {
  const parsed = new URL(normalizeUrl(url));
  const hostname = parsed.hostname.toLowerCase();

  if (
    hostname === 'localhost' ||
    hostname.endsWith('.localhost') ||
    hostname === '0.0.0.0' ||
    hostname === '127.0.0.1' ||
    hostname === '[::1]'
  ) {
    throw new Error('Localhost and internal network URLs are not allowed');
  }

  if (net.isIP(hostname) && isPrivateIp(hostname)) {
    throw new Error('Private IP URLs are not allowed');
  }

  let records;
  try {
    records = await dns.lookup(hostname, { all: true, verbatim: false });
  } catch {
    throw new Error('Website hostname could not be resolved');
  }

  if (!records.length || records.some((record) => isPrivateIp(record.address))) {
    throw new Error('Private or internal network URLs are not allowed');
  }

  return parsed.toString();
}

module.exports = {
  assertPublicUrl,
  isPrivateIp,
  normalizeUrl,
};
