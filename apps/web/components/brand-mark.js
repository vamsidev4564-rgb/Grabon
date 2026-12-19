export default function BrandMark({ inverse = false, size = 36 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 36 36" fill="none" aria-hidden="true" focusable="false">
      <path d="M13 12V10C13 7.24 15.24 5 18 5s5 2.24 5 5v2" stroke={inverse ? '#6EE7B7' : '#045D3A'} strokeWidth="2.6" strokeLinecap="round" />
      <path d="M7.5 13.5A2.5 2.5 0 0 1 10 11h16a2.5 2.5 0 0 1 2.5 2.5L30 27.5a2.7 2.7 0 0 1-2.6 3H8.6a2.7 2.7 0 0 1-2.6-3z" fill="#045D3A" />
      <path d="M18 11h8a2.5 2.5 0 0 1 2.5 2.5l.9 8.5L18 16.5z" fill="#16A34A" />
      <path d="m13.5 20.8 3.1 3 6.4-6.6" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="24.5" cy="14.5" r="1.5" fill="#6EE7B7" />
    </svg>
  );
}
