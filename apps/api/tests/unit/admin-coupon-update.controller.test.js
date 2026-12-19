jest.mock('../../src/modules/coupons/admin-coupon.service', () => ({
  updateAdminCoupon: jest.fn(),
  InvalidCouponReferenceError: class InvalidCouponReferenceError extends Error {},
  InvalidCouponUpdateError: class InvalidCouponUpdateError extends Error {},
}));
const { updateAdminCoupon, InvalidCouponReferenceError, InvalidCouponUpdateError } =
  require('../../src/modules/coupons/admin-coupon.service');
const { updateCoupon } = require('../../src/modules/coupons/admin-coupon.controller');
const { requireAdmin } = require('../../src/modules/admin/admin-auth.middleware');
const routes = require('../../src/modules/coupons/admin-coupon.routes');
const id = '675abc123456789012345101';

async function callUpdate(body = { title: 'New' }, couponId = id) {
  const res = { set: jest.fn(), status: jest.fn().mockReturnThis(), json: jest.fn().mockReturnThis() };
  const next = jest.fn();
  await updateCoupon({ params: { id: couponId }, body, admin: { id: 'admin-id' } }, res, next);
  return { res, next };
}
beforeEach(() => jest.resetAllMocks());

test('protects updates and returns the updated coupon without caching', async () => {
  const route = routes.stack.find((layer) => layer.route?.methods.patch).route;
  expect(route.path).toBe('/:id');
  expect(route.stack[0].handle).toBe(requireAdmin);
  const coupon = { _id: id, title: 'New' };
  updateAdminCoupon.mockResolvedValue(coupon);
  const { res } = await callUpdate();
  expect(updateAdminCoupon).toHaveBeenCalledWith(id, { title: 'New' }, 'admin-id');
  expect(res.set).toHaveBeenCalledWith('Cache-Control', 'no-store');
  expect(res.status).toHaveBeenCalledWith(200);
  expect(res.json).toHaveBeenCalledWith({ success: true, data: { coupon } });
});

test('rejects invalid IDs and protected fields', async () => {
  expect((await callUpdate({}, 'bad')).res.status).toHaveBeenCalledWith(400);
  expect((await callUpdate({ status: 'published' })).res.status).toHaveBeenCalledWith(400);
  expect(updateAdminCoupon).not.toHaveBeenCalled();
});

test('maps missing coupons, validation errors and unexpected failures', async () => {
  updateAdminCoupon.mockResolvedValueOnce(null);
  expect((await callUpdate()).res.status).toHaveBeenCalledWith(404);
  for (const ErrorType of [InvalidCouponReferenceError, InvalidCouponUpdateError]) {
    updateAdminCoupon.mockRejectedValueOnce(new ErrorType('Invalid details.'));
    expect((await callUpdate()).res.status).toHaveBeenCalledWith(400);
  }
  updateAdminCoupon.mockRejectedValueOnce(new Error('private details'));
  expect((await callUpdate()).next).toHaveBeenCalledWith(new Error('Coupon update failed.'));
});
