jest.mock('../../src/modules/coupons/admin-coupon.service', () => ({
  listAdminCoupons: jest.fn(), InvalidCouponReferenceError: class extends Error {},
}));
const { listAdminCoupons } = require('../../src/modules/coupons/admin-coupon.service');
const { listCoupons } = require('../../src/modules/coupons/admin-coupon.controller');
const { requireAdmin } = require('../../src/modules/admin/admin-auth.middleware');
const routes = require('../../src/modules/coupons/admin-coupon.routes');

async function callList(query) {
  const res = { set: jest.fn(), status: jest.fn().mockReturnThis(), json: jest.fn().mockReturnThis() };
  const next = jest.fn();
  await listCoupons({ query }, res, next);
  return { res, next };
}
beforeEach(() => jest.resetAllMocks());

test('protects the listing and returns pagination', async () => {
  const route = routes.stack.find((layer) => layer.route?.methods.get).route;
  expect(route.stack[0].handle).toBe(requireAdmin);
  const data = { coupons: [], pagination: { page: 1, limit: 20, total: 0, totalPages: 0 } };
  listAdminCoupons.mockResolvedValue(data);
  const { res } = await callList({});
  expect(listAdminCoupons).toHaveBeenCalledWith({ includeDeleted: false, page: 1, limit: 20 });
  expect(res.set).toHaveBeenCalledWith('Cache-Control', 'no-store');
  expect(res.status).toHaveBeenCalledWith(200);
  expect(res.json).toHaveBeenCalledWith({ success: true, data });
});

test('rejects invalid filters and sanitizes errors', async () => {
  expect((await callList({ expiry: 'bad' })).res.status).toHaveBeenCalledWith(400);
  expect(listAdminCoupons).not.toHaveBeenCalled();
  listAdminCoupons.mockRejectedValue(new Error('private details'));
  expect((await callList({})).next).toHaveBeenCalledWith(new Error('Coupon listing failed.'));
});
