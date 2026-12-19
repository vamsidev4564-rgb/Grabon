const mongoose = require('mongoose');
const Coupon = require('../../src/modules/coupons/coupon.model');
const CouponHistory = require('../../src/modules/coupons/coupon-history.model');
const Store = require('../../src/modules/stores/store.model');
const Category = require('../../src/modules/categories/category.model');
const { createCouponSchema, updateCouponSchema } = require('../../src/modules/coupons/admin-coupon.schema');
const {
  updateAdminCoupon, InvalidCouponReferenceError, InvalidCouponUpdateError,
} = require('../../src/modules/coupons/admin-coupon.service');

const id = '675abc123456789012345101';
const storeId = '675abc123456789012345102';
const categoryId = '675abc123456789012345103';
const adminId = '675abc123456789012345104';
const input = {
  title: 'Offer', description: 'Selected products', couponType: 'code', couponCode: 'OLD',
  storeId, categoryIds: [categoryId], discountType: 'percentage', discountValue: 20,
  discountText: '20% OFF', destinationUrl: 'https://example.com', startDate: '2026-12-07T00:00:00Z',
  expiryDate: '2026-12-31T00:00:00Z',
};
let coupon;
let session;
beforeEach(() => {
  coupon = Coupon.hydrate({ ...createCouponSchema.parse(input), _id: new mongoose.Types.ObjectId(id),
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

test('validates allowlisted partial updates', () => {
  expect(updateCouponSchema.parse({ expiryDate: null, discountValue: 30 })).toEqual({ expiryDate: null, discountValue: 30 });
  for (const changes of [{}, { status: 'published' }, { verificationStatus: 'verified' }, { couponType: 'deal' },
    { updatedBy: adminId }, { categoryIds: [] }, { destinationUrl: 'javascript:alert(1)' }]) {
    expect(updateCouponSchema.safeParse(changes).success).toBe(false);
  }
});

test('saves changes and history in one transaction without recording code values', async () => {
  const result = await updateAdminCoupon(id, { couponCode: 'NEW', discountValue: 30, expiryDate: null }, adminId);
  expect(result.couponCode).toBe('NEW');
  expect(result.updatedBy.toString()).toBe(adminId);
  expect(coupon.save).toHaveBeenCalledWith({ session });
  const [history, options] = CouponHistory.create.mock.calls[0];
  expect(options).toEqual({ session });
  expect(history).toEqual(expect.arrayContaining([
    expect.objectContaining({ changedField: 'couponCode', couponId: coupon._id, changedBy: adminId }),
    expect.objectContaining({ changedField: 'discountValue', oldValue: 20, newValue: 30 }),
    expect.objectContaining({ changedField: 'expiryDate', oldValue: expect.any(Date), newValue: null }),
  ]));
  expect(history.find((entry) => entry.changedField === 'couponCode')).not.toHaveProperty('oldValue');
  expect(history.find((entry) => entry.changedField === 'couponCode')).not.toHaveProperty('newValue');
  expect(session.endSession).toHaveBeenCalled();
});

test('rejects inconsistent merged data before saving', async () => {
  await expect(updateAdminCoupon(id, { discountValue: 101 }, adminId)).rejects.toBeInstanceOf(InvalidCouponUpdateError);
  await expect(updateAdminCoupon(id, { couponCode: null }, adminId)).rejects.toBeInstanceOf(InvalidCouponUpdateError);
  await expect(updateAdminCoupon(id, { expiryDate: new Date('2026-01-01') }, adminId)).rejects.toBeInstanceOf(InvalidCouponUpdateError);
  expect(coupon.save).not.toHaveBeenCalled();
  expect(CouponHistory.create).not.toHaveBeenCalled();
});

test('requires active references for published coupons and rejects missing references', async () => {
  coupon.status = 'published';
  Category.updateMany.mockResolvedValueOnce({ matchedCount: 0 });
  await expect(updateAdminCoupon(id, { title: 'New' }, adminId)).rejects.toBeInstanceOf(InvalidCouponReferenceError);
  expect(Category.updateMany).toHaveBeenCalledWith(
    { _id: { $in: [categoryId] }, isDeleted: false, status: 'active' },
    { $inc: { __v: 1 } }, { session, timestamps: false },
  );
  Store.findOneAndUpdate.mockResolvedValueOnce(null);
  await expect(updateAdminCoupon(id, { title: 'New' }, adminId)).rejects.toMatchObject({ field: 'store' });
  expect(Store.findOneAndUpdate).toHaveBeenCalledWith(
    { _id: coupon.storeId, isDeleted: false, status: 'active' }, { $inc: { __v: 1 } },
    { new: true, session, timestamps: false },
  );
  expect(coupon.save).not.toHaveBeenCalled();
});

test('returns null for missing coupons and propagates history failure for rollback', async () => {
  Coupon.findOne.mockReturnValueOnce({ select: () => ({ session: async () => null }) });
  await expect(updateAdminCoupon(id, { title: 'New' }, adminId)).resolves.toBeNull();
  CouponHistory.create.mockRejectedValueOnce(new Error('history failed'));
  await expect(updateAdminCoupon(id, { discountValue: 25 }, adminId)).rejects.toThrow('history failed');
  expect(session.endSession).toHaveBeenCalledTimes(2);
});
