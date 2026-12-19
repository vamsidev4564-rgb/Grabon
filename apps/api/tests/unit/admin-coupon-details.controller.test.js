jest.mock('../../src/modules/coupons/admin-coupon.service', () => ({ getAdminCoupon: jest.fn() }));
const { getAdminCoupon } = require('../../src/modules/coupons/admin-coupon.service');
const { getCoupon } = require('../../src/modules/coupons/admin-coupon.controller');
const { requireAdmin } = require('../../src/modules/admin/admin-auth.middleware');
const routes = require('../../src/modules/coupons/admin-coupon.routes');
const id = '675abc123456789012345101';

async function callDetails(couponId = id, query = {}) {
  const res = { set: jest.fn(), status: jest.fn().mockReturnThis(), json: jest.fn().mockReturnThis() };
  const next = jest.fn();
  await getCoupon({ params: { id: couponId }, query }, res, next);
  return { res, next };
}
beforeEach(() => jest.resetAllMocks());

test('protects complete coupon details and disables caching', async () => {
  const route = routes.stack.find((layer) => layer.route?.path === '/:id').route;
  expect(route.methods.get).toBe(true);
  expect(route.stack[0].handle).toBe(requireAdmin);
  const coupon = { _id: id, couponCode: 'SAVE20' };
  getAdminCoupon.mockResolvedValue(coupon);
  const { res } = await callDetails(id.toUpperCase(), { includeDeleted: 'true' });
  expect(getAdminCoupon).toHaveBeenCalledWith(id, true);
  expect(res.set).toHaveBeenCalledWith('Cache-Control', 'no-store');
  expect(res.status).toHaveBeenCalledWith(200);
  expect(res.json).toHaveBeenCalledWith({ success: true, data: { coupon } });
});

test('validates requests and returns 404 for missing coupons', async () => {
  expect((await callDetails('bad')).res.status).toHaveBeenCalledWith(400);
  expect((await callDetails(id, { includeDeleted: 'yes' })).res.status).toHaveBeenCalledWith(400);
  expect(getAdminCoupon).not.toHaveBeenCalled();
  getAdminCoupon.mockResolvedValue(null);
  expect((await callDetails()).res.status).toHaveBeenCalledWith(404);
  expect(getAdminCoupon).toHaveBeenCalledWith(id, false);
});

test('sanitizes database failures', async () => {
  getAdminCoupon.mockRejectedValue(new Error('private details'));
  expect((await callDetails()).next).toHaveBeenCalledWith(new Error('Coupon lookup failed.'));
});
