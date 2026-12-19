const mongoose = require('mongoose');
const Coupon = require('./coupon.model');
const Store = require('../stores/store.model');
const Category = require('../categories/category.model');
const { getPublicCategory } = require('../categories/public-category.service');
const { escapeRegex } = require('../../utils/escape-regex');

const SORTS = {
  latest: { createdAt: -1, _id: -1 },
  featured: { isFeatured: -1, displayPriority: -1, featuredAt: -1, createdAt: -1, _id: -1 },
  discount_high_to_low: { discountValue: -1, createdAt: -1, _id: -1 },
};

function publicCouponMatch(now) {
  return {
    status: 'published', isDeleted: false, startDate: { $lte: now },
    $or: [{ expiryDate: null }, { expiryDate: { $gte: now } }],
  };
}

function activeStoreStages(searchPattern = null) {
  const storePipeline = [
    { $match: { status: 'active', isDeleted: false } },
  ];
  if (searchPattern) {
    storePipeline.push({ $match: { $expr: { $or: [
      { $regexMatch: { input: { $ifNull: ['$$offerTitle', ''] }, regex: searchPattern.source, options: 'i' } },
      { $regexMatch: { input: { $ifNull: ['$$offerDescription', ''] }, regex: searchPattern.source, options: 'i' } },
      { $regexMatch: { input: { $ifNull: ['$name', ''] }, regex: searchPattern.source, options: 'i' } },
    ] } } });
  }
  storePipeline.push({ $project: { name: 1, slug: 1, logoUrl: 1 } });

  return [
    { $lookup: {
      from: Store.collection.name, localField: 'storeId', foreignField: '_id',
      ...(searchPattern ? { let: { offerTitle: '$title', offerDescription: '$description' } } : {}),
      pipeline: storePipeline,
      as: 'store',
    } },
    { $unwind: '$store' },
  ];
}

function publicCouponFields() {
  return {
    _id: 0, id: { $toString: '$_id' }, title: 1, description: 1, couponType: 1,
    hasCode: { $and: [{ $eq: ['$couponType', 'code'] }, { $ne: [{ $ifNull: ['$couponCode', ''] }, ''] }] },
    discountType: 1, discountValue: 1, discountText: 1, currency: 1,
    verificationStatus: 1, lastVerifiedAt: 1, expiryDate: 1,
    verificationWarning: { $cond: [{ $eq: ['$verificationStatus', 'unverified'] }, 'Unverified — not yet tested', null] },
    store: { id: { $toString: '$store._id' }, name: '$store.name', slug: '$store.slug' },
  };
}

function publicCategoryStage() {
  return { $lookup: {
    from: Category.collection.name, localField: 'categoryIds', foreignField: '_id', as: 'categories',
    pipeline: [
      { $match: { status: 'active', isDeleted: false } },
      { $lookup: {
        from: Category.collection.name, localField: 'parentCategoryId', foreignField: '_id', as: 'parent',
        pipeline: [{ $match: { status: 'active', isDeleted: false, parentCategoryId: null } }, { $project: { _id: 1 } }],
      } },
      { $match: { $or: [{ parentCategoryId: null }, { 'parent.0': { $exists: true } }] } },
      { $project: { _id: 0, id: { $toString: '$_id' }, name: 1, slug: 1 } },
    ],
  } };
}

async function getPublicCoupon(id, now = new Date()) {
  const [coupon] = await Coupon.aggregate([
    { $match: { ...publicCouponMatch(now), _id: new mongoose.Types.ObjectId(id) } },
    ...activeStoreStages(), publicCategoryStage(),
    { $project: {
      ...publicCouponFields(), minimumOrderValue: 1, maximumDiscount: 1, startDate: 1,
      eligibility: { customerType: 1, paymentMethods: 1, applicableProducts: 1, locations: 1 },
      termsAndConditions: 1, bannerImageUrl: 1, sourceType: 1, sourceUrl: 1, isFeatured: 1,
      store: { id: { $toString: '$store._id' }, name: '$store.name', slug: '$store.slug', logoUrl: '$store.logoUrl' },
      categories: 1,
    } },
  ]);
  return coupon || null;
}

async function listPublicCoupons(options, now = new Date()) {
  const { search, storeId, categoryId, couponType, discountType, verificationStatus, sort, page, limit } = options;
  const { excludeCouponId } = options;
  const storeIds = options.storeIds || (storeId ? [storeId] : []);
  const categoryIds = options.categoryIds || (categoryId ? [categoryId] : []);
  const empty = () => ({ coupons: [], pagination: { page, limit, total: 0, totalPages: 0 } });
  // A child is public only when its parent is public as well.
  if (categoryIds.length) {
    const publicCategories = await Promise.all(categoryIds.map((id) => getPublicCategory(id)));
    if (publicCategories.some((category) => !category)) return empty();
  }

  const match = publicCouponMatch(now);
  if (excludeCouponId) match._id = { $ne: new mongoose.Types.ObjectId(excludeCouponId) };
  if (storeIds.length) match.storeId = { $in: storeIds.map((id) => new mongoose.Types.ObjectId(id)) };
  if (categoryIds.length) match.categoryIds = { $in: categoryIds.map((id) => new mongoose.Types.ObjectId(id)) };
  if (couponType) match.couponType = couponType;
  if (discountType) match.discountType = discountType;
  if (verificationStatus) match.verificationStatus = verificationStatus;
  const searchPattern = search ? new RegExp(escapeRegex(search), 'i') : null;
  if (searchPattern) {
    // Keep title and description matches inspectable while allowing store-name matches through to the lookup.
    match.$and = [{ $or: [
      { title: searchPattern }, { description: searchPattern }, { _id: { $exists: true } },
    ] }];
  }

  // Join before pagination and counting so unavailable stores never affect totals.
  // Search the joined store name as well as the offer text before pagination and counting.
  const listingStages = [{ $match: match }, ...activeStoreStages(searchPattern)];
  const [result] = await Coupon.aggregate([
    ...listingStages,
    { $facet: {
      coupons: [
        { $sort: SORTS[sort] }, { $skip: (page - 1) * limit }, { $limit: limit },
        { $project: publicCouponFields() },
      ],
      count: [{ $count: 'total' }],
    } },
  ]);
  const total = result?.count[0]?.total || 0;
  return { coupons: result?.coupons || [], pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } };
}

module.exports = { listPublicCoupons, getPublicCoupon, publicCouponMatch, activeStoreStages };
