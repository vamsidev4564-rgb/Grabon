const Store = require('../../src/modules/stores/store.model');
const { deleteAdminStore } = require('../../src/modules/stores/admin-store.service');

const id = '675abc123456789012345101';
const adminId = '675abc123456789012345102';

afterEach(() => jest.restoreAllMocks());

test('atomically marks an existing store deleted with audit information', async () => {
  const store = { _id: id, isDeleted: true };
  jest.spyOn(Store, 'findOneAndUpdate').mockResolvedValue(store);
  await expect(deleteAdminStore(id, adminId)).resolves.toBe(store);
  expect(Store.findOneAndUpdate).toHaveBeenCalledWith(
    { _id: id, isDeleted: false },
    { $set: { isDeleted: true, deletedAt: expect.any(Date), deletedBy: adminId, updatedBy: adminId } },
    { new: true },
  );
});

test('returns null when the store is already deleted or missing', async () => {
  jest.spyOn(Store, 'findOneAndUpdate').mockResolvedValue(null);
  await expect(deleteAdminStore(id, adminId)).resolves.toBeNull();
});
