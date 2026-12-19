import { fireEvent, render, screen, within } from '@testing-library/react';
import SiteHeader from '../components/site-header';

jest.mock('next/link', () => {
  return function MockLink({ href, onClick, children, prefetch, ...props }) {
    return (
      <a href={href} {...props} onClick={(event) => {
        event.preventDefault();
        onClick?.(event);
      }}>
        {children}
      </a>
    );
  };
});

test('provides the brand, search form and homepage navigation targets', () => {
  render(<>
    <SiteHeader />
    <div id="categories" />
    <div id="stores" />
    <div id="trending" />
  </>);

  expect(screen.getByRole('link', { name: 'SmartDeals home' })).toHaveAttribute('href', '/');
  const search = screen.getByRole('search');
  expect(search).toHaveAttribute('action', '/search');
  expect(search).toHaveAttribute('method', 'get');
  expect(within(search).getByRole('searchbox')).toHaveAttribute('name', 'q');

  const nav = screen.getByRole('navigation', { name: 'Primary navigation' });
  for (const [label, href] of [
    ['Explore', '/'],
    ['Categories', '/#categories'],
    ['Stores', '/#stores'],
    ['Trending', '/#trending'],
  ]) {
    expect(within(nav).getByRole('link', { name: label })).toHaveAttribute('href', href);
    if (href.includes('#')) expect(document.querySelector(href.slice(1))).toBeInTheDocument();
  }
});

test('opens and closes mobile navigation, including with Escape and a link', () => {
  render(<SiteHeader />);
  const button = screen.getByRole('button', { name: 'Open navigation' });
  const nav = screen.getByRole('navigation', { name: 'Primary navigation' });

  expect(button).toHaveAttribute('aria-expanded', 'false');
  fireEvent.click(button);
  expect(button).toHaveAttribute('aria-expanded', 'true');
  expect(nav).toHaveAttribute('data-open', 'true');

  fireEvent.keyDown(document, { key: 'Escape' });
  expect(button).toHaveAttribute('aria-expanded', 'false');
  expect(button).toHaveFocus();

  fireEvent.click(button);
  fireEvent.click(within(nav).getByRole('link', { name: 'Categories' }));
  expect(button).toHaveAttribute('aria-expanded', 'false');
});
