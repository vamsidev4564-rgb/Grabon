import Link from 'next/link';
import StoreGrid from './store-grid';

export default function PopularStores() {
  return (
    <section className="popular-stores" id="stores" aria-labelledby="stores-title" tabIndex={-1}>
      <div className="stores-container">
        <div className="stores-heading">
          <div>
            <h2 id="stores-title">Shop by Store</h2>
            <p>Browse active merchants and their current offers.</p>
          </div>
          <Link className="text-link" href="/stores">All Stores</Link>
        </div>
        <StoreGrid compact />
      </div>
    </section>
  );
}
