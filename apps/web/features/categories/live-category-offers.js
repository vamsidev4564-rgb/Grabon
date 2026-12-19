'use client';

import { useEffect, useState } from 'react';
import LiveOffers from '../coupons/live-offers';
import OfferSkeletons from '../coupons/offer-skeletons';
import { API_BASE_URL } from '../coupons/api-base';
import CategoryIcon from './category-icon';

export default function LiveCategoryOffers({
  slug, categoryName, mode = 'page', layout = 'cards', limit = 24,
}) {
  const [category, setCategory] = useState(null);
  const [state, setState] = useState('loading');
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setCategory(null);
    setState('loading');

    async function loadCategory() {
      try {
        const params = new URLSearchParams({ includeSubcategories: 'true', limit: '100' });
        const response = await fetch(`${API_BASE_URL}/categories?${params.toString()}`, {
          cache: 'no-store', signal: controller.signal,
        });
        if (!response.ok) throw new Error('Category catalogue unavailable');
        const result = await response.json();
        const categories = result.data?.categories;
        if (!Array.isArray(categories)) throw new Error('Category catalogue response was incomplete');

        const match = categories.find((item) => item.slug === slug);
        if (!controller.signal.aborted) {
          setCategory(match || null);
          setState(match ? 'ready' : 'missing');
        }
      } catch (error) {
        if (!controller.signal.aborted && error.name !== 'AbortError') setState('unavailable');
      }
    }

    loadCategory();
    return () => controller.abort();
  }, [slug, retryKey]);

  const displayName = category?.name || categoryName;
  const embedded = mode === 'embedded';
  const stateClass = embedded ? 'empty-state home-category-state' : 'empty-state category-offers-state';

  return (
    <>
      {!embedded && (
        <div className="category-detail-title">
          <span className="category-icon"><CategoryIcon slug={category?.slug || slug} /></span>
          <h1>{displayName}</h1>
        </div>
      )}
      {state === 'loading' && (
        <>
          <p className="sr-only" role="status">Loading {categoryName} offers…</p>
          <OfferSkeletons count={Math.min(limit, 3)} layout={layout} />
        </>
      )}
      {state === 'unavailable' && (
        <div className={stateClass} role="alert">
          <h2>Category offers are temporarily unavailable</h2>
          <p>Please check the connection and try again.</p>
          <button className="offer-action" type="button" onClick={() => setRetryKey((current) => current + 1)}>Try again</button>
        </div>
      )}
      {state === 'missing' && (
        <div className={stateClass} role="status">
          <h2>This category is not available right now</h2>
          <p>It may have been deactivated or removed from the public catalogue.</p>
        </div>
      )}
      {state === 'ready' && category && (
        <>
          {!embedded && category.description && <p className="category-detail-description">{category.description}</p>}
          <LiveOffers
            categoryId={category.id}
            categoryName={category.name || categoryName}
            limit={limit}
            heading={`${category.name || categoryName} offers`}
            showHeading={!embedded}
            showLoadMore={!embedded}
            sectionClassName={embedded ? 'home-category-live-offers' : ''}
            layout={layout}
          />
        </>
      )}
    </>
  );
}
