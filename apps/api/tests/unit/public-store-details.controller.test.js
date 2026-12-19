jest.mock('../../src/modules/stores/public-store.service', () => ({ getPublicStore: jest.fn() }));
const { getPublicStore } = require('../../src/modules/stores/public-store.service');
const { getStore } = require('../../src/modules/stores/public-store.controller');
const routes = require('../../src/modules/stores/public-store.routes');

const id = '675abc123456789012345101';
async function callDetails(storeId = id) {
  const res = { status: jest.fn().mockReturnThis(), json: jest.fn().mockReturnThis() };
  const next = jest.fn();
  await getStore({ params: { id: storeId } }, res, next);
  return { res, next };
}
beforeEach(() => jest.resetAllMocks());

test('returns the public store by ID', async () => {
  expect(routes.stack.find((layer) => layer.route?.path === '/:id').route.methods.get).toBe(true);
  const store = { id, name: 'Amazon' };
  getPublicStore.mockResolvedValue(store);
  const { res } = await callDetails(id.toUpperCase());
  expect(getPublicStore).toHaveBeenCalledWith(id);
  expect(res.status).toHaveBeenCalledWith(200);
  expect(res.json).toHaveBeenCalledWith({ success: true, data: { store } });
});

test('returns 404 for malformed or unavailable stores', async () => {
  expect((await callDetails('bad-id')).res.status).toHaveBeenCalledWith(404);
  expect(getPublicStore).not.toHaveBeenCalled();
  getPublicStore.mockResolvedValue(null);
  expect((await callDetails()).res.status).toHaveBeenCalledWith(404);
});

test('sanitizes lookup failures', async () => {
  getPublicStore.mockRejectedValue(new Error('private database details'));
  expect((await callDetails()).next).toHaveBeenCalledWith(new Error('Public store lookup failed.'));
});
