const Store = require('../../src/modules/stores/store.model');
const { listAdminStores } = require('../../src/modules/stores/admin-store.service');
const { listStoresSchema } = require('../../src/modules/stores/admin-store.schema');

const categoryId = '675abc123456789012345101';

test('validates and defaults list filters', () => {
  expect(listStoresSchema.parse({})).toEqual({ includeDeleted: false, page: 1, limit: 20 });
  expect(listStoresSchema.parse({ page: '2', limit: '100', includeDeleted: 'true', categoryId })).toEqual({
    page: 2, limit: 100, includeDeleted: true, categoryId,
  });
});

test.each([
  { page: '0' }, { page: '-1' }, { page: '1.5' }, { page: '9007199254740992' },
  { limit: '101' }, { limit: '0' }, { includeDeleted: 'yes' },
  { status: 'deleted' }, { categoryId: 'invalid' }, { search: ['a', 'b'] }, { unexpected: 'value' },
])('rejects invalid listing filters', (query) => {
  expect(listStoresSchema.safeParse(query).success).toBe(false);
});

afterEach(() => jest.restoreAllMocks());

test('filters, sorts and paginates with literal search text', async () => {
  const stores = [{ name: 'Amazon' }];
  const query = { sort: jest.fn().mockReturnThis(), skip: jest.fn().mockReturnThis(),
    limit: jest.fn().mockReturnThis(), lean: jest.fn().mockResolvedValue(stores) };
  jest.spyOn(Store, 'find').mockReturnValue(query);
  jest.spyOn(Store, 'countDocuments').mockResolvedValue(23);
  const result = await listAdminStores({
    search: 'a.*[b]', status: 'inactive', categoryId, includeDeleted: false, page: 2, limit: 10,
  });
  const filter = Store.find.mock.calls[0][0];
  expect(filter).toMatchObject({ isDeleted: false, status: 'inactive', categoryIds: categoryId });
  expect(filter.$or[0].name.test('a.*[b]')).toBe(true);
  expect(filter.$or[0].name.test('axxb')).toBe(false);
  expect(Store.countDocuments).toHaveBeenCalledWith(filter);
  expect(query.sort).toHaveBeenCalledWith({ createdAt: -1, _id: -1 });
  expect(query.skip).toHaveBeenCalledWith(10);
  expect(query.limit).toHaveBeenCalledWith(10);
  expect(result).toEqual({ stores, pagination: { page: 2, limit: 10, total: 23, totalPages: 3 } });
});

test('includes deleted stores only when requested', async () => {
  const query = { sort: jest.fn().mockReturnThis(), skip: jest.fn().mockReturnThis(),
    limit: jest.fn().mockReturnThis(), lean: jest.fn().mockResolvedValue([]) };
  jest.spyOn(Store, 'find').mockReturnValue(query);
  jest.spyOn(Store, 'countDocuments').mockResolvedValue(0);
  const result = await listAdminStores(listStoresSchema.parse({ includeDeleted: 'true' }));
  expect(Store.find).toHaveBeenCalledWith({});
  expect(result.pagination.totalPages).toBe(0);
});
