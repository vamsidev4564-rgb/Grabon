const Coupon = require('../../src/modules/coupons/coupon.model');
const ActivityEvent = require('../../src/modules/analytics/activity-event.model');
const { publicCouponMatch } = require('../../src/modules/coupons/public-coupon.service');
const { safeMerchantDestination, findRedirectableCoupon, recordMerchantClick } = require('../../src/modules/coupons/merchant-redirect.service');

const id = '675abc123456789012345101';
const storeId = '675abc123456789012345102';
const now = new Date('2026-12-15T12:00:00Z');
afterEach(() => jest.restoreAllMocks());

test('allows public HTTP and HTTPS destinations and rejects unsafe URLs', () => {
  expect(safeMerchantDestination('https://www.amazon.in/offers')).toBe('https://www.amazon.in/offers');
  expect(safeMerchantDestination('http://example.com')).toBe('http://example.com/');
  expect(safeMerchantDestination('https://8.8.8.8/')).toBe('https://8.8.8.8/');
  expect(safeMerchantDestination('https://[2606:4700:4700::1111]/')).toBe('https://[2606:4700:4700::1111]/');
  for (const url of [null, '', '//evil.example', 'javascript:alert(1)', 'data:text/plain,hi',
    'https://user:pass@example.com', 'https://example.com/\r\nLocation:evil', 'https://example.com\\@evil.example',
    'http://localhost', 'http://localhost.local', 'http://service.internal', 'http://127.0.0.1',
    'http://2130706433', 'http://192.168.1.1', 'http://169.254.169.254', 'http://[::1]', 'http://[::ffff:127.0.0.1]']) {
    expect(safeMerchantDestination(url)).toBeNull();
  }
});

test('finds only publicly available coupons at active stores', async () => {
  const coupon = { _id: id, storeId, destinationUrl: 'https://example.com/' };
  jest.spyOn(Coupon, 'aggregate').mockResolvedValue([coupon]);
  await expect(findRedirectableCoupon(id, now)).resolves.toEqual(coupon);
  const pipeline = Coupon.aggregate.mock.calls[0][0];
  expect(pipeline[0].$match).toMatchObject(publicCouponMatch(now));
  expect(pipeline[0].$match._id.toString()).toBe(id);
  expect(pipeline[1].$lookup.pipeline[0]).toEqual({ $match: { status: 'active', isDeleted: false } });
  expect(pipeline[2]).toEqual({ $unwind: '$store' });
  expect(pipeline[3]).toEqual({ $project: { _id: 1, storeId: 1, destinationUrl: 1 } });
  Coupon.aggregate.mockResolvedValue([]);
  await expect(findRedirectableCoupon(id, now)).resolves.toBeNull();
});

test('records a merchant click with the anonymous session hash', async () => {
  jest.spyOn(ActivityEvent, 'create').mockResolvedValue({});
  const sessionId = 'a'.repeat(64);
  await recordMerchantClick({ _id: id, storeId }, sessionId);
  expect(ActivityEvent.create).toHaveBeenCalledWith({ couponId: id, storeId, sessionId, eventType: 'merchant_click' });
});
