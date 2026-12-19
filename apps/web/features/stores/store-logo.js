export default function StoreLogo({ store }) {
  const initials = store.name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part.charAt(0)).join('').toUpperCase();

  return (
    <span className="store-card-logo">
      <span className="store-card-initials" aria-hidden="true">{initials || 'S'}</span>
      {store.logoUrl && (
        <img
          src={store.logoUrl}
          alt=""
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={(event) => { event.currentTarget.style.display = 'none'; }}
        />
      )}
    </span>
  );
}
