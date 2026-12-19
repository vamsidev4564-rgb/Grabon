import { render, screen, within } from '@testing-library/react';
import FoodDeals from '../features/coupons/food-deals';
import { mockPublicApi } from './mock-public-api';

const category = { id: 'category-food', slug: 'food-and-dining', name: 'Food & Dining', description: 'Food and dining offers', parentCategoryId: null };
const offer = {
  id: 'food-offer',
  title: 'Current dining offer',
  description: 'A current deal at participating restaurants.',
  couponType: 'deal',
  discountText: 'Save at participating venues',
  verificationStatus: 'unverified',
  verificationWarning: 'Unverified — not yet tested',
  expiryDate: null,
  store: { id: 'store-zomato', name: 'Zomato', slug: 'zomato' },
};

test('shows a current offer returned for the live food category', async () => {
  mockPublicApi({ categories: [category], coupons: [offer] });
  render(<FoodDeals />);
  const section = screen.getByRole('region', { name: 'Food & Dining Offers' });
  const title = await within(section).findByRole('heading', { name: 'Current dining offer' });
  expect(title.closest('article')).toHaveTextContent('Zomato');
});

test('links a live dining deal to its merchant details without exposing a preview code', async () => {
  mockPublicApi({ categories: [category], coupons: [offer] });
  render(<FoodDeals />);
  const title = await screen.findByRole('heading', { name: 'Current dining offer' });
  const card = title.closest('article');
  expect(within(card).getByRole('link', { name: 'View offer' })).toHaveAttribute('href', '/coupons/food-offer');
  expect(within(card).queryByLabelText('Sample coupon code')).not.toBeInTheDocument();
});
