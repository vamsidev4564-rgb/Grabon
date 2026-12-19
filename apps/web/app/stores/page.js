import Link from 'next/link';
import StoreGrid from '../../features/stores/store-grid';

export const metadata = {
  title: 'Stores | SmartDeals',
  description: 'Explore active stores on SmartDeals and browse their current coupons and deals.',
};

export default function StoresPage() {
  return (
    <main id="main-content" className="page-shell store-directory-page">
      <Link className="text-link" href="/">Back to homepage</Link>
      <h1>All Stores</h1>
      <p>Browse active merchants and explore their current offers.</p>
      <StoreGrid />
    </main>
  );
}
