function CategoryTile() {
  return (
    <div className="category-card" aria-hidden="true">
      <span className="loading-skeleton-block category-skeleton-icon" />
      <span className="loading-skeleton-block category-skeleton-label" />
    </div>
  );
}

function StoreTile() {
  return (
    <div className="store-card" aria-hidden="true">
      <span className="store-card-logo loading-skeleton-block" />
      <span className="store-card-copy">
        <span className="loading-skeleton-block store-skeleton-name" />
        <span className="loading-skeleton-block store-skeleton-caption" />
      </span>
    </div>
  );
}

export function CategoryGridSkeleton({ compact = false }) {
  const count = compact ? 8 : 12;

  return (
    <>
      <p className="sr-only" role="status">Loading categories…</p>
      <div className={`category-grid${compact ? ' category-grid-home' : ' category-grid-page'}`} aria-hidden="true">
        {Array.from({ length: count }, (_, index) => <CategoryTile key={index} />)}
      </div>
    </>
  );
}

export function StoreGridSkeleton() {
  return (
    <>
      <p className="sr-only" role="status">Loading stores…</p>
      <div className="stores-grid" aria-hidden="true">
        {Array.from({ length: 8 }, (_, index) => <StoreTile key={index} />)}
      </div>
    </>
  );
}
