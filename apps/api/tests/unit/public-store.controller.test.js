jest.mock('../../src/modules/stores/public-store.service', () => ({ listPublicStores: jest.fn() }));
const { listPublicStores } = require('../../src/modules/stores/public-store.service');
const { listStores } = require('../../src/modules/stores/public-store.controller');
const routes = require('../../src/modules/stores/public-store.routes');

async function callList(query) {
  const res = { status: jest.fn().mockReturnThis(), json: jest.fn().mockReturnThis() };
  const next = jest.fn();
  await listStores({ query }, res, next);
  return { res, next };
}
beforeEach(() => jest.resetAllMocks());

test('returns a public listing with pagination', async () => {
  expect(routes.stack.find((layer) => layer.route?.path === '/').route.methods.get).toBe(true);
  const data = { stores: [], pagination: { page: 1, limit: 20, total: 0, totalPages: 0 } };
  listPublicStores.mockResolvedValue(data);
  const { res } = await callList({});
  expect(listPublicStores).toHaveBeenCalledWith({ page: 1, limit: 20, sort: 'name_asc' });
  expect(res.status).toHaveBeenCalledWith(200);
  expect(res.json).toHaveBeenCalledWith({ success: true, data });
});

test('rejects invalid filters and sanitizes errors', async () => {
  expect((await callList({ includeDeleted: 'true' })).res.status).toHaveBeenCalledWith(400);
  expect(listPublicStores).not.toHaveBeenCalled();
  listPublicStores.mockRejectedValue(new Error('private database details'));
  expect((await callList({})).next).toHaveBeenCalledWith(new Error('Public store listing failed.'));
});
