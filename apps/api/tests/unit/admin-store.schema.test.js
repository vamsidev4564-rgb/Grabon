const { createStoreSchema } = require('../../src/modules/stores/admin-store.schema');

const store = { name: ' Amazon ', slug: ' AMAZON ', websiteUrl: ' https://www.amazon.in ' };
const id = '675abc123456789012345101';

test('normalizes store fields and applies defaults', () => {
  expect(createStoreSchema.parse(store)).toEqual({
    name: 'Amazon', slug: 'amazon', websiteUrl: 'https://www.amazon.in', categoryIds: [], status: 'active',
  });
  expect(createStoreSchema.parse({ ...store, categoryIds: [id.toUpperCase()] }).categoryIds).toEqual([id]);
});

test.each([
  { name: ' ' }, { slug: 'bad slug' }, { websiteUrl: 'javascript:alert(1)' },
  { logoUrl: 'https://user:pass@example.com' }, { categoryIds: ['invalid'] },
  { categoryIds: [id, id.toUpperCase()] }, { status: 'deleted' },
  { createdBy: id }, { isDeleted: true }, { updatedAt: '2020-01-01' },
])('rejects invalid or protected fields', (fields) => {
  expect(createStoreSchema.safeParse({ ...store, ...fields }).success).toBe(false);
});
