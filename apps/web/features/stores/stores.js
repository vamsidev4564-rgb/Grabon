import { sampleCatalogue } from '../coupons/sample-catalogue';

// Stitch store names provide prebuilt route params and metadata fallbacks.
// The public directory and offer data load from the API.
export const stores = [
  { slug: 'amazon', name: 'Amazon', logo: 'amazon' },
  { slug: 'flipkart', name: 'Flipkart', logo: 'flipkart' },
  { slug: 'myntra', name: 'Myntra', logo: 'myntra' },
  { slug: 'ajio', name: 'AJIO', logo: 'ajio' },
  { slug: 'swiggy', name: 'Swiggy', logo: 'swiggy' },
  { slug: 'zomato', name: 'Zomato', logo: 'zomato' },
  { slug: 'nykaa', name: 'Nykaa', logo: 'nykaa' },
  { slug: 'makemytrip', name: 'MakeMyTrip', logo: 'makemytrip' },
];

export function getStore(slug) {
  return stores.find((store) => store.slug === slug);
}

export function getStoreOffers(store) {
  return sampleCatalogue.filter((offer) => offer.logo === store.logo);
}
