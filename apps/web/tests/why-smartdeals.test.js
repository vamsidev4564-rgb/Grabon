import { render, screen, within } from '@testing-library/react';
import WhySmartDeals from '../components/why-smartdeals';

test('explains the three SmartDeals principles', () => {
  render(<WhySmartDeals />);
  const section = screen.getByRole('region', { name: 'Deals Worth Discovering' });
  expect(within(section).getAllByRole('article')).toHaveLength(3);
  for (const title of ['Quality over Quantity', 'Transparent Offer Conditions', 'Clear Verification Status']) {
    expect(within(section).getByRole('heading', { level: 3, name: title })).toBeInTheDocument();
  }
  expect(section.querySelectorAll('svg[aria-hidden="true"]')).toHaveLength(3);
});
