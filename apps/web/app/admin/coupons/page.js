'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import AdminTopbar from '../../../components/admin-topbar';
import { API_BASE_URL } from '../../../features/coupons/api-base';

const EMPTY_COUPON = {
  title: '', description: '', couponType: 'code', couponCode: '', storeId: '', categoryIds: [],
  discountType: 'percentage', discountValue: '', discountText: '', minimumOrderValue: '', maximumDiscount: '',
  customerType: 'all', paymentMethods: '', applicableProducts: '', locations: '', termsAndConditions: '',
  destinationUrl: '', bannerImageUrl: '', sourceType: '', sourceUrl: '', verificationStatus: 'unverified',
  startDate: '', expiryDate: '', usageLimit: '', isFeatured: false, displayPriority: '0',
};

const COUPON_STATUSES = ['draft', 'published', 'rejected', 'archived'];
const VERIFICATION_STATUSES = ['verified', 'unverified'];
const DISCOUNT_TYPES = ['percentage', 'flat', 'buy_get', 'up_to', 'freebie', 'other'];

function localDateTime(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

function isoDateTime(value) {
  return value ? new Date(value).toISOString() : null;
}

function csvValues(value) {
  return value.split(',').map((item) => item.trim()).filter(Boolean);
}

function formatDate(value) {
  if (!value) return 'No expiry';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Date unavailable';
  return date.toLocaleDateString('en-IN', { dateStyle: 'medium' });
}

function amountValue(value) {
  return value.trim() === '' ? null : Number(value);
}

function couponFormValues(coupon) {
  return {
    title: coupon.title || '',
    description: coupon.description || '',
    couponType: coupon.couponType || 'code',
    couponCode: coupon.couponCode || '',
    storeId: String(coupon.storeId || ''),
    categoryIds: (coupon.categoryIds || []).map(String),
    discountType: coupon.discountType || 'other',
    discountValue: coupon.discountValue == null ? '' : String(coupon.discountValue),
    discountText: coupon.discountText || '',
    minimumOrderValue: coupon.minimumOrderValue == null ? '' : String(coupon.minimumOrderValue),
    maximumDiscount: coupon.maximumDiscount == null ? '' : String(coupon.maximumDiscount),
    customerType: coupon.eligibility?.customerType || 'all',
    paymentMethods: coupon.eligibility?.paymentMethods?.join(', ') || '',
    applicableProducts: coupon.eligibility?.applicableProducts?.join(', ') || '',
    locations: coupon.eligibility?.locations?.join(', ') || '',
    termsAndConditions: coupon.termsAndConditions || '',
    destinationUrl: coupon.destinationUrl || '',
    bannerImageUrl: coupon.bannerImageUrl || '',
    sourceType: coupon.sourceType || '',
    sourceUrl: coupon.sourceUrl || '',
    verificationStatus: coupon.verificationStatus || 'unverified',
    startDate: localDateTime(coupon.startDate),
    expiryDate: localDateTime(coupon.expiryDate),
    usageLimit: coupon.usageLimit == null ? '' : String(coupon.usageLimit),
    isFeatured: Boolean(coupon.isFeatured),
    displayPriority: String(coupon.displayPriority ?? 0),
  };
}

export default function AdminCouponsPage() {
  const [adminName, setAdminName] = useState('');
  const [authError, setAuthError] = useState('');
  const [coupons, setCoupons] = useState([]);
  const [stores, setStores] = useState([]);
  const [categories, setCategories] = useState([]);
  const [referencesError, setReferencesError] = useState('');
  const [pagination, setPagination] = useState(null);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [verificationStatus, setVerificationStatus] = useState('');
  const [couponType, setCouponType] = useState('');
  const [expiry, setExpiry] = useState('');
  const [storeFilter, setStoreFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [includeDeleted, setIncludeDeleted] = useState(false);
  const [page, setPage] = useState(1);
  const [refreshKey, setRefreshKey] = useState(0);
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState('');
  const [actionError, setActionError] = useState('');
  const [actionMessage, setActionMessage] = useState('');
  const [statusDrafts, setStatusDrafts] = useState({});
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState('');
  const [form, setForm] = useState(EMPTY_COUPON);
  const [formError, setFormError] = useState('');
  const [formLoading, setFormLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState('');

  const storeNames = useMemo(() => new Map(stores.map((store) => [String(store._id), store.name])), [stores]);
  const categoryNames = useMemo(() => new Map(categories.map((category) => [String(category._id), category.name])), [categories]);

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
    async function loadReferences() {
      try {
        const [storeResponse, categoryResponse] = await Promise.all([
          fetch(`${API_BASE_URL}/admin/stores?limit=100`, { credentials: 'include', cache: 'no-store', signal: controller.signal }),
          fetch(`${API_BASE_URL}/admin/categories?limit=100`, { credentials: 'include', cache: 'no-store', signal: controller.signal }),
        ]);
        if (storeResponse.status === 401 || categoryResponse.status === 401) {
          window.location.replace('/admin/login');
          return;
        }
        if (!storeResponse.ok || !categoryResponse.ok) throw new Error('Stores and categories could not be loaded.');
        const [storeResult, categoryResult] = await Promise.all([storeResponse.json(), categoryResponse.json()]);
        setStores(storeResult.data?.stores || []);
        setCategories(categoryResult.data?.categories || []);
      } catch (error) {
        if (error.name !== 'AbortError') setReferencesError(error.message || 'Stores and categories could not be loaded.');
      }
    }
    loadReferences();
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({ page: String(page), limit: '20' });
    if (search) params.set('search', search);
    if (status) params.set('status', status);
    if (verificationStatus) params.set('verificationStatus', verificationStatus);
    if (couponType) params.set('couponType', couponType);
    if (expiry) params.set('expiry', expiry);
    if (storeFilter) params.set('storeId', storeFilter);
    if (categoryFilter) params.set('categoryId', categoryFilter);
    if (includeDeleted) params.set('includeDeleted', 'true');
    setLoading(true);
    setListError('');

    fetch(`${API_BASE_URL}/admin/coupons?${params}`, {
      credentials: 'include', cache: 'no-store', signal: controller.signal,
    })
      .then(async (response) => {
        if (response.status === 401) {
          window.location.replace('/admin/login');
          return null;
        }
        const result = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(result.message || 'Coupons could not be loaded.');
        return result.data;
      })
      .then((data) => {
        if (!data) return;
        if (data.pagination?.totalPages > 0 && page > data.pagination.totalPages) {
          setPage(data.pagination.totalPages);
          return;
        }
        setCoupons(Array.isArray(data.coupons) ? data.coupons : []);
        setPagination(data.pagination || null);
        setStatusDrafts({});
        setLoading(false);
      })
      .catch((error) => {
        if (error.name !== 'AbortError') {
          setListError(error.message || 'Coupons could not be loaded.');
          setLoading(false);
        }
      });
    return () => controller.abort();
  }, [categoryFilter, couponType, expiry, includeDeleted, page, refreshKey, search, status, storeFilter, verificationStatus]);

  function openCreateForm() {
    setEditingId('');
    setForm({ ...EMPTY_COUPON, startDate: localDateTime(new Date()) });
    setFormError('');
    setActionError('');
    setFormOpen(true);
  }

  async function openEditForm(coupon) {
    const id = String(coupon._id);
    setEditingId(id);
    setFormError('');
    setActionError('');
    setFormOpen(true);
    setFormLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/admin/coupons/${encodeURIComponent(id)}`, {
        credentials: 'include', cache: 'no-store',
      });
      if (response.status === 401) {
        window.location.replace('/admin/login');
        return;
      }
      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result.data?.coupon) throw new Error(result.message || 'Coupon details could not be loaded.');
      setForm(couponFormValues(result.data.coupon));
    } catch (error) {
      setFormError(error.message || 'Coupon details could not be loaded.');
    } finally {
      setFormLoading(false);
    }
  }

  function closeForm() {
    if (saving || formLoading) return;
    setFormOpen(false);
    setEditingId('');
  }

  function buildPayload() {
    const eligibility = {
      customerType: form.customerType.trim(),
      paymentMethods: csvValues(form.paymentMethods),
      applicableProducts: csvValues(form.applicableProducts),
      locations: csvValues(form.locations),
    };
    const hasEligibility = eligibility.customerType || eligibility.paymentMethods.length
      || eligibility.applicableProducts.length || eligibility.locations.length;
    const payload = {
      title: form.title.trim(),
      description: form.description.trim(),
      couponCode: form.couponType === 'code' ? form.couponCode.trim() : null,
      storeId: form.storeId,
      categoryIds: form.categoryIds,
      discountType: form.discountType,
      discountValue: amountValue(form.discountValue),
      discountText: form.discountText.trim(),
      minimumOrderValue: amountValue(form.minimumOrderValue),
      maximumDiscount: amountValue(form.maximumDiscount),
      eligibility: hasEligibility ? eligibility : null,
      termsAndConditions: form.termsAndConditions.trim() || null,
      destinationUrl: form.destinationUrl.trim(),
      bannerImageUrl: form.bannerImageUrl.trim() || null,
      startDate: isoDateTime(form.startDate),
      expiryDate: isoDateTime(form.expiryDate),
      usageLimit: form.usageLimit.trim() === '' ? null : Number(form.usageLimit),
      isFeatured: form.isFeatured,
      displayPriority: Number(form.displayPriority),
    };
    if (!editingId) {
      payload.couponType = form.couponType;
      payload.currency = 'INR';
      payload.verificationStatus = form.verificationStatus;
      if (form.sourceType.trim()) payload.sourceType = form.sourceType.trim();
      if (form.sourceUrl.trim()) payload.sourceUrl = form.sourceUrl.trim();
      if (!form.termsAndConditions.trim()) delete payload.termsAndConditions;
      if (!hasEligibility) delete payload.eligibility;
    }
    return payload;
  }

  async function saveCoupon(event) {
    event.preventDefault();
    setSaving(true);
    setFormError('');
    setActionMessage('');
    try {
      const response = await fetch(
        editingId ? `${API_BASE_URL}/admin/coupons/${encodeURIComponent(editingId)}` : `${API_BASE_URL}/admin/coupons`,
        {
          method: editingId ? 'PATCH' : 'POST',
          credentials: 'include',
          cache: 'no-store',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(buildPayload()),
        },
      );
      if (response.status === 401) {
        window.location.replace('/admin/login');
        return;
      }
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.message || 'Coupon could not be saved.');
      setFormOpen(false);
      setActionMessage(editingId ? 'Coupon updated.' : 'Coupon created as a draft.');
      setRefreshKey((current) => current + 1);
      setPage(1);
    } catch (error) {
      setFormError(error.message || 'Coupon could not be saved.');
    } finally {
      setSaving(false);
    }
  }

  async function mutateCoupon(coupon, suffix, method, body, successMessage) {
    const id = String(coupon._id);
    setBusyId(id);
    setActionError('');
    setActionMessage('');
    try {
      const response = await fetch(`${API_BASE_URL}/admin/coupons/${encodeURIComponent(id)}${suffix}`, {
        method, credentials: 'include', cache: 'no-store',
        ...(body && { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
      });
      if (response.status === 401) {
        window.location.replace('/admin/login');
        return;
      }
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.message || 'Coupon action failed.');
      setActionMessage(successMessage);
      setRefreshKey((current) => current + 1);
    } catch (error) {
      setActionError(error.message || 'Coupon action failed.');
    } finally {
      setBusyId('');
    }
  }

  async function deleteCoupon(coupon) {
    if (!window.confirm(`Delete “${coupon.title}”? The offer will be removed from customer listings, and its history will be retained.`)) return;
    await mutateCoupon(coupon, '', 'DELETE', null, 'Coupon deleted.');
  }

  function applySearch(event) {
    event.preventDefault();
    setSearch(searchInput.trim());
    setPage(1);
    setActionMessage('');
  }

  const pageCount = Math.max(pagination?.totalPages || 0, 1);
  const totalCoupons = pagination?.total ?? coupons.length;
  const numericDiscountRequired = ['percentage', 'flat', 'up_to'].includes(form.discountType);

  return (
    <main id="main-content" className="admin-page">
      <AdminTopbar adminName={adminName} />
      <section className="admin-dashboard-content admin-coupons-content" aria-labelledby="admin-coupons-title">
        <div className="admin-section-heading">
          <div>
            <p className="admin-eyebrow">Catalog</p>
            <h1 id="admin-coupons-title">Coupons and deals</h1>
            <p className="admin-dashboard-intro">Create, review, publish and maintain merchant offers.</p>
          </div>
          <button className="offer-action" type="button" onClick={openCreateForm}>Add offer</button>
        </div>
        {authError && <p className="admin-form-error" role="alert">{authError}</p>}
        {referencesError && <p className="admin-form-error" role="alert">{referencesError}</p>}
        {actionError && <p className="admin-form-error" role="alert">{actionError}</p>}
        {actionMessage && <p className="admin-action-success" role="status">{actionMessage}</p>}

        {formOpen && (
          <section className="admin-store-form-panel admin-coupon-form-panel" aria-labelledby="coupon-form-title">
            <div className="admin-store-form-heading">
              <h2 id="coupon-form-title">{editingId ? 'Edit offer' : 'Add an offer'}</h2>
              <button className="admin-text-button" type="button" onClick={closeForm} disabled={saving || formLoading}>Cancel</button>
            </div>
            {formLoading ? (
              <p className="empty-state" role="status">Loading coupon details…</p>
            ) : (
              <>
              {(!stores.length || !categories.length) && (
                <p className="admin-coupon-prerequisite">
                  Add at least one <Link href="/admin/stores">store</Link> and one <Link href="/admin/categories">category</Link> before creating an offer.
                </p>
              )}
              <form className="admin-store-form admin-coupon-form" onSubmit={saveCoupon}>
                <label>
                  Offer title
                  <input value={form.title} onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))} maxLength={180} required />
                </label>
                <label className="admin-coupon-wide-field">
                  Offer description
                  <textarea value={form.description} onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))} maxLength={2000} rows={3} required />
                </label>
                <label>
                  Merchant
                  <select value={form.storeId} onChange={(event) => setForm((current) => ({ ...current, storeId: event.target.value }))} required>
                    <option value="">Choose a store</option>
                    {stores.map((store) => <option key={store._id} value={String(store._id)}>{store.name}{store.status === 'inactive' ? ' (inactive)' : ''}</option>)}
                  </select>
                </label>
                <label>
                  Offer type
                  <select value={form.couponType} onChange={(event) => setForm((current) => ({ ...current, couponType: event.target.value, couponCode: event.target.value === 'deal' ? '' : current.couponCode }))} disabled={Boolean(editingId)}>
                    <option value="code">Coupon code</option>
                    <option value="deal">Deal without a code</option>
                  </select>
                  {editingId && <span className="admin-field-note">The offer type cannot be changed after creation.</span>}
                </label>
                {form.couponType === 'code' && (
                  <label>
                    Coupon code
                    <input value={form.couponCode} onChange={(event) => setForm((current) => ({ ...current, couponCode: event.target.value }))} maxLength={120} required />
                  </label>
                )}
                <label className="admin-coupon-category-field">
                  Categories <span className="admin-optional-label">Choose at least one</span>
                  <select multiple size={5} value={form.categoryIds} onChange={(event) => setForm((current) => ({ ...current, categoryIds: Array.from(event.target.selectedOptions, (option) => option.value) }))} required>
                    {categories.map((category) => <option key={category._id} value={String(category._id)}>{category.name}{category.status === 'inactive' ? ' (inactive)' : ''}</option>)}
                  </select>
                  <span className="admin-field-note">Hold Ctrl or Command to select more than one category.</span>
                </label>
                <label>
                  Discount type
                  <select value={form.discountType} onChange={(event) => setForm((current) => ({ ...current, discountType: event.target.value }))}>
                    {DISCOUNT_TYPES.map((type) => <option key={type} value={type}>{type.replace('_', ' ')}</option>)}
                  </select>
                </label>
                <label>
                  Discount amount {numericDiscountRequired && <span className="admin-optional-label">Required</span>}
                  <input type="number" min="0" max={form.discountType === 'percentage' ? '100' : undefined} step="any" value={form.discountValue} onChange={(event) => setForm((current) => ({ ...current, discountValue: event.target.value }))} required={numericDiscountRequired} disabled={!numericDiscountRequired} />
                </label>
                <label>
                  Discount label
                  <input value={form.discountText} onChange={(event) => setForm((current) => ({ ...current, discountText: event.target.value }))} placeholder="20% OFF" maxLength={80} required />
                </label>
                <label>
                  Minimum order value (₹) <span className="admin-optional-label">Optional</span>
                  <input type="number" min="0" step="any" value={form.minimumOrderValue} onChange={(event) => setForm((current) => ({ ...current, minimumOrderValue: event.target.value }))} />
                </label>
                <label>
                  Maximum discount (₹) <span className="admin-optional-label">Optional</span>
                  <input type="number" min="0" step="any" value={form.maximumDiscount} onChange={(event) => setForm((current) => ({ ...current, maximumDiscount: event.target.value }))} />
                </label>
                <label>
                  Starts
                  <input type="datetime-local" value={form.startDate} max={form.expiryDate || undefined} onChange={(event) => setForm((current) => ({ ...current, startDate: event.target.value }))} required />
                </label>
                <label>
                  Expires <span className="admin-optional-label">Optional</span>
                  <input type="datetime-local" value={form.expiryDate} min={form.startDate || undefined} onChange={(event) => setForm((current) => ({ ...current, expiryDate: event.target.value }))} />
                </label>
                <label>
                  Destination URL
                  <input type="url" value={form.destinationUrl} onChange={(event) => setForm((current) => ({ ...current, destinationUrl: event.target.value }))} required />
                </label>
                <label>
                  Banner image URL <span className="admin-optional-label">Optional</span>
                  <input type="url" value={form.bannerImageUrl} onChange={(event) => setForm((current) => ({ ...current, bannerImageUrl: event.target.value }))} />
                </label>
                <label>
                  Customer type
                  <select value={form.customerType} onChange={(event) => setForm((current) => ({ ...current, customerType: event.target.value }))}>
                    <option value="all">All customers</option>
                    <option value="new">New customers</option>
                    <option value="existing">Existing customers</option>
                  </select>
                </label>
                <label>
                  Payment methods <span className="admin-optional-label">Optional, comma-separated</span>
                  <input value={form.paymentMethods} onChange={(event) => setForm((current) => ({ ...current, paymentMethods: event.target.value }))} placeholder="UPI, credit card" />
                </label>
                <label>
                  Eligible products <span className="admin-optional-label">Optional, comma-separated</span>
                  <input value={form.applicableProducts} onChange={(event) => setForm((current) => ({ ...current, applicableProducts: event.target.value }))} />
                </label>
                <label>
                  Eligible locations <span className="admin-optional-label">Optional, comma-separated</span>
                  <input value={form.locations} onChange={(event) => setForm((current) => ({ ...current, locations: event.target.value }))} />
                </label>
                <label className="admin-coupon-wide-field">
                  Terms and conditions <span className="admin-optional-label">Optional</span>
                  <textarea value={form.termsAndConditions} onChange={(event) => setForm((current) => ({ ...current, termsAndConditions: event.target.value }))} maxLength={3000} rows={3} />
                </label>
                {!editingId && (
                  <>
                    <label>
                      Verification
                      <select value={form.verificationStatus} onChange={(event) => setForm((current) => ({ ...current, verificationStatus: event.target.value }))}>
                        <option value="unverified">Unverified</option>
                        <option value="verified">Verified</option>
                      </select>
                    </label>
                    <label>
                      Source type <span className="admin-optional-label">Optional</span>
                      <input value={form.sourceType} onChange={(event) => setForm((current) => ({ ...current, sourceType: event.target.value }))} maxLength={100} />
                    </label>
                    <label>
                      Source URL <span className="admin-optional-label">Optional</span>
                      <input type="url" value={form.sourceUrl} onChange={(event) => setForm((current) => ({ ...current, sourceUrl: event.target.value }))} />
                    </label>
                  </>
                )}
                <label>
                  Usage limit <span className="admin-optional-label">Optional</span>
                  <input type="number" min="0" step="1" value={form.usageLimit} onChange={(event) => setForm((current) => ({ ...current, usageLimit: event.target.value }))} />
                </label>
                <label>
                  Display priority
                  <input type="number" step="any" value={form.displayPriority} onChange={(event) => setForm((current) => ({ ...current, displayPriority: event.target.value }))} required />
                </label>
                <label className="admin-coupon-featured-field">
                  <input type="checkbox" checked={form.isFeatured} onChange={(event) => setForm((current) => ({ ...current, isFeatured: event.target.checked }))} />
                  Feature this offer
                </label>
                {formError && <p className="admin-form-error" role="alert">{formError}</p>}
                <div className="admin-store-form-actions">
                  <button className="offer-action" type="submit" disabled={saving || stores.length === 0 || categories.length === 0}>
                    {saving ? 'Saving…' : editingId ? 'Save changes' : 'Create draft'}
                  </button>
                  <button className="admin-secondary-button" type="button" onClick={closeForm} disabled={saving}>Cancel</button>
                </div>
              </form>
              </>
            )}
          </section>
        )}

        <form className="admin-store-filters admin-coupon-filters" onSubmit={applySearch}>
          <label className="admin-store-search">
            Search offers
            <input type="search" value={searchInput} onChange={(event) => setSearchInput(event.target.value)} placeholder="Title or description" maxLength={120} />
          </label>
          <label>
            Status
            <select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }}>
              <option value="">All statuses</option>
              {COUPON_STATUSES.map((value) => <option key={value} value={value}>{value}</option>)}
            </select>
          </label>
          <label>
            Verification
            <select value={verificationStatus} onChange={(event) => { setVerificationStatus(event.target.value); setPage(1); }}>
              <option value="">All</option>
              {VERIFICATION_STATUSES.map((value) => <option key={value} value={value}>{value}</option>)}
            </select>
          </label>
          <label>
            Type
            <select value={couponType} onChange={(event) => { setCouponType(event.target.value); setPage(1); }}>
              <option value="">All types</option>
              <option value="code">Coupon code</option>
              <option value="deal">Deal</option>
            </select>
          </label>
          <label>
            Expiry
            <select value={expiry} onChange={(event) => { setExpiry(event.target.value); setPage(1); }}>
              <option value="">Any expiry</option>
              <option value="active">Current or future expiry</option>
              <option value="expired">Expired</option>
              <option value="no_expiry">No expiry date</option>
            </select>
          </label>
          <label>
            Store
            <select value={storeFilter} onChange={(event) => { setStoreFilter(event.target.value); setPage(1); }}>
              <option value="">All stores</option>
              {stores.map((store) => <option key={store._id} value={String(store._id)}>{store.name}</option>)}
            </select>
          </label>
          <label>
            Category
            <select value={categoryFilter} onChange={(event) => { setCategoryFilter(event.target.value); setPage(1); }}>
              <option value="">All categories</option>
              {categories.map((category) => <option key={category._id} value={String(category._id)}>{category.name}</option>)}
            </select>
          </label>
          <label className="admin-deleted-filter">
            <input type="checkbox" checked={includeDeleted} onChange={(event) => { setIncludeDeleted(event.target.checked); setPage(1); }} />
            Include deleted
          </label>
          <button className="admin-secondary-button" type="submit">Search</button>
        </form>

        {listError && <p className="admin-form-error" role="alert">{listError}</p>}
        {referencesError && <p className="admin-field-note">Store and category filters are unavailable.</p>}
        {loading ? (
          <p className="empty-state" role="status">Loading coupons…</p>
        ) : coupons.length === 0 ? (
          <p className="empty-state" role="status">No coupons match these filters.</p>
        ) : (
          <div className="admin-store-list">
            {coupons.map((coupon) => {
              const id = String(coupon._id);
              const selectedStatus = statusDrafts[id] || coupon.status;
              const storeName = storeNames.get(String(coupon.storeId)) || 'Store unavailable';
              const categoryLabels = (coupon.categoryIds || []).map((categoryId) => categoryNames.get(String(categoryId))).filter(Boolean);
              return (
                <article className={`admin-store-card admin-coupon-card${coupon.isDeleted ? ' is-deleted' : ''}`} key={id}>
                  <div className="admin-store-copy">
                    <div className="admin-store-title-row">
                      <h2>{coupon.title}</h2>
                      <span className={`admin-store-status status-${coupon.isDeleted ? 'deleted' : coupon.status}`}>{coupon.isDeleted ? 'Deleted' : coupon.status}</span>
                      <span className={`admin-store-status ${coupon.verificationStatus === 'verified' ? 'status-verified' : 'status-unverified'}`}>{coupon.verificationStatus}</span>
                    </div>
                    <p className="admin-store-slug">{storeName} · {coupon.couponType === 'code' ? 'Coupon code' : 'Deal'} · {coupon.discountText}</p>
                    <p className="admin-store-meta">Categories: {categoryLabels.length ? categoryLabels.join(', ') : 'Unavailable'}</p>
                    <p className="admin-store-meta">Expires {formatDate(coupon.expiryDate)} · Added {formatDate(coupon.createdAt)}</p>
                  </div>
                  {!coupon.isDeleted && (
                    <div className="admin-coupon-actions">
                      <button className="admin-secondary-button" type="button" onClick={() => openEditForm(coupon)}>Edit</button>
                      <label className="admin-coupon-status-edit">
                        Status
                        <select value={selectedStatus} onChange={(event) => setStatusDrafts((current) => ({ ...current, [id]: event.target.value }))} disabled={busyId === id}>
                          {COUPON_STATUSES.map((value) => <option key={value} value={value}>{value}</option>)}
                        </select>
                      </label>
                      <button className="admin-secondary-button" type="button" onClick={() => mutateCoupon(coupon, '/status', 'PATCH', { status: selectedStatus }, `Status set to ${selectedStatus}.`)} disabled={busyId === id || selectedStatus === coupon.status}>
                        {busyId === id ? 'Saving…' : 'Save status'}
                      </button>
                      <button className="admin-secondary-button" type="button" onClick={() => mutateCoupon(coupon, '/verification', 'PATCH', { verificationStatus: coupon.verificationStatus === 'verified' ? 'unverified' : 'verified' }, coupon.verificationStatus === 'verified' ? 'Offer marked unverified.' : 'Offer marked verified.')} disabled={busyId === id}>
                        {coupon.verificationStatus === 'verified' ? 'Mark unverified' : 'Mark verified'}
                      </button>
                      <button className="admin-danger-button" type="button" onClick={() => deleteCoupon(coupon)} disabled={busyId === id}>Delete</button>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}

        {totalCoupons > 0 && (
          <nav className="admin-report-pagination" aria-label="Coupon pages">
            <span>{totalCoupons} offer{totalCoupons === 1 ? '' : 's'} · Page {page} of {pageCount}</span>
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
