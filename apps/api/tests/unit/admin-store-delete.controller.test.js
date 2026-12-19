jest.mock('../../src/modules/stores/admin-store.service', () => ({ deleteAdminStore: jest.fn() }));
const { deleteAdminStore } = require('../../src/modules/stores/admin-store.service');
const { deleteStore } = require('../../src/modules/stores/admin-store.controller');
const { requireAdmin } = require('../../src/modules/admin/admin-auth.middleware');
const routes = require('../../src/modules/stores/admin-store.routes');
const id = '675abc123456789012345101';

async function callDelete(storeId = id) {
  const res = { status: jest.fn().mockReturnThis(), json: jest.fn().mockReturnThis() };
  const next = jest.fn();
  await deleteStore({ params: { id: storeId }, admin: { id: 'admin-id' } }, res, next);
  return { res, next };
}
beforeEach(() => jest.resetAllMocks());

test('requires admin authentication and returns success after deletion', async () => {
  const route = routes.stack.find((layer) => layer.route?.methods.delete).route;
  expect(route.path).toBe('/:id');
  expect(route.stack[0].handle).toBe(requireAdmin);
  deleteAdminStore.mockResolvedValue({ _id: id });
  const { res } = await callDelete();
  expect(deleteAdminStore).toHaveBeenCalledWith(id, 'admin-id');
  expect(res.status).toHaveBeenCalledWith(200);
  expect(res.json).toHaveBeenCalledWith({ success: true, message: 'Store deleted successfully.' });
});

test('rejects invalid IDs and missing or already-deleted stores', async () => {
  expect((await callDelete('invalid')).res.status).toHaveBeenCalledWith(400);
  expect(deleteAdminStore).not.toHaveBeenCalled();
  deleteAdminStore.mockResolvedValue(null);
  expect((await callDelete()).res.status).toHaveBeenCalledWith(404);
});

test('sanitizes database errors', async () => {
  deleteAdminStore.mockRejectedValue(new Error('private details'));
  expect((await callDelete()).next).toHaveBeenCalledWith(new Error('Store deletion failed.'));
});
