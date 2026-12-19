const { z } = require('zod');

const submitCouponReportSchema = z.object({
  reason: z.enum(['code_not_working', 'offer_expired', 'incorrect_terms', 'wrong_discount', 'other']),
  message: z.string().trim().max(1000).optional(),
}).strict();

module.exports = { submitCouponReportSchema };
