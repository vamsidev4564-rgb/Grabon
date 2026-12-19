import Link from 'next/link';
import BrandMark from './brand-mark';

const groups = [
  {
    title: 'Discover',
    links: [
      { label: 'Explore', href: '/' },
      { label: 'Categories', href: '/#categories' },
      { label: 'Popular Stores', href: '/#stores' },
      { label: 'Trending Deals', href: '/#trending' },
    ],
  },
  {
    title: 'Company',
    links: [
      { label: 'About Us', href: '/#why-smartdeals' },
      { label: 'Contact Us', href: 'mailto:hello@smartdeals.in', email: true },
    ],
  },
  {
    title: 'Policies',
    links: [
      { label: 'Privacy Policy', href: '/privacy' },
      { label: 'Terms & Conditions', href: '/terms' },
    ],
  },
];

export default function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="footer-container">
        <div className="footer-main">
          <div className="footer-intro">
            <Link className="footer-brand" href="/" aria-label="SmartDeals home">
              <BrandMark inverse size={32} />
              <span>Smart<span>Deals</span></span>
            </Link>
            <p className="footer-desktop-copy">Discover useful offers and make smarter shopping decisions across your favourite Indian online stores.</p>
            <p className="footer-mobile-copy">Discover useful offers and make smarter shopping decisions.</p>
            <p className="footer-contact">Contact: <a href="mailto:hello@smartdeals.in">hello@smartdeals.in</a></p>
          </div>
          <nav className="footer-navigation" aria-label="Footer navigation">
            {groups.map((group) => (
              <div className="footer-nav-group" key={group.title}>
                <h2>{group.title}</h2>
                {group.links.map((link) => link.email
                  ? <a key={link.href} href={link.href}>{link.label}</a>
                  : <Link key={link.href} href={link.href}>{link.label}</Link>)}
              </div>
            ))}
          </nav>
        </div>
        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} SmartDeals India. All rights reserved.</span>
        </div>
      </div>
    </footer>
  );
}
