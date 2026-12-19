import EditorialDeals from './editorial-deals';

export default function ElectronicsDeals() {
  return (
    <EditorialDeals
      id="electronics-deals"
      title="Electronics & Gadgets"
      categorySlug="electronics"
      image={{ src: '/images/electronics-promo.jpg', alt: 'Laptop, headphones and smart speaker on a desk', width: 1200, height: 896 }}
      captionLabel="Tech & Audio"
      captionTitle="New Tech & Audio Offers"
      imageSide="right"
    />
  );
}
