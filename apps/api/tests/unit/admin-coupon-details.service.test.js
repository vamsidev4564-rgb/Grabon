const Coupon = require('../../src/modules/coupons/coupon.model');
const { getAdminCoupon } = require('../../src/modules/coupons/admin-coupon.service');

const id = '675abc123456789012345101';
afterEach(() => jest.restoreAllMocks());

test('explicitly selects the code for admin details and excludes deleted records by default', async () => {
  const coupon = { _id: id, couponCode: 'SAVE20' };
  const query = { select: jest.fn().mockReturnThis(), lean: jest.fn().mockResolvedValue(coupon) };
  jest.spyOn(Coupon, 'findOne').mockReturnValue(query);
  await expect(getAdminCoupon(id)).resolves.toBe(coupon);
  expect(Coupon.findOne).toHaveBeenCalledWith({ _id: id, isDeleted: false });
  expect(query.select).toHaveBeenCalledWith('+couponCode');
  query.lean.mockResolvedValue(null);
  await expect(getAdminCoupon(id, true)).resolves.toBeNull();
  expect(Coupon.findOne).toHaveBeenLastCalledWith({ _id: id });
});
