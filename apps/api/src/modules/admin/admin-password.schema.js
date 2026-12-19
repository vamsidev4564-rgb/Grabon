const { z } = require('zod');

const existingPasswordSchema = z.string().min(1).refine((value) => Buffer.byteLength(value, 'utf8') <= 72);
const newPasswordSchema = z.string().min(12).refine((value) => Buffer.byteLength(value, 'utf8') <= 72);

module.exports = { existingPasswordSchema, newPasswordSchema };
