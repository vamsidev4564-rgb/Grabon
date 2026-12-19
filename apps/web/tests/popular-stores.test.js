import { render, screen, within } from '@testing-library/react';
import PopularStores from '../features/stores/popular-stores';
import StorePage from '../app/stores/[slug]/page';
import { mockPublicApi } from './mock-public-api';

const activeStores = [
  { id: 'store-ajio', name: 'AJIO', slug: 'ajio', description: 'Fashion offers', logoUrl: null, categoryIds: [] },
  { id: 'store-nykaa', name: 'Nykaa', slug: 'nykaa', description: 'Beauty offers', logoUrl: null, categoryIds: [] },
];
const liveOffer = {
  id: 'offer-ajio',
  title: 'Current AJIO offer',
  description: 'Offer details from the live catalogue.',
  couponType: 'deal',
  discountText: 'Selected items on sale',
  verificationStatus: 'unverified',
  verificationWarning: 'Unverified — not yet tested',
  expiryDate: null,
  store: { id: 'store-ajio', name: 'AJIO', slug: 'ajio' },
};

test('links active merchants to their store pages', async () => {
  mockPublicApi({ stores: activeStores });
  render(<PopularStores />);
  const section = screen.getByRole('region', { name: 'Shop by Store' });
  for (const store of activeStores) {
    const link = await within(section).findByRole('link', { name: new RegExp(`^${store.name} `) });
    expect(link).toHaveAttribute('href', `/stores/${store.slug}`);
    expect(link).toHaveTextContent('View current offers');
  }
});

test('renders current offers from the selected live store', async () => {
  mockPublicApi({ stores: [activeStores[0]], coupons: [liveOffer] });
  const page = await StorePage({ params: Promise.resolve({ slug: 'ajio' }) });
  render(page);

  expect(screen.getByRole('heading', { level: 1, name: 'AJIO' })).toBeInTheDocument();
  const title = await screen.findByRole('heading', { name: 'Current AJIO offer' });
  const card = title.closest('article');
  expect(within(card).getByRole('link', { name: 'View offer' })).toHaveAttribute('href', '/coupons/offer-ajio');
  expect(within(card).getByText('Unverified')).toBeInTheDocument();
});

test('shows an unavailable state for a store missing from the live catalogue', async () => {
  mockPublicApi();
  const page = await StorePage({ params: Promise.resolve({ slug: 'unknown' }) });
  render(page);

  expect(screen.getByRole('heading', { level: 1, name: 'Unknown' })).toBeInTheDocument();
  expect(await screen.findByRole('heading', { name: 'This store is not available right now' })).toBeInTheDocument();
});
