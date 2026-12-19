jest.mock('../../src/modules/categories/admin-category.service', () => ({
  updateAdminCategory: jest.fn(),
  CategoryConflictError: class CategoryConflictError extends Error {},
  InvalidCategoryParentError: class InvalidCategoryParentError extends Error {},
}));
const { updateAdminCategory, CategoryConflictError, InvalidCategoryParentError } =
  require('../../src/modules/categories/admin-category.service');
const { updateCategory } = require('../../src/modules/categories/admin-category.controller');
const { requireAdmin } = require('../../src/modules/admin/admin-auth.middleware');
const routes = require('../../src/modules/categories/admin-category.routes');
const id = '675abc123456789012345101';

async function callUpdate(body = { name: 'Electronics' }, categoryId = id) {
  const res = { status: jest.fn().mockReturnThis(), json: jest.fn().mockReturnThis() };
  const next = jest.fn();
  await updateCategory({ params: { id: categoryId }, body, admin: { id: 'admin-id' } }, res, next);
  return { res, next };
}
beforeEach(() => jest.resetAllMocks());

test('protects updates and returns the updated category', async () => {
  const route = routes.stack.find((layer) => layer.route?.methods.put).route;
  expect(route.path).toBe('/:id');
  expect(route.stack[0].handle).toBe(requireAdmin);
  const category = { _id: id, name: 'Electronics' };
  updateAdminCategory.mockResolvedValue(category);
  const { res } = await callUpdate();
  expect(updateAdminCategory).toHaveBeenCalledWith(id, { name: 'Electronics' }, 'admin-id');
  expect(res.status).toHaveBeenCalledWith(200);
  expect(res.json).toHaveBeenCalledWith({ success: true, data: { category } });
});

test('rejects invalid IDs and protected fields', async () => {
  expect((await callUpdate({}, 'bad')).res.status).toHaveBeenCalledWith(400);
  expect((await callUpdate({ isDeleted: true })).res.status).toHaveBeenCalledWith(400);
  expect(updateAdminCategory).not.toHaveBeenCalled();
});

test('maps missing categories and known errors', async () => {
  updateAdminCategory.mockResolvedValueOnce(null);
  expect((await callUpdate()).res.status).toHaveBeenCalledWith(404);
  for (const [error, status] of [[new CategoryConflictError(), 409], [new InvalidCategoryParentError(), 400]]) {
    updateAdminCategory.mockRejectedValueOnce(error);
    expect((await callUpdate()).res.status).toHaveBeenCalledWith(status);
  }
  updateAdminCategory.mockRejectedValueOnce(new Error('private details'));
  expect((await callUpdate()).next).toHaveBeenCalledWith(new Error('Category update failed.'));
});
