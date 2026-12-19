import Link from 'next/link';
import LiveCategoryOffers from '../categories/live-category-offers';

export default function FoodDeals() {
  return (
    <section className="food-deals" id="food-deals" aria-labelledby="food-deals-title">
      <div className="food-container">
        <div className="latest-title-row food-heading">
          <h2 id="food-deals-title">Food &amp; Dining Offers</h2>
          <Link className="text-link" href="/categories/food-and-dining">View all offers</Link>
        </div>
        <LiveCategoryOffers slug="food-and-dining" categoryName="Food & Dining" mode="embedded" layout="horizontal" limit={4} />
      </div>
    </section>
  );
}
