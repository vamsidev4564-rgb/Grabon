const Category = require('../../src/modules/categories/category.model');
const { publicCategoryListSchema } = require('../../src/modules/categories/public-category.schema');
const { listPublicCategories, getPublicCategory, publicCategory } = require('../../src/modules/categories/public-category.service');

const id = '675abc123456789012345101';
const parentId = '675abc123456789012345102';
const category = {
  _id: id, name: 'Mobiles', slug: 'mobiles', parentCategoryId: parentId, displayOrder: 1,
  description: 'Phones', icon: 'phone', imageUrl: 'https://example.com/phone.png',
  status: 'active', isDeleted: false, createdBy: 'private-admin', updatedBy: 'private-admin',
};
function listQuery(rows) {
  return { select: jest.fn().mockReturnThis(), sort: jest.fn().mockReturnThis(), skip: jest.fn().mockReturnThis(),
    limit: jest.fn().mockReturnThis(), lean: jest.fn().mockResolvedValue(rows) };
}
afterEach(() => jest.restoreAllMocks());

test('validates query options and defaults', () => {
  expect(publicCategoryListSchema.parse({})).toEqual({ includeSubcategories: false, page: 1, limit: 20 });
  for (const query of [{ status: 'inactive' }, { includeSubcategories: 'yes' }, { parentCategoryId: 'bad' },
    { page: '0' }, { limit: '101' }, { includeDeleted: 'true' }]) {
    expect(publicCategoryListSchema.safeParse(query).success).toBe(false);
  }
});

test('exposes public fields only', () => {
  expect(publicCategory(category)).toEqual({
    id, name: 'Mobiles', slug: 'mobiles', parentCategoryId: parentId, displayOrder: 1,
    description: 'Phones', icon: 'phone', imageUrl: 'https://example.com/phone.png',
  });
});

test('lists active roots by default with sorting and pagination', async () => {
  const query = listQuery([{ ...category, parentCategoryId: null }]);
  jest.spyOn(Category, 'find').mockReturnValue(query);
  jest.spyOn(Category, 'countDocuments').mockResolvedValue(21);
  const result = await listPublicCategories(publicCategoryListSchema.parse({ search: 'a.*', page: '2', limit: '10' }));
  const filter = Category.find.mock.calls[0][0];
  expect(filter).toMatchObject({ status: 'active', isDeleted: false, parentCategoryId: null });
  expect(filter.$or[0].name.test('a.*')).toBe(true);
  expect(filter.$or[0].name.test('anything')).toBe(false);
  expect(query.sort).toHaveBeenCalledWith({ displayOrder: 1, name: 1, _id: 1 });
  expect(query.skip).toHaveBeenCalledWith(10);
  expect(query.limit).toHaveBeenCalledWith(10);
  expect(result.pagination).toEqual({ page: 2, limit: 10, total: 21, totalPages: 3 });
});

test('includes children only of active, non-deleted roots', async () => {
  const roots = { select: jest.fn().mockReturnThis(), lean: jest.fn().mockResolvedValue([{ _id: parentId }]) };
  jest.spyOn(Category, 'find').mockReturnValueOnce(roots).mockReturnValueOnce(listQuery([category]));
  jest.spyOn(Category, 'countDocuments').mockResolvedValue(1);
  const result = await listPublicCategories(publicCategoryListSchema.parse({ includeSubcategories: 'true', search: 'mobile' }));
  expect(Category.find.mock.calls[0][0]).toEqual({ status: 'active', isDeleted: false, parentCategoryId: null });
  const filter = Category.find.mock.calls[1][0];
  expect(filter.$and[0].$or).toEqual([{ parentCategoryId: null }, { parentCategoryId: { $in: [parentId] } }]);
  expect(result.categories).toEqual([publicCategory(category)]);
});

test('returns an empty page for an unavailable parent', async () => {
  jest.spyOn(Category, 'exists').mockResolvedValue(null);
  const find = jest.spyOn(Category, 'find');
  const result = await listPublicCategories(publicCategoryListSchema.parse({ parentCategoryId: parentId }));
  expect(Category.exists).toHaveBeenCalledWith({
    _id: parentId, status: 'active', isDeleted: false, parentCategoryId: null,
  });
  expect(find).not.toHaveBeenCalled();
  expect(result).toEqual({ categories: [], pagination: { page: 1, limit: 20, total: 0, totalPages: 0 } });
});

test('filters direct children of a visible parent', async () => {
  jest.spyOn(Category, 'exists').mockResolvedValue({ _id: parentId });
  jest.spyOn(Category, 'find').mockReturnValue(listQuery([category]));
  jest.spyOn(Category, 'countDocuments').mockResolvedValue(1);
  await listPublicCategories(publicCategoryListSchema.parse({ parentCategoryId: parentId }));
  expect(Category.find).toHaveBeenCalledWith({ status: 'active', isDeleted: false, parentCategoryId: parentId });
});

test('returns public details only for a visible category with a visible parent', async () => {
  const query = { select: jest.fn().mockReturnThis(), lean: jest.fn().mockResolvedValue(category) };
  jest.spyOn(Category, 'findOne').mockReturnValue(query);
  jest.spyOn(Category, 'exists').mockResolvedValue({ _id: parentId });
  await expect(getPublicCategory(id)).resolves.toEqual(publicCategory(category));
  expect(Category.findOne).toHaveBeenCalledWith({ _id: id, status: 'active', isDeleted: false });
  expect(query.select).toHaveBeenCalledWith('name slug description icon imageUrl parentCategoryId displayOrder');
  expect(Category.exists).toHaveBeenCalledWith({
    _id: parentId, status: 'active', isDeleted: false, parentCategoryId: null,
  });
  Category.exists.mockResolvedValue(null);
  await expect(getPublicCategory(id)).resolves.toBeNull();
});

test('returns null for unavailable categories and exposes roots without a parent lookup', async () => {
  const query = { select: jest.fn().mockReturnThis(), lean: jest.fn().mockResolvedValue(null) };
  jest.spyOn(Category, 'findOne').mockReturnValue(query);
  const exists = jest.spyOn(Category, 'exists');
  await expect(getPublicCategory(id)).resolves.toBeNull();
  query.lean.mockResolvedValue({ ...category, parentCategoryId: null });
  await expect(getPublicCategory(id)).resolves.toEqual(publicCategory({ ...category, parentCategoryId: null }));
  expect(exists).not.toHaveBeenCalled();
});
