import Link from 'next/link';
import LiveOffers from './live-offers';

export default function LatestDeals() {
  return (
    <section className="latest-deals" id="latest-deals" aria-labelledby="latest-deals-title">
      <div className="latest-container">
        <div className="latest-heading">
          <div>
            <h2 id="latest-deals-title">Latest Deals</h2>
            <p>Newest live offers added to SmartDeals.</p>
          </div>
          <Link className="text-link" href="/deals">View All Deals</Link>
        </div>
        <LiveOffers heading="Latest Deals" limit={6} showHeading={false} showLoadMore={false} sectionClassName="latest-live-offers" />
      </div>
    </section>
  );
}
