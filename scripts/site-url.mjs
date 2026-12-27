export function getPublicSiteUrl(value = process.env.SITE_URL) {
  if (!value?.trim()) return null;

  let url;
  try {
    url = new URL(value.trim());
  } catch {
    throw new Error('SITE_URL must be an absolute URL, such as https://example.com/.');
  }

  const isLocalHost = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  if (url.protocol !== 'https:' && !(url.protocol === 'http:' && isLocalHost)) {
    throw new Error('SITE_URL must use HTTPS, except for localhost testing.');
  }
  if (url.username || url.password || url.search || url.hash) {
    throw new Error('SITE_URL must not include credentials, a query string, or a fragment.');
  }

  const basePath = url.pathname.replace(/\/+$/, '');
  return `${url.origin}${basePath}/`;
}
