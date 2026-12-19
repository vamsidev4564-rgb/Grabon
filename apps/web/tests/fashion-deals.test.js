import { render, screen, within } from '@testing-library/react';
import FashionDeals from '../features/coupons/fashion-deals';
import { mockPublicApi } from './mock-public-api';

const category = { id: 'category-fashion', slug: 'fashion', name: 'Fashion', description: 'Fashion offers', parentCategoryId: null };
const offer = {
  id: 'fashion-offer',
  title: 'Current fashion offer',
  description: 'A current offer on selected fashion items.',
  couponType: 'deal',
  discountText: 'Selected styles on sale',
  verificationStatus: 'unverified',
  verificationWarning: 'Unverified — not yet tested',
  expiryDate: null,
  store: { id: 'store-myntra', name: 'Myntra', slug: 'myntra' },
};

test('shows the fashion artwork and a live fashion offer', async () => {
  mockPublicApi({ categories: [category], coupons: [offer] });
  render(<FashionDeals />);
  const section = screen.getByRole('region', { name: 'Fashion & Lifestyle' });
  expect(within(section).getByRole('img', { name: /white sneakers/i })).toBeInTheDocument();
  const title = await within(section).findByRole('heading', { name: 'Current fashion offer' });
  expect(title.closest('article')).toHaveTextContent('Unverified');
});

test('links a live fashion offer to its detail page without showing a sample code', async () => {
  mockPublicApi({ categories: [category], coupons: [offer] });
  render(<FashionDeals />);
  const title = await screen.findByRole('heading', { name: 'Current fashion offer' });
  const card = title.closest('article');
  expect(within(card).getByRole('link', { name: 'View offer' })).toHaveAttribute('href', '/coupons/fashion-offer');
  expect(within(card).queryByLabelText('Sample coupon code')).not.toBeInTheDocument();
});
