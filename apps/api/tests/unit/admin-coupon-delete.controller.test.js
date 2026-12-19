jest.mock('../../src/modules/coupons/admin-coupon.service', () => ({ deleteAdminCoupon: jest.fn() }));
const { deleteAdminCoupon } = require('../../src/modules/coupons/admin-coupon.service');
const { deleteCoupon } = require('../../src/modules/coupons/admin-coupon.controller');
const { requireAdmin } = require('../../src/modules/admin/admin-auth.middleware');
const routes = require('../../src/modules/coupons/admin-coupon.routes');

const id = '675abc123456789012345101';
async function callDelete(couponId = id) {
  const res = { set: jest.fn(), status: jest.fn().mockReturnThis(), json: jest.fn().mockReturnThis() };
  const next = jest.fn();
  await deleteCoupon({ params: { id: couponId }, admin: { id: 'admin-id' } }, res, next);
  return { res, next };
}
beforeEach(() => jest.resetAllMocks());

test('protects the route and returns a confirmation without coupon data', async () => {
  const route = routes.stack.find((layer) => layer.route?.methods.delete).route;
  expect(route.path).toBe('/:id');
  expect(route.stack[0].handle).toBe(requireAdmin);
  deleteAdminCoupon.mockResolvedValue({ _id: id, couponCode: 'SECRET' });
  const { res } = await callDelete();
  expect(deleteAdminCoupon).toHaveBeenCalledWith(id, 'admin-id');
  expect(res.set).toHaveBeenCalledWith('Cache-Control', 'no-store');
  expect(res.status).toHaveBeenCalledWith(200);
  expect(res.json).toHaveBeenCalledWith({ success: true, message: 'Coupon deleted successfully.' });
});

test('rejects invalid IDs and missing or already-deleted coupons', async () => {
  expect((await callDelete('invalid')).res.status).toHaveBeenCalledWith(400);
  expect(deleteAdminCoupon).not.toHaveBeenCalled();
  deleteAdminCoupon.mockResolvedValue(null);
  expect((await callDelete()).res.status).toHaveBeenCalledWith(404);
});

test('sanitizes database errors', async () => {
  deleteAdminCoupon.mockRejectedValue(new Error('private details'));
  expect((await callDelete()).next).toHaveBeenCalledWith(new Error('Coupon deletion failed.'));
});
