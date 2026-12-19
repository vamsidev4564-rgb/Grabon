jest.mock('../../src/modules/categories/admin-category.service', () => ({
  listAdminCategories: jest.fn(), createAdminCategory: jest.fn(),
  CategoryConflictError: class extends Error {}, InvalidCategoryParentError: class extends Error {},
}));
const { listAdminCategories } = require('../../src/modules/categories/admin-category.service');
const { listCategories } = require('../../src/modules/categories/admin-category.controller');
const { requireAdmin } = require('../../src/modules/admin/admin-auth.middleware');
const routes = require('../../src/modules/categories/admin-category.routes');

async function callList(query) {
  const res = { set: jest.fn(), status: jest.fn().mockReturnThis(), json: jest.fn().mockReturnThis() };
  const next = jest.fn();
  await listCategories({ query }, res, next);
  return { res, next };
}
beforeEach(() => jest.resetAllMocks());

test('protects the listing and returns pagination', async () => {
  const route = routes.stack.find((layer) => layer.route?.methods.get).route;
  expect(route.stack[0].handle).toBe(requireAdmin);
  const data = { categories: [], pagination: { page: 1, limit: 20, total: 0, totalPages: 0 } };
  listAdminCategories.mockResolvedValue(data);
  const { res } = await callList({});
  expect(listAdminCategories).toHaveBeenCalledWith({ includeDeleted: false, page: 1, limit: 20 });
  expect(res.status).toHaveBeenCalledWith(200);
  expect(res.json).toHaveBeenCalledWith({ success: true, data });
});

test('rejects invalid filters and sanitizes errors', async () => {
  expect((await callList({ limit: '999' })).res.status).toHaveBeenCalledWith(400);
  expect(listAdminCategories).not.toHaveBeenCalled();
  listAdminCategories.mockRejectedValue(new Error('private details'));
  expect((await callList({})).next).toHaveBeenCalledWith(new Error('Category listing failed.'));
});
