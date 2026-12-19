import Link from 'next/link';
import { categories, getCategory } from '../../../features/categories/categories';
import LiveCategoryOffers from '../../../features/categories/live-category-offers';
import { cleanDescription, findPublicCatalogueItem } from '../../../features/seo/public-metadata';

function titleFromSlug(slug) {
  return slug.split('-').map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join(' ');
}

export function generateStaticParams() {
  return categories.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const category = await findPublicCatalogueItem('categories', slug);
  const fallback = getCategory(slug);
  const name = category?.name || fallback?.name || titleFromSlug(slug);
  return {
    title: `${name} Coupons & Deals | SmartDeals`,
    description: cleanDescription(category?.description, `Browse current ${name.toLowerCase()} coupons and deals from active stores on SmartDeals.`),
    robots: { index: Boolean(category), follow: true },
  };
}

export default async function CategoryPage({ params }) {
  const { slug } = await params;
  const category = getCategory(slug);
  const categoryName = category?.name || titleFromSlug(slug);

  return (
    <main id="main-content" className="page-shell category-page">
      <Link className="text-link" href="/categories">All Categories</Link>
      <LiveCategoryOffers key={slug} slug={slug} categoryName={categoryName} />
    </main>
  );
}
