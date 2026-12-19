jest.mock('../../src/modules/coupons/admin-coupon.service', () => ({
  updateCouponStatus: jest.fn(),
  InvalidCouponReferenceError: class InvalidCouponReferenceError extends Error {},
  InvalidCouponUpdateError: class InvalidCouponUpdateError extends Error {},
}));
const { updateCouponStatus, InvalidCouponReferenceError, InvalidCouponUpdateError } =
  require('../../src/modules/coupons/admin-coupon.service');
const { changeCouponStatus } = require('../../src/modules/coupons/admin-coupon.controller');
const { requireAdmin } = require('../../src/modules/admin/admin-auth.middleware');
const routes = require('../../src/modules/coupons/admin-coupon.routes');
const id = '675abc123456789012345101';

async function callStatus(body = { status: 'published' }, couponId = id) {
  const res = { set: jest.fn(), status: jest.fn().mockReturnThis(), json: jest.fn().mockReturnThis() };
  const next = jest.fn();
  await changeCouponStatus({ params: { id: couponId }, body, admin: { id: 'admin-id' } }, res, next);
  return { res, next };
}
beforeEach(() => jest.resetAllMocks());

test('protects the status route and returns the updated coupon', async () => {
  const route = routes.stack.find((layer) => layer.route?.path === '/:id/status').route;
  expect(route.methods.patch).toBe(true);
  expect(route.stack[0].handle).toBe(requireAdmin);
  const coupon = { status: 'published' };
  updateCouponStatus.mockResolvedValue(coupon);
  const { res } = await callStatus();
  expect(updateCouponStatus).toHaveBeenCalledWith(id, 'published', 'admin-id');
  expect(res.status).toHaveBeenCalledWith(200);
  expect(res.json).toHaveBeenCalledWith({ success: true, data: { coupon } });
});

test('validates requests and handles missing coupons', async () => {
  expect((await callStatus({ status: 'bad' })).res.status).toHaveBeenCalledWith(400);
  expect((await callStatus({ status: 'draft' }, 'bad')).res.status).toHaveBeenCalledWith(400);
  expect(updateCouponStatus).not.toHaveBeenCalled();
  updateCouponStatus.mockResolvedValue(null);
  expect((await callStatus()).res.status).toHaveBeenCalledWith(404);
});

test('maps validation failures and sanitizes unexpected errors', async () => {
  for (const ErrorType of [InvalidCouponReferenceError, InvalidCouponUpdateError]) {
    updateCouponStatus.mockRejectedValueOnce(new ErrorType('Invalid.'));
    expect((await callStatus()).res.status).toHaveBeenCalledWith(400);
  }
  updateCouponStatus.mockRejectedValueOnce(new Error('private details'));
  expect((await callStatus()).next).toHaveBeenCalledWith(new Error('Coupon status change failed.'));
});
