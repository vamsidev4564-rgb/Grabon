const Category = require('../../src/modules/categories/category.model');
const { listAdminCategories } = require('../../src/modules/categories/admin-category.service');
const { listCategoriesSchema } = require('../../src/modules/categories/admin-category.schema');

const id = '675abc123456789012345101';

test('validates filters and applies pagination defaults', () => {
  expect(listCategoriesSchema.parse({})).toEqual({ includeDeleted: false, page: 1, limit: 20 });
  expect(listCategoriesSchema.parse({ parentCategoryId: 'null', includeDeleted: 'true' }).parentCategoryId).toBeNull();
  expect(listCategoriesSchema.parse({ parentCategoryId: id.toUpperCase() }).parentCategoryId).toBe(id);
  for (const query of [{ parentCategoryId: 'bad' }, { status: 'deleted' }, { includeDeleted: '1' },
    { page: '0' }, { limit: '101' }, { search: ['a', 'b'] }, { unknown: 'value' }]) {
    expect(listCategoriesSchema.safeParse(query).success).toBe(false);
  }
});

afterEach(() => jest.restoreAllMocks());

test('filters, sorts and paginates categories with literal search', async () => {
  const categories = [{ name: 'Mobiles' }];
  const query = { sort: jest.fn().mockReturnThis(), skip: jest.fn().mockReturnThis(),
    limit: jest.fn().mockReturnThis(), lean: jest.fn().mockResolvedValue(categories) };
  jest.spyOn(Category, 'find').mockReturnValue(query);
  jest.spyOn(Category, 'countDocuments').mockResolvedValue(21);
  const result = await listAdminCategories(listCategoriesSchema.parse({
    search: 'a.*', status: 'inactive', parentCategoryId: id, page: '2', limit: '10',
  }));
  const filter = Category.find.mock.calls[0][0];
  expect(filter).toMatchObject({ isDeleted: false, status: 'inactive', parentCategoryId: id });
  expect(filter.$or[0].name.test('a.*')).toBe(true);
  expect(filter.$or[0].name.test('anything')).toBe(false);
  expect(Category.countDocuments).toHaveBeenCalledWith(filter);
  expect(query.sort).toHaveBeenCalledWith({ displayOrder: 1, name: 1, _id: 1 });
  expect(query.skip).toHaveBeenCalledWith(10);
  expect(query.limit).toHaveBeenCalledWith(10);
  expect(result).toEqual({ categories, pagination: { page: 2, limit: 10, total: 21, totalPages: 3 } });
});

test('includes deleted categories only when explicitly requested', async () => {
  const query = { sort: jest.fn().mockReturnThis(), skip: jest.fn().mockReturnThis(),
    limit: jest.fn().mockReturnThis(), lean: jest.fn().mockResolvedValue([]) };
  jest.spyOn(Category, 'find').mockReturnValue(query);
  jest.spyOn(Category, 'countDocuments').mockResolvedValue(0);
  await listAdminCategories(listCategoriesSchema.parse({ includeDeleted: 'true', parentCategoryId: 'null' }));
  expect(Category.find).toHaveBeenCalledWith({ parentCategoryId: null });
});
