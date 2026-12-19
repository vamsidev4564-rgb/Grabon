jest.mock('../../src/modules/categories/public-category.service', () => ({ getPublicCategory: jest.fn() }));
const { getPublicCategory } = require('../../src/modules/categories/public-category.service');
const { getCategory } = require('../../src/modules/categories/public-category.controller');
const routes = require('../../src/modules/categories/public-category.routes');
const id = '675abc123456789012345101';

async function callDetails(categoryId = id) {
  const res = { status: jest.fn().mockReturnThis(), json: jest.fn().mockReturnThis() };
  const next = jest.fn();
  await getCategory({ params: { id: categoryId } }, res, next);
  return { res, next };
}
beforeEach(() => jest.resetAllMocks());

test('returns public category details by ID', async () => {
  expect(routes.stack.find((layer) => layer.route?.path === '/:id').route.methods.get).toBe(true);
  const category = { id, name: 'Mobiles' };
  getPublicCategory.mockResolvedValue(category);
  const { res } = await callDetails(id.toUpperCase());
  expect(getPublicCategory).toHaveBeenCalledWith(id);
  expect(res.status).toHaveBeenCalledWith(200);
  expect(res.json).toHaveBeenCalledWith({ success: true, data: { category } });
});

test('returns 404 for malformed or unavailable categories', async () => {
  expect((await callDetails('bad')).res.status).toHaveBeenCalledWith(404);
  expect(getPublicCategory).not.toHaveBeenCalled();
  getPublicCategory.mockResolvedValue(null);
  expect((await callDetails()).res.status).toHaveBeenCalledWith(404);
});

test('sanitizes lookup failures', async () => {
  getPublicCategory.mockRejectedValue(new Error('private details'));
  expect((await callDetails()).next).toHaveBeenCalledWith(new Error('Public category lookup failed.'));
});
