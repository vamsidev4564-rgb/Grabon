import OfferSkeletons from '../../../features/coupons/offer-skeletons';

function SkeletonBlock({ className = '' }) {
  return <span className={`loading-skeleton-block ${className}`.trim()} aria-hidden="true" />;
}

function OfferFactSkeleton() {
  return (
    <div className="coupon-skeleton-fact">
      <SkeletonBlock className="coupon-skeleton-fact-label" />
      <SkeletonBlock className="coupon-skeleton-fact-value" />
    </div>
  );
}

export default function Loading() {
  return (
    <main id="main-content" className="page-shell coupon-detail-page" aria-busy="true">
      <p className="sr-only" role="status">Loading offer details…</p>
      <SkeletonBlock className="coupon-skeleton-back-link" />
      <div className="coupon-detail-layout">
        <article className="coupon-detail-card coupon-detail-skeleton" aria-hidden="true">
          <SkeletonBlock className="coupon-detail-store coupon-skeleton-store" />
          <SkeletonBlock className="coupon-skeleton-badge" />
          <SkeletonBlock className="coupon-skeleton-title" />
          <SkeletonBlock className="coupon-skeleton-discount" />
          <SkeletonBlock className="coupon-skeleton-copy" />
          <SkeletonBlock className="coupon-skeleton-copy coupon-skeleton-copy-short" />
          <section className="coupon-detail-section">
            <SkeletonBlock className="coupon-skeleton-section-title" />
            <div className="coupon-skeleton-facts">
              {Array.from({ length: 4 }, (_, index) => <OfferFactSkeleton key={index} />)}
            </div>
          </section>
        </article>
        <aside className="coupon-detail-sidebar" aria-hidden="true">
          <section className="coupon-summary-card coupon-summary-skeleton">
            <SkeletonBlock className="coupon-summary-logo coupon-skeleton-logo" />
            <SkeletonBlock className="coupon-skeleton-store" />
            <SkeletonBlock className="coupon-skeleton-summary-discount" />
            <SkeletonBlock className="coupon-skeleton-button" />
          </section>
          <section className="coupon-verification-card coupon-summary-skeleton">
            <SkeletonBlock className="coupon-skeleton-section-title" />
            <SkeletonBlock className="coupon-skeleton-badge" />
            <SkeletonBlock className="coupon-skeleton-copy" />
            <SkeletonBlock className="coupon-skeleton-copy coupon-skeleton-copy-short" />
          </section>
        </aside>
      </div>
      <section className="coupon-related-section" aria-hidden="true">
        <SkeletonBlock className="coupon-skeleton-section-title" />
        <OfferSkeletons count={2} />
      </section>
    </main>
  );
}
