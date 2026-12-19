const iconPaths = {
  electronics: <><rect x="2" y="4" width="15" height="12" rx="2" /><path d="M6 20h7m-3-4v4" /><rect x="17" y="9" width="5" height="12" rx="1" /></>,
  fashion: <path d="m8 3-6 4 3 5 3-2v11h8V10l3 2 3-5-6-4c-1 4-7 4-8 0Z" />,
  'food-and-dining': <path d="M4 3v6c0 3 6 3 6 0V3M7 3v18M18 3c-4 3-5 7-5 11h5m0-11v18" />,
  grocery: <><path d="M2 4h3l3 12h11l3-9H6" /><circle cx="9" cy="20" r="1.5" /><circle cx="18" cy="20" r="1.5" /></>,
  beauty: <><path d="M12 21C6 18 4 13 5 7c4 1 6 4 7 8 1-4 3-7 7-8 1 6-1 11-7 14Z" /><path d="M12 15C8 10 9 6 12 2c3 4 4 8 0 13Z" /></>,
  travel: <path d="m2 13 8-3 3-8 3 1-1 8 7 5-1 2-8-3-5 6-2-1 3-6-7 1z" />,
  entertainment: <><rect x="3" y="5" width="18" height="15" rx="2" /><path d="M3 10h18M7 5l3 5m3-5 3 5" /></>,
  'home-and-kitchen': <><path d="M6 13V7c0-5 12-5 12 0v6M4 13h16v5H4zM6 18v3m12-3v3" /></>,
};

export default function CategoryIcon({ slug }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {iconPaths[slug] || <><path d="M20 13 11 22 2 13 11 4h8v8Z" /><circle cx="15" cy="8" r="1" /></>}
    </svg>
  );
}
