jest.mock('../../src/modules/categories/public-category.service', () => ({ listPublicCategories: jest.fn() }));
const { listPublicCategories } = require('../../src/modules/categories/public-category.service');
const { listCategories } = require('../../src/modules/categories/public-category.controller');
const routes = require('../../src/modules/categories/public-category.routes');

async function callList(query) {
  const res = { status: jest.fn().mockReturnThis(), json: jest.fn().mockReturnThis() };
  const next = jest.fn();
  await listCategories({ query }, res, next);
  return { res, next };
}
beforeEach(() => jest.resetAllMocks());

test('returns the public category listing', async () => {
  expect(routes.stack.find((layer) => layer.route?.path === '/').route.methods.get).toBe(true);
  const data = { categories: [], pagination: { page: 1, limit: 20, total: 0, totalPages: 0 } };
  listPublicCategories.mockResolvedValue(data);
  const { res } = await callList({});
  expect(listPublicCategories).toHaveBeenCalledWith({ includeSubcategories: false, page: 1, limit: 20 });
  expect(res.status).toHaveBeenCalledWith(200);
  expect(res.json).toHaveBeenCalledWith({ success: true, data });
});

test('rejects invalid filters and sanitizes errors', async () => {
  expect((await callList({ includeDeleted: 'true' })).res.status).toHaveBeenCalledWith(400);
  expect(listPublicCategories).not.toHaveBeenCalled();
  listPublicCategories.mockRejectedValue(new Error('private details'));
  expect((await callList({})).next).toHaveBeenCalledWith(new Error('Public category listing failed.'));
});
