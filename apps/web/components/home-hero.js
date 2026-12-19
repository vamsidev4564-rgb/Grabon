import Image from 'next/image';
import Link from 'next/link';

const popularBrands = ['Amazon', 'Myntra', 'Swiggy', 'MakeMyTrip'];

function ShieldIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false">
      <path d="M12 2.5 4.5 5.5v5.8c0 4.5 3 7.8 7.5 10.2 4.5-2.4 7.5-5.7 7.5-10.2V5.5L12 2.5Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="m8.5 11.8 2.4 2.4 4.7-5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function ArrowIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false">
      <path d="M4 12h15m-6-6 6 6-6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function HomeHero() {
  return (
    <section className="home-hero" aria-labelledby="hero-title">
      <div className="hero-inner">
        <div className="hero-copy">
          <div className="hero-badge">
            <ShieldIcon />
            <span>Curated Savings · No Sign-up Needed</span>
          </div>
          <h1 id="hero-title">Great Deals. Smarter Shopping.</h1>
          <p className="hero-description">Discover exciting offers from your favourite brands, all in one place.</p>

          <div className="hero-actions">
            <a className="hero-button hero-button-primary" href="#trending">
              Explore Trending Deals <ArrowIcon />
            </a>
            <a className="hero-button hero-button-secondary" href="#stores">Browse Popular Stores</a>
          </div>

          <nav className="hero-brands" aria-label="Popular brands">
            <span>Popular:</span>
            {popularBrands.map((brand) => (
              <Link key={brand} href={{ pathname: '/search', query: { q: brand } }} prefetch={false}>{brand}</Link>
            ))}
          </nav>
        </div>

        <div className="hero-visual">
          <Image
            src="/images/hero-campaign.jpg"
            alt="Curated shopping essentials including headphones, a smartwatch and apparel"
            width={1200}
            height={896}
            sizes="(min-width: 1200px) 560px, (min-width: 1024px) 46vw, 100vw"
            fetchPriority="high"
            className="hero-image"
          />
          <div className="hero-caption">
            <div>
              <span className="hero-caption-label">SmartDeals Picks</span>
              <p>Your favourite brands. Better prices.</p>
            </div>
            <a className="hero-caption-link" href="#trending" aria-label="Explore trending deals">Explore <ArrowIcon /></a>
          </div>
        </div>
      </div>
    </section>
  );
}
