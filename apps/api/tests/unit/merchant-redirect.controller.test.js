jest.mock('../../src/modules/coupons/merchant-redirect.service', () => ({
  ...jest.requireActual('../../src/modules/coupons/merchant-redirect.service'),
  findRedirectableCoupon: jest.fn(), recordMerchantClick: jest.fn(),
}));
const { findRedirectableCoupon, recordMerchantClick } = require('../../src/modules/coupons/merchant-redirect.service');
const { redirectToMerchant } = require('../../src/modules/coupons/merchant-redirect.controller');
const { ANONYMOUS_COOKIE_NAME, hashAnonymousToken } = require('../../src/modules/sessions/anonymous-session');
const routes = require('../../src/modules/coupons/public-coupon.routes');
const id = '675abc123456789012345101';
const coupon = { _id: id, storeId: '675abc123456789012345102', destinationUrl: 'https://example.com/offer' };
const token = 'A'.repeat(43);

async function callRedirect({ couponId = id, headers = {}, query = {} } = {}) {
  const req = { params: { id: couponId }, query, cookies: { [ANONYMOUS_COOKIE_NAME]: token }, get: (name) => headers[name] };
  const res = { set: jest.fn().mockReturnThis(), status: jest.fn().mockReturnThis(), json: jest.fn().mockReturnThis(),
    end: jest.fn(), cookie: jest.fn(), redirect: jest.fn() };
  const next = jest.fn();
  await redirectToMerchant(req, res, next);
  return { res, next };
}
beforeEach(() => jest.resetAllMocks());

test('redirects to the stored destination after recording the click, ignoring query destinations', async () => {
  findRedirectableCoupon.mockResolvedValue(coupon);
  recordMerchantClick.mockResolvedValue({});
  const { res } = await callRedirect({ query: { url: 'https://evil.example' } });
  expect(findRedirectableCoupon).toHaveBeenCalledWith(id);
  expect(recordMerchantClick).toHaveBeenCalledWith(coupon, hashAnonymousToken(token));
  expect(recordMerchantClick.mock.invocationCallOrder[0]).toBeLessThan(res.redirect.mock.invocationCallOrder[0]);
  expect(res.redirect).toHaveBeenCalledWith(302, 'https://example.com/offer');
  expect(res.set).toHaveBeenCalledWith('Cache-Control', 'no-store');
});

test('rejects invalid, unavailable and unsafe destinations without recording a click', async () => {
  expect((await callRedirect({ couponId: 'bad' })).res.status).toHaveBeenCalledWith(404);
  expect(findRedirectableCoupon).not.toHaveBeenCalled();
  findRedirectableCoupon.mockResolvedValueOnce(null).mockResolvedValueOnce({ ...coupon, destinationUrl: 'javascript:alert(1)' });
  expect((await callRedirect()).res.status).toHaveBeenCalledWith(404);
  const unsafe = await callRedirect();
  expect(unsafe.next).toHaveBeenCalledWith(new Error('Merchant destination is invalid.'));
  expect(unsafe.res.redirect).not.toHaveBeenCalled();
  expect(recordMerchantClick).not.toHaveBeenCalled();
});

test('suppresses identified prefetches and prevents HEAD requests from recording clicks', async () => {
  const { res } = await callRedirect({ headers: { 'Sec-Purpose': 'prefetch;prerender' } });
  expect(res.status).toHaveBeenCalledWith(204);
  expect(res.end).toHaveBeenCalled();
  expect(findRedirectableCoupon).not.toHaveBeenCalled();
  expect(recordMerchantClick).not.toHaveBeenCalled();
  const head = routes.stack.find((layer) => layer.route?.path === '/:id/redirect' && layer.route.methods.head);
  expect(head).toBeDefined();
  expect(routes.stack.findIndex((layer) => layer === head)).toBeLessThan(
    routes.stack.findIndex((layer) => layer.route?.path === '/:id/redirect' && layer.route.methods.get));
});

test('does not redirect on activity failure', async () => {
  findRedirectableCoupon.mockResolvedValue(coupon);
  recordMerchantClick.mockRejectedValue(new Error('private details'));
  const { res, next } = await callRedirect();
  expect(res.redirect).not.toHaveBeenCalled();
  expect(next).toHaveBeenCalledWith(new Error('Merchant redirect failed.'));
});
