const mongoose = require('mongoose');
const Category = require('../../src/modules/categories/category.model');

const validCategory = () => ({ name: ' Electronics ', slug: ' ELECTRONICS ' });

test('normalizes a parent category and sets defaults', async () => {
  const category = new Category(validCategory());
  await expect(category.validate()).resolves.toBeUndefined();
  expect(category.name).toBe('Electronics');
  expect(category.slug).toBe('electronics');
  expect(category.parentCategoryId).toBeNull();
  expect(category.status).toBe('active');
  expect(category.isDeleted).toBe(false);
  expect(category.displayOrder).toBe(0);
  expect(Category.schema.options.timestamps).toBe(true);
});

test('supports a subcategory reference', async () => {
  const parentId = new mongoose.Types.ObjectId();
  const category = new Category({
    name: 'Mobiles',
    slug: 'mobiles',
    parentCategoryId: parentId.toString(),
    icon: ' smartphone ',
    imageUrl: 'https://example.com/mobiles.png',
    displayOrder: 1,
  });
  await expect(category.validate()).resolves.toBeUndefined();
  expect(category.parentCategoryId.equals(parentId)).toBe(true);
  expect(category.icon).toBe('smartphone');
});

test('rejects a category as its own parent', async () => {
  const id = new mongoose.Types.ObjectId();
  const error = await new Category({ ...validCategory(), _id: id, parentCategoryId: id })
    .validate().catch((e) => e);
  expect(error.errors.parentCategoryId.message).toMatch(/own parent/);
});

test('requires name and slug and validates fields', async () => {
  const missing = await new Category({}).validate().catch((e) => e);
  expect(Object.keys(missing.errors)).toEqual(expect.arrayContaining(['name', 'slug']));
  const error = await new Category({
    name: 'Electronics',
    slug: 'bad slug',
    parentCategoryId: 'invalid',
    imageUrl: 'javascript:alert(1)',
    status: 'unknown',
    displayOrder: Infinity,
  }).validate().catch((e) => e);
  expect(Object.keys(error.errors)).toEqual(expect.arrayContaining([
    'slug', 'parentCategoryId', 'imageUrl', 'status', 'displayOrder',
  ]));
});

test('declares the collection, indexes and references', () => {
  expect(Category.collection.name).toBe('categories');
  expect(Category.schema.indexes()).toEqual(expect.arrayContaining([
    [{ slug: 1 }, expect.objectContaining({ unique: true })],
    [{ parentCategoryId: 1 }, expect.any(Object)],
    [{ status: 1, isDeleted: 1 }, expect.any(Object)],
    [{ displayOrder: 1 }, expect.any(Object)],
  ]));
  expect(Category.schema.path('parentCategoryId').options.ref).toBe('Category');
  expect(Category.schema.path('updatedBy').options.ref).toBe('AdminUser');
  expect(Category.schema.path('deletedBy').options.ref).toBe('AdminUser');
});
