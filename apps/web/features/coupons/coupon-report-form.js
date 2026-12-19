'use client';

import { useRef, useState } from 'react';
import { API_BASE_URL } from './api-base';

const REASONS = [
  ['code_not_working', 'The code did not work'],
  ['offer_expired', 'The offer has expired'],
  ['incorrect_terms', 'The terms are incorrect'],
  ['wrong_discount', 'The discount is incorrect'],
  ['other', 'Something else'],
];

export default function CouponReportForm({ couponId }) {
  const [reason, setReason] = useState(REASONS[0][0]);
  const [message, setMessage] = useState('');
  const [state, setState] = useState('idle');
  const [feedback, setFeedback] = useState('');
  const dialog = useRef(null);

  async function submitReport(event) {
    event.preventDefault();
    setState('submitting');
    setFeedback('');
    const body = { reason };
    if (message.trim()) body.message = message.trim();
    try {
      const response = await fetch(`${API_BASE_URL}/coupons/${encodeURIComponent(couponId)}/reports`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const result = await response.json().catch(() => ({}));
      if (response.status === 409) {
        setState('error');
        setFeedback('You have already reported this offer. Please try again after 24 hours.');
        return;
      }
      if (response.status === 429) {
        setState('error');
        setFeedback('Too many reports were sent. Please try again later.');
        return;
      }
      if (!response.ok) throw new Error(result.message || 'Report submission failed');
      setState('success');
      setFeedback('Thanks. Your report has been sent for review.');
    } catch {
      setState('error');
      setFeedback('We could not send your report. Please try again later.');
    }
  }

  return (
    <div className="coupon-report">
      <button className="coupon-report-trigger" type="button" onClick={() => dialog.current?.showModal()}>
        Is this offer not working? Report it.
      </button>
      <dialog className="coupon-report-dialog" ref={dialog} aria-labelledby={`report-title-${couponId}`}>
        <div className="coupon-report-dialog-card">
          <div className="coupon-report-dialog-heading">
            <div>
              <h2 id={`report-title-${couponId}`}>Report this coupon</h2>
              <p>Help us keep SmartDeals accurate. Reports are reviewed by our team.</p>
            </div>
            <button className="coupon-report-close" type="button" onClick={() => dialog.current?.close()} aria-label="Close report dialog">×</button>
          </div>
          <form onSubmit={submitReport} className="coupon-report-form">
            <fieldset disabled={state === 'submitting' || state === 'success'}>
              <legend>What went wrong?</legend>
              {REASONS.map(([value, label]) => (
                <label key={value}>
                  <input
                    type="radio"
                    name={`report-reason-${couponId}`}
                    value={value}
                    checked={reason === value}
                    onChange={() => setReason(value)}
                  />
                  <span>{label}</span>
                </label>
              ))}
            </fieldset>
            <label htmlFor={`report-message-${couponId}`}>Details (optional)</label>
            <textarea
              id={`report-message-${couponId}`}
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              maxLength={1000}
              rows={3}
              disabled={state === 'submitting' || state === 'success'}
            />
            <button className="offer-action" type="submit" disabled={state === 'submitting' || state === 'success'}>
              {state === 'submitting' ? 'Sending…' : state === 'success' ? 'Report sent' : 'Send report'}
            </button>
            <p className={state === 'error' ? 'coupon-report-error' : 'coupon-report-feedback'} role="status" aria-live="polite">
              {feedback}
            </p>
          </form>
        </div>
      </dialog>
    </div>
  );
}
