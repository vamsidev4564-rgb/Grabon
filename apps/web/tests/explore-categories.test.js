import { render, screen, within } from '@testing-library/react';
import ExploreCategories from '../features/categories/explore-categories';
import { categories } from '../features/categories/categories';
import CategoryPage from '../app/categories/[slug]/page';
import { mockPublicApi } from './mock-public-api';

const apiCategories = categories.map((category) => ({
  ...category,
  id: `category-${category.slug}`,
  description: `${category.name} offers`,
  parentCategoryId: null,
}));

test('shows category links returned by the live catalogue', async () => {
  mockPublicApi({ categories: apiCategories });
  render(<ExploreCategories />);

  const section = screen.getByRole('region', { name: 'Explore Categories' });
  expect(within(section).getByRole('link', { name: 'All Categories' })).toHaveAttribute('href', '/categories');
  for (const { slug, name } of categories) {
    expect(await within(section).findByRole('link', { name })).toHaveAttribute('href', `/categories/${slug}`);
  }
});

test('renders a live category and its empty-offer state', async () => {
  mockPublicApi({ categories: [apiCategories[0]] });
  const page = await CategoryPage({ params: Promise.resolve({ slug: 'electronics' }) });
  render(page);

  expect(screen.getByRole('heading', { level: 1, name: 'Electronics' })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'All Categories' })).toHaveAttribute('href', '/categories');
  expect(await screen.findByText('No live offers are available in Electronics right now.')).toBeInTheDocument();
});

test('shows an unavailable state for a category missing from the live catalogue', async () => {
  mockPublicApi();
  const page = await CategoryPage({ params: Promise.resolve({ slug: 'unknown' }) });
  render(page);

  expect(screen.getByRole('heading', { level: 1, name: 'Unknown' })).toBeInTheDocument();
  expect(await screen.findByRole('heading', { name: 'This category is not available right now' })).toBeInTheDocument();
});
