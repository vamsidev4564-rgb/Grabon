const Store = require('../../src/modules/stores/store.model');
const { listPublicStores, getPublicStore, publicStore } = require('../../src/modules/stores/public-store.service');
const { publicStoreListSchema } = require('../../src/modules/stores/public-store.schema');

const id = '675abc123456789012345101';
const store = {
  _id: id, name: 'Amazon', slug: 'amazon', description: 'Shopping', logoUrl: 'https://example.com/logo.png',
  websiteUrl: 'https://www.amazon.in', categoryIds: [id], status: 'active', isDeleted: false,
  createdBy: 'private-admin', updatedBy: 'private-admin', deletedAt: null,
};

afterEach(() => jest.restoreAllMocks());

test('returns only public store fields', () => {
  expect(publicStore(store)).toEqual({
    id, name: store.name, slug: store.slug, description: store.description,
    logoUrl: store.logoUrl, websiteUrl: store.websiteUrl, categoryIds: [id],
  });
});

test('always filters visibility and applies safe search, sorting and pagination', async () => {
  const query = {
    select: jest.fn().mockReturnThis(), sort: jest.fn().mockReturnThis(), skip: jest.fn().mockReturnThis(),
    limit: jest.fn().mockReturnThis(), lean: jest.fn().mockResolvedValue([store]),
  };
  jest.spyOn(Store, 'find').mockReturnValue(query);
  jest.spyOn(Store, 'countDocuments').mockResolvedValue(12);
  const result = await listPublicStores(publicStoreListSchema.parse({
    search: 'a.*', categoryId: id, page: '2', limit: '10', sort: 'latest',
  }));
  const filter = Store.find.mock.calls[0][0];
  expect(filter).toMatchObject({ status: 'active', isDeleted: false, categoryIds: id });
  expect(filter.$or[0].name.test('a.*')).toBe(true);
  expect(filter.$or[0].name.test('anything')).toBe(false);
  expect(Store.countDocuments).toHaveBeenCalledWith(filter);
  expect(query.select).toHaveBeenCalledWith('name slug description logoUrl websiteUrl categoryIds');
  expect(query.sort).toHaveBeenCalledWith({ createdAt: -1, _id: -1 });
  expect(query.skip).toHaveBeenCalledWith(10);
  expect(query.limit).toHaveBeenCalledWith(10);
  expect(result.pagination).toEqual({ page: 2, limit: 10, total: 12, totalPages: 2 });
  expect(result.stores).toEqual([publicStore(store)]);
});

test('defaults to alphabetical order and rejects private filters', () => {
  expect(publicStoreListSchema.parse({})).toEqual({ page: 1, limit: 20, sort: 'name_asc' });
  for (const query of [{ status: 'inactive' }, { includeDeleted: 'true' }, { sort: 'bad' },
    { limit: '101' }, { page: '0' }, { categoryId: 'invalid' }]) {
    expect(publicStoreListSchema.safeParse(query).success).toBe(false);
  }
});

test('looks up only active, non-deleted stores and returns public fields', async () => {
  const query = { select: jest.fn().mockReturnThis(), lean: jest.fn().mockResolvedValue(store) };
  jest.spyOn(Store, 'findOne').mockReturnValue(query);
  await expect(getPublicStore(id)).resolves.toEqual(publicStore(store));
  expect(Store.findOne).toHaveBeenCalledWith({ _id: id, status: 'active', isDeleted: false });
  expect(query.select).toHaveBeenCalledWith('name slug description logoUrl websiteUrl categoryIds');
  query.lean.mockResolvedValue(null);
  await expect(getPublicStore(id)).resolves.toBeNull();
});
