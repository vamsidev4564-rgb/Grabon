import Link from 'next/link';

export default function PolicyPage({ title, children }) {
  return (
    <main id="main-content" className="page-shell policy-page">
      <Link className="text-link" href="/">Back to homepage</Link>
      <h1>{title}</h1>
      <p className="policy-draft">Draft for review · Published policy pending</p>
      {children}
      <p>Questions can be sent to <a className="text-link" href="mailto:hello@smartdeals.in">hello@smartdeals.in</a>.</p>
    </main>
  );
}
