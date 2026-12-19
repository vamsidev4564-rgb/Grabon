'use client';

import { useEffect, useState } from 'react';
import AdminTopbar from '../../../components/admin-topbar';
import { API_BASE_URL } from '../../../features/coupons/api-base';

const EMPTY_STORE = {
  name: '',
  slug: '',
  websiteUrl: '',
  description: '',
  logoUrl: '',
  status: 'active',
};

function formatDate(value) {
  if (!value) return 'Date unavailable';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Date unavailable';
  return date.toLocaleDateString('en-IN', { dateStyle: 'medium' });
}

export default function AdminStoresPage() {
  const [adminName, setAdminName] = useState('');
  const [authError, setAuthError] = useState('');
  const [stores, setStores] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [includeDeleted, setIncludeDeleted] = useState(false);
  const [page, setPage] = useState(1);
  const [refreshKey, setRefreshKey] = useState(0);
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState('');
  const [actionMessage, setActionMessage] = useState('');
  const [editingId, setEditingId] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_STORE);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState('');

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
        setAdminName(result.data?.admin?.name || '');
      })
      .catch((error) => {
        if (error.name !== 'AbortError') setAuthError('We could not verify your admin session. Check that the API is available.');
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({ page: String(page), limit: '20' });
    if (search) params.set('search', search);
    if (status) params.set('status', status);
    if (includeDeleted) params.set('includeDeleted', 'true');
    setLoading(true);
    setListError('');

    fetch(`${API_BASE_URL}/admin/stores?${params}`, {
      credentials: 'include', cache: 'no-store', signal: controller.signal,
    })
      .then(async (response) => {
        if (response.status === 401) {
          window.location.replace('/admin/login');
          return null;
        }
        const result = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(result.message || 'Stores could not be loaded.');
        return result.data;
      })
      .then((data) => {
        if (!data) return;
        if (data.pagination?.totalPages > 0 && page > data.pagination.totalPages) {
          setPage(data.pagination.totalPages);
          return;
        }
        setStores(Array.isArray(data.stores) ? data.stores : []);
        setPagination(data.pagination || null);
        setLoading(false);
      })
      .catch((error) => {
        if (error.name !== 'AbortError') {
          setListError(error.message || 'Stores could not be loaded.');
          setLoading(false);
        }
      });
    return () => controller.abort();
  }, [includeDeleted, page, refreshKey, search, status]);

  function openCreateForm() {
    setEditingId('');
    setForm({ ...EMPTY_STORE });
    setFormError('');
    setFormOpen(true);
  }

  function openEditForm(store) {
    setEditingId(String(store._id));
    setForm({
      name: store.name || '',
      slug: store.slug || '',
      websiteUrl: store.websiteUrl || '',
      description: store.description || '',
      logoUrl: store.logoUrl || '',
      status: store.status || 'active',
    });
    setFormError('');
    setFormOpen(true);
  }

  function closeForm() {
    if (saving) return;
    setFormOpen(false);
    setEditingId('');
  }

  async function saveStore(event) {
    event.preventDefault();
    setSaving(true);
    setFormError('');
    setActionMessage('');
    const payload = {
      name: form.name.trim(),
      slug: form.slug.trim().toLowerCase(),
      websiteUrl: form.websiteUrl.trim(),
      description: form.description.trim(),
      status: form.status,
    };
    if (form.logoUrl.trim()) payload.logoUrl = form.logoUrl.trim();
    else if (editingId) payload.logoUrl = null;

    try {
      const response = await fetch(
        editingId ? `${API_BASE_URL}/admin/stores/${encodeURIComponent(editingId)}` : `${API_BASE_URL}/admin/stores`,
        {
          method: editingId ? 'PUT' : 'POST',
          credentials: 'include',
          cache: 'no-store',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        },
      );
      if (response.status === 401) {
        window.location.replace('/admin/login');
        return;
      }
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.message || 'Store could not be saved.');
      setFormOpen(false);
      setEditingId('');
      setActionMessage(editingId ? 'Store updated.' : 'Store created.');
      setRefreshKey((current) => current + 1);
    } catch (error) {
      setFormError(error.message || 'Store could not be saved.');
    } finally {
      setSaving(false);
    }
  }

  async function deleteStore(store) {
    if (!window.confirm(`Delete ${store.name}? The store and its offers will disappear from customer listings. Historical records will be retained.`)) return;
    const storeId = String(store._id);
    setDeletingId(storeId);
    setListError('');
    setActionMessage('');
    try {
      const response = await fetch(`${API_BASE_URL}/admin/stores/${encodeURIComponent(storeId)}`, {
        method: 'DELETE', credentials: 'include', cache: 'no-store',
      });
      if (response.status === 401) {
        window.location.replace('/admin/login');
        return;
      }
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.message || 'Store could not be deleted.');
      setActionMessage(`${store.name} was deleted.`);
      setRefreshKey((current) => current + 1);
    } catch (error) {
      setListError(error.message || 'Store could not be deleted.');
    } finally {
      setDeletingId('');
    }
  }

  function applySearch(event) {
    event.preventDefault();
    setSearch(searchInput.trim());
    setPage(1);
    setActionMessage('');
  }

  const pageCount = Math.max(pagination?.totalPages || 0, 1);
  const totalStores = pagination?.total ?? stores.length;

  return (
    <main id="main-content" className="admin-page">
      <AdminTopbar adminName={adminName} />
      <section className="admin-dashboard-content admin-stores-content" aria-labelledby="admin-stores-title">
        <div className="admin-section-heading">
          <div>
            <p className="admin-eyebrow">Catalog</p>
            <h1 id="admin-stores-title">Stores</h1>
            <p className="admin-dashboard-intro">Manage the merchants shown across SmartDeals.</p>
          </div>
          <button className="offer-action" type="button" onClick={openCreateForm}>Add store</button>
        </div>
        {authError && <p className="admin-form-error" role="alert">{authError}</p>}
        {actionMessage && <p className="admin-action-success" role="status">{actionMessage}</p>}

        {formOpen && (
          <section className="admin-store-form-panel" aria-labelledby="store-form-title">
            <div className="admin-store-form-heading">
              <h2 id="store-form-title">{editingId ? 'Edit store' : 'Add a store'}</h2>
              <button className="admin-text-button" type="button" onClick={closeForm} disabled={saving}>Cancel</button>
            </div>
            <form className="admin-store-form" onSubmit={saveStore}>
              <label>
                Store name
                <input value={form.name} onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))} maxLength={120} required />
              </label>
              <label>
                URL slug
                <input value={form.slug} onChange={(event) => setForm((current) => ({ ...current, slug: event.target.value }))} maxLength={120} pattern="[a-zA-Z0-9]+(-[a-zA-Z0-9]+)*" required />
                <span className="admin-field-note">Lowercase letters, numbers and hyphens; for example, amazon-india.</span>
              </label>
              <label>
                Website URL
                <input type="url" value={form.websiteUrl} onChange={(event) => setForm((current) => ({ ...current, websiteUrl: event.target.value }))} required />
              </label>
              <label>
                Logo URL <span className="admin-optional-label">Optional</span>
                <input type="url" value={form.logoUrl} onChange={(event) => setForm((current) => ({ ...current, logoUrl: event.target.value }))} />
              </label>
              <label>
                Description <span className="admin-optional-label">Optional</span>
                <textarea value={form.description} onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))} maxLength={1000} rows={3} />
              </label>
              <label>
                Status
                <select value={form.status} onChange={(event) => setForm((current) => ({ ...current, status: event.target.value }))}>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </label>
              {formError && <p className="admin-form-error" role="alert">{formError}</p>}
              <div className="admin-store-form-actions">
                <button className="offer-action" type="submit" disabled={saving}>{saving ? 'Saving…' : editingId ? 'Save changes' : 'Create store'}</button>
                <button className="admin-secondary-button" type="button" onClick={closeForm} disabled={saving}>Cancel</button>
              </div>
            </form>
          </section>
        )}

        <form className="admin-store-filters" onSubmit={applySearch}>
          <label className="admin-store-search">
            Search stores
            <input type="search" value={searchInput} onChange={(event) => setSearchInput(event.target.value)} placeholder="Name or slug" maxLength={120} />
          </label>
          <label>
            Status
            <select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }}>
              <option value="">All statuses</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </label>
          <label className="admin-deleted-filter">
            <input type="checkbox" checked={includeDeleted} onChange={(event) => { setIncludeDeleted(event.target.checked); setPage(1); }} />
            Include deleted
          </label>
          <button className="admin-secondary-button" type="submit">Search</button>
        </form>

        {listError && <p className="admin-form-error" role="alert">{listError}</p>}
        {loading ? (
          <p className="empty-state" role="status">Loading stores…</p>
        ) : stores.length === 0 ? (
          <p className="empty-state" role="status">No stores match these filters.</p>
        ) : (
          <div className="admin-store-list">
            {stores.map((store) => {
              const storeId = String(store._id);
              return (
                <article className={`admin-store-card${store.isDeleted ? ' is-deleted' : ''}`} key={storeId}>
                  <div className="admin-store-copy">
                    <div className="admin-store-title-row">
                      <h2>{store.name}</h2>
                      <span className={`admin-store-status ${store.isDeleted ? 'status-deleted' : `status-${store.status}`}`}>
                        {store.isDeleted ? 'Deleted' : store.status === 'active' ? 'Active' : 'Inactive'}
                      </span>
                    </div>
                    <p className="admin-store-slug">/{store.slug}</p>
                    <a className="admin-store-url" href={store.websiteUrl} target="_blank" rel="noopener noreferrer">{store.websiteUrl}</a>
                    {store.description && <p className="admin-store-description">{store.description}</p>}
                    <p className="admin-store-meta">{store.categoryIds?.length || 0} categories · Added {formatDate(store.createdAt)}</p>
                  </div>
                  {!store.isDeleted && (
                    <div className="admin-store-actions">
                      <button className="admin-secondary-button" type="button" onClick={() => openEditForm(store)}>Edit</button>
                      <button className="admin-danger-button" type="button" onClick={() => deleteStore(store)} disabled={deletingId === storeId}>
                        {deletingId === storeId ? 'Deleting…' : 'Delete'}
                      </button>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}

        {totalStores > 0 && (
          <nav className="admin-report-pagination" aria-label="Store pages">
            <span>{totalStores} store{totalStores === 1 ? '' : 's'} · Page {page} of {pageCount}</span>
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
