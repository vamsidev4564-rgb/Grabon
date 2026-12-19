const mongoose = require('mongoose');
const Coupon = require('../coupons/coupon.model');
const Store = require('../stores/store.model');
const CouponReport = require('./coupon-report.model');
const { categoryTransaction } = require('../categories/category-transaction');
const { publicCouponMatch } = require('../coupons/public-coupon.service');

class DuplicateCouponReportError extends Error {}

async function submitCouponReport({ couponId, sessionId, reason, message }, now = new Date()) {
  return categoryTransaction(async (session) => {
    // Writing the coupon serializes submissions for the same coupon in concurrent transactions.
    const coupon = await Coupon.findOneAndUpdate(
      { ...publicCouponMatch(now), _id: new mongoose.Types.ObjectId(couponId) },
      { $inc: { __v: 1 } },
      { new: true, session, timestamps: false },
    );
    if (!coupon) return null;

    const store = await Store.findOneAndUpdate(
      { _id: coupon.storeId, status: 'active', isDeleted: false },
      { $inc: { __v: 1 } },
      { new: true, session, timestamps: false },
    );
    if (!store) return null;

    const cutoff = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    const duplicate = await CouponReport.exists({
      couponId: coupon._id, sessionId, createdAt: { $gte: cutoff, $lte: now },
    }).session(session);
    if (duplicate) throw new DuplicateCouponReportError('A report for this coupon was already submitted recently.');

    const [report] = await CouponReport.create([{
      couponId: coupon._id, sessionId, reason, message, status: 'pending',
    }], { session });
    return report;
  });
}

module.exports = { submitCouponReport, DuplicateCouponReportError };
