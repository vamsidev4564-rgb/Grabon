export default function HomePage() {
  return (
    <main className="page-shell">
      <header className="site-header">
        <a className="brand" href="/" aria-label="SmartDeals home">
          SmartDeals
        </a>
      </header>

      <section className="welcome" aria-labelledby="welcome-title">
        <p className="eyebrow">Useful offers, clearly explained</p>
        <h1 id="welcome-title">Discover deals from trusted merchants.</h1>
        <p className="intro">
          SmartDeals brings coupons and offers together, with their conditions
          and verification status easy to understand.
        </p>
      </section>

      <section className="empty-state" aria-label="Offers">
        <h2>Offers are coming soon</h2>
        <p>Store and coupon discovery will be added in the next build steps.</p>
      </section>
    </main>
  );
}
