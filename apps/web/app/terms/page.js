import Link from 'next/link';
import PolicyPage from '../../components/policy-page';

export const metadata = { title: 'Terms & Conditions | SmartDeals' };

export default function TermsPage() {
  return (
    <PolicyPage title="Terms & Conditions">
      <p>SmartDeals is an offer-discovery website. By using it, you agree to these terms. SmartDeals does not sell the products or services shown, process purchases, or control merchant checkout.</p>

      <h2>Offers and merchant terms</h2>
      <p>Offer details, codes, eligibility, prices, and availability can change or may not work for every customer. A verification label describes the status shown on the offer page; it is not a guarantee that a merchant will accept an offer. Check the merchant’s current terms and final price before purchasing.</p>
      <p>When you follow a merchant link, you leave SmartDeals. The merchant’s website, privacy notice, purchase terms, delivery, returns, and customer support are controlled by that merchant. Contact the merchant about an order or payment.</p>

      <h2>Using the website</h2>
      <p>Use the website lawfully and do not disrupt its operation, bypass its security controls, or send automated requests that interfere with the service. If you report an offer, provide information you believe to be accurate and do not include passwords, payment details, or other sensitive information.</p>

      <h2>Content and availability</h2>
      <p>Merchant names, logos, and trademarks belong to their respective owners and are used to identify offers. SmartDeals may update or remove website content and features as the service changes. Nothing in these terms limits rights that cannot be limited under applicable law.</p>

      <h2>Privacy</h2>
      <p>Use of the website is also described in our <Link className="text-link" href="/privacy">Privacy Policy</Link>.</p>
    </PolicyPage>
  );
}
