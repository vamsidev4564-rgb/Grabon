const { z } = require('zod');
const { isHttpUrl } = require('../../utils/http-url');

const httpUrl = z.string().trim().min(1).refine(isHttpUrl);
const objectId = z.string().regex(/^[a-fA-F0-9]{24}$/).toLowerCase();

const storeFields = {
  name: z.string().trim().min(1),
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  description: z.string().trim(),
  logoUrl: httpUrl,
  websiteUrl: httpUrl,
  categoryIds: z.array(objectId).refine((ids) => new Set(ids).size === ids.length),
  status: z.enum(['active', 'inactive']),
};

const createStoreSchema = z.object({
  ...storeFields,
  description: storeFields.description.optional(),
  logoUrl: storeFields.logoUrl.optional(),
  categoryIds: storeFields.categoryIds.default([]),
  status: storeFields.status.default('active'),
}).strict();

const updateStoreSchema = z.object(storeFields).partial().extend({
  description: storeFields.description.nullable().optional(),
  logoUrl: storeFields.logoUrl.nullable().optional(),
}).strict().refine((value) => Object.keys(value).length > 0);

const positiveInteger = z.string().regex(/^[1-9]\d*$/).transform(Number).refine(Number.isSafeInteger);
const listStoresSchema = z.object({
  search: z.string().trim().max(120).optional(),
  status: z.enum(['active', 'inactive']).optional(),
  categoryId: objectId.optional(),
  includeDeleted: z.enum(['true', 'false']).transform((value) => value === 'true').default(false),
  page: positiveInteger.default(1),
  limit: positiveInteger.refine((value) => value <= 100).default(20),
}).strict().refine(({ page, limit }) => Number.isSafeInteger((page - 1) * limit));

module.exports = { createStoreSchema, updateStoreSchema, listStoresSchema, storeIdSchema: objectId };
