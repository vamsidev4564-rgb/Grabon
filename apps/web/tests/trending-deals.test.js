import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import TrendingDeals from '../features/coupons/trending-deals';

beforeEach(() => {
  HTMLDialogElement.prototype.showModal = function () { this.setAttribute('open', ''); };
  HTMLDialogElement.prototype.close = function () {
    this.removeAttribute('open');
    this.dispatchEvent(new Event('close'));
  };
});

test('shows sample offers with distinct verification and deal actions', () => {
  render(<TrendingDeals />);
  const section = screen.getByRole('region', { name: 'Trending Right Now' });
  expect(within(section).getByText('Sample offers')).toBeInTheDocument();
  expect(within(section).getAllByRole('article')).toHaveLength(5);
  expect(within(section).getByText('Unverified')).toBeInTheDocument();
  expect(within(section).getAllByRole('button', { name: 'Get Coupon' })).toHaveLength(4);
  expect(within(section).getByRole('button', { name: 'View Deal' })).toBeInTheDocument();
});

test('reveals and copies a sample code, then closes the dialog', async () => {
  const writeText = jest.fn().mockResolvedValue(undefined);
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
  render(<TrendingDeals />);
  fireEvent.click(screen.getAllByRole('button', { name: 'Get Coupon' })[0]);
  const dialog = screen.getByRole('dialog', { name: 'Extra 10% off on Electronics & Audio' });
  expect(within(dialog).getByLabelText('Sample coupon code')).toHaveValue('AMZTECH10');
  fireEvent.click(within(dialog).getByRole('button', { name: 'Copy' }));
  await waitFor(() => expect(within(dialog).getByRole('status')).toHaveTextContent('Code copied.'));
  expect(writeText).toHaveBeenCalledWith('AMZTECH10');
  fireEvent.click(within(dialog).getByRole('button', { name: 'Close offer details' }));
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});

test('shows unverified warnings and opens direct deals without a code', () => {
  render(<TrendingDeals />);
  fireEvent.click(screen.getAllByRole('button', { name: 'Get Coupon' })[1]);
  let dialog = screen.getByRole('dialog', { name: 'Save on Select Restaurant Orders' });
  expect(within(dialog).getByText(/Unverified — not yet tested/)).toBeInTheDocument();
  fireEvent.click(within(dialog).getByRole('button', { name: 'Close offer details' }));
  fireEvent.click(screen.getByRole('button', { name: 'View Deal' }));
  dialog = screen.getByRole('dialog', { name: 'Home & Kitchen Appliances Savings' });
  expect(within(dialog).queryByLabelText('Sample coupon code')).not.toBeInTheDocument();
  expect(within(dialog).getByRole('link', { name: 'Visit Flipkart' })).toHaveAttribute('href', 'https://www.flipkart.com/');
});
