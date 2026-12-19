const { z } = require('zod');
const { loginAdmin } = require('./admin-login.service');
const { ADMIN_COOKIE_NAME, cookieOptions, isTrustedOrigin } = require('./admin-session.utils');
const { existingPasswordSchema } = require('./admin-password.schema');

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  password: existingPasswordSchema,
}).strict();

async function adminLogin(req, res, next) {
  res.set('Cache-Control', 'no-store');
  const origin = req.get('Origin');
  if (origin && !isTrustedOrigin(origin)) {
    return res.status(403).json({ success: false, message: 'Untrusted request origin.' });
  }
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ success: false, message: 'Invalid login details.' });
  try {
    const result = await loginAdmin(parsed.data.email, parsed.data.password);
    if (!result) return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    res.cookie(ADMIN_COOKIE_NAME, result.token, cookieOptions());
    return res.status(200).json({ success: true, message: 'Login successful', data: { admin: result.admin } });
  } catch (error) {
    return next(new Error('Administrator login failed.'));
  }
}

function currentAdmin(req, res) {
  res.set('Cache-Control', 'no-store');
  return res.status(200).json({ success: true, data: { admin: req.admin } });
}

module.exports = { adminLogin, currentAdmin };
