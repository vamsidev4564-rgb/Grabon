const AdminUser = require('./admin-user.model');
const AdminSession = require('./admin-session.model');

async function changeAdminPassword(adminId, oldPassword, newPassword) {
  const admin = await AdminUser.findOne({ _id: adminId, status: 'active' }).select('+passwordHash');
  if (!admin) return 'invalid-session';
  if (!await admin.comparePassword(oldPassword)) return 'incorrect-password';
  if (oldPassword === newPassword) return 'same-password';

  const previousHash = admin.passwordHash;
  await admin.setPassword(newPassword);
  const updated = await AdminUser.updateOne(
    { _id: adminId, status: 'active', passwordHash: previousHash },
    { $set: { passwordHash: admin.passwordHash }, $inc: { authVersion: 1 } },
    { runValidators: true },
  );
  if (!updated.matchedCount) return 'invalid-session';

  // The version increment invalidates every old session, including a login
  // racing with this change. Record revocation on existing sessions as well.
  try {
    await AdminSession.updateMany({ adminId, revokedAt: null }, { $set: { revokedAt: new Date() } });
  } catch (error) {
    console.error('Session revocation records could not be updated after password change.');
  }
  return 'changed';
}

module.exports = { changeAdminPassword };
