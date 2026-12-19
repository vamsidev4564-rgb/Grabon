const Store = require('../../src/modules/stores/store.model');
const Category = require('../../src/modules/categories/category.model');
const {
  updateAdminStore, StoreConflictError, InvalidStoreCategoriesError,
} = require('../../src/modules/stores/admin-store.service');
const { updateStoreSchema } = require('../../src/modules/stores/admin-store.schema');

const id = '675abc123456789012345101';
const adminId = '675abc123456789012345102';

test('accepts partial changes without applying creation defaults', () => {
  expect(updateStoreSchema.parse({ name: ' Amazon ' })).toEqual({ name: 'Amazon' });
  expect(updateStoreSchema.parse({ logoUrl: null, description: null, categoryIds: [] })).toEqual({
    logoUrl: null, description: null, categoryIds: [],
  });
});

test.each([
  {}, { createdBy: id }, { isDeleted: true }, { updatedAt: 'today' }, { slug: 'bad slug' },
  { websiteUrl: 'javascript:alert(1)' }, { categoryIds: ['invalid'] }, { status: 'deleted' },
])('rejects invalid or protected updates', (input) => {
  expect(updateStoreSchema.safeParse(input).success).toBe(false);
});

beforeEach(() => {
  const session = { withTransaction: jest.fn((work) => work()), endSession: jest.fn() };
  jest.spyOn(Category, 'startSession').mockResolvedValue(session);
  jest.spyOn(Category, 'updateMany').mockResolvedValue({ matchedCount: 1 });
  jest.spyOn(Store, 'findOneAndUpdate').mockResolvedValue({ _id: id, name: 'Amazon' });
});
afterEach(() => jest.restoreAllMocks());

test('updates only non-deleted stores with server-assigned audit fields', async () => {
  const result = await updateAdminStore(id, { name: 'Amazon', categoryIds: [id], logoUrl: null }, adminId);
  expect(Category.updateMany).toHaveBeenCalledWith(
    { _id: { $in: [id] }, isDeleted: false }, { $inc: { __v: 1 } },
    expect.objectContaining({ session: expect.any(Object), timestamps: false }),
  );
  expect(Store.findOneAndUpdate).toHaveBeenCalledWith(
    { _id: id, isDeleted: false },
    { $set: { name: 'Amazon', categoryIds: [id], updatedBy: adminId }, $unset: { logoUrl: 1 } },
    { new: true, runValidators: true, session: expect.any(Object) },
  );
  expect(result._id).toBe(id);
});

test('rejects invalid categories before writing', async () => {
  Category.updateMany.mockResolvedValue({ matchedCount: 0 });
  await expect(updateAdminStore(id, { categoryIds: [id] }, adminId)).rejects.toBeInstanceOf(InvalidStoreCategoriesError);
  expect(Store.findOneAndUpdate).not.toHaveBeenCalled();
});

test('maps duplicate slugs and returns null for missing or deleted stores', async () => {
  Store.findOneAndUpdate.mockResolvedValueOnce(null);
  await expect(updateAdminStore(id, { status: 'inactive' }, adminId)).resolves.toBeNull();
  Store.findOneAndUpdate.mockRejectedValueOnce(Object.assign(new Error('duplicate'), {
    code: 11000, keyPattern: { slug: 1 },
  }));
  await expect(updateAdminStore(id, { slug: 'amazon' }, adminId)).rejects.toBeInstanceOf(StoreConflictError);
});
