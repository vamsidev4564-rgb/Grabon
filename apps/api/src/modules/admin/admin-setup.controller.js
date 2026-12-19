const { createHash, timingSafeEqual } = require('crypto');
const { z } = require('zod');
const { adminSetupSecret } = require('../../config/env');
const { createInitialAdmin, SetupUnavailableError } = require('./admin-setup.service');
const { newPasswordSchema } = require('./admin-password.schema');

const setupSchema = z.object({
  name: z.string().trim().min(1).max(120),
  email: z.string().trim().toLowerCase().email().max(254),
  password: newPasswordSchema,
}).strict();

function matchesSecret(expected, supplied) {
  if (typeof supplied !== 'string') return false;
  const digest = (value) => createHash('sha256').update(value).digest();
  return timingSafeEqual(digest(expected), digest(supplied));
}

function createAdminSetupHandler({ setupSecret, createAdmin }) {
  return async function adminSetup(req, res, next) {
    if (typeof setupSecret !== 'string' || setupSecret.length < 32) {
      return res.status(503).json({ success: false, message: 'Administrator setup is unavailable.' });
    }
    if (!matchesSecret(setupSecret, req.get('X-Admin-Setup-Secret'))) {
      return res.status(403).json({ success: false, message: 'Administrator setup is forbidden.' });
    }

    const parsed = setupSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ success: false, message: 'Invalid administrator setup details.' });
    }

    try {
      const admin = await createAdmin(parsed.data);
      return res.status(201).json({ success: true, data: { admin } });
    } catch (error) {
      if (error instanceof SetupUnavailableError) {
        return res.status(409).json({ success: false, message: error.message });
      }
      // Avoid logging database errors that could contain sensitive data.
      return next(new Error('Administrator setup failed.'));
    }
  };
}

module.exports = {
  createAdminSetupHandler,
  adminSetup: createAdminSetupHandler({ setupSecret: adminSetupSecret, createAdmin: createInitialAdmin }),
};
