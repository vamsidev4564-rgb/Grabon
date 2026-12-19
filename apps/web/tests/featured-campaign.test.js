import { render, screen, within } from '@testing-library/react';
import FeaturedCampaign from '../components/featured-campaign';

test('renders the featured campaign and links to trending deals', () => {
  render(<FeaturedCampaign />);

  const campaign = screen.getByRole('region', { name: 'Big Savings Start Here' });
  expect(within(campaign).getByText('Featured Campaign')).toBeInTheDocument();
  expect(within(campaign).getByRole('heading', { level: 2, name: 'Big Savings Start Here' })).toBeInTheDocument();
  expect(within(campaign).getByRole('link', { name: 'Explore Deals' })).toHaveAttribute('href', '#trending');
  expect(within(campaign).getByRole('img', { name: /coffee machine/i })).toHaveAttribute('src', expect.stringContaining('featured-campaign.jpg'));
});
