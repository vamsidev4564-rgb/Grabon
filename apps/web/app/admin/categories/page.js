'use client';

import { useEffect, useState } from 'react';
import AdminTopbar from '../../../components/admin-topbar';
import { API_BASE_URL } from '../../../features/coupons/api-base';

const EMPTY_CATEGORY = {
  name: '',
  slug: '',
  description: '',
  icon: '',
  imageUrl: '',
  parentCategoryId: '',
  displayOrder: '0',
  status: 'active',
};

function formatDate(value) {
  if (!value) return 'Date unavailable';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Date unavailable';
  return date.toLocaleDateString('en-IN', { dateStyle: 'medium' });
}

export default function AdminCategoriesPage() {
  const [adminName, setAdminName] = useState('');
  const [authError, setAuthError] = useState('');
  const [categories, setCategories] = useState([]);
  const [rootCategories, setRootCategories] = useState([]);
  const [parentError, setParentError] = useState('');
  const [pagination, setPagination] = useState(null);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [parentFilter, setParentFilter] = useState('all');
  const [includeDeleted, setIncludeDeleted] = useState(false);
  const [page, setPage] = useState(1);
  const [refreshKey, setRefreshKey] = useState(0);
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState('');
  const [actionMessage, setActionMessage] = useState('');
  const [editingId, setEditingId] = useState('');
  const [originalParentId, setOriginalParentId] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_CATEGORY);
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
    setParentError('');
    fetch(`${API_BASE_URL}/admin/categories?parentCategoryId=null&includeDeleted=true&limit=100`, {
      credentials: 'include', cache: 'no-store', signal: controller.signal,
    })
      .then(async (response) => {
        if (response.status === 401) {
          window.location.replace('/admin/login');
          return null;
        }
        const result = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(result.message || 'Parent categories could not be loaded.');
        return result.data?.categories || [];
      })
      .then((data) => { if (data) setRootCategories(data); })
      .catch((error) => {
        if (error.name !== 'AbortError') setParentError(error.message || 'Parent categories could not be loaded.');
      });
    return () => controller.abort();
  }, [refreshKey]);

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({ page: String(page), limit: '20' });
    if (search) params.set('search', search);
    if (status) params.set('status', status);
    if (parentFilter === 'root') params.set('parentCategoryId', 'null');
    else if (parentFilter !== 'all') params.set('parentCategoryId', parentFilter);
    if (includeDeleted) params.set('includeDeleted', 'true');
    setLoading(true);
    setListError('');

    fetch(`${API_BASE_URL}/admin/categories?${params}`, {
      credentials: 'include', cache: 'no-store', signal: controller.signal,
    })
      .then(async (response) => {
        if (response.status === 401) {
          window.location.replace('/admin/login');
          return null;
        }
        const result = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(result.message || 'Categories could not be loaded.');
        return result.data;
      })
      .then((data) => {
        if (!data) return;
        if (data.pagination?.totalPages > 0 && page > data.pagination.totalPages) {
          setPage(data.pagination.totalPages);
          return;
        }
        setCategories(Array.isArray(data.categories) ? data.categories : []);
        setPagination(data.pagination || null);
        setLoading(false);
      })
      .catch((error) => {
        if (error.name !== 'AbortError') {
          setListError(error.message || 'Categories could not be loaded.');
          setLoading(false);
        }
      });
    return () => controller.abort();
  }, [includeDeleted, page, parentFilter, refreshKey, search, status]);

  function openCreateForm() {
    setEditingId('');
    setOriginalParentId('');
    setForm({ ...EMPTY_CATEGORY });
    setFormError('');
    setFormOpen(true);
  }

  function openEditForm(category) {
    const categoryId = String(category._id);
    const parentId = category.parentCategoryId ? String(category.parentCategoryId) : '';
    setEditingId(categoryId);
    setOriginalParentId(parentId);
    setForm({
      name: category.name || '',
      slug: category.slug || '',
      description: category.description || '',
      icon: category.icon || '',
      imageUrl: category.imageUrl || '',
      parentCategoryId: parentId,
      displayOrder: String(category.displayOrder ?? 0),
      status: category.status || 'active',
    });
    setFormError('');
    setFormOpen(true);
  }

  function closeForm() {
    if (saving) return;
    setFormOpen(false);
    setEditingId('');
    setOriginalParentId('');
  }

  async function saveCategory(event) {
    event.preventDefault();
    setSaving(true);
    setFormError('');
    setActionMessage('');
    const payload = {
      name: form.name.trim(),
      slug: form.slug.trim().toLowerCase(),
      displayOrder: Number(form.displayOrder),
      status: form.status,
    };
    if (form.description.trim()) payload.description = form.description.trim();
    else if (editingId) payload.description = null;
    if (form.icon.trim()) payload.icon = form.icon.trim();
    else if (editingId) payload.icon = null;
    if (form.imageUrl.trim()) payload.imageUrl = form.imageUrl.trim();
    else if (editingId) payload.imageUrl = null;
    if (!editingId || form.parentCategoryId !== originalParentId) {
      payload.parentCategoryId = form.parentCategoryId || null;
    }

    try {
      const response = await fetch(
        editingId ? `${API_BASE_URL}/admin/categories/${encodeURIComponent(editingId)}` : `${API_BASE_URL}/admin/categories`,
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
      if (!response.ok) throw new Error(result.message || 'Category could not be saved.');
      setFormOpen(false);
      setEditingId('');
      setOriginalParentId('');
      setActionMessage(editingId ? 'Category updated.' : 'Category created.');
      setRefreshKey((current) => current + 1);
    } catch (error) {
      setFormError(error.message || 'Category could not be saved.');
    } finally {
      setSaving(false);
    }
  }

  async function deleteCategory(category) {
    if (!window.confirm(`Delete ${category.name}? It can only be deleted when it has no subcategories, store references or coupon references.`)) return;
    const categoryId = String(category._id);
    setDeletingId(categoryId);
    setListError('');
    setActionMessage('');
    try {
      const response = await fetch(`${API_BASE_URL}/admin/categories/${encodeURIComponent(categoryId)}`, {
        method: 'DELETE', credentials: 'include', cache: 'no-store',
      });
      if (response.status === 401) {
        window.location.replace('/admin/login');
        return;
      }
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.message || 'Category could not be deleted.');
      setActionMessage(`${category.name} was deleted.`);
      setRefreshKey((current) => current + 1);
    } catch (error) {
      setListError(error.message || 'Category could not be deleted.');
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
  const totalCategories = pagination?.total ?? categories.length;
  const rootById = new Map(rootCategories.map((category) => [String(category._id), category]));
  const selectableParents = rootCategories.filter((category) => !category.isDeleted && category.status === 'active');
  const currentInactiveParent = rootCategories.find((category) => String(category._id) === form.parentCategoryId);
  const parentOptions = currentInactiveParent && !selectableParents.some((item) => String(item._id) === form.parentCategoryId)
    ? [...selectableParents, currentInactiveParent]
    : selectableParents;

  return (
    <main id="main-content" className="admin-page">
      <AdminTopbar adminName={adminName} />
      <section className="admin-dashboard-content admin-categories-content" aria-labelledby="admin-categories-title">
        <div className="admin-section-heading">
          <div>
            <p className="admin-eyebrow">Catalog</p>
            <h1 id="admin-categories-title">Categories</h1>
            <p className="admin-dashboard-intro">Organize offers into parent categories and subcategories.</p>
          </div>
          <button className="offer-action" type="button" onClick={openCreateForm}>Add category</button>
        </div>
        {authError && <p className="admin-form-error" role="alert">{authError}</p>}
        {parentError && <p className="admin-form-error" role="alert">{parentError}</p>}
        {actionMessage && <p className="admin-action-success" role="status">{actionMessage}</p>}

        {formOpen && (
          <section className="admin-store-form-panel" aria-labelledby="category-form-title">
            <div className="admin-store-form-heading">
              <h2 id="category-form-title">{editingId ? 'Edit category' : 'Add a category'}</h2>
              <button className="admin-text-button" type="button" onClick={closeForm} disabled={saving}>Cancel</button>
            </div>
            <form className="admin-store-form" onSubmit={saveCategory}>
              <label>
                Category name
                <input value={form.name} onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))} maxLength={120} required />
              </label>
              <label>
                URL slug
                <input value={form.slug} onChange={(event) => setForm((current) => ({ ...current, slug: event.target.value }))} maxLength={120} pattern="[a-zA-Z0-9]+(-[a-zA-Z0-9]+)*" required />
                <span className="admin-field-note">Lowercase letters, numbers and hyphens; for example, home-kitchen.</span>
              </label>
              <label>
                Parent category <span className="admin-optional-label">Optional</span>
                <select
                  value={form.parentCategoryId}
                  onChange={(event) => setForm((current) => ({ ...current, parentCategoryId: event.target.value }))}
                  disabled={Boolean(editingId && !originalParentId)}
                >
                  <option value="">No parent (root category)</option>
                  {parentOptions.map((category) => (
                    <option key={category._id} value={String(category._id)} disabled={category.isDeleted || category.status !== 'active'}>
                      {category.name}{category.isDeleted ? ' (deleted)' : category.status === 'inactive' ? ' (inactive)' : ''}
                    </option>
                  ))}
                </select>
                {editingId && !originalParentId && <span className="admin-field-note">Root categories stay at the top level.</span>}
              </label>
              <label>
                Icon name <span className="admin-optional-label">Optional</span>
                <input value={form.icon} onChange={(event) => setForm((current) => ({ ...current, icon: event.target.value }))} maxLength={80} />
              </label>
              <label>
                Image URL <span className="admin-optional-label">Optional</span>
                <input type="url" value={form.imageUrl} onChange={(event) => setForm((current) => ({ ...current, imageUrl: event.target.value }))} />
              </label>
              <label>
                Display order
                <input type="number" step="any" value={form.displayOrder} onChange={(event) => setForm((current) => ({ ...current, displayOrder: event.target.value }))} required />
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
                <span className="admin-field-note">Deactivating a root also deactivates active subcategories. Reactivating it does not reactivate them.</span>
              </label>
              {formError && <p className="admin-form-error" role="alert">{formError}</p>}
              <div className="admin-store-form-actions">
                <button className="offer-action" type="submit" disabled={saving}>{saving ? 'Saving…' : editingId ? 'Save changes' : 'Create category'}</button>
                <button className="admin-secondary-button" type="button" onClick={closeForm} disabled={saving}>Cancel</button>
              </div>
            </form>
          </section>
        )}

        <form className="admin-store-filters" onSubmit={applySearch}>
          <label className="admin-store-search">
            Search categories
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
          <label>
            Level
            <select value={parentFilter} onChange={(event) => { setParentFilter(event.target.value); setPage(1); }}>
              <option value="all">All levels</option>
              <option value="root">Root categories</option>
              {rootCategories.filter((category) => !category.isDeleted).map((category) => (
                <option key={category._id} value={String(category._id)}>Children of {category.name}</option>
              ))}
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
          <p className="empty-state" role="status">Loading categories…</p>
        ) : categories.length === 0 ? (
          <p className="empty-state" role="status">No categories match these filters.</p>
        ) : (
          <div className="admin-store-list">
            {categories.map((category) => {
              const categoryId = String(category._id);
              const parent = category.parentCategoryId ? rootById.get(String(category.parentCategoryId)) : null;
              return (
                <article className={`admin-store-card${category.isDeleted ? ' is-deleted' : ''}`} key={categoryId}>
                  <div className="admin-store-copy">
                    <div className="admin-store-title-row">
                      <h2>{category.name}</h2>
                      <span className={`admin-store-status ${category.isDeleted ? 'status-deleted' : `status-${category.status}`}`}>
                        {category.isDeleted ? 'Deleted' : category.status === 'active' ? 'Active' : 'Inactive'}
                      </span>
                      <span className="admin-category-level">{parent ? 'Subcategory' : 'Root category'}</span>
                    </div>
                    <p className="admin-store-slug">/{category.slug}{category.icon ? ` · ${category.icon}` : ''}</p>
                    {parent && <p className="admin-store-meta">Parent: {parent.name}</p>}
                    {category.description && <p className="admin-store-description">{category.description}</p>}
                    {category.imageUrl && <a className="admin-store-url" href={category.imageUrl} target="_blank" rel="noopener noreferrer">View category image</a>}
                    <p className="admin-store-meta">Display order {category.displayOrder ?? 0} · Added {formatDate(category.createdAt)}</p>
                  </div>
                  {!category.isDeleted && (
                    <div className="admin-store-actions">
                      <button className="admin-secondary-button" type="button" onClick={() => openEditForm(category)}>Edit</button>
                      <button className="admin-danger-button" type="button" onClick={() => deleteCategory(category)} disabled={deletingId === categoryId}>
                        {deletingId === categoryId ? 'Deleting…' : 'Delete'}
                      </button>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}

        {totalCategories > 0 && (
          <nav className="admin-report-pagination" aria-label="Category pages">
            <span>{totalCategories} categor{totalCategories === 1 ? 'y' : 'ies'} · Page {page} of {pageCount}</span>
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
