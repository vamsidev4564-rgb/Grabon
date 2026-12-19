const ActivityEvent = require('./activity-event.model');

const EVENT_TYPES = ['coupon_reveal', 'merchant_click'];

async function countUniqueActivity({ since, until = new Date(), couponIds } = {}) {
  if (!(since instanceof Date) || !Number.isFinite(since.getTime())
    || !(until instanceof Date) || !Number.isFinite(until.getTime()) || since > until) {
    throw new TypeError('A valid activity time window is required.');
  }
  if (couponIds && couponIds.length === 0) return new Map();

  const match = { eventType: { $in: EVENT_TYPES }, createdAt: { $gte: since, $lte: until } };
  if (couponIds) match.couponId = { $in: couponIds };
  const rows = await ActivityEvent.aggregate([
    { $match: match },
    // Deduplicate within the requested period by coupon, event type, and opaque session hash.
    { $group: {
      _id: { couponId: '$couponId', eventType: '$eventType', sessionId: '$sessionId' },
      lastActivityAt: { $max: '$createdAt' },
    } },
    { $group: {
      _id: { couponId: '$_id.couponId', eventType: '$_id.eventType' },
      uniqueSessions: { $sum: 1 }, lastActivityAt: { $max: '$lastActivityAt' },
    } },
  ]);

  const counts = new Map();
  for (const row of rows) {
    const couponId = String(row._id.couponId);
    if (!counts.has(couponId)) {
      counts.set(couponId, { uniqueReveals: 0, uniqueMerchantClicks: 0, trendingScore: 0, lastActivityAt: null });
    }
    const count = counts.get(couponId);
    if (row._id.eventType === 'coupon_reveal') count.uniqueReveals = row.uniqueSessions;
    if (row._id.eventType === 'merchant_click') count.uniqueMerchantClicks = row.uniqueSessions;
    if (!count.lastActivityAt || row.lastActivityAt > count.lastActivityAt) count.lastActivityAt = row.lastActivityAt;
    count.trendingScore = count.uniqueReveals + count.uniqueMerchantClicks;
  }
  return counts;
}

module.exports = { countUniqueActivity, EVENT_TYPES };
