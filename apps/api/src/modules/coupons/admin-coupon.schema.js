const { z } = require('zod');
const { isHttpUrl } = require('../../utils/http-url');

const id = z.string().regex(/^[a-fA-F0-9]{24}$/).toLowerCase();
const text = z.string().trim().min(1);
const url = z.string().trim().min(1).refine(isHttpUrl);
const amount = z.number().finite().nonnegative().nullable();
const date = z.iso.datetime({ offset: true }).transform((value) => new Date(value));
const eligibility = z.object({
  customerType: text.optional(),
  paymentMethods: z.array(text).optional(),
  applicableProducts: z.array(text).optional(),
  locations: z.array(text).optional(),
}).strict();

const createCouponSchema = z.object({
  title: text,
  description: text,
  couponType: z.enum(['code', 'deal']),
  couponCode: text.nullable().default(null),
  storeId: id,
  categoryIds: z.array(id).min(1).refine((ids) => new Set(ids).size === ids.length),
  discountType: z.enum(['percentage', 'flat', 'buy_get', 'up_to', 'freebie', 'other']),
  discountValue: amount.default(null),
  discountText: text,
  currency: z.literal('INR').default('INR'),
  minimumOrderValue: amount.default(null),
  maximumDiscount: amount.default(null),
  eligibility: eligibility.optional(),
  termsAndConditions: text.optional(),
  destinationUrl: url,
  bannerImageUrl: url.nullable().default(null),
  sourceType: text.optional(),
  sourceUrl: url.optional(),
  verificationStatus: z.enum(['verified', 'unverified']).default('unverified'),
  startDate: date,
  expiryDate: date.nullable().default(null),
  usageLimit: z.number().int().nonnegative().nullable().default(null),
  isFeatured: z.boolean().default(false),
  displayPriority: z.number().finite().default(0),
}).strict().superRefine((data, ctx) => {
  const issue = (field, message) => ctx.addIssue({ code: 'custom', path: [field], message });
  if (data.couponType === 'code' && !data.couponCode) issue('couponCode', 'A coupon code is required.');
  if (data.couponType === 'deal' && data.couponCode !== null) issue('couponCode', 'A deal cannot contain a code.');
  if (['percentage', 'flat', 'up_to'].includes(data.discountType) && data.discountValue === null) {
    issue('discountValue', 'A discount value is required.');
  }
  if (data.discountType === 'percentage' && data.discountValue > 100) issue('discountValue', 'Percentage cannot exceed 100.');
  if (data.expiryDate && data.expiryDate < data.startDate) issue('expiryDate', 'Expiry cannot precede the start date.');
});

const positiveInteger = z.string().regex(/^[1-9]\d*$/).transform(Number).refine(Number.isSafeInteger);
const listCouponsSchema = z.object({
  search: z.string().trim().max(120).optional(),
  storeId: id.optional(),
  categoryId: id.optional(),
  status: z.enum(['draft', 'published', 'rejected', 'archived']).optional(),
  verificationStatus: z.enum(['verified', 'unverified']).optional(),
  couponType: z.enum(['code', 'deal']).optional(),
  expiry: z.enum(['active', 'expired', 'no_expiry']).optional(),
  includeDeleted: z.enum(['true', 'false']).transform((value) => value === 'true').default(false),
  page: positiveInteger.default(1),
  limit: positiveInteger.refine((value) => value <= 100).default(20),
}).strict().refine(({ page, limit }) => Number.isSafeInteger((page - 1) * limit));

const couponIdSchema = id;
const couponStatusSchema = z.object({ status: z.enum(['draft', 'published', 'rejected', 'archived']) }).strict();
const couponVerificationSchema = z.object({ verificationStatus: z.enum(['verified', 'unverified']) }).strict();
const updateCouponSchema = z.object({
  title: text.optional(),
  description: text.optional(),
  couponCode: text.nullable().optional(),
  storeId: id.optional(),
  categoryIds: z.array(id).min(1).refine((ids) => new Set(ids).size === ids.length).optional(),
  discountType: z.enum(['percentage', 'flat', 'buy_get', 'up_to', 'freebie', 'other']).optional(),
  discountValue: amount.optional(),
  discountText: text.optional(),
  minimumOrderValue: amount.optional(),
  maximumDiscount: amount.optional(),
  eligibility: eligibility.nullable().optional(),
  termsAndConditions: text.nullable().optional(),
  destinationUrl: url.optional(),
  bannerImageUrl: url.nullable().optional(),
  startDate: date.optional(),
  expiryDate: date.nullable().optional(),
  usageLimit: z.number().int().nonnegative().nullable().optional(),
  isFeatured: z.boolean().optional(),
  displayPriority: z.number().finite().optional(),
}).strict().refine((value) => Object.keys(value).length > 0);
const couponDetailsQuerySchema = z.object({
  includeDeleted: z.enum(['true', 'false']).transform((value) => value === 'true').default(false),
}).strict();

module.exports = {
  createCouponSchema, updateCouponSchema, listCouponsSchema, couponIdSchema,
  couponDetailsQuerySchema, couponStatusSchema, couponVerificationSchema,
};
