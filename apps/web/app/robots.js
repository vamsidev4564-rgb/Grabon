import { getPublicSiteOrigin } from '../features/seo/site-origin';

export const revalidate = 3600;

export default function robots() {
  const origin = getPublicSiteOrigin();
  return {
    rules: { userAgent: '*', allow: '/' },
    ...(origin ? { sitemap: `${origin}/sitemap.xml` } : {}),
  };
}
