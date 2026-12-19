import { render, screen, within } from '@testing-library/react';
import SiteFooter from '../components/site-footer';
import PrivacyPage from '../app/privacy/page';
import TermsPage from '../app/terms/page';

test('provides footer navigation and a contact link', () => {
  render(<SiteFooter />);
  const footer = screen.getByRole('contentinfo');
  const nav = within(footer).getByRole('navigation', { name: 'Footer navigation' });
  expect(within(footer).queryByText(/illustrative sample coupon data/i)).not.toBeInTheDocument();
  for (const [label, href] of [
    ['Explore', '/'],
    ['Categories', '/#categories'],
    ['Popular Stores', '/#stores'],
    ['Trending Deals', '/#trending'],
    ['About Us', '/#why-smartdeals'],
    ['Contact Us', 'mailto:hello@smartdeals.in'],
    ['Privacy Policy', '/privacy'],
    ['Terms & Conditions', '/terms'],
  ]) expect(within(nav).getByRole('link', { name: label })).toHaveAttribute('href', href);
});

test.each([
  [PrivacyPage, 'Privacy Policy'],
  [TermsPage, 'Terms & Conditions'],
])('renders the current %s policy page', (Page, title) => {
  render(<Page />);
  expect(screen.getByRole('heading', { level: 1, name: title })).toBeInTheDocument();
  expect(screen.getByText(/Last updated:/)).toBeInTheDocument();
  expect(screen.queryByText(/Draft for review/)).not.toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Back to homepage' })).toHaveAttribute('href', '/');
});
