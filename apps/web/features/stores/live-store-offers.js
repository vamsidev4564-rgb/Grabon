'use client';

import { useEffect, useState } from 'react';
import LiveOffers from '../coupons/live-offers';
import OfferSkeletons from '../coupons/offer-skeletons';
import { API_BASE_URL } from '../coupons/api-base';
import StoreLogo from './store-logo';

export default function LiveStoreOffers({ slug, storeName }) {
  const [store, setStore] = useState(null);
  const [state, setState] = useState('loading');
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setStore(null);
    setState('loading');

    async function loadStore() {
      try {
        const params = new URLSearchParams({ search: slug, sort: 'name_asc', limit: '100' });
        const response = await fetch(`${API_BASE_URL}/stores?${params.toString()}`, {
          cache: 'no-store', signal: controller.signal,
        });
        if (!response.ok) throw new Error('Store catalogue unavailable');
        const result = await response.json();
        const stores = result.data?.stores;
        if (!Array.isArray(stores)) throw new Error('Store catalogue response was incomplete');

        const match = stores.find((item) => item.slug === slug);
        if (!controller.signal.aborted) {
          setStore(match || null);
          setState(match ? 'ready' : 'missing');
        }
      } catch (error) {
        if (!controller.signal.aborted && error.name !== 'AbortError') setState('unavailable');
      }
    }

    loadStore();
    return () => controller.abort();
  }, [slug, retryKey]);

  const displayName = store?.name || storeName;

  return (
    <>
      <div className="store-page-heading">
        {store ? <StoreLogo store={store} /> : <span className="store-card-logo store-card-initials-fallback" aria-hidden="true">{displayName.slice(0, 2).toUpperCase()}</span>}
        <h1>{displayName}</h1>
      </div>
      {state === 'loading' && (
        <>
          <p className="sr-only" role="status">Loading {storeName} offers…</p>
          <OfferSkeletons count={3} />
        </>
      )}
      {state === 'unavailable' && (
        <div className="empty-state store-page-state" role="alert">
          <h2>Store offers are temporarily unavailable</h2>
          <p>Please check the connection and try again.</p>
          <button className="offer-action" type="button" onClick={() => setRetryKey((current) => current + 1)}>Try again</button>
        </div>
      )}
      {state === 'missing' && (
        <div className="empty-state store-page-state" role="status">
          <h2>This store is not available right now</h2>
          <p>It may have been deactivated or removed from the public directory.</p>
        </div>
      )}
      {state === 'ready' && store && (
        <>
          {store.description && <p className="store-page-note">{store.description}</p>}
          <LiveOffers storeId={store.id} storeName={store.name} />
        </>
      )}
    </>
  );
}
