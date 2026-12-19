jest.mock('../../src/modules/stores/admin-store.service', () => ({
  updateAdminStore: jest.fn(),
  StoreConflictError: class StoreConflictError extends Error {},
  InvalidStoreCategoriesError: class InvalidStoreCategoriesError extends Error {},
}));
const { updateAdminStore, StoreConflictError, InvalidStoreCategoriesError } = require('../../src/modules/stores/admin-store.service');
const { updateStore } = require('../../src/modules/stores/admin-store.controller');
const { requireAdmin } = require('../../src/modules/admin/admin-auth.middleware');
const routes = require('../../src/modules/stores/admin-store.routes');
const id = '675abc123456789012345101';

async function callUpdate(body = { name: 'Amazon' }, storeId = id) {
  const res = { status: jest.fn().mockReturnThis(), json: jest.fn().mockReturnThis() };
  const next = jest.fn();
  await updateStore({ params: { id: storeId }, body, admin: { id: 'admin-id' } }, res, next);
  return { res, next };
}
beforeEach(() => jest.resetAllMocks());

test('protects the update route and returns the updated store', async () => {
  const route = routes.stack.find((layer) => layer.route?.methods.put).route;
  expect(route.path).toBe('/:id');
  expect(route.stack[0].handle).toBe(requireAdmin);
  const store = { _id: id, name: 'Amazon' };
  updateAdminStore.mockResolvedValue(store);
  const { res } = await callUpdate();
  expect(updateAdminStore).toHaveBeenCalledWith(id, { name: 'Amazon' }, 'admin-id');
  expect(res.status).toHaveBeenCalledWith(200);
  expect(res.json).toHaveBeenCalledWith({ success: true, data: { store } });
});

test('rejects invalid IDs and protected fields', async () => {
  expect((await callUpdate({ name: 'Amazon' }, 'bad')).res.status).toHaveBeenCalledWith(400);
  expect((await callUpdate({ isDeleted: true })).res.status).toHaveBeenCalledWith(400);
  expect(updateAdminStore).not.toHaveBeenCalled();
});

test('returns 404 for missing stores', async () => {
  updateAdminStore.mockResolvedValue(null);
  expect((await callUpdate()).res.status).toHaveBeenCalledWith(404);
});

test.each([[StoreConflictError, 409], [InvalidStoreCategoriesError, 400]])('maps update errors', async (ErrorType, status) => {
  updateAdminStore.mockRejectedValue(new ErrorType());
  expect((await callUpdate()).res.status).toHaveBeenCalledWith(status);
});

test('sanitizes unexpected failures', async () => {
  updateAdminStore.mockRejectedValue(new Error('private details'));
  expect((await callUpdate()).next).toHaveBeenCalledWith(new Error('Store update failed.'));
});
