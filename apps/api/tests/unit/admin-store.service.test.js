const Store = require('../../src/modules/stores/store.model');
const Category = require('../../src/modules/categories/category.model');
const {
  createAdminStore, StoreConflictError, InvalidStoreCategoriesError,
} = require('../../src/modules/stores/admin-store.service');

const id = '675abc123456789012345101';
const adminId = '675abc123456789012345102';
const data = { name: 'Amazon', slug: 'amazon', websiteUrl: 'https://www.amazon.in', categoryIds: [id], status: 'active' };

beforeEach(() => {
  const session = { withTransaction: jest.fn((work) => work()), endSession: jest.fn() };
  jest.spyOn(Category, 'startSession').mockResolvedValue(session);
  jest.spyOn(Category, 'updateMany').mockResolvedValue({ matchedCount: 1 });
  jest.spyOn(Store, 'create').mockImplementation(async (value) => Array.isArray(value) ? [value[0]] : value);
});
afterEach(() => jest.restoreAllMocks());

test('checks category references and assigns audit fields from the admin', async () => {
  await expect(createAdminStore(data, adminId)).resolves.toEqual({ ...data, createdBy: adminId, updatedBy: adminId });
  expect(Category.updateMany).toHaveBeenCalledWith(
    { _id: { $in: [id] }, isDeleted: false }, { $inc: { __v: 1 } },
    expect.objectContaining({ session: expect.any(Object), timestamps: false }),
  );
  expect(Store.create).toHaveBeenCalledWith([{ ...data, createdBy: adminId, updatedBy: adminId }],
    { session: expect.any(Object) });
});

test('rejects missing or deleted categories before creating the store', async () => {
  Category.updateMany.mockResolvedValue({ matchedCount: 0 });
  await expect(createAdminStore(data, adminId)).rejects.toBeInstanceOf(InvalidStoreCategoriesError);
  expect(Store.create).not.toHaveBeenCalled();
});

test('allows stores without categories', async () => {
  await createAdminStore({ ...data, categoryIds: [] }, adminId);
  expect(Category.updateMany).not.toHaveBeenCalled();
  expect(Store.create).toHaveBeenCalled();
});

test('maps unique slug conflicts and propagates other database errors', async () => {
  Store.create.mockRejectedValueOnce(Object.assign(new Error('duplicate'), { code: 11000, keyPattern: { slug: 1 } }));
  await expect(createAdminStore(data, adminId)).rejects.toBeInstanceOf(StoreConflictError);
  const failure = new Error('database unavailable');
  Store.create.mockRejectedValueOnce(failure);
  await expect(createAdminStore(data, adminId)).rejects.toBe(failure);
});
