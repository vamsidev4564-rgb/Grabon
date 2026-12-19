'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { API_BASE_URL } from './api-base';
import OfferSkeletons from './offer-skeletons';

function formatActivity(value) {
  if (!value) return 'Recent activity';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Recent activity';
  return `Active ${date.toLocaleDateString('en-IN', { dateStyle: 'medium' })}`;
}

export default function LiveTrendingDeals() {
  const [offers, setOffers] = useState([]);
  const [state, setState] = useState('loading');
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setOffers([]);
    setState('loading');
    fetch(`${API_BASE_URL}/trending?limit=6`, { cache: 'no-store', signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error('Trending service unavailable');
        const result = await response.json();
        if (!Array.isArray(result.data)) throw new Error('Invalid trending response');
        setOffers(result.data);
        setState('ready');
      })
      .catch((error) => {
        if (error.name !== 'AbortError') setState('unavailable');
      });
    return () => controller.abort();
  }, [retryKey]);

  return (
    <section className="trending-deals" id="trending" aria-labelledby="trending-title" tabIndex={-1} aria-busy={state === 'loading'}>
      <div className="trending-container">
        <div className="trending-heading">
          <div>
            <h2 id="trending-title">Trending Right Now</h2>
            <p>Popular offers based on activity from the last seven days.</p>
          </div>
          <span className="trending-preview">Last 7 days</span>
        </div>
        {state === 'loading' && (
          <>
            <p className="sr-only" role="status">Loading trending offers…</p>
            <OfferSkeletons className="live-trending-grid" />
          </>
        )}
        {state === 'unavailable' && (
          <div className="empty-state" role="alert">
            <p>Trending offers are temporarily unavailable. <Link className="text-link" href="/deals">Browse available offers</Link>.</p>
            <button className="offer-action" type="button" onClick={() => setRetryKey((current) => current + 1)}>Try again</button>
          </div>
        )}
        {state === 'ready' && offers.length === 0 && (
          <p className="empty-state">No offers are trending yet. Offers will appear here as customers reveal codes or visit merchants.</p>
        )}
        {offers.length > 0 && (
          <div className="offer-grid live-trending-grid">
            {offers.map((offer) => (
              <article className="offer-card" key={offer.couponId}>
                <div className="offer-card-content">
                  <div className="offer-card-header">
                    <span className="offer-store-name">{offer.storeName}</span>
                    <span className={`offer-status ${offer.verificationStatus === 'verified' ? 'offer-verified' : 'offer-unverified'}`}>
                      {offer.verificationStatus === 'verified' ? 'Verified' : 'Unverified'}
                    </span>
                  </div>
                  <span className="offer-discount">{offer.discountText}</span>
                  <h3>{offer.title}</h3>
                  {offer.verificationWarning && <p className="offer-dialog-warning">{offer.verificationWarning}</p>}
                </div>
                <div className="offer-card-footer">
                  <div className="offer-card-meta">
                    <span>{formatActivity(offer.lastActivityAt)}</span>
                    <span>Activity score: {offer.trendingScore}</span>
                  </div>
                  <Link className="offer-action" href={`/coupons/${offer.couponId}`}>View offer</Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
