import { render, screen, within } from '@testing-library/react';
import ElectronicsDeals from '../features/coupons/electronics-deals';
import { mockPublicApi } from './mock-public-api';

const category = { id: 'category-electronics', slug: 'electronics', name: 'Electronics', description: 'Electronics offers', parentCategoryId: null };
const offer = {
  id: 'electronics-offer',
  title: 'Current electronics offer',
  description: 'A current offer for selected electronics.',
  couponType: 'deal',
  discountText: 'Selected products on sale',
  verificationStatus: 'unverified',
  verificationWarning: 'Unverified — not yet tested',
  expiryDate: null,
  store: { id: 'store-flipkart', name: 'Flipkart', slug: 'flipkart' },
};

test('shows the gadget artwork and live electronics offer', async () => {
  mockPublicApi({ categories: [category], coupons: [offer] });
  render(<ElectronicsDeals />);
  const section = screen.getByRole('region', { name: 'Electronics & Gadgets' });
  expect(within(section).getByRole('img', { name: /laptop, headphones/i })).toBeInTheDocument();
  const title = await within(section).findByRole('heading', { name: 'Current electronics offer' });
  expect(title.closest('article')).toHaveTextContent('Unverified');
});

test('links a current electronics offer to its live details page', async () => {
  mockPublicApi({ categories: [category], coupons: [offer] });
  render(<ElectronicsDeals />);
  const title = await screen.findByRole('heading', { name: 'Current electronics offer' });
  const card = title.closest('article');
  expect(within(card).getByRole('link', { name: 'View offer' })).toHaveAttribute('href', '/coupons/electronics-offer');
  expect(within(card).queryByLabelText('Sample coupon code')).not.toBeInTheDocument();
});
