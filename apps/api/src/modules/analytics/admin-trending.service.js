const mongoose = require('mongoose');
const Coupon = require('../coupons/coupon.model');
const Store = require('../stores/store.model');
const { countUniqueActivity } = require('./activity-event.service');
const { TRENDING_PERIOD_MS } = require('./public-trending.service');

async function listAdminTrending(now = new Date()) {
  const counts = await countUniqueActivity({ since: new Date(now.getTime() - TRENDING_PERIOD_MS), until: now });
  if (!counts.size) return { coupons: [], period: 'last_7_days' };

  const couponsWithActivity = await Coupon.aggregate([
    { $match: { _id: { $in: [...counts.keys()].map((id) => new mongoose.Types.ObjectId(id)) } } },
    { $lookup: {
      from: Store.collection.name, localField: 'storeId', foreignField: '_id',
      pipeline: [{ $project: { name: 1 } }], as: 'store',
    } },
    { $unwind: { path: '$store', preserveNullAndEmptyArrays: true } },
    { $project: { _id: 1, title: 1, status: 1, isDeleted: 1, createdAt: 1, storeName: '$store.name' } },
  ]);

  const coupons = couponsWithActivity.map((coupon) => {
    const activity = counts.get(String(coupon._id));
    return {
      couponId: String(coupon._id), title: coupon.title,
      uniqueReveals: activity.uniqueReveals,
      uniqueMerchantClicks: activity.uniqueMerchantClicks,
      trendingScore: activity.trendingScore,
      lastActivityAt: activity.lastActivityAt,
      rank: 0,
      status: coupon.status,
      isDeleted: coupon.isDeleted,
      ...(coupon.storeName && { storeName: coupon.storeName }),
      createdAt: coupon.createdAt,
    };
  });
  coupons.sort((first, second) => second.trendingScore - first.trendingScore
    || second.lastActivityAt - first.lastActivityAt
    || second.createdAt - first.createdAt
    || first.couponId.localeCompare(second.couponId));

  return {
    coupons: coupons.map(({ createdAt, ...coupon }, index) => ({ ...coupon, rank: index + 1 })),
    period: 'last_7_days',
  };
}

module.exports = { listAdminTrending };
