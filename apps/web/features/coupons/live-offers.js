'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { API_BASE_URL } from './api-base';
import OfferSkeletons from './offer-skeletons';

const PAGE_SIZE = 24;

function formatExpiry(value) {
  if (!value) return 'No expiry listed';
  return `Expires ${new Date(value).toLocaleDateString('en-IN', { dateStyle: 'medium' })}`;
}

export default function LiveOffers({
  search = '', categoryId = '', categoryName = '', storeId = '', storeName = '',
  categoryIds = [], storeIds = [],
  excludeCouponId = '',
  couponType = '', discountType = '', verificationStatus = '', sort = 'latest',
  limit = PAGE_SIZE, heading = 'Available now', description, showHeading = true,
  showLoadMore = true, sectionClassName = '', layout = 'cards', headingAlways = false,
}) {
  const query = search.trim();
  const categoryIdsKey = Array.isArray(categoryIds) ? categoryIds.join(',') : '';
  const storeIdsKey = Array.isArray(storeIds) ? storeIds.join(',') : '';
  const hasCategoryFilter = Boolean(categoryIdsKey || categoryId);
  const hasStoreFilter = Boolean(storeIdsKey || storeId);
  const pageLimit = Number.isSafeInteger(limit) && limit >= 1 && limit <= 100 ? limit : PAGE_SIZE;
  const sectionHeading = headingAlways ? heading
    : query ? 'Matching offers' : hasCategoryFilter ? `${categoryName || 'Category'} offers` : hasStoreFilter ? `${storeName || 'Store'} offers` : heading;
  const sectionDescription = description || (query
    ? 'Offers matching your search across deal details and store names.'
    : hasCategoryFilter ? `Available offers in ${categoryName || 'the selected categories'}.`
      : hasStoreFilter ? `Current offers from ${storeName || 'the selected stores'}.`
        : 'Offers currently published by SmartDeals.');
  const collectionLabel = query ? 'search results'
    : hasCategoryFilter ? `${categoryName || 'category'} offers`
      : hasStoreFilter ? `${storeName || 'store'} offers`
        : heading === 'Available now' ? 'live offers' : heading.toLowerCase();
  const [offers, setOffers] = useState([]);
  const [state, setState] = useState('loading');
  const [retryKey, setRetryKey] = useState(0);
  const [pagination, setPagination] = useState(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadMoreError, setLoadMoreError] = useState('');
  const loadMoreController = useRef(null);

  useEffect(() => {
    const controller = new AbortController();
    loadMoreController.current?.abort();
    setOffers([]);
    setPagination(null);
    setLoadingMore(false);
    setLoadMoreError('');
    setState('loading');

    const params = new URLSearchParams({ page: '1', limit: String(pageLimit) });
    if (excludeCouponId) params.set('excludeCouponId', excludeCouponId);
    if (query) params.set('search', query);
    if (categoryIdsKey) params.set('categoryIds', categoryIdsKey);
    else if (categoryId) params.set('categoryId', categoryId);
    if (storeIdsKey) params.set('storeIds', storeIdsKey);
    else if (storeId) params.set('storeId', storeId);
    if (couponType) params.set('couponType', couponType);
    if (discountType) params.set('discountType', discountType);
    if (verificationStatus) params.set('verificationStatus', verificationStatus);
    params.set('sort', sort);

    fetch(`${API_BASE_URL}/coupons?${params.toString()}`, { cache: 'no-store', signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error('Offer service unavailable');
        const result = await response.json();
        if (!Array.isArray(result.data)) throw new Error('Invalid offer response');
        if (controller.signal.aborted) return;
        setOffers(result.data);
        setPagination(result.pagination || null);
        setState('ready');
      })
      .catch((error) => {
        if (error.name !== 'AbortError') setState('unavailable');
      });
    return () => {
      controller.abort();
      loadMoreController.current?.abort();
    };
  }, [query, categoryId, categoryIdsKey, storeId, storeIdsKey, excludeCouponId, couponType, discountType, verificationStatus, sort, pageLimit, retryKey]);

  async function loadMore() {
    if (!pagination || loadingMore) return;
    const controller = new AbortController();
    loadMoreController.current = controller;
    const nextPage = pagination.page + 1;
    const params = new URLSearchParams({ page: String(nextPage), limit: String(pageLimit) });
    if (excludeCouponId) params.set('excludeCouponId', excludeCouponId);
    if (query) params.set('search', query);
    if (categoryIdsKey) params.set('categoryIds', categoryIdsKey);
    else if (categoryId) params.set('categoryId', categoryId);
    if (storeIdsKey) params.set('storeIds', storeIdsKey);
    else if (storeId) params.set('storeId', storeId);
    if (couponType) params.set('couponType', couponType);
    if (discountType) params.set('discountType', discountType);
    if (verificationStatus) params.set('verificationStatus', verificationStatus);
    params.set('sort', sort);
    setLoadingMore(true);
    setLoadMoreError('');

    try {
      const response = await fetch(`${API_BASE_URL}/coupons?${params.toString()}`, {
        cache: 'no-store', signal: controller.signal,
      });
      if (!response.ok) throw new Error('More offers could not be loaded.');
      const result = await response.json();
      if (!Array.isArray(result.data)) throw new Error('More offers could not be loaded.');
      setOffers((current) => [...current, ...result.data]);
      setPagination(result.pagination || null);
    } catch (error) {
      if (error.name !== 'AbortError' && !controller.signal.aborted) {
        setLoadMoreError(error.message || 'More offers could not be loaded.');
      }
    } finally {
      if (!controller.signal.aborted) setLoadingMore(false);
    }
  }

  return (
    <section className={`live-offers${sectionClassName ? ` ${sectionClassName}` : ''}`} aria-labelledby={showHeading ? 'live-offers-title' : undefined} aria-label={showHeading ? undefined : sectionHeading} aria-busy={state === 'loading'}>
      {showHeading && (
        <div className="live-offers-heading">
          <div>
            <h2 id="live-offers-title">{sectionHeading}</h2>
            <p>{sectionDescription}</p>
          </div>
        </div>
      )}
      {state === 'loading' && (
        <>
          <p className="sr-only" role="status">{query ? 'Searching offers…' : `Loading ${collectionLabel}…`}</p>
          <OfferSkeletons count={Math.min(pageLimit, 6)} layout={layout} />
        </>
      )}
      {state === 'unavailable' && (
        <div className="empty-state" role="alert">
          <p>{query ? 'Search results are temporarily unavailable.' : hasCategoryFilter ? 'Category offers are temporarily unavailable.' : hasStoreFilter ? 'Store offers are temporarily unavailable.' : heading === 'Available now' ? 'Live offers are temporarily unavailable.' : `${heading} are temporarily unavailable.`}</p>
          <button className="offer-action" type="button" onClick={() => setRetryKey((current) => current + 1)}>Try again</button>
        </div>
      )}
      {state === 'ready' && offers.length === 0 && <p className="empty-state" role="status">{query ? `No offers match “${query}”. Try another search.` : hasCategoryFilter ? `No live offers are available in ${categoryName || 'the selected categories'} right now.` : hasStoreFilter ? `No live offers are available from ${storeName || 'the selected stores'} right now.` : heading === 'Available now' ? 'No live offers are available right now.' : `No ${collectionLabel} are available right now.`}</p>}
      {state === 'ready' && offers.length > 0 && (
        <div className={layout === 'editorial' ? 'editorial-offer-grid' : layout === 'horizontal' ? 'horizontal-offer-grid' : 'offer-grid live-offers-grid'}>
          {offers.map((offer) => {
            const status = offer.verificationStatus === 'verified' ? 'Verified' : 'Unverified';
            if (layout === 'horizontal') {
              return (
                <article className="horizontal-offer-card" key={offer.id}>
                  <div>
                    <p className="horizontal-offer-label">{offer.store.name} · {offer.discountText}</p>
                    <h3>{offer.title}</h3>
                    <p className="horizontal-offer-meta">{offer.description}</p>
                    {offer.verificationWarning && <p className="offer-dialog-warning">{offer.verificationWarning}</p>}
                  </div>
                  <Link className="offer-action" href={`/coupons/${offer.id}`}>View offer</Link>
                </article>
              );
            }

            if (layout === 'editorial') {
              return (
                <article className="editorial-offer-card" key={offer.id}>
                  <div className="editorial-offer-content">
                    <div className="editorial-offer-heading">
                      <span>{offer.store.name} · {offer.discountText}</span>
                      <span className={`offer-status ${offer.verificationStatus === 'verified' ? 'offer-verified' : 'offer-unverified'}`}>{status}</span>
                    </div>
                    <h3>{offer.title}</h3>
                    <p>{offer.description}</p>
                    {offer.verificationWarning && <p className="offer-dialog-warning">{offer.verificationWarning}</p>}
                  </div>
                  <Link className="offer-action" href={`/coupons/${offer.id}`}>View offer</Link>
                </article>
              );
            }

            return (
              <article className="offer-card" key={offer.id}>
                <div className="offer-card-content">
                  <div className="offer-card-header">
                    <span className="offer-store-name">{offer.store.name}</span>
                    <span className={`offer-status ${offer.verificationStatus === 'verified' ? 'offer-verified' : 'offer-unverified'}`}>
                      {status}
                    </span>
                  </div>
                  <span className="offer-discount">{offer.discountText}</span>
                  <h3>{offer.title}</h3>
                  <p>{offer.description}</p>
                  {offer.verificationWarning && <p className="offer-dialog-warning">{offer.verificationWarning}</p>}
                </div>
                <div className="offer-card-footer">
                  <span className="offer-card-meta">{formatExpiry(offer.expiryDate)}</span>
                  <Link className="offer-action" href={`/coupons/${offer.id}`}>View offer</Link>
                </div>
              </article>
            );
          })}
        </div>
      )}
      {loadMoreError && <p className="search-more-error" role="alert">{loadMoreError}</p>}
      {showLoadMore && state === 'ready' && pagination?.page < pagination?.totalPages && (
        <button className="search-load-more" type="button" onClick={loadMore} disabled={loadingMore}>
          {loadingMore ? 'Loading more offers…' : 'Load more offers'}
        </button>
      )}
    </section>
  );
}
