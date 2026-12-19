import Link from 'next/link';
import { getStore, stores } from '../../../features/stores/stores';
import LiveStoreOffers from '../../../features/stores/live-store-offers';
import { cleanDescription, findPublicCatalogueItem } from '../../../features/seo/public-metadata';

function titleFromSlug(slug) {
  return slug.split('-').map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join(' ');
}

export function generateStaticParams() {
  return stores.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const store = await findPublicCatalogueItem('stores', slug);
  const fallback = getStore(slug);
  const name = store?.name || fallback?.name || titleFromSlug(slug);
  return {
    title: `${name} Coupons & Deals | SmartDeals`,
    description: cleanDescription(store?.description, `Browse current ${name} coupons, discounts, and deals on SmartDeals.`),
    robots: { index: Boolean(store), follow: true },
  };
}

export default async function StorePage({ params }) {
  const { slug } = await params;
  const store = getStore(slug);
  const storeName = store?.name || titleFromSlug(slug);
  return (
    <main id="main-content" className="page-shell store-page">
      <Link className="text-link" href="/stores">All Stores</Link>
      <LiveStoreOffers key={slug} slug={slug} storeName={storeName} />
    </main>
  );
}
