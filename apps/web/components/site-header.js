'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import BrandMark from './brand-mark';

const navigation = [
  { label: 'Explore', href: '/' },
  { label: 'Categories', href: '/#categories' },
  { label: 'Stores', href: '/#stores' },
  { label: 'Trending', href: '/#trending' },
];

function SearchIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false">
      <circle cx="10.8" cy="10.8" r="6.8" stroke="currentColor" strokeWidth="2" />
      <path d="m16 16 5 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function GlobeIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.8" />
      <path d="M3 12h18M12 3c-5 5-5 13 0 18 5-5 5-13 0-18Z" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  );
}

export default function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButton = useRef(null);

  useEffect(() => {
    if (!menuOpen) return;

    function handleEscape(event) {
      if (event.key === 'Escape') {
        setMenuOpen(false);
        menuButton.current?.focus();
      }
    }

    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [menuOpen]);

  return (
    <>
      <a className="skip-link" href="#main-content">Skip to content</a>
      <header className="site-header">
        <div className="header-inner">
          <Link className="brand" href="/" aria-label="SmartDeals home" onClick={() => setMenuOpen(false)}>
            <BrandMark />
            <span>Smart<span className="brand-accent">Deals</span></span>
          </Link>

          <button
            ref={menuButton}
            className="menu-toggle"
            type="button"
            aria-label={menuOpen ? 'Close navigation' : 'Open navigation'}
            aria-expanded={menuOpen}
            aria-controls="primary-navigation"
            onClick={() => setMenuOpen((open) => !open)}
          >
            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false">
              <path d={menuOpen ? 'M6 6l12 12M18 6 6 18' : 'M4 7h16M4 12h16M4 17h16'} stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>

          <form className="header-search" role="search" action="/search" method="get">
            <button className="search-submit" type="submit" aria-label="Search">
              <SearchIcon />
            </button>
            <input
              type="search"
              name="q"
              aria-label="Search brands, products and offers"
              placeholder="Search brands, products and offers..."
              maxLength={100}
              required
            />
          </form>

          <nav id="primary-navigation" className="primary-nav" aria-label="Primary navigation" data-open={menuOpen}>
            {navigation.map(({ label, href }) => (
              <Link key={label} href={href} onClick={() => setMenuOpen(false)}>{label}</Link>
            ))}
          </nav>

          <span className="market-label">
            <GlobeIcon />
            <span>India<span className="market-access"> · Open Access</span></span>
          </span>
        </div>
      </header>
    </>
  );
}
