const mongoose = require('mongoose');
const Store = require('../../src/modules/stores/store.model');

const validStore = () => ({
  name: ' Amazon ',
  slug: ' AMAZON ',
  websiteUrl: 'https://www.amazon.in',
});

test('normalizes store fields and supplies defaults', async () => {
  const store = new Store(validStore());
  await expect(store.validate()).resolves.toBeUndefined();
  expect(store.name).toBe('Amazon');
  expect(store.slug).toBe('amazon');
  expect(store.status).toBe('active');
  expect(store.isDeleted).toBe(false);
  expect(store.categoryIds).toEqual([]);
  expect(Store.schema.options.timestamps).toBe(true);
});

test('requires a name, slug and website URL', async () => {
  const error = await new Store({}).validate().catch((e) => e);
  expect(Object.keys(error.errors)).toEqual(expect.arrayContaining(['name', 'slug', 'websiteUrl']));
});

test.each(['bad slug', '-amazon', 'amazon--in', 'amazon_in'])('rejects invalid slug %s', async (slug) => {
  const error = await new Store({ ...validStore(), slug }).validate().catch((e) => e);
  expect(error.errors.slug).toBeDefined();
});

test.each(['ftp://example.com', 'not a URL', 'https://user:pass@example.com'])(
  'rejects unsafe or invalid URLs %s', async (url) => {
    const error = await new Store({ ...validStore(), websiteUrl: url, logoUrl: url }).validate().catch((e) => e);
    expect(error.errors.websiteUrl).toBeDefined();
    expect(error.errors.logoUrl).toBeDefined();
  },
);

test('validates status and casts category references', async () => {
  const id = new mongoose.Types.ObjectId();
  const store = new Store({ ...validStore(), categoryIds: [id], status: 'inactive' });
  await expect(store.validate()).resolves.toBeUndefined();
  expect(store.categoryIds[0].toString()).toBe(id.toString());
  const error = await new Store({ ...validStore(), categoryIds: ['invalid'], status: 'unknown' })
    .validate().catch((e) => e);
  expect(error.errors.status).toBeDefined();
  expect(Object.keys(error.errors).some((key) => key.startsWith('categoryIds'))).toBe(true);
});

test('declares the indexes and audit references from the design', () => {
  const indexes = Store.schema.indexes();
  expect(indexes).toEqual(expect.arrayContaining([
    [{ slug: 1 }, expect.objectContaining({ unique: true })],
    [{ status: 1, isDeleted: 1 }, expect.any(Object)],
    [{ categoryIds: 1 }, expect.any(Object)],
  ]));
  expect(Store.collection.name).toBe('stores');
  expect(Store.schema.path('createdBy').options.ref).toBe('AdminUser');
  expect(Store.schema.path('deletedBy').options.ref).toBe('AdminUser');
});
