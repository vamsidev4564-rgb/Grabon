jest.mock('../../src/modules/stores/admin-store.service', () => ({
  createAdminStore: jest.fn(),
  StoreConflictError: class StoreConflictError extends Error {},
  InvalidStoreCategoriesError: class InvalidStoreCategoriesError extends Error {},
}));
const { createAdminStore, StoreConflictError, InvalidStoreCategoriesError } = require('../../src/modules/stores/admin-store.service');
const { createStore } = require('../../src/modules/stores/admin-store.controller');
const { requireAdmin } = require('../../src/modules/admin/admin-auth.middleware');
const routes = require('../../src/modules/stores/admin-store.routes');

const body = { name: 'Amazon', slug: 'amazon', websiteUrl: 'https://www.amazon.in' };
async function callCreate(input = body) {
  const res = { status: jest.fn().mockReturnThis(), json: jest.fn().mockReturnThis() };
  const next = jest.fn();
  await createStore({ body: input, admin: { id: 'admin-id' } }, res, next);
  return { res, next };
}
beforeEach(() => jest.resetAllMocks());

test('protects the route and returns a created store', async () => {
  const route = routes.stack.find((layer) => layer.route?.path === '/').route;
  expect(route.methods.post).toBe(true);
  expect(route.stack[0].handle).toBe(requireAdmin);
  const store = { ...body, id: 'store-id' };
  createAdminStore.mockResolvedValue(store);
  const { res } = await callCreate();
  expect(createAdminStore).toHaveBeenCalledWith({ ...body, categoryIds: [], status: 'active' }, 'admin-id');
  expect(res.status).toHaveBeenCalledWith(201);
  expect(res.json).toHaveBeenCalledWith({ success: true, data: { store } });
});

test('rejects protected fields before calling the service', async () => {
  expect((await callCreate({ ...body, createdBy: 'other' })).res.status).toHaveBeenCalledWith(400);
  expect(createAdminStore).not.toHaveBeenCalled();
});

test.each([[StoreConflictError, 409], [InvalidStoreCategoriesError, 400]])('maps known errors', async (ErrorType, status) => {
  createAdminStore.mockRejectedValue(new ErrorType());
  expect((await callCreate()).res.status).toHaveBeenCalledWith(status);
});

test('sanitizes unexpected errors', async () => {
  createAdminStore.mockRejectedValue(new Error('private details'));
  expect((await callCreate()).next).toHaveBeenCalledWith(new Error('Store creation failed.'));
});
