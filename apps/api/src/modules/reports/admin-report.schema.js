const { z } = require('zod');

const id = z.string().regex(/^[a-fA-F0-9]{24}$/).toLowerCase();
const adminReportIdSchema = id;
const positiveInteger = z.string().regex(/^[1-9]\d*$/).transform(Number).refine(Number.isSafeInteger);
const listAdminReportsSchema = z.object({
  status: z.enum(['pending', 'reviewed', 'resolved', 'rejected']).optional(),
  reason: z.enum(['code_not_working', 'offer_expired', 'incorrect_terms', 'wrong_discount', 'other']).optional(),
  couponId: id.optional(),
  page: positiveInteger.default(1),
  limit: positiveInteger.refine((value) => value <= 100).default(20),
  sort: z.enum(['latest', 'oldest']).default('latest'),
}).strict().refine(({ page, limit }) => Number.isSafeInteger((page - 1) * limit));
const updateAdminReportStatusSchema = z.object({
  status: z.enum(['pending', 'reviewed', 'resolved', 'rejected']),
}).strict();

module.exports = { listAdminReportsSchema, adminReportIdSchema, updateAdminReportStatusSchema };
