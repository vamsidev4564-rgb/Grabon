const { z } = require('zod');
const { isHttpUrl } = require('../../utils/http-url');

const categoryFields = {
  name: z.string().trim().min(1),
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  description: z.string().trim(),
  icon: z.string().trim(),
  imageUrl: z.string().trim().min(1).refine(isHttpUrl),
  parentCategoryId: z.string().regex(/^[a-fA-F0-9]{24}$/).toLowerCase().nullable(),
  displayOrder: z.number().finite(),
  status: z.enum(['active', 'inactive']),
};

const createCategorySchema = z.object({
  ...categoryFields,
  description: categoryFields.description.optional(),
  icon: categoryFields.icon.optional(),
  imageUrl: categoryFields.imageUrl.optional(),
  parentCategoryId: categoryFields.parentCategoryId.default(null),
  displayOrder: categoryFields.displayOrder.default(0),
  status: categoryFields.status.default('active'),
}).strict();

const updateCategorySchema = z.object(categoryFields).partial().extend({
  description: categoryFields.description.nullable().optional(),
  icon: categoryFields.icon.nullable().optional(),
  imageUrl: categoryFields.imageUrl.nullable().optional(),
}).strict().refine((value) => Object.keys(value).length > 0);
const categoryIdSchema = z.string().regex(/^[a-fA-F0-9]{24}$/).toLowerCase();

const positiveInteger = z.string().regex(/^[1-9]\d*$/).transform(Number).refine(Number.isSafeInteger);
const listCategoriesSchema = z.object({
  search: z.string().trim().max(120).optional(),
  status: z.enum(['active', 'inactive']).optional(),
  parentCategoryId: z.union([
    z.string().regex(/^[a-fA-F0-9]{24}$/).toLowerCase(),
    z.literal('null').transform(() => null),
  ]).optional(),
  includeDeleted: z.enum(['true', 'false']).transform((value) => value === 'true').default(false),
  page: positiveInteger.default(1),
  limit: positiveInteger.refine((value) => value <= 100).default(20),
}).strict().refine(({ page, limit }) => Number.isSafeInteger((page - 1) * limit));

module.exports = { createCategorySchema, updateCategorySchema, categoryIdSchema, listCategoriesSchema };
