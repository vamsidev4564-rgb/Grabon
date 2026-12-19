'use client';

import { useEffect, useState } from 'react';
import AdminTopbar from '../../../components/admin-topbar';
import { API_BASE_URL } from '../../../features/coupons/api-base';

const STATUS_LABELS = {
  pending: 'Pending',
  reviewed: 'Reviewed',
  resolved: 'Resolved',
  rejected: 'Rejected',
};

const REASON_LABELS = {
  code_not_working: 'Code did not work',
  offer_expired: 'Offer expired',
  incorrect_terms: 'Incorrect terms',
  wrong_discount: 'Wrong discount',
  other: 'Other',
};

function formatDate(value) {
  if (!value) return 'Date unavailable';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Date unavailable';
  return date.toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
}

export default function AdminReportsPage() {
  const [admin, setAdmin] = useState(null);
  const [authError, setAuthError] = useState('');
  const [reports, setReports] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [statusFilter, setStatusFilter] = useState('pending');
  const [reasonFilter, setReasonFilter] = useState('');
  const [sort, setSort] = useState('latest');
  const [page, setPage] = useState(1);
  const [refreshKey, setRefreshKey] = useState(0);
  const [draftStatuses, setDraftStatuses] = useState({});
  const [rowMessages, setRowMessages] = useState({});
  const [savingId, setSavingId] = useState('');
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    fetch(`${API_BASE_URL}/auth/me`, { credentials: 'include', cache: 'no-store', signal: controller.signal })
      .then(async (response) => {
        if (response.status === 401) {
          window.location.replace('/admin/login');
          return;
        }
        if (!response.ok) throw new Error('Session check failed');
        const result = await response.json();
        setAdmin(result.data?.admin || null);
      })
      .catch((error) => {
        if (error.name !== 'AbortError') setAuthError('We could not verify your admin session. Check that the API is available.');
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({ page: String(page), limit: '20', sort });
    if (statusFilter) params.set('status', statusFilter);
    if (reasonFilter) params.set('reason', reasonFilter);
    setLoading(true);
    setListError('');

    fetch(`${API_BASE_URL}/admin/reports?${params}`, {
      credentials: 'include', cache: 'no-store', signal: controller.signal,
    })
      .then(async (response) => {
        if (response.status === 401) {
          window.location.replace('/admin/login');
          return null;
        }
        const result = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(result.message || 'Reports could not be loaded.');
        return result.data;
      })
      .then((data) => {
        if (!data) return;
        if (data.pagination?.totalPages > 0 && page > data.pagination.totalPages) {
          setPage(data.pagination.totalPages);
          return;
        }
        setReports(Array.isArray(data.reports) ? data.reports : []);
        setPagination(data.pagination || null);
        setDraftStatuses({});
        setLoading(false);
      })
      .catch((error) => {
        if (error.name !== 'AbortError') {
          setListError(error.message || 'Reports could not be loaded.');
          setLoading(false);
        }
      });
    return () => controller.abort();
  }, [page, reasonFilter, refreshKey, sort, statusFilter]);

  async function updateStatus(report) {
    const reportId = String(report._id);
    const status = draftStatuses[reportId] || report.status;
    if (status === report.status) return;
    setSavingId(reportId);
    setRowMessages((current) => ({ ...current, [reportId]: '' }));
    try {
      const response = await fetch(`${API_BASE_URL}/admin/reports/${encodeURIComponent(reportId)}/status`, {
        method: 'PATCH',
        credentials: 'include',
        cache: 'no-store',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      if (response.status === 401) {
        window.location.replace('/admin/login');
        return;
      }
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.message || 'Status could not be updated.');
      setRowMessages((current) => ({ ...current, [reportId]: 'Status updated.' }));
      setRefreshKey((current) => current + 1);
    } catch (error) {
      setRowMessages((current) => ({ ...current, [reportId]: error.message || 'Status could not be updated.' }));
    } finally {
      setSavingId('');
    }
  }

  const pageCount = Math.max(pagination?.totalPages || 0, 1);
  const totalReports = pagination?.total ?? reports.length;

  return (
    <main id="main-content" className="admin-page">
      <AdminTopbar adminName={admin?.name} />
      <section className="admin-dashboard-content admin-reports-content" aria-labelledby="admin-reports-title">
        <p className="admin-eyebrow">Customer feedback</p>
        <h1 id="admin-reports-title">Coupon reports</h1>
        <p className="admin-dashboard-intro">Review reported offers and record what you decided.</p>
        {authError && <p className="admin-form-error" role="alert">{authError}</p>}

        <div className="admin-report-filters" role="group" aria-label="Filter reports">
          <label>
            Status
            <select value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value); setPage(1); }}>
              <option value="">All statuses</option>
              {Object.entries(STATUS_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
          <label>
            Reason
            <select value={reasonFilter} onChange={(event) => { setReasonFilter(event.target.value); setPage(1); }}>
              <option value="">All reasons</option>
              {Object.entries(REASON_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
          <label>
            Sort
            <select value={sort} onChange={(event) => { setSort(event.target.value); setPage(1); }}>
              <option value="latest">Newest first</option>
              <option value="oldest">Oldest first</option>
            </select>
          </label>
        </div>

        {listError && <p className="admin-form-error" role="alert">{listError}</p>}
        {loading ? (
          <p className="empty-state" role="status">Loading reports…</p>
        ) : reports.length === 0 ? (
          <p className="empty-state" role="status">No reports match these filters.</p>
        ) : (
          <div className="admin-report-list">
            {reports.map((report) => {
              const reportId = String(report._id);
              const coupon = report.couponId && typeof report.couponId === 'object' ? report.couponId : null;
              const store = coupon?.storeId && typeof coupon.storeId === 'object' ? coupon.storeId : null;
              const selectedStatus = draftStatuses[reportId] || report.status;
              return (
                <article className="admin-report-card" key={reportId}>
                  <div className="admin-report-heading">
                    <div>
                      <h2>{coupon?.title || 'Offer unavailable'}</h2>
                      <p>{store?.name || 'Store unavailable'} · {REASON_LABELS[report.reason] || 'Other'}</p>
                    </div>
                    <span className={`admin-report-status status-${report.status}`}>{STATUS_LABELS[report.status] || report.status}</span>
                  </div>
                  <p className="admin-report-date">Received {formatDate(report.createdAt)}</p>
                  {report.message ? (
                    <blockquote className="admin-report-message">{report.message}</blockquote>
                  ) : (
                    <p className="admin-report-no-message">The customer did not add details.</p>
                  )}
                  <div className="admin-report-actions">
                    <label htmlFor={`report-status-${reportId}`}>Update status</label>
                    <select
                      id={`report-status-${reportId}`}
                      value={selectedStatus}
                      onChange={(event) => setDraftStatuses((current) => ({ ...current, [reportId]: event.target.value }))}
                      disabled={savingId === reportId}
                    >
                      {Object.entries(STATUS_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                    </select>
                    <button className="offer-action" type="button" onClick={() => updateStatus(report)} disabled={savingId === reportId || selectedStatus === report.status}>
                      {savingId === reportId ? 'Saving…' : 'Save status'}
                    </button>
                    {rowMessages[reportId] && (
                      <p
                        className={rowMessages[reportId] === 'Status updated.' ? 'admin-report-success' : 'admin-form-error'}
                        role={rowMessages[reportId] === 'Status updated.' ? 'status' : 'alert'}
                        aria-live={rowMessages[reportId] === 'Status updated.' ? 'polite' : 'assertive'}
                      >
                        {rowMessages[reportId]}
                      </p>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {totalReports > 0 && (
          <nav className="admin-report-pagination" aria-label="Report pages">
            <span>{totalReports} report{totalReports === 1 ? '' : 's'} · Page {page} of {pageCount}</span>
            <div>
              <button type="button" onClick={() => setPage((current) => Math.max(1, current - 1))} disabled={loading || page <= 1}>Previous</button>
              <button type="button" onClick={() => setPage((current) => Math.min(pageCount, current + 1))} disabled={loading || page >= pageCount}>Next</button>
            </div>
          </nav>
        )}
      </section>
    </main>
  );
}
