const mongoose = require('mongoose');
const Coupon = require('../../src/modules/coupons/coupon.model');

const id = () => new mongoose.Types.ObjectId();
const validCoupon = () => ({
  title: ' Amazon Electronics ',
  description: ' Selected electronics ',
  couponType: 'code',
  couponCode: ' SAVE20 ',
  storeId: id(),
  categoryIds: [id()],
  discountType: 'percentage',
  discountValue: 20,
  discountText: '20% OFF',
  destinationUrl: 'https://www.amazon.in/',
  startDate: '2026-12-01T00:00:00.000Z',
  createdBy: id(),
  updatedBy: id(),
});

test('validates a code coupon and applies safe defaults', async () => {
  const coupon = new Coupon(validCoupon());
  await expect(coupon.validate()).resolves.toBeUndefined();
  expect(coupon.title).toBe('Amazon Electronics');
  expect(coupon.couponCode).toBe('SAVE20');
  expect(coupon.status).toBe('draft');
  expect(coupon.verificationStatus).toBe('unverified');
  expect(coupon.currency).toBe('INR');
  expect(coupon.expiryDate).toBeNull();
  expect(coupon.usageCount).toBe(0);
  expect(coupon.isFeatured).toBe(false);
  expect(coupon.isDeleted).toBe(false);
});

test('supports deals without codes and nonnumeric discounts', async () => {
  const coupon = new Coupon({
    ...validCoupon(), couponType: 'deal', couponCode: null,
    discountType: 'buy_get', discountValue: null, discountText: 'Buy 1 Get 1',
    eligibility: { customerType: 'all', paymentMethods: [' HDFC '] },
  });
  await expect(coupon.validate()).resolves.toBeUndefined();
  expect(coupon.eligibility.paymentMethods).toEqual(['HDFC']);
});

test('enforces code and deal consistency', async () => {
  const missing = await new Coupon({ ...validCoupon(), couponCode: '  ' }).validate().catch((e) => e);
  const unwanted = await new Coupon({ ...validCoupon(), couponType: 'deal' }).validate().catch((e) => e);
  expect(missing.errors.couponCode).toBeDefined();
  expect(unwanted.errors.couponCode).toBeDefined();
});

test('validates required fields, references and enums', async () => {
  const error = await new Coupon({
    ...validCoupon(), title: '', storeId: 'invalid', categoryIds: [],
    couponType: 'unknown', discountType: 'unknown', status: 'unknown',
    verificationStatus: 'unknown', currency: 'USD', createdBy: null,
  }).validate().catch((e) => e);
  expect(Object.keys(error.errors)).toEqual(expect.arrayContaining([
    'title', 'storeId', 'categoryIds', 'couponType', 'discountType', 'status',
    'verificationStatus', 'currency', 'createdBy',
  ]));
});

test('validates amounts, counts and percentage ranges', async () => {
  const error = await new Coupon({
    ...validCoupon(), discountValue: 101, minimumOrderValue: -1,
    maximumDiscount: -5, usageCount: -1, usageLimit: 1.5,
  }).validate().catch((e) => e);
  expect(Object.keys(error.errors)).toEqual(expect.arrayContaining([
    'discountValue', 'minimumOrderValue', 'maximumDiscount', 'usageCount', 'usageLimit',
  ]));
  const missing = await new Coupon({ ...validCoupon(), discountValue: null }).validate().catch((e) => e);
  expect(missing.errors.discountValue).toBeDefined();
});

test('validates date order and permits unknown expiry', async () => {
  const error = await new Coupon({
    ...validCoupon(), expiryDate: '2026-11-30T23:59:59.000Z',
  }).validate().catch((e) => e);
  expect(error.errors.expiryDate).toBeDefined();
  await expect(new Coupon({
    ...validCoupon(), expiryDate: '2026-12-01T00:00:00.000Z',
  }).validate()).resolves.toBeUndefined();
});

test('rejects unsafe destination, banner and source URLs', async () => {
  const error = await new Coupon({
    ...validCoupon(), destinationUrl: 'javascript:alert(1)',
    bannerImageUrl: 'ftp://example.com/image.png', sourceUrl: 'https://user:pass@example.com',
  }).validate().catch((e) => e);
  expect(Object.keys(error.errors)).toEqual(expect.arrayContaining([
    'destinationUrl', 'bannerImageUrl', 'sourceUrl',
  ]));
});

test('hides codes from default queries and declares the designed indexes', () => {
  expect(Coupon.schema.path('couponCode').options.select).toBe(false);
  expect(Coupon.collection.name).toBe('coupons');
  expect(Coupon.schema.options.timestamps).toBe(true);
  expect(Coupon.schema.indexes().map(([fields]) => fields)).toEqual(expect.arrayContaining([
    { storeId: 1 }, { categoryIds: 1 }, { status: 1, isDeleted: 1 },
    { verificationStatus: 1 }, { expiryDate: 1 },
    { isFeatured: 1, displayPriority: -1 }, { createdAt: -1 },
  ]));
  expect(Coupon.schema.path('storeId').options.ref).toBe('Store');
  expect(Coupon.schema.path('updatedBy').options.ref).toBe('AdminUser');
});
