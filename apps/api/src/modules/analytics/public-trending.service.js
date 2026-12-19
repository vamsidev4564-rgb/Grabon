const mongoose = require('mongoose');
const Coupon = require('../coupons/coupon.model');
const { getPublicCategory } = require('../categories/public-category.service');
const { countUniqueActivity } = require('./activity-event.service');
const { publicCouponMatch, activeStoreStages } = require('../coupons/public-coupon.service');

const TRENDING_PERIOD_MS = 7 * 24 * 60 * 60 * 1000;

async function listPublicTrending({ limit, categoryId, storeId }, now = new Date()) {
  const since = new Date(now.getTime() - TRENDING_PERIOD_MS);
  if (categoryId && !await getPublicCategory(categoryId)) return { coupons: [], period: 'last_7_days' };

  const counts = await countUniqueActivity({ since, until: now });
  if (!counts.size) return { coupons: [], period: 'last_7_days' };

  const match = { ...publicCouponMatch(now), _id: { $in: [...counts.keys()].map((id) => new mongoose.Types.ObjectId(id)) } };
  if (storeId) match.storeId = new mongoose.Types.ObjectId(storeId);
  if (categoryId) match.categoryIds = new mongoose.Types.ObjectId(categoryId);

  const availableCoupons = await Coupon.aggregate([
    { $match: match }, ...activeStoreStages(),
    { $project: {
      _id: 1, title: 1, discountText: 1, verificationStatus: 1, createdAt: 1,
      store: { name: '$store.name' },
    } },
  ]);

  const coupons = availableCoupons.map((coupon) => {
    const activity = counts.get(String(coupon._id));
    return {
      couponId: String(coupon._id), title: coupon.title, discountText: coupon.discountText,
      storeName: coupon.store.name, verificationStatus: coupon.verificationStatus,
      ...(coupon.verificationStatus === 'unverified' && { verificationWarning: 'Unverified — not yet tested' }),
      trendingScore: activity.trendingScore, lastActivityAt: activity.lastActivityAt,
      createdAt: coupon.createdAt,
    };
  });
  coupons.sort((first, second) => second.trendingScore - first.trendingScore
    || second.lastActivityAt - first.lastActivityAt
    || second.createdAt - first.createdAt
    || first.couponId.localeCompare(second.couponId));

  return {
    coupons: coupons.slice(0, limit).map(({ createdAt, ...coupon }) => coupon),
    period: 'last_7_days',
  };
}

module.exports = { listPublicTrending, TRENDING_PERIOD_MS };
