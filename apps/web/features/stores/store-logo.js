const LOCAL_LOGOS = {
  amazon: 'amazon',
  flipkart: 'flipkart',
  myntra: 'myntra',
  ajio: 'ajio',
  swiggy: 'swiggy',
  zomato: 'zomato',
  nykaa: 'nykaa',
  makemytrip: 'makemytrip',
  'make-my-trip': 'makemytrip',
};

export default function StoreLogo({ store }) {
  const initials = store.name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part.charAt(0)).join('').toUpperCase();
  const localLogoUrl = LOCAL_LOGOS[store.slug] ? `/images/${LOCAL_LOGOS[store.slug]}.png` : null;
  const logoUrl = store.logoUrl || localLogoUrl;

  return (
    <span className="store-card-logo">
      <span className="store-card-initials" aria-hidden="true">{initials || 'S'}</span>
      {logoUrl && (
        <img
          src={logoUrl}
          alt=""
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={(event) => {
            const image = event.currentTarget;
            if (store.logoUrl && localLogoUrl && !image.dataset.localFallback) {
              image.dataset.localFallback = 'true';
              image.src = localLogoUrl;
              return;
            }
            image.style.display = 'none';
          }}
        />
      )}
    </span>
  );
}
