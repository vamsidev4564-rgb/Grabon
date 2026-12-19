const AdminUser = require('./admin-user.model');
const AdminSession = require('./admin-session.model');
const { ADMIN_COOKIE_NAME, isTrustedOrigin, publicAdmin } = require('./admin-session.utils');

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

async function requireAdmin(req, res, next) {
  const token = req.cookies?.[ADMIN_COOKIE_NAME];
  if (typeof token !== 'string' || !/^[A-Za-z0-9_-]{43}$/.test(token)) {
    return res.status(401).json({ success: false, message: 'Authentication required.' });
  }
  // Cookie-authenticated writes must originate from the configured frontend.
  if (!SAFE_METHODS.has(req.method) && !isTrustedOrigin(req.get('Origin'))) {
    return res.status(403).json({ success: false, message: 'Untrusted request origin.' });
  }
  try {
    const now = new Date();
    const session = await AdminSession.findOneAndUpdate(
      { sessionTokenHash: AdminSession.hashToken(token), revokedAt: null, expiresAt: { $gt: now } },
      { $set: { lastActivityAt: now } },
      { new: true },
    );
    if (!session) return res.status(401).json({ success: false, message: 'Authentication required.' });
    const admin = await AdminUser.findOne({ _id: session.adminId, status: 'active' }).select('name email role authVersion');
    if (!admin || (session.authVersion ?? 0) !== (admin.authVersion ?? 0)) {
      return res.status(401).json({ success: false, message: 'Authentication required.' });
    }
    req.admin = publicAdmin(admin);
    req.adminSessionId = session._id;
    return next();
  } catch (error) {
    return next(new Error('Administrator authentication failed.'));
  }
}

module.exports = { requireAdmin };
