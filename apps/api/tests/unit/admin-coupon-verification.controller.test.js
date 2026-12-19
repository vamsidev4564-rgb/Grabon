jest.mock('../../src/modules/coupons/admin-coupon.service', () => ({ updateCouponVerification: jest.fn() }));
const { updateCouponVerification } = require('../../src/modules/coupons/admin-coupon.service');
const { changeCouponVerification } = require('../../src/modules/coupons/admin-coupon.controller');
const { requireAdmin } = require('../../src/modules/admin/admin-auth.middleware');
const routes = require('../../src/modules/coupons/admin-coupon.routes');
const id = '675abc123456789012345101';

async function callVerification(body = { verificationStatus: 'verified' }, couponId = id) {
  const res = { set: jest.fn(), status: jest.fn().mockReturnThis(), json: jest.fn().mockReturnThis() };
  const next = jest.fn();
  await changeCouponVerification({ params: { id: couponId }, body, admin: { id: 'admin-id' } }, res, next);
  return { res, next };
}
beforeEach(() => jest.resetAllMocks());

test('protects the verification route and returns the updated coupon', async () => {
  const route = routes.stack.find((layer) => layer.route?.path === '/:id/verification').route;
  expect(route.methods.patch).toBe(true);
  expect(route.stack[0].handle).toBe(requireAdmin);
  const coupon = { verificationStatus: 'verified' };
  updateCouponVerification.mockResolvedValue(coupon);
  const { res } = await callVerification();
  expect(updateCouponVerification).toHaveBeenCalledWith(id, 'verified', 'admin-id');
  expect(res.set).toHaveBeenCalledWith('Cache-Control', 'no-store');
  expect(res.status).toHaveBeenCalledWith(200);
  expect(res.json).toHaveBeenCalledWith({ success: true, data: { coupon } });
});

test('validates requests and handles missing coupons and failures', async () => {
  expect((await callVerification({ verificationStatus: 'bad' })).res.status).toHaveBeenCalledWith(400);
  expect((await callVerification(undefined, 'bad')).res.status).toHaveBeenCalledWith(400);
  expect(updateCouponVerification).not.toHaveBeenCalled();
  updateCouponVerification.mockResolvedValueOnce(null);
  expect((await callVerification()).res.status).toHaveBeenCalledWith(404);
  updateCouponVerification.mockRejectedValueOnce(new Error('private details'));
  expect((await callVerification()).next).toHaveBeenCalledWith(new Error('Coupon verification change failed.'));
});
