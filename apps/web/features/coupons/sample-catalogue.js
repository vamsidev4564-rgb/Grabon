import { latestOffers } from './latest-offers';
import { fashionOffers } from './fashion-offers';
import { foodOffers } from './food-offers';
import { electronicsOffers } from './electronics-offers';
import { trendingOffers } from './trending-offers';

// Illustrative offers for stores outside the homepage preview.
const additionalOffers = [
  {
    id: 'ajio-fashion',
    store: 'AJIO',
    logo: 'ajio',
    discount: 'Up to 30% OFF',
    title: 'Sample Fashion Offer',
    description: 'Illustrative savings on selected fashion items.',
    status: 'Unverified',
    activity: 'Not yet checked',
    type: 'coupon',
    code: 'AJIODEMO',
    conditions: 'Sample terms. Eligibility depends on the selected items.',
    merchantUrl: 'https://www.ajio.com/',
  },
  {
    id: 'zomato-dining',
    store: 'Zomato',
    logo: 'zomato',
    discount: 'Up to 25% OFF',
    title: 'Sample Dining Offer',
    description: 'Illustrative savings on selected restaurant orders.',
    status: 'Unverified',
    activity: 'Not yet checked',
    type: 'coupon',
    code: 'ZOMATODEMO',
    conditions: 'Sample terms. Restaurant eligibility may vary.',
    merchantUrl: 'https://www.zomato.com/',
  },
  {
    id: 'nykaa-beauty',
    store: 'Nykaa',
    logo: 'nykaa',
    discount: 'Up to 20% OFF',
    title: 'Sample Beauty Offer',
    description: 'Illustrative savings on selected beauty products.',
    status: 'Unverified',
    activity: 'Not yet checked',
    type: 'coupon',
    code: 'NYKAADEMO',
    conditions: 'Sample terms. Eligibility depends on the selected products.',
    merchantUrl: 'https://www.nykaa.com/',
  },
];

export const sampleCatalogue = [...latestOffers, ...fashionOffers, ...foodOffers, ...electronicsOffers, ...trendingOffers, ...additionalOffers];
