jest.mock('../../src/modules/coupons/admin-coupon.service', () => ({
  createAdminCoupon: jest.fn(),
  InvalidCouponReferenceError: class InvalidCouponReferenceError extends Error {},
}));
const { createAdminCoupon, InvalidCouponReferenceError } = require('../../src/modules/coupons/admin-coupon.service');
const { createCoupon } = require('../../src/modules/coupons/admin-coupon.controller');
const { requireAdmin } = require('../../src/modules/admin/admin-auth.middleware');
const routes = require('../../src/modules/coupons/admin-coupon.routes');

const id = '675abc123456789012345101';
const body = {
  title: 'Offer', description: 'Selected products', couponType: 'deal', storeId: id, categoryIds: [id],
  discountType: 'flat', discountValue: 500, discountText: '₹500 OFF',
  destinationUrl: 'https://example.com', startDate: '2026-12-07T00:00:00Z',
};
async function callCreate(input = body) {
  const res = { set: jest.fn(), status: jest.fn().mockReturnThis(), json: jest.fn().mockReturnThis() };
  const next = jest.fn();
  await createCoupon({ body: input, admin: { id: 'admin-id' } }, res, next);
  return { res, next };
}
beforeEach(() => jest.resetAllMocks());

test('protects creation and returns the created coupon to the admin', async () => {
  const route = routes.stack.find((layer) => layer.route?.methods.post).route;
  expect(route.stack[0].handle).toBe(requireAdmin);
  const coupon = { title: 'Offer' };
  createAdminCoupon.mockResolvedValue(coupon);
  const { res } = await callCreate();
  expect(createAdminCoupon).toHaveBeenCalledWith(expect.objectContaining({ title: 'Offer', couponType: 'deal' }), 'admin-id');
  expect(res.status).toHaveBeenCalledWith(201);
  expect(res.json).toHaveBeenCalledWith({ success: true, data: { coupon } });
});

test('rejects invalid input and maps reference errors', async () => {
  expect((await callCreate({ ...body, status: 'published' })).res.status).toHaveBeenCalledWith(400);
  expect(createAdminCoupon).not.toHaveBeenCalled();
  createAdminCoupon.mockRejectedValue(new InvalidCouponReferenceError('Invalid reference.'));
  expect((await callCreate()).res.status).toHaveBeenCalledWith(400);
});

test('sanitizes unexpected failures', async () => {
  createAdminCoupon.mockRejectedValue(new Error('private details'));
  expect((await callCreate()).next).toHaveBeenCalledWith(new Error('Coupon creation failed.'));
});
