const { z } = require('zod');

const id = z.string().regex(/^[a-fA-F0-9]{24}$/).toLowerCase();
const limit = z.string().regex(/^[1-9]\d*$/).transform(Number).refine(Number.isSafeInteger)
  .refine((value) => value <= 100).default(10);

const publicTrendingSchema = z.object({ limit, categoryId: id.optional(), storeId: id.optional() })
  .strict();

module.exports = { publicTrendingSchema };
