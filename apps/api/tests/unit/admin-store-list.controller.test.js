jest.mock('../../src/modules/stores/admin-store.service', () => ({
  listAdminStores: jest.fn(),
  createAdminStore: jest.fn(),
  StoreConflictError: class extends Error {},
  InvalidStoreCategoriesError: class extends Error {},
}));
const { listAdminStores } = require('../../src/modules/stores/admin-store.service');
const { listStores } = require('../../src/modules/stores/admin-store.controller');
const { requireAdmin } = require('../../src/modules/admin/admin-auth.middleware');
const routes = require('../../src/modules/stores/admin-store.routes');

async function callList(query) {
  const res = { set: jest.fn(), status: jest.fn().mockReturnThis(), json: jest.fn().mockReturnThis() };
  const next = jest.fn();
  await listStores({ query }, res, next);
  return { res, next };
}
beforeEach(() => jest.resetAllMocks());

test('protects the listing and returns paginated results', async () => {
  const route = routes.stack.find((layer) => layer.route?.methods.get && layer.route.path === '/').route;
  expect(route.stack[0].handle).toBe(requireAdmin);
  const data = { stores: [], pagination: { page: 1, limit: 20, total: 0, totalPages: 0 } };
  listAdminStores.mockResolvedValue(data);
  const { res } = await callList({});
  expect(res.set).toHaveBeenCalledWith('Cache-Control', 'no-store');
  expect(res.status).toHaveBeenCalledWith(200);
  expect(res.json).toHaveBeenCalledWith({ success: true, data });
});

test('rejects invalid filters and sanitizes database errors', async () => {
  expect((await callList({ limit: '999' })).res.status).toHaveBeenCalledWith(400);
  expect(listAdminStores).not.toHaveBeenCalled();
  listAdminStores.mockRejectedValue(new Error('private details'));
  expect((await callList({})).next).toHaveBeenCalledWith(new Error('Store listing failed.'));
});
