const Coupon = require('./coupon.model');
const Store = require('../stores/store.model');
const CouponHistory = require('./coupon-history.model');
const { categoryTransaction, lockCategoryReferences } = require('../categories/category-transaction');
const { escapeRegex } = require('../../utils/escape-regex');

class InvalidCouponReferenceError extends Error {
  constructor(field) {
    super('Invalid ' + field + ' reference.');
    this.field = field;
  }
}
class InvalidCouponUpdateError extends Error {}

const HISTORY_FIELDS = [
  'couponCode', 'discountType', 'discountValue', 'discountText', 'minimumOrderValue',
  'maximumDiscount', 'expiryDate', 'storeId',
];

function historyChanges(coupon, previous, adminId) {
  return HISTORY_FIELDS.filter((field) => JSON.stringify(previous[field]) !== JSON.stringify(coupon.get(field)))
    .map((field) => {
      const entry = { couponId: coupon._id, changedField: field, changedBy: adminId };
      // Record code changes without duplicating the secret code in history.
      if (field !== 'couponCode') {
        entry.oldValue = previous[field] ?? null;
        entry.newValue = coupon.get(field) ?? null;
      }
      return entry;
    });
}

async function createAdminCoupon(data, adminId) {
  return categoryTransaction(async (session) => {
    if (!await lockCategoryReferences(data.categoryIds, session)) throw new InvalidCouponReferenceError('category');
    // Serialize with store deletion and status changes while creating the reference.
    const store = await Store.findOneAndUpdate(
      { _id: data.storeId, isDeleted: false }, { $inc: { __v: 1 } },
      { new: true, session, timestamps: false },
    );
    if (!store) throw new InvalidCouponReferenceError('store');

    const now = new Date();
    const coupon = {
      ...data, status: 'draft', usageCount: 0, createdBy: adminId, updatedBy: adminId,
      verifiedBy: data.verificationStatus === 'verified' ? adminId : null,
      lastVerifiedAt: data.verificationStatus === 'verified' ? now : null,
      featuredAt: data.isFeatured ? now : null,
    };
    const [created] = await Coupon.create([coupon], { session });
    return created;
  });
}

async function listAdminCoupons(options, now = new Date()) {
  const { search, storeId, categoryId, status, verificationStatus, couponType, expiry, includeDeleted, page, limit } = options;
  const filter = {};
  if (!includeDeleted) filter.isDeleted = false;
  if (storeId) filter.storeId = storeId;
  if (categoryId) filter.categoryIds = categoryId;
  if (status) filter.status = status;
  if (verificationStatus) filter.verificationStatus = verificationStatus;
  if (couponType) filter.couponType = couponType;
  if (expiry === 'active') filter.expiryDate = { $gte: now };
  if (expiry === 'expired') filter.expiryDate = { $lt: now };
  if (expiry === 'no_expiry') filter.expiryDate = null;
  if (search) {
    const match = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ title: match }, { description: match }];
  }
  const [coupons, total] = await Promise.all([
    Coupon.find(filter).select('-couponCode').sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit).limit(limit).lean(),
    Coupon.countDocuments(filter),
  ]);
  return { coupons, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } };
}

async function getAdminCoupon(id, includeDeleted = false) {
  const filter = { _id: id };
  if (!includeDeleted) filter.isDeleted = false;
  return Coupon.findOne(filter).select('+couponCode').lean();
}

