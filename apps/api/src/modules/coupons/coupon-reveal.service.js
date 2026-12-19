const mongoose = require('mongoose');
const Coupon = require('./coupon.model');
const ActivityEvent = require('../analytics/activity-event.model');
const { publicCouponMatch, activeStoreStages } = require('./public-coupon.service');

async function findRevealableCoupon(id, now = new Date()) {
  const [coupon] = await Coupon.aggregate([
    { $match: {
      ...publicCouponMatch(now), _id: new mongoose.Types.ObjectId(id),
      couponType: 'code', couponCode: { $type: 'string', $ne: '' },
    } },
    ...activeStoreStages(),
    { $project: { _id: 1, storeId: 1, couponCode: 1 } },
  ]);
  return coupon || null;
}

async function recordCouponReveal(coupon, sessionId) {
  // Trending counts distinct session hashes per coupon and event type in its time window.
  return ActivityEvent.create({ couponId: coupon._id, storeId: coupon.storeId, sessionId, eventType: 'coupon_reveal' });
}

module.exports = { findRevealableCoupon, recordCouponReveal };
