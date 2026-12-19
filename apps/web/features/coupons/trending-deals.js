'use client';

import Image from 'next/image';
import { useId, useRef, useState } from 'react';
import { trendingOffers } from './trending-offers';

function OfferIcon({ name }) {
  const paths = {
    verified: <><path d="M12 2.5 4.5 5.5v5.8c0 4.5 3 7.8 7.5 10.2 4.5-2.4 7.5-5.7 7.5-10.2V5.5L12 2.5Z" /><path d="m8.5 11.8 2.4 2.4 4.7-5" /></>,
    warning: <><path d="M12 3 2.5 20h19L12 3Z" /><path d="M12 9v4.5m0 3h.01" /></>,
    trending: <><path d="m3 17 6-6 4 4 8-9" /><path d="M15 6h6v6" /></>,
    ticket: <><path d="M3 7h18v4a2 2 0 0 0 0 4v4H3v-4a2 2 0 0 0 0-4V7Z" /><path d="M15 7v2m0 3v2m0 3v2" /></>,
    external: <><path d="M13 5h6v6m0-6-9 9" /><path d="M11 5H5v14h14v-6" /></>,
    close: <path d="m6 6 12 12M18 6 6 18" />,
  };
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {paths[name]}
    </svg>
  );
}

function OfferCard({ offer, spotlight, compact, editorial, horizontal, onOpen }) {
  const verified = offer.status === 'Verified';
  const coupon = offer.type === 'coupon';

  if (horizontal) {
    return (
      <article className="horizontal-offer-card">
        <div>
          <p className="horizontal-offer-label">{offer.store} · {offer.discount}</p>
          <h3>{offer.title}</h3>
          <p className="horizontal-offer-meta">{offer.activity}</p>
        </div>
        <button
          className={`offer-action${coupon ? '' : ' offer-action-outline'}`}
          type="button"
          onClick={() => onOpen(offer)}
          aria-label={`${coupon ? 'Get Coupon' : 'View Deal'} for ${offer.title}`}
        >
          {coupon ? 'Get Coupon' : 'View Deal'}
        </button>
      </article>
    );
  }

  if (editorial) {
    return (
      <article className="editorial-offer-card">
        <div className="editorial-offer-content">
          <div className="editorial-offer-heading">
            <span>{offer.store} · {offer.discount}</span>
            <span className={`offer-status ${verified ? 'offer-verified' : 'offer-unverified'}`}>{offer.status}</span>
          </div>
          <h3>{offer.title}</h3>
          <p>{offer.description}</p>
        </div>
        <button
          className={`offer-action${coupon ? '' : ' offer-action-outline'}`}
          type="button"
          onClick={() => onOpen(offer)}
          aria-label={`${coupon ? 'Get Coupon' : 'View Deal'} for ${offer.title}`}
        >
          {coupon ? 'Get Coupon' : 'View Deal'}
        </button>
      </article>
    );
  }

  if (compact) {
    return (
      <article className="compact-offer-card">
        <div className="compact-offer-heading">
          <h3>{offer.store} · {offer.discount}</h3>
          <span className={`offer-status ${verified ? 'offer-verified' : 'offer-unverified'}`}>{offer.status}</span>
        </div>
        <p>{offer.description}</p>
        <div className="compact-offer-footer">
          <span>{offer.activity}</span>
          <button type="button" onClick={() => onOpen(offer)} aria-label={`${coupon ? 'Get Coupon' : 'View Deal'} for ${offer.title}`}>
            {coupon ? 'Get Coupon' : 'View Deal'}
          </button>
        </div>
      </article>
    );
  }

  return (
    <article className={`offer-card${spotlight ? ' offer-spotlight' : ''}`}>
      <div className="offer-card-content">
        <div className="offer-card-header">
          <div className="offer-store">
            <span className="offer-logo">
              <Image src={`/images/${offer.logo}.png`} alt="" width={48} height={48} unoptimized />
            </span>
            <div>
              <span className="offer-store-name">{offer.store}</span>
              <span className={`offer-discount${!coupon ? ' offer-discount-deal' : ''}`}>{offer.discount}</span>
            </div>
          </div>
          <span className={`offer-status ${verified ? 'offer-verified' : 'offer-unverified'}`}>
            <OfferIcon name={verified ? 'verified' : 'warning'} />
            {offer.status}
          </span>
        </div>
        <h3>{offer.title}</h3>
        <p>{offer.description}</p>
      </div>
      <div className="offer-card-footer">
        <div className="offer-card-meta">
          {spotlight ? (
            <span className={`offer-tag${!coupon ? ' offer-tag-deal' : ''}`}>
              <OfferIcon name={coupon ? 'trending' : 'ticket'} />
              {coupon ? 'Trending' : 'Deal'}
            </span>
          ) : <span>{coupon ? 'Coupon Code' : 'Deal'}</span>}
          <span>{offer.activity}</span>
        </div>
        <button className={`offer-action${coupon ? '' : ' offer-action-outline'}`} type="button" onClick={() => onOpen(offer)}>
          <OfferIcon name={coupon ? 'ticket' : 'external'} />
          {coupon ? 'Get Coupon' : 'View Deal'}
        </button>
      </div>
    </article>
  );
}

