const AdminSession = require('./admin-session.model');
const { ADMIN_COOKIE_NAME, clearCookieOptions } = require('./admin-session.utils');

async function adminLogout(req, res, next) {
  res.set('Cache-Control', 'no-store');
  try {
    // Another logout may already have revoked this session.
    await AdminSession.updateOne(
      { _id: req.adminSessionId, adminId: req.admin.id, revokedAt: null },
      { $set: { revokedAt: new Date() } },
    );
    res.clearCookie(ADMIN_COOKIE_NAME, clearCookieOptions());
    return res.status(200).json({ success: true, message: 'Logout successful' });
  } catch (error) {
    return next(new Error('Administrator logout failed.'));
  }
}

module.exports = { adminLogout };
