'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { API_BASE_URL } from '../../../features/coupons/api-base';

export default function AdminLoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [checkingSession, setCheckingSession] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    fetch(`${API_BASE_URL}/auth/me`, { credentials: 'include', cache: 'no-store', signal: controller.signal })
      .then((response) => {
        if (response.ok) window.location.replace('/admin');
        else setCheckingSession(false);
      })
      .catch((requestError) => {
        if (requestError.name !== 'AbortError') setCheckingSession(false);
      });
    return () => controller.abort();
  }, []);

  async function submitLogin(event) {
    event.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const response = await fetch(`${API_BASE_URL}/auth/login`, {
        method: 'POST',
        credentials: 'include',
        cache: 'no-store',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const result = await response.json().catch(() => ({}));
      if (response.status === 401) {
        setError('The email or password is incorrect.');
        setSubmitting(false);
        return;
      }
      if (response.status === 429) {
        setError('Too many sign-in attempts. Please try again later.');
        setSubmitting(false);
        return;
      }
      if (!response.ok) {
        setError(result.message || 'We could not sign you in. Please try again.');
        setSubmitting(false);
        return;
      }
      window.location.replace('/admin');
    } catch {
      setError('The sign-in service is unavailable. Check your connection and try again.');
      setSubmitting(false);
    }
  }

  return (
    <main id="main-content" className="admin-auth-page">
      <section className="admin-login-card" aria-labelledby="admin-login-title">
        <Link className="text-link admin-back-link" href="/">SmartDeals</Link>
        <p className="admin-eyebrow">Administrator access</p>
        <h1 id="admin-login-title">Sign in</h1>
        <p className="admin-login-intro">Manage offers and review customer activity.</p>
        {checkingSession ? (
          <p className="admin-form-status" role="status">Checking your session…</p>
        ) : (
          <form className="admin-login-form" onSubmit={submitLogin}>
            <label htmlFor="admin-email">Email</label>
            <input
              id="admin-email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="username"
              maxLength={254}
              required
              disabled={submitting}
            />
            <label htmlFor="admin-password">Password</label>
            <input
              id="admin-password"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="current-password"
              required
              disabled={submitting}
            />
            {error && <p className="admin-form-error" role="alert">{error}</p>}
            <button className="offer-action" type="submit" disabled={submitting}>
              {submitting ? 'Signing in…' : 'Sign in'}
            </button>
          </form>
        )}
        <p className="admin-login-footnote">Administrator accounts are created through the protected setup process.</p>
      </section>
    </main>
  );
}
