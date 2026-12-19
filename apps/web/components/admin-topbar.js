'use client';

import Link from 'next/link';
import { useState } from 'react';
import { API_BASE_URL } from '../features/coupons/api-base';

export default function AdminTopbar({ adminName }) {
  const [loggingOut, setLoggingOut] = useState(false);
  const [error, setError] = useState('');

  async function logout() {
    setLoggingOut(true);
    setError('');
    try {
      const response = await fetch(`${API_BASE_URL}/auth/logout`, {
        method: 'POST', credentials: 'include', cache: 'no-store',
      });
      if (response.status === 401) {
        window.location.replace('/admin/login');
        return;
      }
      if (!response.ok) throw new Error('Logout failed');
      window.location.replace('/admin/login');
    } catch {
      setError('We could not sign you out. Please try again.');
      setLoggingOut(false);
    }
  }

  return (
    <div className="admin-header-wrap">
      <header className="admin-topbar">
        <Link className="admin-brand" href="/admin">SmartDeals <span>Admin</span></Link>
        <nav className="admin-nav" aria-label="Administration">
          <Link href="/admin">Overview</Link>
          <Link href="/admin/reports">Reports</Link>
          <Link href="/admin/stores">Stores</Link>
          <Link href="/admin/categories">Categories</Link>
          <Link href="/admin/coupons">Coupons</Link>
          <Link href="/admin/analytics/trending">Analytics</Link>
          <Link href="/admin/security">Security</Link>
        </nav>
        <div className="admin-account">
          {adminName && <span>{adminName}</span>}
          <button type="button" onClick={logout} disabled={loggingOut}>{loggingOut ? 'Signing out…' : 'Sign out'}</button>
        </div>
      </header>
      {error && <p className="admin-header-error" role="alert">{error}</p>}
    </div>
  );
}
