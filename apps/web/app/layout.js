import './globals.css';
import SiteHeader from '../components/site-header';
import SiteFooter from '../components/site-footer';

export const metadata = {
  title: 'SmartDeals',
  description: 'Discover coupons and deals from legitimate online merchants.',
  applicationName: 'SmartDeals',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <SiteHeader />
        {children}
        <SiteFooter />
      </body>
    </html>
  );
}
