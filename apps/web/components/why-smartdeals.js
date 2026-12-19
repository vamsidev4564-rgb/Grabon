const reasons = [
  {
    icon: 'filter',
    title: 'Quality over Quantity',
    description: 'We focus on useful offers instead of flooding customers with expired or irrelevant coupons.',
    mobileDescription: 'Useful, curated offers instead of expired coupon clutter.',
  },
  {
    icon: 'document',
    title: 'Transparent Offer Conditions',
    description: 'Minimum purchase requirements, eligibility, and expiry details are shown upfront.',
    mobileDescription: 'Minimum spend, eligibility, and expiry shown upfront.',
  },
  {
    icon: 'verified',
    title: 'Clear Verification Status',
    description: 'Verified and unverified offers are clearly distinguished so you always know what was checked.',
    mobileDescription: 'Verified and unverified offers are clearly distinguished.',
  },
];

function ReasonIcon({ name }) {
  const paths = {
    filter: <path d="M3 5h18l-7 8v5l-4 2v-7L3 5Z" />,
    document: <><path d="M6 3h9l4 4v14H6V3Z" /><path d="M14 3v5h5M9 12h7m-7 4h7" /></>,
    verified: <><path d="M12 2.5 4.5 5.5v5.8c0 4.5 3 7.8 7.5 10.2 4.5-2.4 7.5-5.7 7.5-10.2V5.5L12 2.5Z" /><path d="m8.5 11.8 2.4 2.4 4.7-5" /></>,
  };
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {paths[name]}
    </svg>
  );
}

export default function WhySmartDeals() {
  return (
    <section className="why-smartdeals" id="why-smartdeals" aria-labelledby="why-smartdeals-title">
      <div className="why-container">
        <div className="why-heading">
          <h2 id="why-smartdeals-title">Deals Worth Discovering</h2>
          <p>Quality over quantity. Built to make Indian online shopping simpler and more transparent.</p>
        </div>
        <div className="why-grid">
          {reasons.map((reason) => (
            <article className="why-card" key={reason.icon}>
              <span className="why-icon"><ReasonIcon name={reason.icon} /></span>
              <div>
                <h3>{reason.title}</h3>
                <p className="why-desktop-copy">{reason.description}</p>
                <p className="why-mobile-copy">{reason.mobileDescription}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
