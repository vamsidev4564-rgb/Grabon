const mongoose = require('mongoose');
const CouponHistory = require('../../src/modules/coupons/coupon-history.model');

const validHistory = () => ({
  couponId: new mongoose.Types.ObjectId(),
  changedField: 'expiryDate',
  oldValue: new Date('2026-12-15T23:59:59Z'),
  newValue: new Date('2026-12-31T23:59:59Z'),
  changedBy: new mongoose.Types.ObjectId(),
});

test('validates a change and records its timestamp', async () => {
  const history = new CouponHistory(validHistory());
  await expect(history.validate()).resolves.toBeUndefined();
  expect(history.changedAt).toBeInstanceOf(Date);
  expect(history.oldValue).toBeInstanceOf(Date);
});

test('requires coupon, field and administrator references', async () => {
  const error = await new CouponHistory({ couponId: 'invalid' }).validate().catch((e) => e);
  expect(Object.keys(error.errors)).toEqual(expect.arrayContaining(['couponId', 'changedField', 'changedBy']));
});

test('hides values by default and redacts coupon codes on serialization', () => {
  const history = new CouponHistory({
    ...validHistory(), changedField: 'couponCode', oldValue: 'OLD', newValue: 'NEW',
  });
  expect(CouponHistory.schema.path('oldValue').options.select).toBe(false);
  expect(CouponHistory.schema.path('newValue').options.select).toBe(false);
  expect(history.toJSON()).not.toHaveProperty('oldValue');
  expect(history.toObject()).not.toHaveProperty('newValue');
});

test('declares audit indexes', () => {
  expect(CouponHistory.collection.name).toBe('couponHistory');
  expect(CouponHistory.schema.indexes()).toEqual(expect.arrayContaining([
    [{ couponId: 1 }, expect.any(Object)],
    [{ changedBy: 1 }, expect.any(Object)],
    [{ changedAt: 1 }, expect.any(Object)],
    [{ couponId: 1, changedAt: -1 }, expect.any(Object)],
  ]));
});

test('blocks changes and deletions through model operations', async () => {
  const history = CouponHistory.hydrate({ _id: new mongoose.Types.ObjectId(), ...validHistory() });
  history.changedField = 'status';
  await expect(history.save()).rejects.toThrow('append-only');
  await expect(CouponHistory.updateOne({}, { changedField: 'status' })).rejects.toThrow('append-only');
  await expect(CouponHistory.deleteMany({})).rejects.toThrow('append-only');
  await expect(CouponHistory.bulkWrite([{ deleteOne: { filter: {} } }])).rejects.toThrow('append-only');
});
