export function getPublicSiteOrigin() {
  const configuredOrigin = process.env.SITE_URL?.trim();
  if (!configuredOrigin) return process.env.NODE_ENV === 'development' ? 'http://localhost:3000' : null;

  try {
    const url = new URL(configuredOrigin);
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) return null;
    if (process.env.NODE_ENV === 'production' && url.protocol !== 'https:') return null;
    return url.origin;
  } catch {
    return null;
  }
}
