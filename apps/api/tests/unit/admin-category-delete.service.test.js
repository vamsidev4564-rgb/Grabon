const Category = require('../../src/modules/categories/category.model');
const Store = require('../../src/modules/stores/store.model');
const Coupon = require('../../src/modules/coupons/coupon.model');
const { deleteAdminCategory, CategoryInUseError } = require('../../src/modules/categories/admin-category.service');

const id = '675abc123456789012345101';
const adminId = '675abc123456789012345102';
let session;
const existsResult = (value) => ({ session: jest.fn().mockResolvedValue(value) });

beforeEach(() => {
  session = { withTransaction: jest.fn((work) => work()), endSession: jest.fn() };
  jest.spyOn(Category, 'startSession').mockResolvedValue(session);
  jest.spyOn(Category, 'findOneAndUpdate').mockResolvedValue({ _id: id, isDeleted: true });
  jest.spyOn(Category, 'exists').mockReturnValue(existsResult(null));
  jest.spyOn(Store, 'exists').mockReturnValue(existsResult(null));
  jest.spyOn(Coupon, 'exists').mockReturnValue(existsResult(null));
});
afterEach(() => jest.restoreAllMocks());

test('soft-deletes with audit fields after checking all references in the transaction', async () => {
  await expect(deleteAdminCategory(id, adminId)).resolves.toEqual({ _id: id, isDeleted: true });
  expect(Category.findOneAndUpdate).toHaveBeenCalledWith(
    { _id: id, isDeleted: false },
    { $set: { isDeleted: true, deletedAt: expect.any(Date), deletedBy: adminId, updatedBy: adminId } },
    { new: true, session },
  );
  expect(Category.exists).toHaveBeenCalledWith({ parentCategoryId: id, isDeleted: false });
  expect(Store.exists).toHaveBeenCalledWith({ categoryIds: id });
  expect(Coupon.exists).toHaveBeenCalledWith({ categoryIds: id });
  expect(session.endSession).toHaveBeenCalled();
});

test.each([
  ['subcategories', () => Category], ['stores', () => Store], ['coupons', () => Coupon],
])('aborts deletion when %s reference the category', async (kind, model) => {
  model().exists.mockReturnValue(existsResult({ _id: id }));
  await expect(deleteAdminCategory(id, adminId)).rejects.toMatchObject({
    reason: kind === 'subcategories' ? 'Category has subcategories.' : 'Category is referenced by ' + kind + '.',
  });
  await expect(deleteAdminCategory(id, adminId)).rejects.toBeInstanceOf(CategoryInUseError);
  expect(session.endSession).toHaveBeenCalledTimes(2);
});

test('returns null for missing or already-deleted categories', async () => {
  Category.findOneAndUpdate.mockResolvedValue(null);
  await expect(deleteAdminCategory(id, adminId)).resolves.toBeNull();
  expect(Category.exists).not.toHaveBeenCalled();
});
