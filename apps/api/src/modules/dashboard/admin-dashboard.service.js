const Store = require('../stores/store.model');
const Category = require('../categories/category.model');
const Coupon = require('../coupons/coupon.model');
const CouponReport = require('../reports/coupon-report.model');

async function getRecentAdminCoupons(limit = 10) {
  return Coupon.find({ isDeleted: false })
    .select('title couponType discountText status verificationStatus expiryDate createdAt storeId')
    .sort({ createdAt: -1, _id: -1 })
    .limit(limit)
    .lean();
}

async function getExpiringAdminCoupons(days = 7, now = new Date()) {
  const expiresBy = new Date(now.getTime() + days * 24 * 60 * 60 * 1000);
  return Coupon.aggregate([
    { $match: { isDeleted: false, status: 'published', expiryDate: { $gte: now, $lte: expiresBy } } },
    { $lookup: {
      from: Store.collection.name, localField: 'storeId', foreignField: '_id',
      pipeline: [{ $match: { status: 'active', isDeleted: false } }, { $project: { name: 1, slug: 1 } }],
      as: 'store',
    } },
    { $unwind: '$store' },
    { $sort: { expiryDate: 1, _id: 1 } },
    { $project: {
      _id: 0, couponId: { $toString: '$_id' }, title: 1, couponType: 1, discountText: 1,
      verificationStatus: 1, expiryDate: 1,
      store: { id: { $toString: '$store._id' }, name: '$store.name', slug: '$store.slug' },
    } },
  ]);
}

async function getRecentAdminReports(limit = 10) {
  return CouponReport.find({})
    .select('couponId reason message status reviewedAt createdAt updatedAt')
    .populate('couponId', 'title')
    .sort({ createdAt: -1, _id: -1 })
    .limit(limit)
    .lean();
}

async function getAdminDashboardSummary(now = new Date()) {
  const liveRecords = { isDeleted: false };
  const [
    totalStores, activeStores, totalCategories, totalCoupons, publishedCoupons,
    verifiedCoupons, unverifiedCoupons, expiredCoupons, pendingReports,
  ] = await Promise.all([
    Store.countDocuments(liveRecords),
    Store.countDocuments({ ...liveRecords, status: 'active' }),
    Category.countDocuments(liveRecords),
    Coupon.countDocuments(liveRecords),
    Coupon.countDocuments({ ...liveRecords, status: 'published' }),
    Coupon.countDocuments({ ...liveRecords, verificationStatus: 'verified' }),
    Coupon.countDocuments({ ...liveRecords, verificationStatus: 'unverified' }),
    Coupon.countDocuments({ ...liveRecords, status: 'published', expiryDate: { $lt: now } }),
    CouponReport.countDocuments({ status: 'pending' }),
  ]);

  return {
    totalStores, activeStores, totalCategories, totalCoupons,
    publishedCoupons, verifiedCoupons, unverifiedCoupons, expiredCoupons, pendingReports,
  };
}

module.exports = { getAdminDashboardSummary, getRecentAdminCoupons, getExpiringAdminCoupons, getRecentAdminReports };
