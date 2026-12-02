export function parsePublicUrl(raw) {
  let url;
  try {
    url = new URL(raw);
  } catch {
    throw new Error('Enter a valid website URL.');
  }

  if (!['http:', 'https:'].includes(url.protocol)) {
    throw new Error('Only HTTP or HTTPS URLs are supported.');
  }

  const { hostname } = url;
  if (
    ['localhost', '127.0.0.1', '0.0.0.0'].includes(hostname) ||
    /^10\.|^192\.168\.|^172\.(1[6-9]|2\d|3[01])\./.test(hostname)
  ) {
    throw new Error('Private or local URLs cannot be crawled.');
  }

  return url;
}
