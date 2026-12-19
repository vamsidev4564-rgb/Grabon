import EditorialDeals from './editorial-deals';

export default function FashionDeals() {
  return (
    <EditorialDeals
      id="fashion-deals"
      title="Fashion & Lifestyle"
      categorySlug="fashion"
      image={{ src: '/images/fashion-promo.jpg', alt: 'Folded apparel, white sneakers and sunglasses', width: 1200, height: 896 }}
      captionLabel="Seasonal Picks"
      captionTitle="Curated Style & Beauty Savings"
    />
  );
}
