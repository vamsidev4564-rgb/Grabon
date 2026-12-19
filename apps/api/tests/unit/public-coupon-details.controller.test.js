jest.mock('../../src/modules/coupons/public-coupon.service', () => ({ getPublicCoupon: jest.fn() }));
const { getPublicCoupon } = require('../../src/modules/coupons/public-coupon.service');
const { getCoupon } = require('../../src/modules/coupons/public-coupon.controller');
const routes = require('../../src/modules/coupons/public-coupon.routes');
const id = '675abc123456789012345101';

async function callGet(couponId = id) {
  const res = { set: jest.fn(), status: jest.fn().mockReturnThis(), json: jest.fn().mockReturnThis() };
  const next = jest.fn();
  await getCoupon({ params: { id: couponId } }, res, next);
  return { res, next };
}
beforeEach(() => jest.resetAllMocks());

test('serves details on the public route without caching', async () => {
  expect(routes.stack.find((layer) => layer.route?.path === '/:id').route.methods.get).toBe(true);
  const coupon = { id, hasCode: true, verificationStatus: 'unverified' };
  getPublicCoupon.mockResolvedValue(coupon);
  const { res } = await callGet();
  expect(getPublicCoupon).toHaveBeenCalledWith(id);
  expect(res.set).toHaveBeenCalledWith('Cache-Control', 'no-store');
  expect(res.status).toHaveBeenCalledWith(200);
  expect(res.json).toHaveBeenCalledWith({ success: true, data: { coupon } });
});

test('returns 404 for invalid or unavailable coupons and sanitizes errors', async () => {
  expect((await callGet('bad')).res.status).toHaveBeenCalledWith(404);
  expect(getPublicCoupon).not.toHaveBeenCalled();
  getPublicCoupon.mockResolvedValueOnce(null);
  expect((await callGet()).res.status).toHaveBeenCalledWith(404);
  getPublicCoupon.mockRejectedValueOnce(new Error('private database details'));
  expect((await callGet()).next).toHaveBeenCalledWith(new Error('Public coupon lookup failed.'));
});
