jest.mock('../../src/modules/categories/admin-category.service', () => ({
  createAdminCategory: jest.fn(),
  CategoryConflictError: class CategoryConflictError extends Error {},
  InvalidCategoryParentError: class InvalidCategoryParentError extends Error {},
}));
const { createAdminCategory, CategoryConflictError, InvalidCategoryParentError } =
  require('../../src/modules/categories/admin-category.service');
const { createCategory } = require('../../src/modules/categories/admin-category.controller');
const { requireAdmin } = require('../../src/modules/admin/admin-auth.middleware');
const routes = require('../../src/modules/categories/admin-category.routes');

async function callCreate(body = { name: 'Electronics', slug: 'electronics' }) {
  const res = { status: jest.fn().mockReturnThis(), json: jest.fn().mockReturnThis() };
  const next = jest.fn();
  await createCategory({ body, admin: { id: 'admin-id' } }, res, next);
  return { res, next };
}
beforeEach(() => jest.resetAllMocks());

test('protects category creation and returns the created category', async () => {
  const route = routes.stack.find((layer) => layer.route?.methods.post).route;
  expect(route.stack[0].handle).toBe(requireAdmin);
  const category = { name: 'Electronics' };
  createAdminCategory.mockResolvedValue(category);
  const { res } = await callCreate();
  expect(createAdminCategory).toHaveBeenCalledWith({
    name: 'Electronics', slug: 'electronics', parentCategoryId: null, displayOrder: 0, status: 'active',
  }, 'admin-id');
  expect(res.status).toHaveBeenCalledWith(201);
  expect(res.json).toHaveBeenCalledWith({ success: true, data: { category } });
});

test('rejects invalid data before writing', async () => {
  expect((await callCreate({ name: 'Electronics', slug: 'electronics', isDeleted: true })).res.status).toHaveBeenCalledWith(400);
  expect(createAdminCategory).not.toHaveBeenCalled();
});

test.each([[CategoryConflictError, 409], [InvalidCategoryParentError, 400]])('maps category errors', async (ErrorType, status) => {
  createAdminCategory.mockRejectedValue(new ErrorType());
  expect((await callCreate()).res.status).toHaveBeenCalledWith(status);
});

test('sanitizes unexpected errors', async () => {
  createAdminCategory.mockRejectedValue(new Error('private details'));
  expect((await callCreate()).next).toHaveBeenCalledWith(new Error('Category creation failed.'));
});
