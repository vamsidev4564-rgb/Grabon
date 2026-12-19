const { z } = require('zod');
const { existingPasswordSchema, newPasswordSchema } = require('./admin-password.schema');
const { changeAdminPassword } = require('./admin-password.service');
const { ADMIN_COOKIE_NAME, clearCookieOptions } = require('./admin-session.utils');

const changeSchema = z.object({ oldPassword: existingPasswordSchema, newPassword: newPasswordSchema }).strict();

async function changePassword(req, res, next) {
  res.set('Cache-Control', 'no-store');
  const parsed = changeSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ success: false, message: 'Invalid password details.' });
  try {
    const result = await changeAdminPassword(req.admin.id, parsed.data.oldPassword, parsed.data.newPassword);
    if (result === 'invalid-session') return res.status(401).json({ success: false, message: 'Authentication required.' });
    if (result === 'incorrect-password') return res.status(400).json({ success: false, message: 'Current password is incorrect.' });
    if (result === 'same-password') return res.status(400).json({ success: false, message: 'Choose a different password.' });
    if (result !== 'changed') return next(new Error('Administrator password change failed.'));
    res.clearCookie(ADMIN_COOKIE_NAME, clearCookieOptions());
    return res.status(200).json({ success: true, message: 'Password changed. Please sign in again.' });
  } catch (error) {
    return next(new Error('Administrator password change failed.'));
  }
}

module.exports = { changePassword };
