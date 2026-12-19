import HomeHero from '../components/home-hero';
import FeaturedCampaign from '../components/featured-campaign';
import WhySmartDeals from '../components/why-smartdeals';
import ExploreCategories from '../features/categories/explore-categories';
import LiveTrendingDeals from '../features/coupons/live-trending-deals';
import LatestDeals from '../features/coupons/latest-deals';
import FashionDeals from '../features/coupons/fashion-deals';
import FoodDeals from '../features/coupons/food-deals';
import ElectronicsDeals from '../features/coupons/electronics-deals';
import PopularStores from '../features/stores/popular-stores';

export default function HomePage() {
  return (
    <main id="main-content">
      <HomeHero />
      <ExploreCategories />
      <FeaturedCampaign />
      <LiveTrendingDeals />
      <PopularStores />
      <LatestDeals />
      <FashionDeals />
      <FoodDeals />
      <ElectronicsDeals />
      <WhySmartDeals />
    </main>
  );
}
