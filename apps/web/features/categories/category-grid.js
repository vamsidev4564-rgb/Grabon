'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import CategoryIcon from './category-icon';
import { CategoryGridSkeleton } from '../catalogue/catalogue-skeletons';
import { API_BASE_URL } from '../coupons/api-base';

const PAGE_SIZE = 100;

async function fetchCategories(compact, page, signal) {
  const params = new URLSearchParams({
    includeSubcategories: compact ? 'false' : 'true',
    page: String(page),
    limit: String(PAGE_SIZE),
  });
  const response = await fetch(`${API_BASE_URL}/categories?${params.toString()}`, {
    cache: 'no-store', signal,
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.message || 'Category catalogue unavailable.');
  if (!Array.isArray(result.data?.categories)) throw new Error('Category catalogue response was incomplete.');
  return result.data;
}

export default function CategoryGrid({ compact = false }) {
  const [categories, setCategories] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [state, setState] = useState('loading');
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');
  const [moreError, setMoreError] = useState('');
  const [retryKey, setRetryKey] = useState(0);
  const moreController = useRef(null);

  useEffect(() => {
    const controller = new AbortController();
    moreController.current?.abort();
    setCategories([]);
    setPagination(null);
    setState('loading');
    setError('');
    setMoreError('');
    setLoadingMore(false);

    fetchCategories(compact, 1, controller.signal)
      .then((result) => {
        if (controller.signal.aborted) return;
        setCategories(result.categories);
        setPagination(result.pagination || null);
        setState('ready');
      })
      .catch((requestError) => {
        if (requestError.name !== 'AbortError') {
          setError('Categories are temporarily unavailable.');
          setState('unavailable');
        }
      });

    return () => {
      controller.abort();
      moreController.current?.abort();
    };
  }, [compact, retryKey]);

  async function loadMore() {
    if (compact || !pagination || loadingMore) return;
    const controller = new AbortController();
    moreController.current = controller;
    setLoadingMore(true);
    setMoreError('');

    try {
      const result = await fetchCategories(compact, pagination.page + 1, controller.signal);
      if (!controller.signal.aborted) {
        setCategories((current) => [...current, ...result.categories]);
        setPagination(result.pagination || null);
      }
    } catch (requestError) {
      if (requestError.name !== 'AbortError' && !controller.signal.aborted) {
        setMoreError('More categories could not be loaded. Try again.');
      }
    } finally {
      if (!controller.signal.aborted) setLoadingMore(false);
    }
  }

  if (state === 'loading') {
    return <CategoryGridSkeleton compact={compact} />;
  }

  if (state === 'unavailable') {
    return (
      <div className="category-grid-state" role="alert">
        <p>{error}</p>
        <button className="offer-action" type="button" onClick={() => setRetryKey((current) => current + 1)}>Try again</button>
      </div>
    );
  }

  const rootNames = new Map(categories.filter((category) => !category.parentCategoryId).map((category) => [category.id, category.name]));
  const displayedCategories = compact
    ? categories.filter((category) => !category.parentCategoryId).slice(0, 8)
    : categories;

  if (displayedCategories.length === 0) {
    return <p className="category-grid-state" role="status">No active categories are available right now.</p>;
  }

  return (
    <>
      <div className={`category-grid${compact ? ' category-grid-home' : ' category-grid-page'}`}>
        {displayedCategories.map((category) => {
          const parentName = category.parentCategoryId ? rootNames.get(category.parentCategoryId) : null;
          const label = parentName ? `${parentName} · ${category.name}` : category.name;
          return (
            <Link className="category-card" key={category.id} href={`/categories/${category.slug}`} prefetch={false}>
              <span className="category-icon"><CategoryIcon slug={category.slug} /></span>
              <span>{label}</span>
            </Link>
          );
        })}
      </div>
      {moreError && <p className="category-grid-more-error" role="alert">{moreError}</p>}
      {!compact && pagination?.page < pagination?.totalPages && (
        <button className="category-grid-more" type="button" onClick={loadMore} disabled={loadingMore}>
          {loadingMore ? 'Loading categories…' : 'Load more categories'}
        </button>
      )}
    </>
  );
}
