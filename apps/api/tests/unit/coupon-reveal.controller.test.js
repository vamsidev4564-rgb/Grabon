jest.mock('../../src/modules/coupons/coupon-reveal.service', () => ({ findRevealableCoupon: jest.fn(), recordCouponReveal: jest.fn() }));
const { findRevealableCoupon, recordCouponReveal } = require('../../src/modules/coupons/coupon-reveal.service');
const { revealCoupon } = require('../../src/modules/coupons/coupon-reveal.controller');
const { hashAnonymousToken, ANONYMOUS_COOKIE_NAME } = require('../../src/modules/sessions/anonymous-session');
const routes = require('../../src/modules/coupons/public-coupon.routes');

const id = '675abc123456789012345101';
const coupon = { _id: id, storeId: '675abc123456789012345102', couponCode: 'SAVE20' };
async function callReveal(couponId = id, cookies = {}) {
  const res = { set: jest.fn(), cookie: jest.fn(), status: jest.fn().mockReturnThis(), json: jest.fn().mockReturnThis() };
  const next = jest.fn();
  await revealCoupon({ params: { id: couponId }, cookies }, res, next);
  return { res, next };
}
beforeEach(() => jest.resetAllMocks());

test('protects the route with a rate limiter and reveals after recording activity', async () => {
  const route = routes.stack.find((layer) => layer.route?.path === '/:id/reveal').route;
  expect(route.methods.post).toBe(true);
  expect(route.stack).toHaveLength(3);
  const token = 'A'.repeat(43);
  findRevealableCoupon.mockResolvedValue(coupon);
  recordCouponReveal.mockResolvedValue({});
  const { res } = await callReveal(id, { [ANONYMOUS_COOKIE_NAME]: token });
  expect(recordCouponReveal).toHaveBeenCalledWith(coupon, hashAnonymousToken(token));
  expect(res.cookie).not.toHaveBeenCalled();
  expect(res.set).toHaveBeenCalledWith('Cache-Control', 'no-store');
  expect(res.status).toHaveBeenCalledWith(200);
  expect(res.json).toHaveBeenCalledWith({ success: true, message: 'Coupon code revealed successfully', data: { couponId: id, couponCode: 'SAVE20' } });
});

test('creates a session for a valid reveal and rejects unavailable or invalid coupons', async () => {
  findRevealableCoupon.mockResolvedValueOnce(coupon).mockResolvedValueOnce(null);
  recordCouponReveal.mockResolvedValue({});
  const { res } = await callReveal();
  const token = res.cookie.mock.calls[0][1];
  expect(recordCouponReveal).toHaveBeenCalledWith(coupon, hashAnonymousToken(token));
  recordCouponReveal.mockClear();
  const unavailable = await callReveal();
  expect(unavailable.res.status).toHaveBeenCalledWith(404);
  expect(unavailable.res.cookie).not.toHaveBeenCalled();
  expect((await callReveal('bad')).res.status).toHaveBeenCalledWith(404);
  expect(recordCouponReveal).not.toHaveBeenCalled();
});

test('does not return a code when activity recording fails', async () => {
  findRevealableCoupon.mockResolvedValue(coupon);
  recordCouponReveal.mockRejectedValue(new Error('private details'));
  const { res, next } = await callReveal();
  expect(res.json).not.toHaveBeenCalled();
  expect(next).toHaveBeenCalledWith(new Error('Coupon reveal failed.'));
});
