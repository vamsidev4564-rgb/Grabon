'use client';

import { useEffect, useState } from 'react';
import AdminTopbar from '../../../../components/admin-topbar';
import { API_BASE_URL } from '../../../../features/coupons/api-base';

function formatActivity(value) {
  if (!value) return 'Date unavailable';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Date unavailable';
  return date.toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
}

function titleCase(value) {
  if (!value) return 'Unknown';
  return value.charAt(0).toUpperCase() + value.slice(1);
}

export default function AdminTrendingPage() {
  const [adminName, setAdminName] = useState('');
  const [offers, setOffers] = useState([]);
  const [period, setPeriod] = useState('last_7_days');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();

    async function loadAnalytics() {
      try {
        const [sessionResponse, analyticsResponse] = await Promise.all([
          fetch(`${API_BASE_URL}/auth/me`, { credentials: 'include', cache: 'no-store', signal: controller.signal }),
          fetch(`${API_BASE_URL}/admin/analytics/trending`, { credentials: 'include', cache: 'no-store', signal: controller.signal }),
        ]);
        if (sessionResponse.status === 401 || analyticsResponse.status === 401) {
          window.location.replace('/admin/login');
          return;
        }
        if (!sessionResponse.ok) throw new Error('Admin session could not be checked.');
        if (!analyticsResponse.ok) {
          const failure = await analyticsResponse.json().catch(() => ({}));
          throw new Error(failure.message || 'Trending analytics could not be loaded.');
        }
        const [sessionResult, analyticsResult] = await Promise.all([sessionResponse.json(), analyticsResponse.json()]);
        setAdminName(sessionResult.data?.admin?.name || '');
        if (!Array.isArray(analyticsResult.data)) throw new Error('Trending analytics response was invalid.');
        setOffers(analyticsResult.data);
        setPeriod(analyticsResult.period || 'last_7_days');
      } catch (requestError) {
        if (requestError.name !== 'AbortError') setError(requestError.message || 'Trending analytics could not be loaded.');
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    loadAnalytics();
    return () => controller.abort();
  }, []);

  return (
    <main id="main-content" className="admin-page">
      <AdminTopbar adminName={adminName} />
      <section className="admin-dashboard-content admin-trending-content" aria-labelledby="admin-trending-title">
        <div className="admin-section-heading">
          <div>
            <p className="admin-eyebrow">Analytics</p>
            <h1 id="admin-trending-title">Trending activity</h1>
            <p className="admin-dashboard-intro">Compare distinct coupon reveals and merchant clicks for each offer.</p>
          </div>
          <span className="trending-preview">Last 7 days</span>
        </div>
        <p className="admin-trending-explainer">Each browser session counts once per offer for reveals and once for merchant clicks during this period. Archived and deleted offers remain listed when they have recent activity.</p>
        {error && <p className="admin-form-error" role="alert">{error}</p>}
        {loading ? (
          <p className="empty-state" role="status">Loading activity…</p>
        ) : offers.length === 0 ? (
          <p className="empty-state" role="status">No coupon activity was recorded in the last seven days.</p>
        ) : (
          <div className="admin-trending-table-wrap">
            <table className="admin-trending-table">
              <caption>Offer activity for {period === 'last_7_days' ? 'the last seven days' : period.replaceAll('_', ' ')}</caption>
              <thead>
                <tr>
                  <th scope="col">Rank</th>
                  <th scope="col">Offer</th>
                  <th scope="col">Status</th>
                  <th scope="col">Unique reveals</th>
                  <th scope="col">Unique merchant clicks</th>
                  <th scope="col">Activity score</th>
                  <th scope="col">Last activity</th>
                </tr>
              </thead>
              <tbody>
                {offers.map((offer) => (
                  <tr key={offer.couponId}>
                    <td className="admin-trending-rank">#{offer.rank}</td>
                    <th scope="row">
                      <span className="admin-trending-offer-title">{offer.title}</span>
                      <span className="admin-trending-store">{offer.storeName || 'Store unavailable'}</span>
                    </th>
                    <td>
                      <span className={`admin-store-status ${offer.isDeleted ? 'status-deleted' : `status-${offer.status}`}`}>
                        {offer.isDeleted ? 'Deleted' : titleCase(offer.status)}
                      </span>
                    </td>
                    <td>{offer.uniqueReveals}</td>
                    <td>{offer.uniqueMerchantClicks}</td>
                    <td><strong>{offer.trendingScore}</strong></td>
                    <td>{formatActivity(offer.lastActivityAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
