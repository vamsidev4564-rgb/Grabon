const Coupon = require('../../src/modules/coupons/coupon.model');
const { listPublicCoupons, publicCouponMatch } = require('../../src/modules/coupons/public-coupon.service');
const { publicCouponListSchema } = require('../../src/modules/coupons/public-coupon.schema');

const id = '675abc123456789012345101';
const now = new Date('2026-12-15T12:00:00Z');
afterEach(() => jest.restoreAllMocks());

test('validates public filters and defaults', () => {
  expect(publicCouponListSchema.parse({})).toEqual({ sort: 'latest', page: 1, limit: 20 });
  expect(publicCouponListSchema.parse({ storeId: id.toUpperCase(), page: '2', limit: '100', sort: 'featured' }))
    .toEqual({ storeId: id, page: 2, limit: 100, sort: 'featured' });
  for (const query of [{ includeDeleted: 'true' }, { status: 'draft' }, { storeId: 'bad' },
    { categoryId: { $ne: '' } }, { couponType: 'other' }, { discountType: 'bad' },
    { verificationStatus: 'bad' }, { sort: 'couponCode' }, { limit: '101' }, { page: '0' },
    { search: 'x'.repeat(121) }]) {
    expect(publicCouponListSchema.safeParse(query).success).toBe(false);
  }
});

test('joins active stores before counting and pagination and projects only public fields', async () => {
  const coupons = [{ id, title: 'Offer', hasCode: true, store: { id, name: 'Amazon', slug: 'amazon' } }];
  jest.spyOn(Coupon, 'aggregate').mockResolvedValue([{ coupons, count: [{ total: 21 }] }]);
  const result = await listPublicCoupons(publicCouponListSchema.parse({
    search: 'a.*', storeId: id, couponType: 'code', discountType: 'percentage',
    verificationStatus: 'verified', sort: 'discount_high_to_low', page: '2', limit: '10',
  }), now);
  const pipeline = Coupon.aggregate.mock.calls[0][0];
  const match = pipeline[0].$match;
  expect(match).toMatchObject(publicCouponMatch(now));
  expect(match.storeId.$in.map((storeId) => storeId.toString())).toEqual([id]);
  expect(match).toMatchObject({ couponType: 'code', discountType: 'percentage', verificationStatus: 'verified' });
  expect(match.$and[0].$or[0].title.test('a.*')).toBe(true);
  expect(match.$and[0].$or[0].title.test('anything')).toBe(false);
  expect(pipeline[1].$lookup.pipeline[0]).toEqual({ $match: { status: 'active', isDeleted: false } });
  expect(pipeline[2]).toEqual({ $unwind: '$store' });
  const facet = pipeline[3].$facet;
  expect(facet.coupons.slice(0, 3)).toEqual([
    { $sort: { discountValue: -1, createdAt: -1, _id: -1 } }, { $skip: 10 }, { $limit: 10 },
  ]);
  const projection = facet.coupons[3].$project;
  expect(projection).toHaveProperty('hasCode');
  for (const field of ['couponCode', 'createdBy', 'updatedBy', 'destinationUrl', 'verifiedBy']) {
    expect(projection).not.toHaveProperty(field);
  }
  expect(facet.count).toEqual([{ $count: 'total' }]);
  expect(result).toEqual({ coupons, pagination: { page: 2, limit: 10, total: 21, totalPages: 3 } });
});

test('requires a public category before applying a category filter', async () => {
  const Category = require('../../src/modules/categories/category.model');
  const query = { select: jest.fn().mockReturnThis(), lean: jest.fn().mockResolvedValue(null) };
  jest.spyOn(Category, 'findOne').mockReturnValue(query);
  jest.spyOn(Coupon, 'aggregate').mockResolvedValue([{ coupons: [], count: [] }]);
  const options = publicCouponListSchema.parse({ categoryId: id });
  await expect(listPublicCoupons(options, now)).resolves.toEqual({
    coupons: [], pagination: { page: 1, limit: 20, total: 0, totalPages: 0 },
  });
  expect(Coupon.aggregate).not.toHaveBeenCalled();
  query.lean.mockResolvedValue({ _id: id, name: 'Fashion', slug: 'fashion', parentCategoryId: null });
  await listPublicCoupons(options, now);
  expect(Coupon.aggregate.mock.calls[0][0][0].$match.categoryIds.$in.map((categoryId) => categoryId.toString())).toEqual([id]);
});

test('uses inclusive date boundaries and deterministic featured sorting', async () => {
  expect(publicCouponMatch(now)).toEqual({
    status: 'published', isDeleted: false, startDate: { $lte: now },
    $or: [{ expiryDate: null }, { expiryDate: { $gte: now } }],
  });
  jest.spyOn(Coupon, 'aggregate').mockResolvedValue([{ coupons: [], count: [] }]);
  const result = await listPublicCoupons(publicCouponListSchema.parse({ sort: 'featured' }), now);
  expect(Coupon.aggregate.mock.calls[0][0][3].$facet.coupons[0].$sort)
    .toEqual({ isFeatured: -1, displayPriority: -1, featuredAt: -1, createdAt: -1, _id: -1 });
  expect(result.pagination.totalPages).toBe(0);
});
