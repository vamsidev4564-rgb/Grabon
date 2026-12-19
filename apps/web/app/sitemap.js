import { API_BASE_URL } from '../features/coupons/api-base';
import { getPublicSiteOrigin } from '../features/seo/site-origin';

export const revalidate = 3600;

const PAGE_SIZE = 100;
const MAX_URLS_PER_CATALOGUE = 24998;
const PAGE_BATCH_SIZE = 8;

async function fetchCataloguePage(collection, page) {
  const endpoint = collection === 'categories' ? 'categories' : 'stores';
  const params = new URLSearchParams({ page: String(page), limit: String(PAGE_SIZE) });
  if (collection === 'categories') params.set('includeSubcategories', 'true');
  else params.set('sort', 'name_asc');

  try {
    const response = await fetch(`${API_BASE_URL}/${endpoint}?${params.toString()}`, {
      next: { revalidate },
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) return null;

    const result = await response.json();
    const items = collection === 'categories' ? result.data?.categories : result.data?.stores;
    const pagination = result.data?.pagination;
    return Array.isArray(items) && pagination ? { items, pagination } : null;
  } catch {
    return null;
  }
}

async function fetchCatalogue(collection) {
  const firstPage = await fetchCataloguePage(collection, 1);
  if (!firstPage) return [];

  const totalPages = Number.isSafeInteger(firstPage.pagination.totalPages)
    ? firstPage.pagination.totalPages
    : 1;
  const maxPages = Math.ceil(MAX_URLS_PER_CATALOGUE / PAGE_SIZE);
  const pageCount = Math.min(Math.max(totalPages, 1), maxPages);
  const items = firstPage.items.slice(0, MAX_URLS_PER_CATALOGUE);

  for (let startPage = 2; startPage <= pageCount; startPage += PAGE_BATCH_SIZE) {
    const endPage = Math.min(startPage + PAGE_BATCH_SIZE, pageCount + 1);
    const pages = await Promise.all(
      Array.from({ length: endPage - startPage }, (_, index) => fetchCataloguePage(collection, startPage + index)),
    );
    for (const page of pages) {
      if (page) items.push(...page.items);
      if (items.length >= MAX_URLS_PER_CATALOGUE) break;
    }
    if (items.length >= MAX_URLS_PER_CATALOGUE) break;
  }

  return items.slice(0, MAX_URLS_PER_CATALOGUE);
}

export default async function sitemap() {
  const origin = getPublicSiteOrigin();
  if (!origin) return [];

  const [categories, stores] = await Promise.all([
    fetchCatalogue('categories'),
    fetchCatalogue('stores'),
  ]);

  return [
    { url: `${origin}/`, changeFrequency: 'daily', priority: 1 },
    { url: `${origin}/deals`, changeFrequency: 'daily', priority: 0.9 },
    { url: `${origin}/categories`, changeFrequency: 'weekly', priority: 0.8 },
    { url: `${origin}/stores`, changeFrequency: 'weekly', priority: 0.8 },
    ...categories.map((category) => ({
      url: `${origin}/categories/${encodeURIComponent(category.slug)}`,
      changeFrequency: 'weekly',
      priority: 0.7,
    })),
    ...stores.map((store) => ({
      url: `${origin}/stores/${encodeURIComponent(store.slug)}`,
      changeFrequency: 'weekly',
      priority: 0.7,
    })),
  ];
}
