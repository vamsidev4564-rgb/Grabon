const Coupon = require('../../src/modules/coupons/coupon.model');
const CouponHistory = require('../../src/modules/coupons/coupon-history.model');
const Category = require('../../src/modules/categories/category.model');
const { updateCouponVerification } = require('../../src/modules/coupons/admin-coupon.service');
const { couponVerificationSchema } = require('../../src/modules/coupons/admin-coupon.schema');

const id = '675abc123456789012345101';
const adminId = '675abc123456789012345102';
let coupon;
let session;
beforeEach(() => {
  coupon = Coupon.hydrate({ _id: id, verificationStatus: 'unverified', lastVerifiedAt: null, verifiedBy: null });
  session = { withTransaction: jest.fn((work) => work()), endSession: jest.fn() };
  jest.spyOn(Category, 'startSession').mockResolvedValue(session);
  jest.spyOn(Coupon, 'findOne').mockReturnValue({
    select: jest.fn().mockReturnValue({ session: jest.fn().mockResolvedValue(coupon) }),
  });
  jest.spyOn(coupon, 'save').mockResolvedValue(coupon);
  jest.spyOn(CouponHistory, 'create').mockResolvedValue([]);
});
afterEach(() => jest.restoreAllMocks());

test('validates verification requests', () => {
  expect(couponVerificationSchema.safeParse({ verificationStatus: 'verified' }).success).toBe(true);
  expect(couponVerificationSchema.safeParse({ verificationStatus: 'published' }).success).toBe(false);
  expect(couponVerificationSchema.safeParse({ verificationStatus: 'verified', verifiedBy: adminId }).success).toBe(false);
});

test('records the verifier, time and status history in the same transaction', async () => {
  const result = await updateCouponVerification(id, 'verified', adminId);
  expect(result.verificationStatus).toBe('verified');
  expect(result.verifiedBy.toString()).toBe(adminId);
  expect(result.lastVerifiedAt).toBeInstanceOf(Date);
  expect(coupon.save).toHaveBeenCalledWith({ session, validateBeforeSave: false });
  expect(CouponHistory.create).toHaveBeenCalledWith(expect.arrayContaining([
    expect.objectContaining({ changedField: 'verificationStatus', oldValue: 'unverified', newValue: 'verified', changedBy: adminId }),
    expect.objectContaining({ changedField: 'lastVerifiedAt', oldValue: null, newValue: expect.any(Date) }),
  ]), { session });
  expect(session.endSession).toHaveBeenCalled();
});

test('preserves the last successful verification when marking unverified', async () => {
  const lastVerifiedAt = new Date('2026-12-01T00:00:00Z');
  coupon.verificationStatus = 'verified';
  coupon.lastVerifiedAt = lastVerifiedAt;
  coupon.verifiedBy = adminId;
  await updateCouponVerification(id, 'unverified', adminId);
  expect(coupon.lastVerifiedAt).toEqual(lastVerifiedAt);
  expect(coupon.verifiedBy.toString()).toBe(adminId);
  expect(CouponHistory.create).toHaveBeenCalledWith([expect.objectContaining({
    changedField: 'verificationStatus', oldValue: 'verified', newValue: 'unverified',
  })], { session });
});

test('refreshes a repeated verification and leaves repeated unverified requests unchanged', async () => {
  await updateCouponVerification(id, 'unverified', adminId);
  expect(coupon.save).not.toHaveBeenCalled();
  coupon.verificationStatus = 'verified';
  coupon.lastVerifiedAt = new Date('2020-01-01T00:00:00Z');
  await updateCouponVerification(id, 'verified', adminId);
  expect(coupon.lastVerifiedAt.getTime()).toBeGreaterThan(new Date('2020-01-01T00:00:00Z').getTime());
  expect(CouponHistory.create.mock.calls[0][0][0].changedField).toBe('lastVerifiedAt');
});

test('returns null for missing coupons and propagates history failure', async () => {
  Coupon.findOne.mockReturnValueOnce({ select: () => ({ session: async () => null }) });
  await expect(updateCouponVerification(id, 'verified', adminId)).resolves.toBeNull();
  CouponHistory.create.mockRejectedValueOnce(new Error('history failed'));
  await expect(updateCouponVerification(id, 'verified', adminId)).rejects.toThrow('history failed');
});
