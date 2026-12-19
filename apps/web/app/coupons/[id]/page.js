import Link from 'next/link';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import CouponCodeReveal from '../../../features/coupons/coupon-code-reveal';
import CouponReportForm from '../../../features/coupons/coupon-report-form';
import LiveOffers from '../../../features/coupons/live-offers';
import RetryOfferLoad from '../../../features/coupons/retry-offer-load';
import { API_BASE_URL } from '../../../features/coupons/api-base';
import { cleanDescription } from '../../../features/seo/public-metadata';

function displayDate(value) {
  if (!value) return 'No expiry listed';
  return new Date(value).toLocaleDateString('en-IN', { dateStyle: 'long' });
}

const fetchCoupon = cache(async (id) => {
  try {
    const response = await fetch(`${API_BASE_URL}/coupons/${encodeURIComponent(id)}`, { cache: 'no-store' });
    if (response.status === 404) return { missing: true };
    if (!response.ok) return { unavailable: true };
    const result = await response.json();
    return result.data?.coupon ? { coupon: result.data.coupon } : { unavailable: true };
  } catch {
    return { unavailable: true };
  }
});

export async function generateMetadata({ params }) {
  const { id } = await params;
  const result = await fetchCoupon(id);
  if (!result.coupon) {
    return {
      title: 'Offer Details | SmartDeals',
      description: 'View current coupon and deal information on SmartDeals.',
      robots: { index: false, follow: true },
    };
  }

  const { coupon } = result;
  return {
    title: `${coupon.title} | SmartDeals`,
    description: cleanDescription(`${coupon.discountText || 'Offer'} at ${coupon.store?.name || 'this store'}. ${coupon.description || ''}`, 'View offer details, eligibility, and expiry information on SmartDeals.'),
    robots: { index: false, follow: true },
  };
}

export default async function CouponPage({ params }) {
  const { id } = await params;
  const result = await fetchCoupon(id);
  if (result.missing) notFound();
  if (result.unavailable) {
    return (
      <main id="main-content" className="page-shell coupon-detail-page">
        <Link className="text-link" href="/deals">Back to offers</Link>
        <section className="empty-state coupon-unavailable" role="alert">
          <h1>Offer temporarily unavailable</h1>
          <p>We could not load this offer right now. Please try again later.</p>
          <RetryOfferLoad />
        </section>
      </main>
    );
  }

  const coupon = result.coupon;
  const isVerified = coupon.verificationStatus === 'verified';
  const relatedCategoryIds = (coupon.categories || []).map((category) => category.id).filter(Boolean);
  const facts = [
    ['Offer type', coupon.hasCode ? 'Coupon code' : 'Deal'],
    ['Discount', coupon.discountText],
    ['Expires', displayDate(coupon.expiryDate)],
    ...(coupon.minimumOrderValue != null ? [['Minimum order', `₹${coupon.minimumOrderValue}`]] : []),
    ...(coupon.maximumDiscount != null ? [['Maximum discount', `₹${coupon.maximumDiscount}`]] : []),
    ...(coupon.eligibility?.customerType ? [['Eligible customers', coupon.eligibility.customerType]] : []),
    ...(coupon.eligibility?.paymentMethods?.length ? [['Payment methods', coupon.eligibility.paymentMethods.join(', ')]] : []),
    ...(coupon.eligibility?.applicableProducts?.length ? [['Applicable products', coupon.eligibility.applicableProducts.join(', ')]] : []),
    ...(coupon.eligibility?.locations?.length ? [['Available locations', coupon.eligibility.locations.join(', ')]] : []),
  ];

  return (
    <main id="main-content" className="page-shell coupon-detail-page">
      <Link className="text-link" href="/deals">Back to offers</Link>
      <div className="coupon-detail-layout">
        <article className="coupon-detail-card">
          <p className="coupon-detail-store">{coupon.store.name}</p>
          <span className={`offer-status ${isVerified ? 'offer-verified' : 'offer-unverified'}`}>
            {isVerified ? 'Verified' : 'Unverified'}
          </span>
          <h1>{coupon.title}</h1>
          <p className="coupon-detail-discount">{coupon.discountText}</p>
          <p className="coupon-detail-description">{coupon.description}</p>

          <section className="coupon-detail-section" aria-labelledby="coupon-details-title">
            <h2 id="coupon-details-title">Offer Details &amp; Eligibility</h2>
            <dl className="coupon-detail-facts">
              {facts.map(([label, value]) => (
                <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
              ))}
            </dl>
          </section>

          {coupon.termsAndConditions && (
            <details className="coupon-detail-terms">
              <summary>Terms &amp; Conditions</summary>
              <p>{coupon.termsAndConditions}</p>
            </details>
          )}
          <CouponReportForm couponId={id} />
        </article>

        <aside className="coupon-detail-sidebar" aria-label="Offer summary and verification">
          <section className="coupon-summary-card" aria-label="Offer summary">
            {coupon.store.logoUrl && <img className="coupon-summary-logo" src={coupon.store.logoUrl} alt="" />}
            <p className="coupon-summary-store">{coupon.store.name}</p>
            <p className="coupon-summary-discount">{coupon.discountText}</p>
            {coupon.hasCode && <CouponCodeReveal couponId={id} />}
            <a className="offer-action coupon-merchant-link" href={`${API_BASE_URL}/coupons/${encodeURIComponent(id)}/redirect`} target="_blank" rel="noopener noreferrer">
              Visit {coupon.store.name}
            </a>
          </section>

          <section className="coupon-verification-card" aria-labelledby="coupon-verification-title">
            <h2 id="coupon-verification-title">Offer Verification</h2>
            <span className={`offer-status ${isVerified ? 'offer-verified' : 'offer-unverified'}`}>
              {isVerified ? 'Verified offer' : 'Not yet verified'}
            </span>
            <p>{isVerified
              ? 'This offer was checked by the SmartDeals team.'
              : 'This offer has not been tested by our team yet. Confirm the terms with the store before purchase.'}
            </p>
            {coupon.lastVerifiedAt && <p className="coupon-last-verified">Last checked {displayDate(coupon.lastVerifiedAt)}</p>}
          </section>
        </aside>
      </div>

      <section className="coupon-related-section" aria-label="Related offers">
        <LiveOffers
          categoryIds={relatedCategoryIds}
          storeIds={relatedCategoryIds.length ? [] : [coupon.store.id]}
          excludeCouponId={id}
          heading="More Deals You Might Like"
          headingAlways
          description="Discover more offers from popular stores."
          limit={4}
          showLoadMore={false}
        />
      </section>
    </main>
  );
}
