import PolicyPage from '../../components/policy-page';

export const metadata = { title: 'Privacy Policy | SmartDeals' };

export default function PrivacyPage() {
  return (
    <PolicyPage title="Privacy Policy">
      <p>This preview lets visitors browse sample offers without an account.</p>
      <h2>Information and external sites</h2>
      <p>Hosting providers may process technical information to deliver and secure the site. Merchant websites have their own privacy practices.</p>
      <h2>Before launch</h2>
      <p>Data collection, analytics, retention and contact procedures will be documented in the published policy.</p>
    </PolicyPage>
  );
}
