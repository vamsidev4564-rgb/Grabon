import { render, screen, within } from '@testing-library/react';
import HomeHero from '../components/home-hero';

test('renders the homepage introduction and links to the discovery sections', () => {
  render(<HomeHero />);

  expect(screen.getByRole('heading', { level: 1, name: 'Great Deals. Smarter Shopping.' })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Explore Trending Deals' })).toHaveAttribute('href', '#trending');
  expect(screen.getByRole('link', { name: 'Browse Popular Stores' })).toHaveAttribute('href', '#stores');
  expect(screen.getByRole('img', { name: /headphones, a smartwatch and apparel/i })).toBeInTheDocument();
});

test('popular brands link to their search queries', () => {
  render(<HomeHero />);
  const brands = screen.getByRole('navigation', { name: 'Popular brands' });
  for (const brand of ['Amazon', 'Myntra', 'Swiggy', 'MakeMyTrip']) {
    expect(within(brands).getByRole('link', { name: brand })).toHaveAttribute('href', `/search?q=${brand}`);
  }
});
