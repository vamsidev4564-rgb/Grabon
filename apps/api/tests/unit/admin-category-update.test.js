const Category = require('../../src/modules/categories/category.model');
const { updateCategorySchema } = require('../../src/modules/categories/admin-category.schema');
const {
  updateAdminCategory, InvalidCategoryParentError, CategoryConflictError,
} = require('../../src/modules/categories/admin-category.service');

const id = '675abc123456789012345101';
const parentId = '675abc123456789012345102';
const adminId = '675abc123456789012345103';
let session;
let current;

beforeEach(() => {
  current = { _id: id, parentCategoryId: null, status: 'active' };
  session = { withTransaction: jest.fn((work) => work()), endSession: jest.fn() };
  jest.spyOn(Category, 'startSession').mockResolvedValue(session);
  jest.spyOn(Category, 'findOne').mockReturnValue({
    session: jest.fn().mockReturnValue({ lean: jest.fn(async () => current) }),
  });
  jest.spyOn(Category, 'exists').mockReturnValue({ session: jest.fn().mockResolvedValue(null) });
  jest.spyOn(Category, 'findOneAndUpdate').mockResolvedValue({ _id: id });
  jest.spyOn(Category, 'updateMany').mockResolvedValue({ modifiedCount: 2 });
});
afterEach(() => jest.restoreAllMocks());

test('validates partial fields without applying creation defaults', () => {
  expect(updateCategorySchema.parse({ name: ' Electronics ' })).toEqual({ name: 'Electronics' });
  expect(updateCategorySchema.parse({ imageUrl: null, parentCategoryId: null })).toEqual({
    imageUrl: null, parentCategoryId: null,
  });
  for (const data of [{}, { isDeleted: true }, { createdBy: adminId }, { parentCategoryId: 'bad' },
    { displayOrder: Infinity }, { imageUrl: 'javascript:alert(1)' }]) {
    expect(updateCategorySchema.safeParse(data).success).toBe(false);
  }
});

test('deactivates active children in the same transaction as the parent', async () => {
  await updateAdminCategory(id, { status: 'inactive' }, adminId);
  expect(Category.findOneAndUpdate).toHaveBeenCalledWith(
    { _id: id, isDeleted: false }, { $set: { status: 'inactive', updatedBy: adminId } },
    { new: true, runValidators: true, session },
  );
  expect(Category.updateMany).toHaveBeenCalledWith(
    { parentCategoryId: id, isDeleted: false, status: 'active' },
    { $set: { status: 'inactive', updatedBy: adminId } }, { session },
  );
  expect(session.endSession).toHaveBeenCalled();
});

test('reactivating a parent leaves children unchanged', async () => {
  current.status = 'inactive';
  await updateAdminCategory(id, { status: 'active' }, adminId);
  expect(Category.updateMany).not.toHaveBeenCalled();
});

test('rejects self-parenting and moving a category with children', async () => {
  await expect(updateAdminCategory(id, { parentCategoryId: id }, adminId)).rejects.toBeInstanceOf(InvalidCategoryParentError);
  Category.exists.mockReturnValue({ session: jest.fn().mockResolvedValue({ _id: parentId }) });
  await expect(updateAdminCategory(id, { parentCategoryId: parentId }, adminId)).rejects.toBeInstanceOf(InvalidCategoryParentError);
  expect(Category.findOneAndUpdate).not.toHaveBeenCalled();
});

test('requires an active root when moving or reactivating a child', async () => {
  current.parentCategoryId = parentId;
  Category.findOneAndUpdate.mockResolvedValue(null);
  await expect(updateAdminCategory(id, { status: 'active' }, adminId)).rejects.toBeInstanceOf(InvalidCategoryParentError);
  expect(Category.findOneAndUpdate).toHaveBeenCalledWith(
    { _id: parentId, status: 'active', isDeleted: false, parentCategoryId: null },
    { $inc: { __v: 1 } }, { new: true, session, timestamps: false },
  );
  expect(Category.updateMany).not.toHaveBeenCalled();
});

test('clears optional fields and does not cascade child deactivation', async () => {
  current.parentCategoryId = parentId;
  await updateAdminCategory(id, { status: 'inactive', imageUrl: null }, adminId);
  expect(Category.findOneAndUpdate).toHaveBeenCalledWith(
    { _id: id, isDeleted: false },
    { $set: { status: 'inactive', updatedBy: adminId }, $unset: { imageUrl: 1 } },
    { new: true, runValidators: true, session },
  );
  expect(Category.updateMany).not.toHaveBeenCalled();
});

test('handles missing categories, slug conflicts and failed cascades', async () => {
  current = null;
  await expect(updateAdminCategory(id, { name: 'New' }, adminId)).resolves.toBeNull();
  current = { _id: id, parentCategoryId: null };
  Category.findOneAndUpdate.mockRejectedValueOnce(Object.assign(new Error('duplicate'), {
    code: 11000, keyPattern: { slug: 1 },
  }));
  await expect(updateAdminCategory(id, { slug: 'new' }, adminId)).rejects.toBeInstanceOf(CategoryConflictError);
  Category.updateMany.mockRejectedValueOnce(new Error('cascade failed'));
  await expect(updateAdminCategory(id, { status: 'inactive' }, adminId)).rejects.toThrow('cascade failed');
  expect(session.endSession).toHaveBeenCalledTimes(3);
});