async function updateAdminCoupon(id, changes, adminId) {
  try {
    return await categoryTransaction(async (session) => {
      const coupon = await Coupon.findOne({ _id: id, isDeleted: false }).select('+couponCode').session(session);
      if (!coupon) return null;
      const previous = Object.fromEntries(HISTORY_FIELDS.map((field) => [field, coupon.get(field)]));
      const wasFeatured = coupon.isFeatured;
      coupon.set(changes);
      coupon.updatedBy = adminId;
      if (changes.isFeatured !== undefined && changes.isFeatured !== wasFeatured) {
        coupon.featuredAt = changes.isFeatured ? new Date() : null;
      }
      await coupon.validate();

      const published = coupon.status === 'published';
      if (!await lockCategoryReferences(coupon.categoryIds.map(String), session, published)) {
        throw new InvalidCouponReferenceError('category');
      }
      const storeFilter = { _id: coupon.storeId, isDeleted: false };
      if (published) storeFilter.status = 'active';
      const store = await Store.findOneAndUpdate(
        storeFilter, { $inc: { __v: 1 } }, { new: true, session, timestamps: false },
      );
      if (!store) throw new InvalidCouponReferenceError('store');

      const history = historyChanges(coupon, previous, adminId);
      await coupon.save({ session });
      if (history.length) await CouponHistory.create(history, { session });
      return coupon;
    });
  } catch (error) {
    if (error.name === 'ValidationError') throw new InvalidCouponUpdateError('Invalid coupon details.');
    throw error;
  }
}

async function updateCouponStatus(id, status, adminId) {
  try {
    return await categoryTransaction(async (session) => {
      const coupon = await Coupon.findOne({ _id: id, isDeleted: false }).select('+couponCode').session(session);
      if (!coupon) return null;
      const previous = coupon.status;
      coupon.status = status;

      if (status === 'published') {
        await coupon.validate();
        if (!await lockCategoryReferences(coupon.categoryIds.map(String), session, true)) {
          throw new InvalidCouponReferenceError('category');
        }
        const store = await Store.findOneAndUpdate(
          { _id: coupon.storeId, status: 'active', isDeleted: false }, { $inc: { __v: 1 } },
          { new: true, session, timestamps: false },
        );
        if (!store) throw new InvalidCouponReferenceError('store');
      }

      if (previous === status) return coupon;
      coupon.updatedBy = adminId;
      await coupon.save({ session, validateBeforeSave: status === 'published' });
      await CouponHistory.create([{
        couponId: coupon._id, changedField: 'status', oldValue: previous, newValue: status, changedBy: adminId,
      }], { session });
      return coupon;
    });
  } catch (error) {
    if (error.name === 'ValidationError') throw new InvalidCouponUpdateError('Coupon is not valid for publishing.');
    throw error;
  }
}

async function updateCouponVerification(id, verificationStatus, adminId) {
  return categoryTransaction(async (session) => {
    const coupon = await Coupon.findOne({ _id: id, isDeleted: false }).select('+couponCode').session(session);
    if (!coupon) return null;
    const previous = coupon.verificationStatus;
    if (previous === 'unverified' && verificationStatus === 'unverified') return coupon;

    const history = [];
    if (previous !== verificationStatus) {
      history.push({
        couponId: coupon._id, changedField: 'verificationStatus',
        oldValue: previous, newValue: verificationStatus, changedBy: adminId,
      });
    }
    if (verificationStatus === 'verified') {
      const now = new Date();
      history.push({
        couponId: coupon._id, changedField: 'lastVerifiedAt',
        oldValue: coupon.lastVerifiedAt ?? null, newValue: now, changedBy: adminId,
      });
      coupon.lastVerifiedAt = now;
      coupon.verifiedBy = adminId;
    }
    // Keep the last successful verification details when marking unverified.
    coupon.verificationStatus = verificationStatus;
    coupon.updatedBy = adminId;
    await coupon.save({ session, validateBeforeSave: false });
    await CouponHistory.create(history, { session });
    return coupon;
  });
}

async function deleteAdminCoupon(id, adminId) {
  return categoryTransaction(async (session) => {
    const coupon = await Coupon.findOneAndUpdate(
      { _id: id, isDeleted: false },
      { $set: { isDeleted: true, deletedAt: new Date(), deletedBy: adminId, updatedBy: adminId } },
      { new: true, session },
    );
    if (!coupon) return null;
    await CouponHistory.create([{
      couponId: coupon._id, changedField: 'isDeleted', oldValue: false, newValue: true, changedBy: adminId,
    }], { session });
    return coupon;
  });
}

module.exports = {
  createAdminCoupon, listAdminCoupons, getAdminCoupon, updateAdminCoupon, updateCouponStatus, updateCouponVerification, deleteAdminCoupon,
  InvalidCouponReferenceError, InvalidCouponUpdateError,
};
