'use client';

import { useRef, useState } from 'react';
import { API_BASE_URL } from './api-base';

export default function CouponCodeReveal({ couponId }) {
  const [code, setCode] = useState('');
  const [state, setState] = useState('idle');
  const [message, setMessage] = useState('');
  const codeInput = useRef(null);

  async function revealCode() {
    setState('loading');
    setMessage('');
    try {
      const response = await fetch(`${API_BASE_URL}/coupons/${encodeURIComponent(couponId)}/reveal`, {
        method: 'POST',
        credentials: 'include',
        cache: 'no-store',
      });
      const result = await response.json().catch(() => ({}));
      if (response.status === 429) {
        setState('error');
        setMessage('Too many reveal attempts. Please try again in a minute.');
        return;
      }
      if (response.status === 404) {
        setState('error');
        setMessage('This code is no longer available.');
        return;
      }
      if (!response.ok || typeof result.data?.couponCode !== 'string' || !result.data.couponCode) {
        throw new Error('Coupon code could not be loaded');
      }
      setCode(result.data.couponCode);
      setState('revealed');
      setMessage('Code revealed. Use it at checkout.');
    } catch {
      setState('error');
      setMessage('We could not reveal this code. Please try again.');
    }
  }

  async function copyCode() {
    try {
      if (!navigator.clipboard) throw new Error('Clipboard unavailable');
      await navigator.clipboard.writeText(code);
      setMessage('Code copied.');
    } catch {
      codeInput.current?.select();
      setMessage('Select and copy the code manually.');
    }
  }

  return (
    <section className="offer-code coupon-code-reveal" aria-label="Coupon code">
      {state !== 'revealed' ? (
        <button className="offer-action" type="button" onClick={revealCode} disabled={state === 'loading'}>
          {state === 'loading' ? 'Revealing…' : 'Reveal coupon code'}
        </button>
      ) : (
        <>
          <label htmlFor={`coupon-code-${couponId}`}>Your coupon code</label>
          <div>
            <input ref={codeInput} id={`coupon-code-${couponId}`} value={code} readOnly onFocus={(event) => event.target.select()} />
            <button className="offer-action" type="button" onClick={copyCode}>Copy</button>
          </div>
        </>
      )}
      <p className={state === 'error' ? 'coupon-report-error' : 'coupon-code-message'} role="status" aria-live="polite">
        {message}
      </p>
    </section>
  );
}
