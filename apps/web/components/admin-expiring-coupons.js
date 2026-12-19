'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { API_BASE_URL } from '../features/coupons/api-base';

const WINDOW_OPTIONS = [7, 14, 30, 60, 90];

function expiryLabel(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Expiry date unavailable';
  const daysLeft = Math.max(0, Math.ceil((date.getTime() - Date.now()) / 86_400_000));
  if (daysLeft === 0) return 'Expires today';
  if (daysLeft === 1) return 'Expires in 1 day';
  return `Expires in ${daysLeft} days`;
}

function formatDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Date unavailable';
  return date.toLocaleDateString('en-IN', { dateStyle: 'medium' });
}

export default function AdminExpiringCoupons() {
  const [days, setDays] = useState(7);
  const [offers, setOffers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');

    async function loadOffers() {
      try {
        const response = await fetch(`${API_BASE_URL}/admin/dashboard/expiring-coupons?days=${days}`, {
          credentials: 'include', cache: 'no-store', signal: controller.signal,
        });
        if (response.status === 401) {
          window.location.replace('/admin/login');
          return;
        }
        const result = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(result.message || 'Expiring offers could not be loaded.');
        setOffers(Array.isArray(result.data?.coupons) ? result.data.coupons : []);
      } catch (requestError) {
        if (requestError.name !== 'AbortError') setError(requestError.message || 'Expiring offers could not be loaded.');
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    loadOffers();
    return () => controller.abort();
  }, [days, retryKey]);

  return (
    <section className="admin-expiring-section" aria-labelledby="admin-expiring-title">
      <div className="admin-expiring-heading">
        <div>
          <p className="admin-eyebrow">Offer health</p>
          <h2 id="admin-expiring-title">Expiring offers</h2>
          <p>Published offers at active stores with a known expiry date.</p>
        </div>
        <label>
          Window
          <select value={days} onChange={(event) => setDays(Number(event.target.value))}>
            {WINDOW_OPTIONS.map((value) => <option key={value} value={value}>Next {value} days</option>)}
          </select>
        </label>
      </div>

      {error && (
        <div className="empty-state admin-expiring-state" role="alert">
          <p>{error}</p>
          <button className="admin-secondary-button" type="button" onClick={() => setRetryKey((current) => current + 1)}>Try again</button>
        </div>
      )}
      {!error && loading && <p className="empty-state admin-expiring-state" role="status">Loading expiring offers…</p>}
      {!error && !loading && offers.length === 0 && (
        <p className="empty-state admin-expiring-state" role="status">No published offers expire in the next {days} days.</p>
      )}
      {!error && !loading && offers.length > 0 && (
        <div className="admin-expiring-list">
          {offers.map((offer) => (
            <article className="admin-expiring-card" key={offer.couponId}>
              <div className="admin-expiring-copy">
                <h3>{offer.title}</h3>
                <p>{offer.store.name} · {offer.couponType === 'code' ? 'Coupon code' : 'Deal'} · {offer.discountText}</p>
                <span>{formatDate(offer.expiryDate)}</span>
              </div>
              <div className="admin-expiring-status">
                <span className={`offer-status ${offer.verificationStatus === 'verified' ? 'offer-verified' : 'offer-unverified'}`}>
                  {offer.verificationStatus === 'verified' ? 'Verified' : 'Unverified'}
                </span>
                <strong>{expiryLabel(offer.expiryDate)}</strong>
              </div>
            </article>
          ))}
        </div>
      )}
      {!loading && !error && <Link className="text-link admin-expiring-link" href="/admin/coupons">Manage offers</Link>}
    </section>
  );
}
