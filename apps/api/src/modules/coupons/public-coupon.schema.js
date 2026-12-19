const { z } = require('zod');

const id = z.string().regex(/^[a-fA-F0-9]{24}$/).toLowerCase();
const idList = z.string().trim().min(1).transform((value) => value.split(','))
  .pipe(z.array(id).min(1).max(100))
  .refine((ids) => new Set(ids).size === ids.length);
const positiveInteger = z.string().regex(/^[1-9]\d*$/).transform(Number).refine(Number.isSafeInteger);
const publicCouponListSchema = z.object({
  search: z.string().trim().max(120).optional(),
  excludeCouponId: id.optional(),
  storeId: id.optional(),
  categoryId: id.optional(),
  storeIds: idList.optional(),
  categoryIds: idList.optional(),
  couponType: z.enum(['code', 'deal']).optional(),
  discountType: z.enum(['percentage', 'flat', 'buy_get', 'up_to', 'freebie', 'other']).optional(),
  verificationStatus: z.enum(['verified', 'unverified']).optional(),
  sort: z.enum(['latest', 'featured', 'discount_high_to_low']).default('latest'),
  page: positiveInteger.default(1),
  limit: positiveInteger.refine((value) => value <= 100).default(20),
}).strict().refine(({ page, limit }) => Number.isSafeInteger((page - 1) * limit));

module.exports = { publicCouponListSchema, publicCouponIdSchema: id };
