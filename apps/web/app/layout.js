import './globals.css';

export const metadata = {
  title: 'SmartDeals',
  description: 'Discover coupons and deals from legitimate online merchants.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
