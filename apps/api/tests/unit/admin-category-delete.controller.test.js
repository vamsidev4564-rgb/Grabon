jest.mock('../../src/modules/categories/admin-category.service', () => ({
  deleteAdminCategory: jest.fn(),
  CategoryInUseError: class CategoryInUseError extends Error {
    constructor(reason) { super(reason); this.reason = reason; }
  },
}));
const { deleteAdminCategory, CategoryInUseError } = require('../../src/modules/categories/admin-category.service');
const { deleteCategory } = require('../../src/modules/categories/admin-category.controller');
const { requireAdmin } = require('../../src/modules/admin/admin-auth.middleware');
const routes = require('../../src/modules/categories/admin-category.routes');
const id = '675abc123456789012345101';

async function callDelete(categoryId = id) {
  const res = { status: jest.fn().mockReturnThis(), json: jest.fn().mockReturnThis() };
  const next = jest.fn();
  await deleteCategory({ params: { id: categoryId }, admin: { id: 'admin-id' } }, res, next);
  return { res, next };
}
beforeEach(() => jest.resetAllMocks());

test('protects deletion and returns success', async () => {
  const route = routes.stack.find((layer) => layer.route?.methods.delete).route;
  expect(route.path).toBe('/:id');
  expect(route.stack[0].handle).toBe(requireAdmin);
  deleteAdminCategory.mockResolvedValue({ _id: id });
  const { res } = await callDelete();
  expect(deleteAdminCategory).toHaveBeenCalledWith(id, 'admin-id');
  expect(res.status).toHaveBeenCalledWith(200);
});

test('returns validation, not-found and reference conflict responses', async () => {
  expect((await callDelete('bad')).res.status).toHaveBeenCalledWith(400);
  expect(deleteAdminCategory).not.toHaveBeenCalled();
  deleteAdminCategory.mockResolvedValueOnce(null);
  expect((await callDelete()).res.status).toHaveBeenCalledWith(404);
  deleteAdminCategory.mockRejectedValueOnce(new CategoryInUseError('Category is referenced by stores.'));
  const { res } = await callDelete();
  expect(res.status).toHaveBeenCalledWith(409);
  expect(res.json).toHaveBeenCalledWith({ success: false, message: 'Category is referenced by stores.' });
});

test('sanitizes unexpected errors', async () => {
  deleteAdminCategory.mockRejectedValue(new Error('private details'));
  expect((await callDelete()).next).toHaveBeenCalledWith(new Error('Category deletion failed.'));
});
