import CategoryGrid from '../../features/categories/category-grid';

export const metadata = {
  title: 'Categories | SmartDeals',
  description: 'Browse SmartDeals offers by shopping category, from fashion and electronics to food, travel, and more.',
};

export default function CategoriesPage() {
  return (
    <main id="main-content" className="page-shell category-page">
      <h1>All Categories</h1>
      <p>Browse offers by category.</p>
      <CategoryGrid />
    </main>
  );
}
