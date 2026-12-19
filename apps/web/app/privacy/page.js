import PolicyPage from '../../components/policy-page';

export const metadata = { title: 'Privacy Policy | SmartDeals' };

export default function PrivacyPage() {
  return (
    <PolicyPage title="Privacy Policy">
      <p>SmartDeals helps visitors discover offers from merchants. You can browse without creating a visitor account. This notice explains the information handled by the website and its API.</p>

      <h2>Information the service handles</h2>
      <p>When you reveal a coupon, follow a tracked link to a merchant, or submit an offer report, the API uses an anonymous visitor token. If you do not already have a valid token, it sets one in an HTTP-only cookie. The token is pseudonymous and does not contain your name or email address. The API stores a one-way hash of it with coupon activity and reports so the service can count distinct interactions and limit duplicate reports.</p>
      <p>A report contains the reason you select and any optional message you write. Please do not include passwords, payment details, or other sensitive information in a report. Authorized administrators can review submitted reports.</p>
      <p>Website, API, database, and security providers may process technical details such as your IP address, browser information, and request data to deliver and protect the service. The API uses IP addresses for short-lived rate limiting; the application does not intentionally store visitor IP addresses in its database.</p>

      <h2>Cookies</h2>
      <p>The visitor cookie supports coupon activity counts and duplicate-report prevention. It expires after 30 days, is HTTP-only, uses SameSite=Lax, and is marked Secure in production. You can block or delete cookies in your browser, though related features may not work as intended. Administrator sign-in uses a separate security cookie for authorized administrators; its session expires after eight hours.</p>

      <h2>How information is used and shared</h2>
      <p>Coupon activity is used for aggregate offer statistics and to operate the service. Reports are used to review offer accuracy and availability. Technical data is used to secure the service and prevent abuse. SmartDeals does not sell visitor information or use it for targeted advertising.</p>
      <p>The current service uses Vercel for the website, Render for the API, and MongoDB Atlas for the database. These providers process information as needed to host, operate, and secure the service under their own terms and privacy notices. Processing locations depend on their service configuration.</p>
      <p>Offer links take you to merchant websites. Those merchants operate independently and handle information under their own privacy notices and terms.</p>

      <h2>Retention and requests</h2>
      <p>The visitor cookie expires after 30 days. The current application does not automatically expire coupon activity events or submitted reports; they may remain in the database until the service operator removes them. Administrator session records are configured to expire after eight hours.</p>
      <p>You can contact us at the address below with a privacy question or request. We may need enough information to understand and respond to it; please do not send passwords or payment details.</p>
    </PolicyPage>
  );
}