export function OfferCollection({ offers, spotlightCount = 0, compact = false, editorial = false, horizontal = false }) {
  const id = useId();
  const titleId = `${id}-offer-title`;
  const codeId = `${id}-coupon-code`;
  const dialog = useRef(null);
  const codeInput = useRef(null);
  const [selected, setSelected] = useState(null);
  const [copyMessage, setCopyMessage] = useState('');

  function openOffer(offer) {
    setCopyMessage('');
    setSelected(offer);
    dialog.current.showModal();
  }

  function closeOffer() {
    dialog.current.close();
  }

  async function copyCode() {
    try {
      if (!navigator.clipboard) throw new Error('Clipboard unavailable');
      await navigator.clipboard.writeText(selected.code);
      setCopyMessage('Code copied.');
    } catch {
      codeInput.current?.select();
      setCopyMessage('Select and copy the code manually.');
    }
  }

  return (
    <>
      {spotlightCount > 0 && (
        <div className="offer-spotlight-grid">
          {offers.slice(0, spotlightCount).map((offer) => <OfferCard key={offer.id} offer={offer} spotlight compact={compact} editorial={editorial} onOpen={openOffer} />)}
        </div>
      )}
      {offers.length > spotlightCount && (
        <div className={horizontal ? 'horizontal-offer-grid' : editorial ? 'editorial-offer-grid' : compact ? 'compact-offer-grid' : 'offer-grid'}>
          {offers.slice(spotlightCount).map((offer) => <OfferCard key={offer.id} offer={offer} compact={compact} editorial={editorial} horizontal={horizontal} onOpen={openOffer} />)}
        </div>
      )}

      <dialog
        ref={dialog}
        className="offer-dialog"
        aria-labelledby={titleId}
        onClose={() => { setSelected(null); setCopyMessage(''); }}
        onClick={(event) => { if (event.target === event.currentTarget) closeOffer(); }}
      >
        <div className="offer-dialog-inner">
          <button className="offer-dialog-close" type="button" aria-label="Close offer details" onClick={closeOffer}>
            <OfferIcon name="close" />
          </button>
          {selected && (
            <>
              <span className="offer-store-name">{selected.store}</span>
              <h2 id={titleId}>{selected.title}</h2>
              <p>{selected.conditions}</p>
              <p className={selected.status === 'Unverified' ? 'offer-dialog-warning' : 'offer-dialog-note'}>
                {selected.status === 'Unverified' ? 'Unverified — not yet tested. Eligibility may vary.' : 'Verification does not guarantee eligibility for every customer.'}
              </p>
              {selected.type === 'coupon' && (
                <div className="offer-code">
                  <label htmlFor={codeId}>Sample coupon code</label>
                  <div>
                    <input ref={codeInput} id={codeId} value={selected.code} readOnly />
                    <button className="offer-action" type="button" onClick={copyCode}>Copy</button>
                  </div>
                  <span role="status">{copyMessage}</span>
                </div>
              )}
              <p className="offer-dialog-note">This is a design preview. Sample offers and codes may not be valid.</p>
              <a className="offer-action" href={selected.merchantUrl} target="_blank" rel="noopener noreferrer">
                Visit {selected.store} <OfferIcon name="external" />
              </a>
            </>
          )}
        </div>
      </dialog>
    </>
  );
}

export default function TrendingDeals() {
  return (
    <section className="trending-deals" id="trending" aria-labelledby="trending-title" tabIndex={-1}>
      <div className="trending-container">
        <div className="trending-heading">
          <div>
            <h2 id="trending-title">Trending Right Now</h2>
            <p>Popular deals customers are exploring this week.</p>
          </div>
          <span className="trending-preview">Sample offers</span>
        </div>
        <OfferCollection offers={trendingOffers} spotlightCount={2} />
      </div>
    </section>
  );
}
