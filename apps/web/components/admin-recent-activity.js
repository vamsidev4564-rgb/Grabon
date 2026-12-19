'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { API_BASE_URL } from '../features/coupons/api-base';

const REPORT_REASONS = {
  code_not_working: 'Code not working',
  offer_expired: 'Offer expired',
  incorrect_terms: 'Incorrect terms',
  wrong_discount: 'Wrong discount',
  other: 'Other issue',
};

function createRequestError(message, status) {
  const error = new Error(message);
  error.status = status;
  return error;
}

async function fetchDashboardData(path, signal) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    credentials: 'include', cache: 'no-store', signal,
  });
  const result = await response.json().catch(() => ({}));
  if (response.status === 401) throw createRequestError('Your admin session has expired.', 401);
  if (!response.ok) throw createRequestError(result.message || 'Recent activity could not be loaded.', response.status);
  return result.data || {};
}

function formatDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Date unavailable';
  return date.toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
}

function formatStatus(value) {
  if (!value) return 'Status unavailable';
  return value.replaceAll('_', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function buildActivities(coupons, reports) {
  const couponActivities = coupons.map((coupon) => ({
    id: `coupon-${coupon._id}`,
    kind: 'offer',
    kindLabel: 'Offer',
    title: coupon.title || 'Untitled offer',
    detail: [coupon.couponType === 'code' ? 'Coupon code' : 'Deal', coupon.discountText].filter(Boolean).join(' · '),
    status: coupon.status,
    createdAt: coupon.createdAt,
    href: '/admin/coupons',
  }));
  const reportActivities = reports.map((report) => ({
    id: `report-${report._id}`,
    kind: 'report',
    kindLabel: 'Customer report',
    title: report.couponId?.title || 'Reported offer unavailable',
    detail: REPORT_REASONS[report.reason] || 'Customer report',
    status: report.status,
    createdAt: report.createdAt,
    href: '/admin/reports',
  }));

  return [...couponActivities, ...reportActivities].sort((left, right) => {
    const leftTime = new Date(left.createdAt).getTime();
    const rightTime = new Date(right.createdAt).getTime();
    return (Number.isNaN(rightTime) ? 0 : rightTime) - (Number.isNaN(leftTime) ? 0 : leftTime);
  }).slice(0, 10);
}

export default function AdminRecentActivity() {
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');

    async function loadActivity() {
      const results = await Promise.allSettled([
        fetchDashboardData('/admin/dashboard/recent-coupons?limit=10', controller.signal),
        fetchDashboardData('/admin/dashboard/recent-reports?limit=10', controller.signal),
      ]);
      if (controller.signal.aborted) return;

      const failed = results.filter((result) => result.status === 'rejected');
      if (failed.some((result) => result.reason?.status === 401)) {
        window.location.replace('/admin/login');
        return;
      }

      const coupons = results[0].status === 'fulfilled' && Array.isArray(results[0].value.coupons)
        ? results[0].value.coupons : [];
      const reports = results[1].status === 'fulfilled' && Array.isArray(results[1].value.reports)
        ? results[1].value.reports : [];
      setActivities(buildActivities(coupons, reports));

      if (failed.length === 2) setError('Recent activity is temporarily unavailable.');
      else if (failed.length === 1) setError('Some recent activity could not be loaded.');
      setLoading(false);
    }

    loadActivity().catch((requestError) => {
      if (requestError.name !== 'AbortError' && !controller.signal.aborted) {
        setError('Recent activity is temporarily unavailable.');
        setLoading(false);
      }
    });

    return () => controller.abort();
  }, [retryKey]);

  return (
    <section className="admin-activity-section" aria-labelledby="admin-activity-title">
      <div className="admin-activity-heading">
        <div>
          <p className="admin-eyebrow">Latest changes</p>
          <h2 id="admin-activity-title">Recent activity</h2>
          <p>New offers and customer reports, sorted by submission time.</p>
        </div>
      </div>

      {error && (
        <div className="admin-activity-alert" role="status">
          <p>{error}</p>
          <button className="admin-secondary-button" type="button" onClick={() => setRetryKey((current) => current + 1)}>Try again</button>
        </div>
      )}
      {loading && <p className="empty-state admin-activity-state" role="status">Loading recent activity…</p>}
      {!loading && !error && activities.length === 0 && (
        <p className="empty-state admin-activity-state" role="status">There is no recent activity yet.</p>
      )}
      {!loading && activities.length > 0 && (
        <ul className="admin-activity-list">
          {activities.map((activity) => (
            <li key={activity.id}>
              <Link className="admin-activity-item" href={activity.href}>
                <div className="admin-activity-main">
                  <div className="admin-activity-badges">
                    <span className={`admin-activity-kind admin-activity-kind-${activity.kind}`}>{activity.kindLabel}</span>
                    <span className="admin-activity-status">{formatStatus(activity.status)}</span>
                  </div>
                  <h3>{activity.title}</h3>
                  <p>{activity.detail || 'Details unavailable'}</p>
                </div>
                <time dateTime={activity.createdAt || undefined}>{formatDate(activity.createdAt)}</time>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
