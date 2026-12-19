const Coupon = require('../../src/modules/coupons/coupon.model');
const ActivityEvent = require('../../src/modules/analytics/activity-event.model');
const { findRevealableCoupon, recordCouponReveal } = require('../../src/modules/coupons/coupon-reveal.service');
const { publicCouponMatch } = require('../../src/modules/coupons/public-coupon.service');

const id = '675abc123456789012345101';
const storeId = '675abc123456789012345102';
const sessionId = 'a'.repeat(64);
const now = new Date('2026-12-15T12:00:00Z');
afterEach(() => jest.restoreAllMocks());

test('only finds available code coupons belonging to active stores', async () => {
  const coupon = { _id: id, storeId, couponCode: 'SAVE20' };
  jest.spyOn(Coupon, 'aggregate').mockResolvedValue([coupon]);
  await expect(findRevealableCoupon(id, now)).resolves.toEqual(coupon);
  const pipeline = Coupon.aggregate.mock.calls[0][0];
  expect(pipeline[0].$match).toMatchObject({ ...publicCouponMatch(now), couponType: 'code', couponCode: { $type: 'string', $ne: '' } });
  expect(pipeline[0].$match._id.toString()).toBe(id);
  expect(pipeline[1].$lookup.pipeline[0]).toEqual({ $match: { status: 'active', isDeleted: false } });
  expect(pipeline[2]).toEqual({ $unwind: '$store' });
  expect(pipeline[3]).toEqual({ $project: { _id: 1, storeId: 1, couponCode: 1 } });
  Coupon.aggregate.mockResolvedValue([]);
  await expect(findRevealableCoupon(id, now)).resolves.toBeNull();
});

test('records a reveal with the session hash and no coupon code', async () => {
  jest.spyOn(ActivityEvent, 'create').mockResolvedValue({});
  await recordCouponReveal({ _id: id, storeId, couponCode: 'SAVE20' }, sessionId);
  expect(ActivityEvent.create).toHaveBeenCalledWith({ couponId: id, storeId, sessionId, eventType: 'coupon_reveal' });
});
