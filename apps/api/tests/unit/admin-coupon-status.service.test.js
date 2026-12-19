const mongoose = require('mongoose');
const Coupon = require('../../src/modules/coupons/coupon.model');
const CouponHistory = require('../../src/modules/coupons/coupon-history.model');
const Store = require('../../src/modules/stores/store.model');
const Category = require('../../src/modules/categories/category.model');
const { createCouponSchema, couponStatusSchema } = require('../../src/modules/coupons/admin-coupon.schema');
const {
  updateCouponStatus, InvalidCouponReferenceError, InvalidCouponUpdateError,
} = require('../../src/modules/coupons/admin-coupon.service');

const id = '675abc123456789012345101';
const storeId = '675abc123456789012345102';
const categoryId = '675abc123456789012345103';
const adminId = '675abc123456789012345104';
let coupon;
let session;
beforeEach(() => {
  const data = createCouponSchema.parse({
    title: 'Offer', description: 'Selected products', couponType: 'code', couponCode: 'SAVE20',
    storeId, categoryIds: [categoryId], discountType: 'percentage', discountValue: 20,
    discountText: '20% OFF', destinationUrl: 'https://example.com', startDate: '2026-12-07T00:00:00Z',
  });
  coupon = Coupon.hydrate({ ...data, _id: new mongoose.Types.ObjectId(id),
    storeId: new mongoose.Types.ObjectId(storeId), categoryIds: [new mongoose.Types.ObjectId(categoryId)],
    createdBy: adminId, updatedBy: adminId, status: 'draft' });
  session = { withTransaction: jest.fn((work) => work()), endSession: jest.fn() };
  jest.spyOn(Category, 'startSession').mockResolvedValue(session);
  jest.spyOn(Category, 'updateMany').mockResolvedValue({ matchedCount: 1 });
  jest.spyOn(Store, 'findOneAndUpdate').mockResolvedValue({ _id: storeId });
  jest.spyOn(Coupon, 'findOne').mockReturnValue({
    select: jest.fn().mockReturnValue({ session: jest.fn().mockResolvedValue(coupon) }),
  });
  jest.spyOn(coupon, 'save').mockResolvedValue(coupon);
  jest.spyOn(CouponHistory, 'create').mockResolvedValue([]);
});
afterEach(() => jest.restoreAllMocks());

test('accepts only publishing statuses', () => {
  for (const status of ['draft', 'published', 'rejected', 'archived']) {
    expect(couponStatusSchema.safeParse({ status }).success).toBe(true);
  }
  expect(couponStatusSchema.safeParse({ status: 'verified' }).success).toBe(false);
  expect(couponStatusSchema.safeParse({ status: 'published', updatedBy: adminId }).success).toBe(false);
});

test('publishes an unverified coupon after validating active references and records history', async () => {
  const result = await updateCouponStatus(id, 'published', adminId);
  expect(result.status).toBe('published');
  expect(result.verificationStatus).toBe('unverified');
  expect(Category.updateMany).toHaveBeenCalledWith(
    { _id: { $in: [categoryId] }, isDeleted: false, status: 'active' },
    { $inc: { __v: 1 } }, { session, timestamps: false },
  );
  expect(Store.findOneAndUpdate).toHaveBeenCalledWith(
    { _id: coupon.storeId, status: 'active', isDeleted: false }, { $inc: { __v: 1 } },
    { new: true, session, timestamps: false },
  );
  expect(coupon.save).toHaveBeenCalledWith({ session, validateBeforeSave: true });
  expect(CouponHistory.create).toHaveBeenCalledWith([{
    couponId: coupon._id, changedField: 'status', oldValue: 'draft', newValue: 'published', changedBy: adminId,
  }], { session });
  expect(session.endSession).toHaveBeenCalled();
});

test('rejects invalid coupon data or inactive references before saving', async () => {
  coupon.couponCode = null;
  await expect(updateCouponStatus(id, 'published', adminId)).rejects.toBeInstanceOf(InvalidCouponUpdateError);
  coupon.couponCode = 'SAVE20';
  Category.updateMany.mockResolvedValueOnce({ matchedCount: 0 });
  await expect(updateCouponStatus(id, 'published', adminId)).rejects.toBeInstanceOf(InvalidCouponReferenceError);
  Store.findOneAndUpdate.mockResolvedValueOnce(null);
  await expect(updateCouponStatus(id, 'published', adminId)).rejects.toMatchObject({ field: 'store' });
  expect(coupon.save).not.toHaveBeenCalled();
  expect(CouponHistory.create).not.toHaveBeenCalled();
});

test('allows archiving without active references and skips unchanged history', async () => {
  coupon.status = 'published';
  await updateCouponStatus(id, 'archived', adminId);
  expect(coupon.save).toHaveBeenCalledWith({ session, validateBeforeSave: false });
  expect(Category.updateMany).not.toHaveBeenCalled();
  expect(Store.findOneAndUpdate).not.toHaveBeenCalled();
  CouponHistory.create.mockClear();
  coupon.save.mockClear();
  await updateCouponStatus(id, 'archived', adminId);
  expect(coupon.save).not.toHaveBeenCalled();
  expect(CouponHistory.create).not.toHaveBeenCalled();
});

test('returns null for missing coupons and propagates history failures', async () => {
  Coupon.findOne.mockReturnValueOnce({ select: () => ({ session: async () => null }) });
  await expect(updateCouponStatus(id, 'draft', adminId)).resolves.toBeNull();
  CouponHistory.create.mockRejectedValueOnce(new Error('history failed'));
  await expect(updateCouponStatus(id, 'rejected', adminId)).rejects.toThrow('history failed');
});
