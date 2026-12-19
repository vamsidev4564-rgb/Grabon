import Link from 'next/link';
import LiveOffers from '../../features/coupons/live-offers';
import DealFilters from '../../features/coupons/deal-filters';

export async function generateMetadata({ searchParams }) {
  const params = (await searchParams) || {};
  const hasNonDefaultQuery = Object.entries(params).some(([key, value]) => (
    Boolean(value) && !(key === 'sort' && value === 'latest')
  ));

  return {
    title: 'All Deals | SmartDeals',
    description: 'Browse current coupons and deals from active stores on SmartDeals.',
    robots: { index: !hasNonDefaultQuery, follow: true },
  };
}

const ID_PATTERN = /^[a-fA-F0-9]{24}$/;
const COUPON_TYPES = ['code', 'deal'];
const DISCOUNT_TYPES = ['percentage', 'flat', 'buy_get', 'up_to', 'freebie', 'other'];
const VERIFICATION_STATUSES = ['verified', 'unverified'];
const SORTS = ['latest', 'featured', 'discount_high_to_low'];

function validChoice(value, choices, fallback = '') {
  return typeof value === 'string' && choices.includes(value) ? value : fallback;
}

function validIds(value, legacyValue) {
  const candidates = value ?? legacyValue;
  const values = Array.isArray(candidates) ? candidates : candidates ? [candidates] : [];
  return [...new Set(values.flatMap((item) => typeof item === 'string' ? item.split(',') : [])
    .filter((id) => ID_PATTERN.test(id)).map((id) => id.toLowerCase()))].slice(0, 100);
}

export default async function DealsPage({ searchParams }) {
  const params = (await searchParams) || {};
  const filters = {
    storeIds: validIds(params.storeIds, params.storeId),
    categoryIds: validIds(params.categoryIds, params.categoryId),
    couponType: validChoice(params.couponType, COUPON_TYPES),
    discountType: validChoice(params.discountType, DISCOUNT_TYPES),
    verificationStatus: validChoice(params.verificationStatus, VERIFICATION_STATUSES),
    sort: validChoice(params.sort, SORTS, 'latest'),
  };
  const hasFilters = Boolean(filters.storeIds.length || filters.categoryIds.length || filters.couponType || filters.discountType || filters.verificationStatus || filters.sort !== 'latest');

  return (
    <main id="main-content" className="page-shell deals-page">
      <Link className="text-link" href="/">Back to homepage</Link>
      <h1>Explore All Deals</h1>
      <p className="store-page-note">Browse current offers and filter by store, category, offer type, discount, or verification status.</p>
      <div className="deals-layout">
        <DealFilters key={JSON.stringify(filters)} initialFilters={filters} />
        <LiveOffers {...filters} heading={hasFilters ? 'Filtered offers' : 'Available now'} />
      </div>
    </main>
  );
}
