// Stitch category names provide prebuilt route params and metadata fallbacks.
// The public directory and category data load from the API.
export const categories = [
  { slug: 'electronics', name: 'Electronics' },
  { slug: 'fashion', name: 'Fashion' },
  { slug: 'food-and-dining', name: 'Food & Dining' },
  { slug: 'grocery', name: 'Grocery' },
  { slug: 'beauty', name: 'Beauty' },
  { slug: 'travel', name: 'Travel' },
  { slug: 'entertainment', name: 'Entertainment' },
  { slug: 'home-and-kitchen', name: 'Home & Kitchen' },
];

export function getCategory(slug) {
  return categories.find((category) => category.slug === slug);
}
