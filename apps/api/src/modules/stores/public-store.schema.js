const { z } = require('zod');

const publicStoreIdSchema = z.string().regex(/^[a-fA-F0-9]{24}$/).toLowerCase();
const positiveInteger = z.string().regex(/^[1-9]\d*$/).transform(Number).refine(Number.isSafeInteger);
const publicStoreListSchema = z.object({
  search: z.string().trim().max(120).optional(),
  categoryId: z.string().regex(/^[a-fA-F0-9]{24}$/).toLowerCase().optional(),
  page: positiveInteger.default(1),
  limit: positiveInteger.refine((value) => value <= 100).default(20),
  sort: z.enum(['name_asc', 'name_desc', 'latest']).default('name_asc'),
}).strict().refine(({ page, limit }) => Number.isSafeInteger((page - 1) * limit));

module.exports = { publicStoreListSchema, publicStoreIdSchema };
