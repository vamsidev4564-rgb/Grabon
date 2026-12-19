function SkeletonBlock({ className = '' }) {
  return <span className={`loading-skeleton-block ${className}`.trim()} />;
}

function StandardCard() {
  return (
    <article className="offer-card offer-skeleton-card">
      <div className="offer-card-content">
        <div className="offer-card-header">
          <SkeletonBlock className="offer-skeleton-store" />
          <SkeletonBlock className="offer-skeleton-badge" />
        </div>
        <SkeletonBlock className="offer-skeleton-discount" />
        <SkeletonBlock className="offer-skeleton-title" />
        <SkeletonBlock className="offer-skeleton-copy" />
        <SkeletonBlock className="offer-skeleton-copy offer-skeleton-copy-short" />
      </div>
      <div className="offer-card-footer">
        <SkeletonBlock className="offer-skeleton-meta" />
        <SkeletonBlock className="offer-skeleton-action" />
      </div>
    </article>
  );
}

function HorizontalCard() {
  return (
    <article className="horizontal-offer-card offer-skeleton-horizontal">
      <div className="offer-skeleton-copy-group">
        <SkeletonBlock className="offer-skeleton-store" />
        <SkeletonBlock className="offer-skeleton-title" />
        <SkeletonBlock className="offer-skeleton-copy" />
      </div>
      <SkeletonBlock className="offer-skeleton-action" />
    </article>
  );
}

function EditorialCard() {
  return (
    <article className="editorial-offer-card offer-skeleton-editorial">
      <div className="offer-skeleton-copy-group">
        <div className="editorial-offer-heading">
          <SkeletonBlock className="offer-skeleton-store" />
          <SkeletonBlock className="offer-skeleton-badge" />
        </div>
        <SkeletonBlock className="offer-skeleton-title" />
        <SkeletonBlock className="offer-skeleton-copy" />
        <SkeletonBlock className="offer-skeleton-copy offer-skeleton-copy-short" />
      </div>
      <SkeletonBlock className="offer-skeleton-action" />
    </article>
  );
}

export default function OfferSkeletons({ count = 3, layout = 'cards', className = '' }) {
  const safeCount = Number.isSafeInteger(count) ? Math.max(1, Math.min(count, 6)) : 3;
  const gridClass = layout === 'editorial'
    ? 'editorial-offer-grid'
    : layout === 'horizontal' ? 'horizontal-offer-grid' : `offer-grid${className ? '' : ' live-offers-grid'}`;
  const Card = layout === 'editorial' ? EditorialCard : layout === 'horizontal' ? HorizontalCard : StandardCard;

  return (
    <div className={`${gridClass}${className ? ` ${className}` : ''}`} aria-hidden="true">
      {Array.from({ length: safeCount }, (_, index) => <Card key={index} />)}
    </div>
  );
}
