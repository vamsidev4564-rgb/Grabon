import Link from 'next/link';
import CategoryGrid from './category-grid';

export default function ExploreCategories() {
  return (
    <section id="categories" className="explore-categories" aria-labelledby="categories-title" tabIndex={-1}>
      <div className="category-container">
        <div className="category-heading">
          <h2 id="categories-title">Explore Categories</h2>
          <Link className="text-link" href="/categories">All Categories</Link>
        </div>
        <CategoryGrid compact />
      </div>
    </section>
  );
}
