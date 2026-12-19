'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { API_BASE_URL } from '../coupons/api-base';
import StoreLogo from './store-logo';
import { StoreGridSkeleton } from '../catalogue/catalogue-skeletons';

const PAGE_SIZE = 100;

async function fetchStores(compact, page, signal) {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(compact ? 8 : PAGE_SIZE),
    sort: compact ? 'latest' : 'name_asc',
  });
  const response = await fetch(`${API_BASE_URL}/stores?${params.toString()}`, {
    cache: 'no-store', signal,
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.message || 'Store catalogue unavailable.');
  if (!Array.isArray(result.data?.stores)) throw new Error('Store catalogue response was incomplete.');
  return result.data;
}

export default function StoreGrid({ compact = false }) {
  const [stores, setStores] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [state, setState] = useState('loading');
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');
  const [moreError, setMoreError] = useState('');
  const [retryKey, setRetryKey] = useState(0);
  const moreController = useRef(null);

  useEffect(() => {
    const controller = new AbortController();
    moreController.current?.abort();
    setStores([]);
    setPagination(null);
    setState('loading');
    setError('');
    setMoreError('');
    setLoadingMore(false);

    fetchStores(compact, 1, controller.signal)
      .then((result) => {
        if (controller.signal.aborted) return;
        setStores(result.stores);
        setPagination(result.pagination || null);
        setState('ready');
      })
      .catch((requestError) => {
        if (requestError.name !== 'AbortError') {
          setError('Stores are temporarily unavailable.');
          setState('unavailable');
        }
      });

    return () => {
      controller.abort();
      moreController.current?.abort();
    };
  }, [compact, retryKey]);

  async function loadMore() {
    if (compact || !pagination || loadingMore) return;
    const controller = new AbortController();
    moreController.current = controller;
    setLoadingMore(true);
    setMoreError('');

    try {
      const result = await fetchStores(compact, pagination.page + 1, controller.signal);
      if (!controller.signal.aborted) {
        setStores((current) => [...current, ...result.stores]);
        setPagination(result.pagination || null);
      }
    } catch (requestError) {
      if (requestError.name !== 'AbortError' && !controller.signal.aborted) {
        setMoreError('More stores could not be loaded. Try again.');
      }
    } finally {
      if (!controller.signal.aborted) setLoadingMore(false);
    }
  }

  if (state === 'loading') {
    return <StoreGridSkeleton />;
  }

  if (state === 'unavailable') {
    return (
      <div className="store-grid-state" role="alert">
        <p>{error}</p>
        <button className="offer-action" type="button" onClick={() => setRetryKey((current) => current + 1)}>Try again</button>
      </div>
    );
  }

  if (stores.length === 0) {
    return <p className="store-grid-state" role="status">No active stores are available right now.</p>;
  }

  return (
    <>
      <div className="stores-grid">
        {stores.map((store) => (
          <Link key={store.id} className="store-card" href={`/stores/${store.slug}`} prefetch={false}>
            <StoreLogo store={store} />
            <span className="store-card-copy">
              <span className="store-card-name">{store.name}</span>
              <span className="store-card-count">View current offers</span>
            </span>
          </Link>
        ))}
      </div>
      {moreError && <p className="store-grid-more-error" role="alert">{moreError}</p>}
      {!compact && pagination?.page < pagination?.totalPages && (
        <button className="store-grid-more" type="button" onClick={loadMore} disabled={loadingMore}>
          {loadingMore ? 'Loading stores…' : 'Load more stores'}
        </button>
      )}
    </>
  );
}
