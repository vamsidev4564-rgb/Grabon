'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import AdminTopbar from '../../../components/admin-topbar';
import { API_BASE_URL } from '../../../features/coupons/api-base';

export default function AdminSecurityPage() {
  const [adminName, setAdminName] = useState('');
  const [sessionState, setSessionState] = useState('checking');
  const [sessionError, setSessionError] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [changed, setChanged] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    fetch(`${API_BASE_URL}/auth/me`, {
      credentials: 'include', cache: 'no-store', signal: controller.signal,
    })
      .then(async (response) => {
        if (response.status === 401) {
          window.location.replace('/admin/login');
          return;
        }
        if (!response.ok) throw new Error('Your administrator session could not be checked.');
        const result = await response.json();
        if (!result.data?.admin) throw new Error('Your administrator session could not be checked.');
        setAdminName(result.data.admin.name || '');
        setSessionState('ready');
      })
      .catch((requestError) => {
        if (requestError.name === 'AbortError') return;
        setSessionError('We could not verify your administrator session. Check that the API is available, then try again.');
        setSessionState('error');
      });
    return () => controller.abort();
  }, []);

  async function changePassword(event) {
    event.preventDefault();
    setError('');

    if (newPassword !== confirmPassword) {
      setError('The new passwords do not match.');
      return;
    }
    if (newPassword.length < 12) {
      setError('Choose a new password with at least 12 characters.');
      return;
    }
    if (new TextEncoder().encode(newPassword).length > 72) {
      setError('The new password must be no more than 72 UTF-8 bytes.');
      return;
    }
    if (newPassword === currentPassword) {
      setError('Choose a different password from your current one.');
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch(`${API_BASE_URL}/auth/change-password`, {
        method: 'POST',
        credentials: 'include',
        cache: 'no-store',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ oldPassword: currentPassword, newPassword }),
      });
      const result = await response.json().catch(() => ({}));

      if (response.status === 401) {
        window.location.replace('/admin/login');
        return;
      }
      if (response.status === 429) {
        setError('Too many password-change attempts. Please wait a little and try again.');
        return;
      }
      if (!response.ok) {
        setError(result.message || 'We could not change your password. Please check the details and try again.');
        return;
      }

      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setChanged(true);
    } catch {
      setError('The password service is unavailable. Check your connection and try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main id="main-content" className="admin-page">
      <AdminTopbar adminName={adminName} />
      <section className="admin-dashboard-content" aria-labelledby="admin-security-title">
        {sessionState === 'checking' ? (
          <p className="admin-form-status" role="status">Checking your administrator session…</p>
        ) : sessionState === 'error' ? (
          <section className="empty-state" role="alert">
            <h1 id="admin-security-title">Account security unavailable</h1>
            <p>{sessionError}</p>
            <Link className="offer-action" href="/admin/login">Return to sign in</Link>
          </section>
        ) : (
          <>
            <p className="admin-eyebrow">Account security</p>
            <h1 id="admin-security-title">Change password</h1>
            <p className="admin-dashboard-intro">Update the password for {adminName || 'your administrator account'}.</p>

            <section className="admin-store-form-panel" aria-labelledby="admin-password-form-title">
              <div className="admin-store-form-heading">
                <h2 id="admin-password-form-title">Choose a new password</h2>
              </div>
              <p className="admin-coupon-prerequisite">
                Changing your password signs out all admin sessions. You will sign in again with the new password.
              </p>
              {changed ? (
                <div role="status">
                  <p className="admin-form-status">Your password has changed. Sign in again to continue.</p>
                  <Link className="offer-action" href="/admin/login">Go to sign in</Link>
                </div>
              ) : (
                <form className="admin-store-form" onSubmit={changePassword}>
                  <label htmlFor="current-password">
                    Current password
                    <input
                      id="current-password"
                      type="password"
                      value={currentPassword}
                      onChange={(event) => setCurrentPassword(event.target.value)}
                      autoComplete="current-password"
                      maxLength={72}
                      required
                      disabled={submitting}
                    />
                  </label>
                  <label htmlFor="new-password">
                    New password
                    <input
                      id="new-password"
                      type="password"
                      value={newPassword}
                      onChange={(event) => setNewPassword(event.target.value)}
                      autoComplete="new-password"
                      aria-describedby="admin-password-requirements"
                      minLength={12}
                      maxLength={72}
                      required
                      disabled={submitting}
                    />
                    <span className="admin-field-note" id="admin-password-requirements">
                      Use at least 12 characters. Passwords are limited to 72 UTF-8 bytes.
                    </span>
                  </label>
                  <label htmlFor="confirm-password">
                    Confirm new password
                    <input
                      id="confirm-password"
                      type="password"
                      value={confirmPassword}
                      onChange={(event) => setConfirmPassword(event.target.value)}
                      autoComplete="new-password"
                      minLength={12}
                      maxLength={72}
                      required
                      disabled={submitting}
                    />
                  </label>
                  {error && <p className="admin-form-error" role="alert">{error}</p>}
                  <div className="admin-store-form-actions">
                    <button className="offer-action" type="submit" disabled={submitting}>
                      {submitting ? 'Changing password…' : 'Change password'}
                    </button>
                    <Link className="admin-secondary-button" href="/admin">Cancel</Link>
                  </div>
                </form>
              )}
            </section>
          </>
        )}
      </section>
    </main>
  );
}
