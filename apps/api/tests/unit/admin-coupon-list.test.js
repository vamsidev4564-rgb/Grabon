const Coupon = require('../../src/modules/coupons/coupon.model');
const { listCouponsSchema } = require('../../src/modules/coupons/admin-coupon.schema');
const { listAdminCoupons } = require('../../src/modules/coupons/admin-coupon.service');

const id = '675abc123456789012345101';
const now = new Date('2026-12-15T00:00:00Z');
function query(rows) {
  return { select: jest.fn().mockReturnThis(), sort: jest.fn().mockReturnThis(), skip: jest.fn().mockReturnThis(),
    limit: jest.fn().mockReturnThis(), lean: jest.fn().mockResolvedValue(rows) };
}
afterEach(() => jest.restoreAllMocks());

test('validates filters and pagination', () => {
  expect(listCouponsSchema.parse({})).toEqual({ includeDeleted: false, page: 1, limit: 20 });
  for (const filters of [{ expiry: 'bad' }, { status: 'active' }, { storeId: 'bad' }, { categoryId: 'bad' },
    { couponType: 'unknown' }, { verificationStatus: 'bad' }, { limit: '101' }, { page: '0' }, { includeDeleted: 'yes' }]) {
    expect(listCouponsSchema.safeParse(filters).success).toBe(false);
  }
});

test('applies all filters, literal search and pagination without selecting codes', async () => {
  const find = query([{ title: 'Offer' }]);
  jest.spyOn(Coupon, 'find').mockReturnValue(find);
  jest.spyOn(Coupon, 'countDocuments').mockResolvedValue(12);
  const result = await listAdminCoupons(listCouponsSchema.parse({
    search: 'a.*', storeId: id, categoryId: id, status: 'draft', verificationStatus: 'unverified',
    couponType: 'code', expiry: 'active', page: '2', limit: '10',
  }), now);
  const filter = Coupon.find.mock.calls[0][0];
  expect(filter).toMatchObject({ isDeleted: false, storeId: id, categoryIds: id, status: 'draft',
    verificationStatus: 'unverified', couponType: 'code', expiryDate: { $gte: now } });
  expect(filter.$or[0].title.test('a.*')).toBe(true);
  expect(filter.$or[0].title.test('anything')).toBe(false);
  expect(Coupon.countDocuments).toHaveBeenCalledWith(filter);
  expect(find.select).toHaveBeenCalledWith('-couponCode');
  expect(find.skip).toHaveBeenCalledWith(10);
  expect(find.limit).toHaveBeenCalledWith(10);
  expect(result.pagination).toEqual({ page: 2, limit: 10, total: 12, totalPages: 2 });
});

test.each([['expired', { $lt: now }], ['no_expiry', null]])('supports %s expiry', async (expiry, expected) => {
  jest.spyOn(Coupon, 'find').mockReturnValue(query([]));
  jest.spyOn(Coupon, 'countDocuments').mockResolvedValue(0);
  await listAdminCoupons(listCouponsSchema.parse({ expiry, includeDeleted: 'true' }), now);
  expect(Coupon.find).toHaveBeenCalledWith({ expiryDate: expected });
});
