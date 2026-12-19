const { z } = require('zod');

const publicCategoryIdSchema = z.string().regex(/^[a-fA-F0-9]{24}$/).toLowerCase();
const positiveInteger = z.string().regex(/^[1-9]\d*$/).transform(Number).refine(Number.isSafeInteger);
const publicCategoryListSchema = z.object({
  parentCategoryId: publicCategoryIdSchema.optional(),
  includeSubcategories: z.enum(['true', 'false']).transform((value) => value === 'true').default(false),
  search: z.string().trim().max(120).optional(),
  page: positiveInteger.default(1),
  limit: positiveInteger.refine((value) => value <= 100).default(20),
}).strict().refine(({ page, limit }) => Number.isSafeInteger((page - 1) * limit));

module.exports = { publicCategoryIdSchema, publicCategoryListSchema };
