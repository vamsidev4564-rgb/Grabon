import Link from 'next/link';

export default function PolicyPage({ title, children }) {
  return (
    <main id="main-content" className="page-shell policy-page">
      <Link className="text-link" href="/">Back to homepage</Link>
      <h1>{title}</h1>
      <p className="policy-draft">Last updated: 19 December 2026</p>
      {children}
      <p>Questions, privacy requests or complaints can be sent to <a className="text-link" href="mailto:hello@smartdeals.in">hello@smartdeals.in</a>.</p>
    </main>
  );
}
