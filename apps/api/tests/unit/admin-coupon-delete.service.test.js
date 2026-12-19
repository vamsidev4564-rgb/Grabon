const Coupon = require('../../src/modules/coupons/coupon.model');
const CouponHistory = require('../../src/modules/coupons/coupon-history.model');
const Category = require('../../src/modules/categories/category.model');
const { deleteAdminCoupon } = require('../../src/modules/coupons/admin-coupon.service');

const id = '675abc123456789012345101';
const adminId = '675abc123456789012345102';
let session;

beforeEach(() => {
  session = { withTransaction: jest.fn((work) => work()), endSession: jest.fn() };
  jest.spyOn(Category, 'startSession').mockResolvedValue(session);
  jest.spyOn(Coupon, 'findOneAndUpdate').mockResolvedValue({ _id: id, isDeleted: true });
  jest.spyOn(CouponHistory, 'create').mockResolvedValue([]);
});
afterEach(() => jest.restoreAllMocks());

test('soft-deletes a coupon and records history in the same transaction', async () => {
  await expect(deleteAdminCoupon(id, adminId)).resolves.toEqual({ _id: id, isDeleted: true });
  expect(Coupon.findOneAndUpdate).toHaveBeenCalledWith(
    { _id: id, isDeleted: false },
    { $set: { isDeleted: true, deletedAt: expect.any(Date), deletedBy: adminId, updatedBy: adminId } },
    { new: true, session },
  );
  expect(CouponHistory.create).toHaveBeenCalledWith([{
    couponId: id, changedField: 'isDeleted', oldValue: false, newValue: true, changedBy: adminId,
  }], { session });
  expect(session.withTransaction).toHaveBeenCalledTimes(1);
  expect(session.endSession).toHaveBeenCalledTimes(1);
});

test('does not record history for missing or already-deleted coupons', async () => {
  Coupon.findOneAndUpdate.mockResolvedValue(null);
  await expect(deleteAdminCoupon(id, adminId)).resolves.toBeNull();
  expect(CouponHistory.create).not.toHaveBeenCalled();
});

test('propagates history failures to the transaction and closes the session', async () => {
  CouponHistory.create.mockRejectedValue(new Error('history failed'));
  await expect(deleteAdminCoupon(id, adminId)).rejects.toThrow('history failed');
  expect(session.endSession).toHaveBeenCalledTimes(1);
});
