import PolicyPage from '../../components/policy-page';

export const metadata = { title: 'Terms & Conditions | SmartDeals' };

export default function TermsPage() {
  return (
    <PolicyPage title="Terms & Conditions">
      <p>This design preview contains illustrative offers and coupon codes. They may be invalid or unavailable.</p>
      <h2>Merchant offers</h2>
      <p>Eligibility, pricing and availability depend on the merchant. Review the merchant’s terms before making a purchase.</p>
      <h2>Before launch</h2>
      <p>Final terms will be published after review.</p>
    </PolicyPage>
  );
}
