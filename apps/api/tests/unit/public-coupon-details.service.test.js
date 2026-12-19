const Coupon = require('../../src/modules/coupons/coupon.model');
const { getPublicCoupon, publicCouponMatch } = require('../../src/modules/coupons/public-coupon.service');

const id = '675abc123456789012345101';
const now = new Date('2026-12-15T12:00:00Z');
afterEach(() => jest.restoreAllMocks());

test('uses public availability rules and joins only active stores and categories', async () => {
  const coupon = { id, title: 'Offer', hasCode: true };
  jest.spyOn(Coupon, 'aggregate').mockResolvedValue([coupon]);
  await expect(getPublicCoupon(id, now)).resolves.toEqual(coupon);
  const pipeline = Coupon.aggregate.mock.calls[0][0];
  expect(pipeline[0].$match).toMatchObject(publicCouponMatch(now));
  expect(pipeline[0].$match._id.toString()).toBe(id);
  expect(pipeline[1].$lookup.pipeline[0]).toEqual({ $match: { status: 'active', isDeleted: false } });
  expect(pipeline[2]).toEqual({ $unwind: '$store' });
  const categories = pipeline[3].$lookup.pipeline;
  expect(categories[0]).toEqual({ $match: { status: 'active', isDeleted: false } });
  expect(categories[1].$lookup.pipeline[0]).toEqual({
    $match: { status: 'active', isDeleted: false, parentCategoryId: null },
  });
  expect(categories[2].$match.$or).toEqual([{ parentCategoryId: null }, { 'parent.0': { $exists: true } }]);
});

test('projects customer details without codes, audit data or the direct merchant destination', async () => {
  jest.spyOn(Coupon, 'aggregate').mockResolvedValue([]);
  await expect(getPublicCoupon(id, now)).resolves.toBeNull();
  const projection = Coupon.aggregate.mock.calls[0][0].at(-1).$project;
  expect(projection).toMatchObject({
    minimumOrderValue: 1, maximumDiscount: 1, startDate: 1, termsAndConditions: 1,
    bannerImageUrl: 1, sourceType: 1, sourceUrl: 1, categories: 1,
    eligibility: { customerType: 1, paymentMethods: 1, applicableProducts: 1, locations: 1 },
    verificationWarning: { $cond: [{ $eq: ['$verificationStatus', 'unverified'] }, 'Unverified — not yet tested', null] },
  });
  expect(projection).toHaveProperty('hasCode');
  for (const field of ['couponCode', 'createdBy', 'updatedBy', 'verifiedBy', 'deletedBy', 'destinationUrl',
    'history', 'usageCount', 'isDeleted']) {
    expect(projection).not.toHaveProperty(field);
  }
});
