const bcrypt = require('bcrypt');
const AdminUser = require('./admin-user.model');
const AdminSession = require('./admin-session.model');
const { createSessionToken, SESSION_DURATION_MS, publicAdmin } = require('./admin-session.utils');

// A dummy bcrypt hash keeps unknown-account checks comparable to password checks.
const DUMMY_HASH = '$2b$12$BouVGa4xsA.T4/Qp5R1.t.fA.sgnatTjjX3EjoOA5n28l2IH1RKoS';

async function loginAdmin(email, password) {
  const admin = await AdminUser.findOne({ email }).select('+passwordHash');
  if (!admin) {
    await bcrypt.compare(password, DUMMY_HASH);
    return null;
  }
  const valid = await admin.comparePassword(password);
  if (!valid || admin.status !== 'active') return null;

  const now = new Date();
  // A password or status change during verification must invalidate this login.
  const updated = await AdminUser.updateOne(
    { _id: admin._id, status: 'active', passwordHash: admin.passwordHash },
    { $set: { lastLoginAt: now } },
  );
  if (!updated.matchedCount) return null;

  const token = createSessionToken();
  await AdminSession.create({
    adminId: admin._id,
    authVersion: admin.authVersion ?? 0,
    sessionTokenHash: AdminSession.hashToken(token),
    expiresAt: new Date(now.getTime() + SESSION_DURATION_MS),
    lastActivityAt: now,
  });
  return { admin: publicAdmin(admin), token };
}

module.exports = { loginAdmin };
