jest.mock('../../src/modules/coupons/public-coupon.service', () => ({ listPublicCoupons: jest.fn() }));
const { listPublicCoupons } = require('../../src/modules/coupons/public-coupon.service');
const { listCoupons } = require('../../src/modules/coupons/public-coupon.controller');
const routes = require('../../src/modules/coupons/public-coupon.routes');

async function callList(query) {
  const res = { status: jest.fn().mockReturnThis(), json: jest.fn().mockReturnThis() };
  const next = jest.fn();
  await listCoupons({ query }, res, next);
  return { res, next };
}
beforeEach(() => jest.resetAllMocks());

test('returns the public listing response with pagination', async () => {
  const route = routes.stack.find((layer) => layer.route?.path === '/').route;
  expect(route.methods.get).toBe(true);
  const coupons = [{ id: '675abc123456789012345101', hasCode: true }];
  const pagination = { page: 1, limit: 20, total: 1, totalPages: 1 };
  listPublicCoupons.mockResolvedValue({ coupons, pagination });
  const { res } = await callList({});
  expect(listPublicCoupons).toHaveBeenCalledWith({ sort: 'latest', page: 1, limit: 20 });
  expect(res.status).toHaveBeenCalledWith(200);
  expect(res.json).toHaveBeenCalledWith({ success: true, data: coupons, pagination });
});

test('rejects invalid filters and sanitizes errors', async () => {
  expect((await callList({ includeDeleted: 'true' })).res.status).toHaveBeenCalledWith(400);
  expect(listPublicCoupons).not.toHaveBeenCalled();
  listPublicCoupons.mockRejectedValue(new Error('private database details'));
  expect((await callList({})).next).toHaveBeenCalledWith(new Error('Public coupon listing failed.'));
});
