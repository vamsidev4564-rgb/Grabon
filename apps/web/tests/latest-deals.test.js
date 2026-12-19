import { render, screen, within } from '@testing-library/react';
import LatestDeals from '../features/coupons/latest-deals';
import LiveTrendingDeals from '../features/coupons/live-trending-deals';
import DealsPage from '../app/deals/page';
import { mockPublicApi } from './mock-public-api';

beforeEach(() => mockPublicApi());

test('shows the live empty state and links to all deals when there are no offers', async () => {
  render(<LatestDeals />);
  const section = document.querySelector('.latest-deals');
  expect(within(section).getByRole('link', { name: 'View All Deals' })).toHaveAttribute('href', '/deals');
  expect(await within(section).findByText('No latest deals are available right now.')).toBeInTheDocument();
  expect(within(section).queryByRole('article')).not.toBeInTheDocument();
});

test('does not render preview codes in live trending or latest offers', async () => {
  render(<><LiveTrendingDeals /><LatestDeals /></>);
  expect(await screen.findByText(/No offers are trending yet/)).toBeInTheDocument();
  expect(screen.queryByLabelText('Sample coupon code')).not.toBeInTheDocument();
  expect(screen.queryByText('AJIO500NEW')).not.toBeInTheDocument();
});

test('shows the all-deals page with live offers and no illustrative catalogue', async () => {
  const page = await DealsPage({ searchParams: Promise.resolve({}) });
  render(page);
  expect(screen.getByRole('heading', { level: 1, name: 'Explore All Deals' })).toBeInTheDocument();
  expect(await screen.findByText('No live offers are available right now.')).toBeInTheDocument();
  expect(screen.queryByRole('heading', { name: 'Sample catalogue' })).not.toBeInTheDocument();
});
