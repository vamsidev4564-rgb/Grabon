import { API_BASE_URL } from '../coupons/api-base';

const CATALOGUE_PATHS = {
  categories: '/categories',
  stores: '/stores',
};

export async function findPublicCatalogueItem(collection, slug) {
  const path = CATALOGUE_PATHS[collection];
  if (!path || !slug) return null;

  const params = new URLSearchParams({ search: slug, limit: '100' });
  if (collection === 'categories') params.set('includeSubcategories', 'true');
  if (collection === 'stores') params.set('sort', 'name_asc');

  try {
    const response = await fetch(`${API_BASE_URL}${path}?${params.toString()}`, {
      cache: 'no-store',
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) return null;

    const result = await response.json();
    const items = collection === 'categories' ? result.data?.categories : result.data?.stores;
    return Array.isArray(items) ? items.find((item) => item.slug === slug) || null : null;
  } catch {
    return null;
  }
}

export function cleanDescription(value, fallback) {
  const description = typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : '';
  return (description || fallback).slice(0, 160);
}
