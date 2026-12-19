import Link from 'next/link';
import LiveOffers from '../../features/coupons/live-offers';

export const metadata = {
  title: 'Search | SmartDeals',
  description: 'Search current SmartDeals offers by store, product, or keyword.',
  robots: { index: false, follow: true },
};

export default async function SearchPage({ searchParams }) {
  const params = (await searchParams) || {};
  const query = typeof params.q === 'string' ? params.q.trim().slice(0, 100) : '';

  return (
    <main id="main-content" className="page-shell search-page">
      <h1>{query ? `Results for “${query}”` : 'Search SmartDeals'}</h1>
      <p className="search-page-intro">Find current offers by merchant, product or keyword.</p>
      <form className="search-page-form" role="search" action="/search" method="get">
        <label htmlFor="search-page-query">Search offers</label>
        <div className="search-page-controls">
          <input
            id="search-page-query"
            type="search"
            name="q"
            defaultValue={query}
            maxLength={100}
            placeholder="Try a store or product name"
            required
          />
          <button type="submit">Search</button>
        </div>
      </form>
      {query ? (
        <LiveOffers search={query} />
      ) : (
        <p className="empty-state search-page-empty" role="status">Enter a merchant, product or offer above to see matching live offers.</p>
      )}
      <Link className="text-link search-page-home-link" href="/">Back to homepage</Link>
    </main>
  );
}
