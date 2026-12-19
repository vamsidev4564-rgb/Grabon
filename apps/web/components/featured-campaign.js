import Image from 'next/image';

export default function FeaturedCampaign() {
  return (
    <section className="featured-campaign" id="featured-campaign" aria-labelledby="campaign-title">
      <div className="campaign-container">
        <div className="campaign-banner">
          <div className="campaign-copy">
            <span className="campaign-label">
              <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false">
                <path d="m12 3 2.1 6.9L21 12l-6.9 2.1L12 21l-2.1-6.9L3 12l6.9-2.1L12 3Z" fill="currentColor" />
              </svg>
              Featured Campaign
            </span>
            <h2 id="campaign-title">Big Savings Start Here</h2>
            <p>Explore handpicked offers from popular Indian brands.</p>
            <a className="campaign-action" href="#trending">
              Explore Deals
              <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false">
                <path d="M4 12h15m-6-6 6 6-6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </a>
          </div>
          <div className="campaign-visual">
            <Image
              src="/images/featured-campaign.jpg"
              alt="Coffee machine, ceramic cups and home accessories on a kitchen counter"
              width={1376}
              height={768}
              sizes="(min-width: 1200px) 670px, (min-width: 1024px) 58vw, 100vw"
              className="campaign-image"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
