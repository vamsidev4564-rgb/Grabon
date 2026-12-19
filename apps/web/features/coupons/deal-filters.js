'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { API_BASE_URL } from './api-base';

async function fetchOptions(path, key, signal) {
  const response = await fetch(`${API_BASE_URL}${path}`, { cache: 'no-store', signal });
  const result = await response.json().catch(() => ({}));
  if (!response.ok || !Array.isArray(result.data?.[key])) throw new Error('Filter options unavailable');
  return result.data[key];
}

const DISCOUNT_TYPES = [
  ['percentage', 'Percentage'], ['flat', 'Flat amount'], ['buy_get', 'Buy one, get one'],
  ['up_to', 'Up to'], ['freebie', 'Freebie'], ['other', 'Other offers'],
];

function FilterGroup({ title, name, options, selected, onChange }) {
  return (
    <details className="deal-filter-group" open>
      <summary>{title}</summary>
      <div className="deal-filter-options">
        {options.map((option) => (
          <label key={option.value}>
            <input
              type="checkbox"
              name={name}
              value={option.value}
              checked={selected.includes(option.value)}
              onChange={() => onChange(name, option.value)}
            />
            <span>{option.label}</span>
          </label>
        ))}
        {options.length === 0 && <span className="deal-filter-empty">No options available</span>}
      </div>
    </details>
  );
}

export default function DealFilters({ initialFilters }) {
  const [filters, setFilters] = useState(initialFilters);
  const [stores, setStores] = useState([]);
  const [categories, setCategories] = useState([]);
  const [optionsState, setOptionsState] = useState('loading');
  const [retryKey, setRetryKey] = useState(0);
  const [storeSearch, setStoreSearch] = useState('');
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    setOptionsState('loading');
    Promise.allSettled([
      fetchOptions('/stores?sort=name_asc&limit=100', 'stores', controller.signal),
      fetchOptions('/categories?includeSubcategories=true&limit=100', 'categories', controller.signal),
    ]).then(([storeResult, categoryResult]) => {
      if (controller.signal.aborted) return;
      if (storeResult.status === 'fulfilled') setStores(storeResult.value);
      if (categoryResult.status === 'fulfilled') setCategories(categoryResult.value);
      setOptionsState(storeResult.status === 'fulfilled' && categoryResult.status === 'fulfilled' ? 'ready' : 'partial');
    });
    return () => controller.abort();
  }, [retryKey]);

  const rootNames = new Map(categories.filter((category) => !category.parentCategoryId).map((category) => [category.id, category.name]));
  const categoryOptions = categories.map((category) => {
    const parentName = category.parentCategoryId ? rootNames.get(category.parentCategoryId) : null;
    return { value: category.id, label: parentName ? `${parentName} · ${category.name}` : category.name };
  });
  for (const id of filters.categoryIds) {
    if (!categoryOptions.some((option) => option.value === id)) categoryOptions.push({ value: id, label: 'Selected category' });
  }

  const visibleStores = stores.filter((store) => store.name.toLowerCase().includes(storeSearch.trim().toLowerCase()));
  const storeOptions = visibleStores.map((store) => ({ value: store.id, label: store.name }));
  for (const id of filters.storeIds) {
    if (!storeOptions.some((option) => option.value === id)) storeOptions.push({ value: id, label: 'Selected store' });
  }

  const hasFilters = filters.storeIds.length > 0 || filters.categoryIds.length > 0
    || Boolean(filters.couponType || filters.discountType || filters.verificationStatus)
    || filters.sort !== 'latest';
  const activeFilterCount = filters.storeIds.length + filters.categoryIds.length
    + Number(Boolean(filters.couponType)) + Number(Boolean(filters.discountType))
    + Number(Boolean(filters.verificationStatus)) + Number(filters.sort !== 'latest');

  function toggleFilter(name, value) {
    setFilters((current) => {
      const values = current[name];
      return { ...current, [name]: values.includes(value) ? values.filter((item) => item !== value) : [...values, value] };
    });
  }

  function updateFilter(event) {
    const { name, value } = event.target;
    setFilters((current) => ({ ...current, [name]: value }));
  }

  return (
    <form className="deal-filters" action="/deals" method="get" aria-label="Filter deals">
      <div className="deal-filters-heading">
        <h2>Filters</h2>
        {hasFilters && <Link className="text-link" href="/deals">Clear all</Link>}
        <button className="deal-filter-toggle" type="button" aria-expanded={mobileOpen} aria-controls="deal-filter-content" onClick={() => setMobileOpen((open) => !open)}>
          {mobileOpen ? 'Hide' : 'Show'} filters{activeFilterCount ? ` (${activeFilterCount})` : ''}
        </button>
      </div>

      <div id="deal-filter-content" className={`deal-filter-content${mobileOpen ? ' is-open' : ''}`}>
      <FilterGroup title="Categories" name="categoryIds" options={categoryOptions} selected={filters.categoryIds} onChange={toggleFilter} />

      <details className="deal-filter-group" open>
        <summary>Stores</summary>
        <label className="deal-store-search">
          <span className="sr-only">Find a store</span>
          <input type="search" value={storeSearch} onChange={(event) => setStoreSearch(event.target.value)} placeholder="Find a store…" />
        </label>
        <div className="deal-filter-options deal-store-options">
          {storeOptions.map((option) => (
            <label key={option.value}>
              <input
                type="checkbox"
                name="storeIds"
                value={option.value}
                checked={filters.storeIds.includes(option.value)}
                onChange={() => toggleFilter('storeIds', option.value)}
              />
              <span>{option.label}</span>
            </label>
          ))}
          {storeOptions.length === 0 && <span className="deal-filter-empty">No stores match this search</span>}
        </div>
      </details>

      <FilterGroup title="Discount type" name="discountType" options={DISCOUNT_TYPES.map(([value, label]) => ({ value, label }))} selected={filters.discountType ? [filters.discountType] : []} onChange={(_, value) => setFilters((current) => ({ ...current, discountType: current.discountType === value ? '' : value }))} />
      <FilterGroup title="Verification status" name="verificationStatus" options={[{ value: 'verified', label: 'Verified' }, { value: 'unverified', label: 'Unverified' }]} selected={filters.verificationStatus ? [filters.verificationStatus] : []} onChange={(_, value) => setFilters((current) => ({ ...current, verificationStatus: current.verificationStatus === value ? '' : value }))} />
      <FilterGroup title="Coupon type" name="couponType" options={[{ value: 'code', label: 'Coupon code' }, { value: 'deal', label: 'Deal' }]} selected={filters.couponType ? [filters.couponType] : []} onChange={(_, value) => setFilters((current) => ({ ...current, couponType: current.couponType === value ? '' : value }))} />

      <label className="deal-sort-control">
        Sort by
        <select name="sort" value={filters.sort} onChange={updateFilter}>
          <option value="latest">Newest</option>
          <option value="featured">Featured</option>
          <option value="discount_high_to_low">Highest discount</option>
        </select>
      </label>

      <div className="deal-filter-actions">
        <button className="offer-action" type="submit">Apply filters</button>
        {optionsState === 'loading' && <span className="deal-filter-note" role="status">Loading store and category options…</span>}
        {optionsState === 'partial' && (
          <span className="deal-filter-note" role="status">
            Some store or category options are unavailable. <button type="button" onClick={() => setRetryKey((current) => current + 1)}>Retry</button>
          </span>
        )}
      </div>
      </div>
    </form>
  );
}
