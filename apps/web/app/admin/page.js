'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import AdminExpiringCoupons from '../../components/admin-expiring-coupons';
import AdminRecentActivity from '../../components/admin-recent-activity';
import AdminTopbar from '../../components/admin-topbar';
import { API_BASE_URL } from '../../features/coupons/api-base';

const SUMMARY_CARDS = [
  ['publishedCoupons', 'Published offers'],
  ['pendingReports', 'Reports to review'],
  ['activeStores', 'Active stores'],
  ['totalCategories', 'Categories'],
];

export default function AdminDashboardPage() {
  const [admin, setAdmin] = useState(null);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [summaryError, setSummaryError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    async function loadDashboard() {
      try {
        const sessionResponse = await fetch(`${API_BASE_URL}/auth/me`, {
          credentials: 'include', cache: 'no-store', signal: controller.signal,
        });
        if (sessionResponse.status === 401) {
          window.location.replace('/admin/login');
          return;
        }
        if (!sessionResponse.ok) throw new Error('Admin session could not be checked');
        const sessionResult = await sessionResponse.json();
        if (!sessionResult.data?.admin) throw new Error('Admin session response was incomplete');
        setAdmin(sessionResult.data.admin);
        setLoading(false);
      } catch (requestError) {
        if (requestError.name === 'AbortError') return;
        setSummaryError('We could not verify your admin session. Check that the API is available, then try again.');
        setLoading(false);
        return;
      }

      try {
        const summaryResponse = await fetch(`${API_BASE_URL}/admin/dashboard/summary`, {
          credentials: 'include', cache: 'no-store', signal: controller.signal,
        });
        if (summaryResponse.status === 401) {
          window.location.replace('/admin/login');
          return;
        }
        if (!summaryResponse.ok) throw new Error('Dashboard metrics could not be loaded');
        const summaryResult = await summaryResponse.json();
        setSummary(summaryResult.data || null);
      } catch (requestError) {
        if (requestError.name !== 'AbortError') setSummaryError('Dashboard metrics are temporarily unavailable.');
      }
    }
    loadDashboard();
    return () => controller.abort();
  }, []);

  return (
    <main id="main-content" className="admin-page">
      <AdminTopbar adminName={admin?.name} />
      <section className="admin-dashboard-content" aria-labelledby="admin-dashboard-title">
        {loading ? (
          <p className="empty-state" role="status">Loading your dashboard…</p>
        ) : admin ? (
          <>
            <p className="admin-eyebrow">Overview</p>
            <h1 id="admin-dashboard-title">Welcome, {admin.name}</h1>
            <p className="admin-dashboard-intro">Here is the current activity across SmartDeals.</p>
            {summaryError && <p className="admin-form-error" role="status">{summaryError}</p>}
            {summary && (
              <div className="admin-summary-grid">
                {SUMMARY_CARDS.map(([key, label]) => (
                  <article className="admin-stat-card" key={key}>
                    <span>{label}</span>
                    <strong>{new Intl.NumberFormat('en-IN').format(summary[key] ?? 0)}</strong>
                  </article>
                ))}
              </div>
            )}
            <Link className="offer-action admin-review-link" href="/admin/reports">Review customer reports</Link>
            <Link className="admin-secondary-button admin-manage-stores-link" href="/admin/stores">Manage stores</Link>
            <Link className="admin-secondary-button admin-manage-stores-link" href="/admin/categories">Manage categories</Link>
            <Link className="admin-secondary-button admin-manage-stores-link" href="/admin/coupons">Manage coupons</Link>
            <Link className="admin-secondary-button admin-manage-stores-link" href="/admin/analytics/trending">View trending analytics</Link>
            <AdminRecentActivity />
            <AdminExpiringCoupons />
          </>
        ) : (
          <section className="empty-state" role="alert">
            <h1 id="admin-dashboard-title">Dashboard unavailable</h1>
            <p>{summaryError || 'Your admin session could not be verified.'}</p>
            <Link className="offer-action" href="/admin/login">Return to sign in</Link>
          </section>
        )}
      </section>
    </main>
  );
}
