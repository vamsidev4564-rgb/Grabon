const Coupon = require('../../src/modules/coupons/coupon.model');
const Store = require('../../src/modules/stores/store.model');
const Category = require('../../src/modules/categories/category.model');
const { createCouponSchema } = require('../../src/modules/coupons/admin-coupon.schema');
const { createAdminCoupon, InvalidCouponReferenceError } = require('../../src/modules/coupons/admin-coupon.service');

const storeId = '675abc123456789012345101';
const categoryId = '675abc123456789012345102';
const adminId = '675abc123456789012345103';
const input = {
  title: 'Electronics discount', description: 'Selected electronics', couponType: 'code', couponCode: ' SAVE20 ',
  storeId, categoryIds: [categoryId], discountType: 'percentage', discountValue: 20,
  discountText: '20% OFF', destinationUrl: 'https://www.example.com/',
  startDate: '2026-12-07T00:00:00.000Z', expiryDate: '2026-12-31T23:59:59.000Z',
};

test('normalizes a code coupon and validates against the model', async () => {
  const data = createCouponSchema.parse(input);
  expect(data.couponCode).toBe('SAVE20');
  expect(data.startDate).toBeInstanceOf(Date);
  expect(data.verificationStatus).toBe('unverified');
  await expect(new Coupon({ ...data, createdBy: adminId, updatedBy: adminId }).validate()).resolves.toBeUndefined();
});

test('accepts a deal without a code or numeric discount where appropriate', () => {
  const data = createCouponSchema.parse({ ...input, couponType: 'deal', couponCode: null,
    discountType: 'buy_get', discountValue: null, expiryDate: null });
  expect(data.couponCode).toBeNull();
});

test.each([
  { couponCode: null }, { couponType: 'deal' }, { categoryIds: [] }, { categoryIds: [categoryId, categoryId] },
  { storeId: 'invalid' }, { discountValue: 101 }, { discountValue: -1 }, { discountValue: null },
  { expiryDate: '2026-12-06T00:00:00.000Z' }, { startDate: 'invalid' },
  { destinationUrl: 'javascript:alert(1)' }, { bannerImageUrl: 'https://user:pass@example.com' },
  { status: 'published' }, { usageCount: 4 }, { createdBy: adminId }, { verifiedBy: adminId },
])('rejects invalid or protected coupon fields', (fields) => {
  expect(createCouponSchema.safeParse({ ...input, ...fields }).success).toBe(false);
});

let session;
beforeEach(() => {
  session = { withTransaction: jest.fn((work) => work()), endSession: jest.fn() };
  jest.spyOn(Category, 'startSession').mockResolvedValue(session);
  jest.spyOn(Category, 'updateMany').mockResolvedValue({ matchedCount: 1 });
  jest.spyOn(Store, 'findOneAndUpdate').mockResolvedValue({ _id: storeId });
  jest.spyOn(Coupon, 'create').mockImplementation(async ([coupon]) => [coupon]);
});
afterEach(() => jest.restoreAllMocks());

test('locks references and creates a draft with server-managed audit and verification fields', async () => {
  const data = createCouponSchema.parse({ ...input, verificationStatus: 'verified', isFeatured: true });
  const coupon = await createAdminCoupon(data, adminId);
  expect(Category.updateMany).toHaveBeenCalledWith(
    { _id: { $in: [categoryId] }, isDeleted: false }, { $inc: { __v: 1 } }, { session, timestamps: false },
  );
  expect(Store.findOneAndUpdate).toHaveBeenCalledWith(
    { _id: storeId, isDeleted: false }, { $inc: { __v: 1 } }, { new: true, session, timestamps: false },
  );
  expect(coupon).toMatchObject({
    status: 'draft', usageCount: 0, createdBy: adminId, updatedBy: adminId,
    verifiedBy: adminId, lastVerifiedAt: expect.any(Date), featuredAt: expect.any(Date),
  });
  expect(Coupon.create).toHaveBeenCalledWith([coupon], { session });
  expect(session.endSession).toHaveBeenCalled();
});

test('rejects missing categories or stores before creating a coupon', async () => {
  const data = createCouponSchema.parse(input);
  Category.updateMany.mockResolvedValueOnce({ matchedCount: 0 });
  await expect(createAdminCoupon(data, adminId)).rejects.toMatchObject({ field: 'category' });
  Store.findOneAndUpdate.mockResolvedValueOnce(null);
  await expect(createAdminCoupon(data, adminId)).rejects.toBeInstanceOf(InvalidCouponReferenceError);
  expect(Coupon.create).not.toHaveBeenCalled();
});
